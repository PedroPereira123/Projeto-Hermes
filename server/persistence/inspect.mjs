// Verificação NÃO DESTRUTIVA de um arquivo de banco (antigo, restaurado por restoreDatabase ou em uso).
// Abre em modo somente leitura, não migra, não repara e não corrige nada: relata o que encontra, registro a registro,
// para que uma pessoa decida. A integridade dos dados novos é garantida na gravação (insertRecords/checkRecord);
// esta verificação existe para o que foi gravado antes disso ou veio de um arquivo de origem desconhecida.
import {DatabaseSync} from 'node:sqlite'
import {COLLECTIONS, keyOf} from '../../dist/domain/changes.mjs'
import {schemaIssues} from '../../dist/domain/schema.mjs'
import {validate} from '../../dist/domain/validate.mjs'
import {SCHEMA_VERSION, RECORD_COLLECTIONS, table} from './schema.mjs'

const LIMIT = 200
const FATAL_DOMAIN = ['duplicate-id', 'hierarchy-cycle', 'cross-project']

export function inspectDatabase(file) {
  const report = {ok: false, file, version: null, schemaVersion: SCHEMA_VERSION, counts: {}, issues: [], truncated: 0, notes: [], fatal: null}
  const add = issue => { if (report.issues.length < LIMIT) report.issues.push(issue); else report.truncated++ }
  let db
  try {
    try { db = new DatabaseSync(file, {readOnly: true}) } catch (error) {
      report.fatal = /unable to open|no such file|ENOENT/i.test(error.message) ? 'Banco inexistente ou ilegível: ' + file : 'Não foi possível abrir o banco: ' + error.message
      return report
    }
    let version
    try { version = db.prepare('PRAGMA user_version').get().user_version } catch {
      report.fatal = 'O arquivo não é um banco SQLite íntegro (corrompido ou de outro formato).'
      return report
    }
    report.version = version
    if (!version) { report.fatal = 'Banco sem esquema reconhecido (versão 0).'; return report }
    if (version > SCHEMA_VERSION) { report.fatal = `Banco criado por uma versão mais nova do Hermes (${version} > ${SCHEMA_VERSION}).`; return report }
    if (version < SCHEMA_VERSION) report.notes.push(`Esquema na versão ${version}; há migrações pendentes até a ${SCHEMA_VERSION}. Esta verificação não migra: elas rodam quando o Hermes abre o banco, com cópia prévia.`)

    const integrity = db.prepare('PRAGMA integrity_check').all().map(row => row.integrity_check)
    if (integrity.length !== 1 || integrity[0] !== 'ok') { report.fatal = 'Falha de integridade do SQLite: ' + integrity.slice(0, 3).join('; '); return report }
    for (const row of db.prepare('PRAGMA foreign_key_check').all()) add({code: 'foreign-key', collection: row.table, key: String(row.rowid), message: 'Chave estrangeira sem destino (' + row.table + ' → ' + row.parent + ').'})

    const state = {}
    for (const collection of COLLECTIONS) state[collection] = []
    const rows = (collection) => collection === 'projects'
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
    report.ok = report.issues.length === 0
    if (!report.ok) report.notes.push('Nada foi corrigido. Corrija na origem (restaure uma cópia anterior ou importe de novo) e verifique outra vez.')
    return report
  } finally { try { db?.close() } catch {} }
}

export function formatReport(report) {
  const lines = [`Banco: ${report.file}`, `Esquema: ${report.version ?? '?'} (atual ${report.schemaVersion})`]
  if (report.fatal) lines.push('FALHA: ' + report.fatal)
  else lines.push('Registros: ' + Object.entries(report.counts).filter(([, n]) => n).map(([c, n]) => c + ' ' + n).join(', '))
  for (const issue of report.issues) lines.push(`- [${issue.code}] ${issue.collection}/${issue.key}${issue.path ? ' ' + issue.path : ''}: ${issue.message}`)
  if (report.truncated) lines.push(`… mais ${report.truncated} achado(s) omitido(s).`)
  for (const note of report.notes) lines.push('Nota: ' + note)
  lines.push(report.ok ? 'Resultado: sem achados.' : 'Resultado: com achados (somente leitura; nada foi alterado).')
  return lines.join('\n')
}
