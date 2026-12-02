// Verificação NÃO DESTRUTIVA de um arquivo de banco (antigo, restaurado por restoreDatabase ou em uso).
// Não migra, não repara e não corrige nada: relata o que encontra, registro a registro, para que uma pessoa decida.
//
// O ORIGINAL NUNCA É ABERTO. Abrir um banco SQLite em modo WAL, mesmo com readOnly, cria `-wal` e `-shm` ao lado dele (ou,
// se já existem, altera o `-shm`). Por isso a inspeção trabalha numa CÓPIA ISOLADA, num diretório temporário próprio:
//   - copia o principal, o `-wal` (transações confirmadas que ainda não foram para o principal) e um `-journal` quente,
//     se existirem; o `-shm` NÃO é copiado (é só um índice, reconstruído na cópia a partir do WAL);
//   - só aceita a cópia se principal, WAL e journal não mudaram (tamanho e data) entre antes e depois de copiar; se mudarem,
//     tenta de novo e, esgotadas as tentativas, RECUSA com diagnóstico (banco em uso: leitura consistente não garantida);
//   - nunca usa `immutable=1` (ignoraria o WAL e perderia transações confirmadas) nem copia só o principal de um banco ativo;
//   - apaga o diretório temporário ao final. Nada é escrito no diretório original, nem mesmo checkpoint do WAL.
// A integridade dos dados novos é garantida na gravação (insertRecords/checkRecord); esta verificação existe para o que foi
// gravado antes disso ou veio de um arquivo de origem desconhecida.
import {DatabaseSync} from 'node:sqlite'
import {closeSync, copyFileSync, existsSync, mkdtempSync, openSync, readSync, rmSync, statSync} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {COLLECTIONS, keyOf} from '../../dist/domain/changes.mjs'
import {schemaIssues} from '../../dist/domain/schema.mjs'
import {validate} from '../../dist/domain/validate.mjs'
import {MIGRATIONS, SCHEMA_VERSION, RECORD_COLLECTIONS, table} from './schema.mjs'

const LIMIT = 200
const ATTEMPTS = 3
const FATAL_DOMAIN = ['duplicate-id', 'hierarchy-cycle', 'cross-project']
const MAGIC = 'SQLite format 3\0'

// Tabelas que cada versão do esquema cria (extraídas das próprias migrações) e colunas que a verificação lê.
const tablesUpTo = version => MIGRATIONS.slice(0, version).flatMap(sql => [...sql.matchAll(/CREATE TABLE (\w+)/g)].map(m => m[1]))
const REQUIRED_COLUMNS = {projects: ['id', 'body'], ...Object.fromEntries(RECORD_COLLECTIONS.map(c => [table(c), ['project_id', 'key', 'body']]))}

const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
const stamp = file => { try { const s = statSync(file, {bigint: true}); return s.size + ':' + s.mtimeNs } catch { return null } }

function header(file) {
  const fd = openSync(file, 'r')
  try { const buffer = Buffer.alloc(100); const n = readSync(fd, buffer, 0, 100, 0); return n >= 100 ? buffer : null } finally { closeSync(fd) }
}

export function inspectDatabase(file, options = {}) {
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

  // 2. Cópia isolada e consistente.
  const parts = [[file, ''], [file + '-wal', '-wal'], [file + '-journal', '-journal']]
  let directory = null, copy = null
  const discard = () => { if (directory) { try { rmSync(directory, {recursive: true, force: true, maxRetries: 5, retryDelay: 50}) } catch {} directory = null } }
  let db = null
  try {
    for (let attempt = 1; attempt <= ATTEMPTS && !copy; attempt++) {
      const before = parts.map(([name]) => stamp(name))
      directory = mkdtempSync(path.join(options.temporaryDirectory || os.tmpdir(), 'hermes-verify-'))
      const target = path.join(directory, path.basename(file))
      try { for (const [name, suffix] of parts) if (existsSync(name)) copyFileSync(name, target + suffix) } catch (error) {
        discard()
        return fatal('isolamento', `Não foi possível copiar o banco com segurança (${error.code || error.message}); a leitura consistente não pode ser garantida. Nada foi alterado.`)
      }
      options.onCopied?.(attempt)
      const after = parts.map(([name]) => stamp(name))
      if (before.every((value, i) => value === after[i])) copy = target
      else { discard(); if (attempt < ATTEMPTS) sleep(100) }
    }
    if (!copy) return fatal('isolamento', `O banco mudou durante a cópia em ${ATTEMPTS} tentativas (provavelmente em uso por uma gravação). Uma leitura consistente não pode ser garantida; nada foi alterado. Pare o servidor ou verifique uma cópia de backup.`)
    report.notes.push('Inspeção feita numa cópia isolada e temporária do banco (principal' + (existsSync(file + '-wal') ? ' + WAL, com as transações já confirmadas' : '') + '); o original, o WAL e o SHM não foram abertos nem alterados.')

    // 3. Leitura da cópia.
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
      for (const collection of ['projects', ...RECORD_COLLECTIONS]) {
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
    return report
  } finally { try { db?.close() } catch {} discard() }
}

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
