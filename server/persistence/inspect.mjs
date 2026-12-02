// Verificação NÃO DESTRUTIVA de um arquivo de banco (antigo, restaurado por restoreDatabase ou cópia de segurança).
// Não migra, não repara e não corrige nada: relata o que encontra, registro a registro, para que uma pessoa decida.
//
// ESCOPO DO B1 (decisão de política DA-V05-B1-02): só bancos PARADOS e cópias de segurança autocontidas.
//   - A fonte tem de ser um arquivo único e autocontido: um `-wal` com conteúdo ou um `-journal` com conteúdo significam que
//     parte do estado confirmado não está no principal. Essa fonte é RECUSADA (kind 'dependente-de-wal'); não há recuperação
//     automática nem leitura de banco ativo. Para obter uma cópia autocontida use `backup` (VACUUM INTO) ou pare o servidor.
//   - Tamanho, data de modificação e ausência de auxiliares NÃO provam que o banco está parado: nenhum deles é usado como prova.
//     A PRECONDIÇÃO "nenhum processo está gravando neste arquivo" é do operador e não pode ser verificada por este código
//     (o Hermes não tem mecanismo de exclusão operacional entre o servidor e a CLI): está documentada em README e relatório.
//   - O ORIGINAL NUNCA É ABERTO pelo SQLite (abrir um banco WAL cria `-wal`/`-shm` ao lado dele). A inspeção copia o arquivo
//     único para um diretório temporário próprio, abre a cópia e apaga o diretório ao final. Nada é escrito junto ao original.
//   - Para a restauração, a MESMA cópia que foi inspecionada é a que será instalada (impressão SHA-256 conferida): não há
//     troca da fonte entre inspeção e instalação.
// A integridade dos dados novos é garantida na gravação (insertRecords/checkRecord); esta verificação existe para o que foi
// gravado antes disso ou veio de um arquivo de origem desconhecida.
import {DatabaseSync} from 'node:sqlite'
import {closeSync, copyFileSync, existsSync, mkdtempSync, openSync, readFileSync, readSync, rmSync, statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import os from 'node:os'
import path from 'node:path'
import {COLLECTIONS, keyOf} from '../../dist/domain/changes.mjs'
import {schemaIssues} from '../../dist/domain/schema.mjs'
import {validate} from '../../dist/domain/validate.mjs'
import {MIGRATIONS, SCHEMA_VERSION, RECORD_COLLECTIONS, table} from './schema.mjs'

const LIMIT = 200
const FATAL_DOMAIN = ['duplicate-id', 'hierarchy-cycle', 'cross-project']
const MAGIC = 'SQLite format 3\0'

// Tabelas que cada versão do esquema cria (extraídas das próprias migrações) e colunas que a verificação lê.
const tablesUpTo = version => MIGRATIONS.slice(0, version).flatMap(sql => [...sql.matchAll(/CREATE TABLE (\w+)/g)].map(m => m[1]))
const REQUIRED_COLUMNS = {projects: ['id', 'body'], ...Object.fromEntries(RECORD_COLLECTIONS.map(c => [table(c), ['project_id', 'key', 'body']]))}

const sha256 = file => createHash('sha256').update(readFileSync(file)).digest('hex')
const sizeOf = file => { try { return statSync(file).size } catch (error) { return error.code === 'ENOENT' ? 0 : -1 } }

function header(file) {
  const fd = openSync(file, 'r')
  try { const buffer = Buffer.alloc(100); const n = readSync(fd, buffer, 0, 100, 0); return n >= 100 ? buffer : null } finally { closeSync(fd) }
}

// Núcleo: devolve {report, snapshot}. Com `keep`, a cópia inspecionada (e o diretório) são mantidos em snapshot, que quem
// chama deve descartar com snapshot.discard(); sem `keep` tudo é apagado aqui.
function examine(file, options) {
  const report = {ok: false, file, kind: null, version: null, schemaVersion: SCHEMA_VERSION, counts: {}, issues: [], truncated: 0, notes: [], missing: {tables: [], columns: []}, fatal: null}
  const add = issue => { if (report.issues.length < LIMIT) report.issues.push(issue); else report.truncated++ }
  const fatal = (kind, message) => { report.kind = kind; report.fatal = message; return report }

  // 1. Antes de copiar qualquer coisa: o arquivo existe e tem o cabeçalho de um banco SQLite.
  try { if (!statSync(file).isFile()) return fatal('inexistente', 'Não é um arquivo: ' + file) } catch { return fatal('inexistente', 'Banco inexistente ou ilegível: ' + file) }
  let head
  try { head = header(file) } catch (error) { return fatal('isolamento', 'Não foi possível ler o cabeçalho do banco (' + error.code + '): ' + file) }
  if (!head || head.toString('latin1', 0, 16) !== MAGIC) return fatal('corrompido', 'O arquivo não é um banco SQLite íntegro (vazio, truncado, corrompido ou de outro formato).')
  // A versão do esquema NÃO é lida do cabeçalho do principal: num banco WAL, o user_version confirmado pode estar só no WAL.
  let version = null

  // 2. Precondição: fonte autocontida. WAL ou journal com conteúdo = estado confirmado fora do principal: recusa.
  for (const suffix of ['-wal', '-journal']) {
    const size = sizeOf(file + suffix)
    if (size !== 0) return fatal(size < 0 ? 'isolamento' : 'dependente-de-wal', size < 0
      ? `Não foi possível examinar ${path.basename(file) + suffix}; a fonte não pode ser considerada autocontida. Nada foi alterado.`
      : `A fonte depende de ${path.basename(file) + suffix} (${size} bytes): há estado confirmado fora do arquivo principal. O B1 só aceita banco parado ou cópia de segurança autocontida; gere uma com "backup" ou pare o servidor. Nada foi alterado.`)
  }

  // 3. Cópia isolada (um único arquivo) num diretório temporário próprio.
  let directory = null, copy = null, db = null, kept = false
  const discard = () => { if (directory) { try { rmSync(directory, {recursive: true, force: true, maxRetries: 5, retryDelay: 50}) } catch {} directory = null } }
  try {
    try { directory = mkdtempSync(path.join(options.temporaryDirectory || os.tmpdir(), 'hermes-verify-')) } catch (error) {
      return fatal('isolamento', `Não foi possível criar o diretório temporário de isolamento (${error.code || error.message}); a inspeção não pode ser feita com segurança. Nada foi alterado.`)
    }
    copy = path.join(directory, path.basename(file))
    try { copyFileSync(file, copy) } catch (error) {
      return fatal('isolamento', `Não foi possível copiar o banco com segurança (${error.code || error.message}). Nada foi alterado.`)
    }
    options.onCopied?.(copy)
    const digest = sha256(copy)
    report.notes.push('Inspeção feita numa cópia isolada e temporária do arquivo único; o original não foi aberto nem alterado. Precondição não verificável: nenhum processo gravava no arquivo durante a cópia.')

    // 4. Leitura da cópia.
    try { db = new DatabaseSync(copy) } catch (error) { return fatal('corrompido', 'Não foi possível abrir o banco: ' + error.message) }
    try { version = db.prepare('PRAGMA user_version').get().user_version } catch (error) { return fatal('corrompido', 'O arquivo não é um banco SQLite íntegro: ' + error.message) }
    report.version = version
    if (!version) return fatal('versao', 'Banco sem esquema reconhecido (versão 0).')
    if (version > SCHEMA_VERSION) return fatal('versao', `Banco criado por uma versão mais nova do Hermes (${version} > ${SCHEMA_VERSION}).`)
    let integrity
    try { integrity = db.prepare('PRAGMA integrity_check').all().map(row => row.integrity_check) } catch (error) { return fatal('corrompido', 'O arquivo não é um banco SQLite íntegro: ' + error.message) }
    if (integrity.length !== 1 || integrity[0] !== 'ok') return fatal('corrompido', 'Falha de integridade do SQLite: ' + integrity.slice(0, 3).join('; '))
    if (version < SCHEMA_VERSION) report.notes.push(`Esquema na versão ${version}; há migrações pendentes até a ${SCHEMA_VERSION}. Esta verificação não migra: elas rodam quando o Hermes abre o banco, com cópia prévia.`)

    // Estrutura: tabelas e colunas obrigatórias (F-02). Falta de estrutura é diagnóstico, nunca exceção.
    const present = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map(row => row.name))
    report.missing.tables = tablesUpTo(version).filter(name => !present.has(name))
    for (const [name, columns] of Object.entries(REQUIRED_COLUMNS)) {
      if (!present.has(name)) continue
      const have = new Set(db.prepare(`PRAGMA table_info(${name})`).all().map(row => row.name))
      for (const column of columns) if (!have.has(column)) report.missing.columns.push(name + '.' + column)
    }
    if (report.missing.tables.length || report.missing.columns.length) {
      const parts2 = []
      if (report.missing.tables.length) parts2.push('tabelas ausentes: ' + report.missing.tables.join(', '))
      if (report.missing.columns.length) parts2.push('colunas ausentes: ' + report.missing.columns.join(', '))
      return fatal('estrutura', `Esquema incompleto na versão ${version} (${parts2.join('; ')}). O Hermes não consegue usar este banco; restaure uma cópia íntegra.`)
    }

    try {
      for (const row of db.prepare('PRAGMA foreign_key_check').all()) add({code: 'foreign-key', collection: row.table, key: String(row.rowid), message: 'Chave estrangeira sem destino (' + row.table + ' → ' + row.parent + ').'})
      const state = {}
      for (const collection of COLLECTIONS) state[collection] = []
      const rows = collection => collection === 'projects'
        ? db.prepare('SELECT id AS project_id, id AS key, body FROM projects ORDER BY pos').all()
        : db.prepare('SELECT project_id, key, body FROM ' + table(collection) + ' ORDER BY pos').all()
      // Só as coleções cujas tabelas existem na versão do banco: um banco anterior ao B2 não tem as da migração 6.
      const created = new Set(tablesUpTo(version))
      for (const collection of ['projects', ...RECORD_COLLECTIONS]) {
        if (collection !== 'projects' && !created.has(table(collection))) continue
        const list = rows(collection)
        report.counts[collection] = list.length
        for (const row of list) {
          const where = {collection, key: row.key, project: row.project_id}
          let record
          try { record = JSON.parse(row.body) } catch { add({...where, code: 'json', message: 'Corpo que não é JSON.'}); continue }
          state[collection].push(record)
          for (const issue of schemaIssues(collection, record)) add({...where, code: issue.code, path: issue.path, message: issue.message})
          const base = record && typeof record === 'object' ? keyOf(collection, record) : null
          if (base !== null && row.key !== base && !(row.key.startsWith(base + '#') && /^\d+$/.test(row.key.slice(base.length + 1)))) add({...where, code: 'identity', message: `A chave "${row.key}" não corresponde à identidade do registro ("${base}").`})
          const owner = collection === 'projects' ? record?.id : record?.p
          if (owner !== undefined ? owner !== row.project_id : collection !== 'dependencies') add({...where, code: 'project', message: `O registro declara o projeto "${owner}" mas está gravado em "${row.project_id}".`})
        }
      }
      try {
        for (const issue of validate(state, state.projects.map(p => p.id)).filter(i => FATAL_DOMAIN.includes(i.code))) add({code: 'domain', collection: 'estado', key: String(issue.id ?? ''), message: issue.message})
      } catch (error) { add({code: 'domain', collection: 'estado', key: '', message: 'Estado inconsistente demais para a verificação de domínio: ' + error.message}) }
    } catch (error) {
      // Qualquer outra falha de leitura da estrutura (coluna renomeada, tabela corrompida...) também é relatório, não exceção.
      return fatal('estrutura', 'Falha ao ler a estrutura do banco: ' + error.message)
    }
    report.ok = report.issues.length === 0
    if (!report.ok) report.notes.push('Nada foi corrigido. Corrija na origem (restaure uma cópia anterior ou importe de novo) e verifique outra vez.')
    if (options.keep) {
      try { db.close() } catch {}
      db = null
      kept = true
      return {report, snapshot: {copy, sha256: digest, discard}}
    }
    return report
  } finally { try { db?.close() } catch {} if (!kept) discard() }
}

export function examineDatabase(file, options = {}) {
  const out = examine(file, {...options, keep: true})
  return out.snapshot ? out : {report: out, snapshot: null}
}
export const inspectDatabase = (file, options = {}) => examine(file, {...options, keep: false})

export function formatReport(report) {
  const lines = [`Banco: ${report.file}`, `Esquema: ${report.version ?? '?'} (atual ${report.schemaVersion})`]
  if (report.fatal) lines.push(`FALHA [${report.kind}]: ` + report.fatal)
  else lines.push('Registros: ' + Object.entries(report.counts).filter(([, n]) => n).map(([c, n]) => c + ' ' + n).join(', '))
  for (const name of report.missing?.tables || []) lines.push('- [tabela ausente] ' + name)
  for (const name of report.missing?.columns || []) lines.push('- [coluna ausente] ' + name)
  for (const issue of report.issues) lines.push(`- [${issue.code}] ${issue.collection}/${issue.key}${issue.path ? ' ' + issue.path : ''}: ${issue.message}`)
  if (report.truncated) lines.push(`… mais ${report.truncated} achado(s) omitido(s).`)
  for (const note of report.notes) lines.push('Nota: ' + note)
  lines.push(report.ok ? 'Resultado: sem achados.' : 'Resultado: ' + (report.fatal ? 'falha na verificação' : 'com achados') + ' (somente leitura; nada foi alterado).')
  return lines.join('\n')
}
