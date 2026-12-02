// Repositório do estado operacional. É o único módulo que conhece o SQL das coleções.
import {DatabaseSync} from 'node:sqlite'
import {mkdirSync, copyFileSync, existsSync, readFileSync, renameSync, rmSync, statSync} from 'node:fs'
import path from 'node:path'
import {randomUUID, randomBytes, createHash} from 'node:crypto'
import {examineDatabase} from './inspect.mjs'
import {COLLECTIONS, APPEND_ONLY, PREPENDED, keyOf, recordId, flatten, mergeRecord, same} from '../../dist/domain/changes.mjs'
import {validate} from '../../dist/domain/validate.mjs'
import {schemaIssues} from '../../dist/domain/schema.mjs'
import {assertRecord, VERSION} from '../../dist/domain/store.mjs'
import {STORAGE, closeDatabase} from './closing.mjs'
import {MIGRATIONS, SCHEMA_VERSION, RECORD_COLLECTIONS, REFERENCES, table} from './schema.mjs'

export {SCHEMA_VERSION}

const MAX_OPS = 20000
const iso = time => new Date(time).toISOString()
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomBytes(3).toString('hex')
const newEpoch = () => Date.now().toString(36) + '-' + randomBytes(6).toString('hex')
class Rejected extends Error {}

// Autoridade interna do servidor (sincronização, importação, restauração). Um símbolo só alcançável por
// código que importa este módulo: nenhum corpo de requisição, rota ou texto o reproduz (E3, DA-03).
export const SERVER_AUTHORITY = Symbol('hermes-server-authority')

function verifyFile(file) {
  const db = new DatabaseSync(file, {readOnly: true})
  try {
    if (db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok') throw Error('Cópia com falha de integridade')
    const version = db.prepare('PRAGMA user_version').get().user_version
    if (!version || version > SCHEMA_VERSION) throw Error('Cópia sem esquema reconhecido ou de uma versão mais nova')
  } finally { db.close() }
}

// Uso com o servidor parado (DA-V05-B1-02). Aceita só cópia autocontida (sem WAL/journal com conteúdo) e só substitui um
// destino também autocontido: se o destino depende de `-wal`/`-journal` com conteúdo, a restauração é RECUSADA (nada é
// removido nem reescrito). A ausência de auxiliares NÃO prova que o servidor está parado: a precondição é do operador.
// A cópia que foi INSPECIONADA é a instalada (SHA-256 conferido); o arquivo é preparado ao lado do destino e renomeado.
// Qualquer falha antes ou durante a renomeação deixa o destino como estava (e remove o que foi criado aqui).
export function restoreDatabase(backupFile, databaseFile, options = {}) {
  const {report, snapshot} = examineDatabase(backupFile, options)
  if (!snapshot) throw Object.assign(Error('Cópia não utilizável (' + report.kind + '): ' + report.fatal), {report})
  let staged = null, previous = null, installed = false
  try {
    const digest = file => createHash('sha256').update(readFileSync(file)).digest('hex')
    for (const suffix of ['-wal', '-journal']) {
      let size = 0
      try { size = statSync(databaseFile + suffix).size } catch (error) { if (error.code !== 'ENOENT') size = -1 }
      if (size !== 0) throw Object.assign(Error(`O banco de destino depende de ${path.basename(databaseFile) + suffix}${size > 0 ? ` (${size} bytes)` : ''}: restauração recusada, nada foi alterado. Pare o servidor e feche o banco antes de restaurar.`), {destinationDependent: true})
    }
    if (digest(snapshot.copy) !== snapshot.sha256) throw Error('A cópia inspecionada mudou antes da instalação; restauração recusada.')
    mkdirSync(path.dirname(databaseFile), {recursive: true})
    staged = databaseFile + '.restaurando-' + randomBytes(4).toString('hex')
    copyFileSync(snapshot.copy, staged)
    if (digest(staged) !== snapshot.sha256) throw Error('O arquivo preparado difere da cópia validada; restauração recusada.')
    if (existsSync(databaseFile)) {
      previous = databaseFile + '.antes-da-restauracao-' + stamp()
      copyFileSync(databaseFile, previous)
    }
    renameSync(staged, databaseFile)
    installed = true
    staged = null
    return {previous, report}
  } finally {
    if (staged) try { rmSync(staged, {force: true}) } catch {}
    if (!installed && previous) try { rmSync(previous, {force: true}) } catch {}
    snapshot.discard()
  }
}

export function openRepository(file, {now = Date.now} = {}) {
  // B2R-01a: o construtor NÃO abre ({open: false} não chama sqlite3_open_v2 em nenhuma versão suportada); falha até aqui =
  // nenhuma tentativa nativa de abertura (not-opened). A abertura é explícita, dentro do bloco abaixo, com o objeto já em
  // mãos: uma abertura que FALHA não prova ausência de handle (no Node 22.13.0 sqlite3_open_v2 deixa o handle atribuído e o
  // node:sqlite não o libera). Por isso o estado parte de `open` e só é rebaixado pela confirmação de fechamento.
  let db
  try { mkdirSync(path.dirname(file), {recursive: true}); db = new DatabaseSync(file, {open: false}) } catch (error) { error.storage = STORAGE.NOT_OPENED; throw error }
  let storage = STORAGE.OPEN, closeError = null
  const closeNow = () => {
    if (storage === STORAGE.CLOSED) return storage
    const result = closeDatabase(db)
    storage = result.state
    closeError = result.error || null
    return storage
  }
  const one = (sql, ...args) => db.prepare(sql).get(...args)
  const all = (sql, ...args) => db.prepare(sql).all(...args)
  const run = (sql, ...args) => db.prepare(sql).run(...args)
  const at = () => iso(now())

  function transaction(work) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = work()
      db.exec('COMMIT')
      return result
    } catch (error) {
      try { db.exec('ROLLBACK') } catch {}
      throw error
    }
  }

  function backup(label = 'manual') {
    const folder = path.join(path.dirname(file), 'backups')
    mkdirSync(folder, {recursive: true})
    const target = path.join(folder, path.basename(file, '.db') + '-' + label.replace(/[^\w-]/g, '') + '-' + stamp() + '.db')
    run('VACUUM INTO ?', target)
    verifyFile(target)
    return target
  }

  try {
    db.open()
    db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; PRAGMA synchronous = FULL')
    const current = one('PRAGMA user_version').user_version
    if (current > SCHEMA_VERSION) throw Error('Banco criado por uma versão mais nova do Hermes.')
    if (current && current < SCHEMA_VERSION) backup('antes-da-migracao-' + current)
    for (let version = current; version < SCHEMA_VERSION; version++) transaction(() => {
      db.exec(MIGRATIONS[version])
      db.exec('PRAGMA user_version = ' + (version + 1))
    })
    run('INSERT OR IGNORE INTO workspace (id, epoch, revision, next_pos) VALUES (1, ?, 0, 1)', newEpoch())
  } catch (error) {
    // B2R-01a: o erro original é preservado; o resultado do fechamento viaja anotado nele até quem detém a trava.
    error.storage = closeNow()
    if (closeError) error.closeError = closeError
    throw error
  }

  const workspace = () => one('SELECT epoch, revision, next_pos AS nextPos FROM workspace WHERE id = 1')
  const bumpRevision = () => one('UPDATE workspace SET revision = revision + 1 WHERE id = 1 RETURNING revision').revision
  const nextPos = () => one('UPDATE workspace SET next_pos = next_pos + 1 WHERE id = 1 RETURNING next_pos AS pos').pos

  const readRow = (collection, project, key) => collection === 'projects'
    ? one('SELECT version, body FROM projects WHERE id = ?', key)
    : one('SELECT version, body FROM ' + table(collection) + ' WHERE project_id = ? AND key = ?', project, key)

  function write(collection, project, key, record, version, userId, exists) {
    const body = JSON.stringify(record)
    if (collection === 'projects') {
      if (exists) run('UPDATE projects SET version = ?, body = ?, updated_at = ?, updated_by = ? WHERE id = ?', version, body, at(), userId, key)
      else run('INSERT INTO projects (id, version, pos, body, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?)', key, version, nextPos(), body, at(), userId)
      return
    }
    const refs = Object.entries(REFERENCES[collection] || {}).map(([column, [, pick]]) => [column, pick({...record, p: project})])
    if (exists) run('UPDATE ' + table(collection) + ' SET version = ?, body = ?, updated_at = ?, updated_by = ?' + refs.map(([c]) => ', ' + c + ' = ?').join('') + ' WHERE project_id = ? AND key = ?',
      version, body, at(), userId, ...refs.map(([, v]) => v), project, key)
    else run('INSERT INTO ' + table(collection) + ' (project_id, key, version, pos, body, updated_at, updated_by' + refs.map(([c]) => ', ' + c).join('') + ') VALUES (?, ?, ?, ?, ?, ?, ?' + ', ?'.repeat(refs.length) + ')',
      project, key, version, nextPos(), body, at(), userId, ...refs.map(([, v]) => v))
  }
  const remove = (collection, project, key) => run('DELETE FROM ' + table(collection) + ' WHERE project_id = ? AND key = ?', project, key)
  const log = entry => run('INSERT INTO changes (at, user_id, origin, op_id, project_id, collection, key, prev_version, new_version, kind, fields) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    at(), entry.userId, entry.origin, entry.opId, entry.project, entry.collection, entry.key, entry.prev, entry.next, entry.kind, JSON.stringify(entry.fields))
  // A versão continua crescendo mesmo que o registro seja excluído e criado de novo.
  const lastVersion = (collection, project, key) => one('SELECT max(new_version) AS v FROM changes WHERE project_id = ? AND collection = ? AND key = ?', project, collection, key).v || 0

  function loadState(projectIds) {
    const {epoch, revision} = workspace()
    const visible = projectIds ? new Set(projectIds) : null
    const state = {version: VERSION, epoch}, versions = {}
    state.projects = []
    for (const row of all('SELECT id, version, body FROM projects ORDER BY pos')) {
      if (visible && !visible.has(row.id)) continue
      state.projects.push(JSON.parse(row.body))
      versions[recordId('projects', row.id, row.id)] = row.version
    }
    for (const collection of RECORD_COLLECTIONS) {
      state[collection] = []
      for (const row of all('SELECT project_id, key, version, body FROM ' + table(collection) + ' ORDER BY pos' + (PREPENDED.includes(collection) ? ' DESC' : ''))) {
        if (visible && !visible.has(row.project_id)) continue
        state[collection].push(JSON.parse(row.body))
        versions[recordId(collection, row.project_id, row.key)] = row.version
      }
    }
    return {state, versions, epoch, revision}
  }

  const issueKey = issue => issue.code + '|' + issue.id + '|' + issue.message
  function integrity(projects) {
    const {state} = loadState(projects)
    return validate(state, state.projects.map(p => p.id))
  }

  function checkShape(op) {
    const bad = message => { throw new Rejected(message) }
    if (!op || !['create', 'update', 'delete'].includes(op.type) || !COLLECTIONS.includes(op.collection) || typeof op.project !== 'string' || !op.project || typeof op.key !== 'string' || !op.key) bad('Alteração malformada.')
    if (op.type === 'create' && (!op.record || typeof op.record !== 'object' || Array.isArray(op.record))) bad('Registro ausente.')
    if (op.type === 'update' && (!op.fields || typeof op.fields !== 'object' || !Number.isInteger(op.base))) bad('Campos ou versão ausentes.')
    if (op.type === 'delete' && !Number.isInteger(op.base)) bad('Versão ausente.')
    if (op.type !== 'create' && APPEND_ONLY.includes(op.collection)) bad('O histórico só aceita acréscimos.')
    if (op.type === 'delete' && op.collection === 'projects') bad('Projetos só saem por substituição explícita do estado.')
    if (op.collection === 'projects' && op.key !== op.project) bad('Projeto divergente.')
    const names = Object.keys((op.type === 'create' ? op.record : op.fields) || {})
    if (names.some(name => ['__proto__', 'constructor', 'prototype'].includes(name))) bad('Nome de campo não permitido.')
  }
  // "fields" restringe a conferência estrutural aos campos que a operação toca (um registro antigo e já gravado
  // não impede uma alteração em outro campo); na criação confere o registro inteiro.
  function checkRecord(op, record, fields) {
    try { assertRecord(record) } catch (error) { throw new Rejected(error.message) }
    const [issue] = schemaIssues(op.collection, fields ? Object.fromEntries(fields.filter(f => f in record).map(f => [f, record[f]])) : record)
    if (issue) throw new Rejected('Registro inválido: ' + issue.message)
    const base = keyOf(op.collection, record)
    if (op.key !== base && !(op.key.startsWith(base + '#') && /^\d+$/.test(op.key.slice(base.length + 1)))) throw new Rejected('O identificador de um registro não muda.')
    const owner = op.collection === 'projects' ? record.id : record.p
    // Só dependências antigas não guardam o projeto; o destino delas é conferido pela chave estrangeira.
    if (owner === undefined ? op.collection !== 'dependencies' : owner !== op.project) throw new Rejected('O registro precisa pertencer ao projeto informado.')
  }

  function concurrentFields(op, current) {
    const rows = all('SELECT kind, fields FROM changes WHERE project_id = ? AND collection = ? AND key = ? AND new_version > ?', op.project, op.collection, op.key, op.base)
    if (rows.some(row => row.kind !== 'update')) return Object.keys(current)
    return [...new Set(rows.flatMap(row => JSON.parse(row.fields)))]
  }

  // authorize(op, registroAtual, registroResultante) lança para negar e devolve o registro a gravar (com a autoria
  // definida pelo servidor). Roda dentro da transação. Sem verificador, só a autoridade interna do servidor grava.
  function applyChanges({opId, epoch, ops, userId = null, origin = 'ui', authorize, authority, after}) {
    if (typeof authorize !== 'function' && authority !== SERVER_AUTHORITY) throw Error('Alteração sem autorização: informe o verificador ou a autoridade do servidor.')
    if (typeof opId !== 'string' || !opId || opId.length > 200 || !Array.isArray(ops) || ops.length > MAX_OPS) return {status: 'invalid', message: 'Envio malformado.'}
    let conflicts = [], stamped = false
    // O registro gravado é o que o verificador devolve; diferente do enviado = o servidor carimbou a autoria.
    const decide = (op, current, record) => {
      const decided = authorize?.(op, current, record)
      if (!decided || !record) return record
      if (!same(decided, record)) stamped = true
      return decided
    }
    try {
      return transaction(() => {
        const seen = one('SELECT revision, user_id FROM operations WHERE op_id = ?', opId)
        if (seen) {
          if (seen.user_id !== userId) throw new Rejected('Identificador de envio já usado.')
          return {status: 'duplicate', revision: seen.revision, versions: {}}
        }
        const here = workspace()
        if (epoch !== here.epoch) return {status: 'stale', epoch: here.epoch, revision: here.revision}
        for (const op of ops) checkShape(op)
        const touched = [...new Set(ops.map(op => op.project))]
        const known = new Set(integrity(touched).map(issueKey))
        const versions = {}
        for (const op of ops) {
          const row = readRow(op.collection, op.project, op.key)
          const current = row ? JSON.parse(row.body) : null
          const id = recordId(op.collection, op.project, op.key)
          const entry = {userId, origin, opId, project: op.project, collection: op.collection, key: op.key}
          if (op.type === 'create') {
            checkRecord(op, op.record)
            const record = decide(op, current, op.record)
            if (current) {
              if (same(current, record)) continue
              conflicts.push({op, reason: 'já existe', fields: Object.keys(op.record).filter(f => !same(current[f], op.record[f])), details: name => ({base: undefined, theirs: current[name], mine: op.record[name]})})
              continue
            }
            const version = lastVersion(op.collection, op.project, op.key) + 1
            write(op.collection, op.project, op.key, record, version, userId, false)
            log({...entry, prev: 0, next: version, kind: 'create', fields: Object.keys(record)})
            versions[id] = version
          } else if (op.type === 'update') {
            if (!current) {
              // R-12: o registro foi excluído em paralelo. Quem tem papel no projeto recebe conflito, mas só se a edição
              // enviada seria permitida a esse papel sobre o registro como ele o viu (antes -> depois): o conflito não
              // grava nem guarda o que o papel não poderia escrever. Sem papel, o verificador responde 404 como se o
              // projeto não existisse. Só a autorização é consultada; nada daqui é gravado como alteração.
              const seen = {}, wanted = {}
              for (const [name, change] of Object.entries(op.fields)) {
                if (!change || typeof change !== 'object') continue
                if ('before' in change) seen[name] = change.before
                if ('after' in change) wanted[name] = change.after
              }
              authorize?.(op, seen, wanted)
              conflicts.push({op, reason: 'excluído', fields: Object.keys(op.fields), details: name => ({base: op.fields[name].before, theirs: undefined, mine: op.fields[name].after})})
              continue
            }
            const merged = mergeRecord(op.collection, current, op.fields, row.version === op.base ? [] : concurrentFields(op, current))
            checkRecord(op, merged.record, Object.keys(op.fields))
            const record = decide(op, current, merged.record)
            if (record !== merged.record) {
              merged.record = record
              merged.changed = [...new Set([...Object.keys(current), ...Object.keys(record)])].filter(f => !same(current[f], record[f]))
            }
            if (merged.conflicts.length) {
              conflicts.push({op, reason: 'campo alterado em paralelo', fields: merged.conflicts, details: name => ({base: op.fields[name].before, theirs: current[name], mine: op.fields[name].after})})
              continue
            }
            if (!merged.changed.length) { versions[id] = row.version; continue }
            const version = row.version + 1
            write(op.collection, op.project, op.key, merged.record, version, userId, true)
            log({...entry, prev: row.version, next: version, kind: 'update', fields: merged.changed})
            versions[id] = version
          } else {
            decide(op, current, null)
            if (!current) continue
            if (row.version !== op.base) {
              conflicts.push({op, reason: 'alterado antes da exclusão', fields: ['*'], details: () => ({base: op.record, theirs: current, mine: undefined})})
              continue
            }
            remove(op.collection, op.project, op.key)
            log({...entry, prev: row.version, next: row.version + 1, kind: 'delete', fields: ['*']})
            versions[id] = null
          }
        }
        if (conflicts.length) throw new Rejected('conflict')
        const created = integrity(touched).filter(issue => !known.has(issueKey(issue)))
        if (created.length) throw new Rejected(created[0].message)
        const revision = bumpRevision()
        run('INSERT INTO operations (op_id, user_id, at, revision) VALUES (?, ?, ?, ?)', opId, userId, at(), revision)
        after?.()
        return {status: 'applied', revision, versions, ...(stamped ? {reload: true} : {})}
      })
    } catch (error) {
      if (conflicts.length && error instanceof Rejected) return recordConflicts({opId, epoch, ops, userId, origin}, conflicts)
      if (error instanceof Rejected) return {status: 'invalid', message: error.message}
      if (/FOREIGN KEY|CHECK constraint|UNIQUE constraint/i.test(error.message)) return {status: 'invalid', message: 'A alteração quebraria a integridade das relações entre registros.'}
      throw error
    }
  }

  // Fora da transação desfeita: o conflito fica registrado com o envio completo, para resolução integral.
  function recordConflicts(request, conflicts) {
    const result = conflicts.map(({op, reason, fields, details}) => ({id: 'conf-' + randomUUID(), collection: op.collection, project: op.project, key: op.key, reason, fields,
      details: {reason, fields: Object.fromEntries(fields.map(name => [name, details(name)]))}}))
    transaction(() => {
      for (const c of result) run('INSERT INTO conflicts (id, op_id, project_id, user_id, at, origin, collection, key, details, request, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        c.id, request.opId, c.project, request.userId, at(), request.origin, c.collection, c.key, JSON.stringify(c.details), JSON.stringify(request), 'open')
    })
    return {status: 'conflict', conflicts: result.map(({details, ...c}) => c), revision: workspace().revision}
  }

  const conflictRow = row => ({id: row.id, opId: row.op_id, project: row.project_id, userId: row.user_id, at: row.at, collection: row.collection, key: row.key, details: JSON.parse(row.details), status: row.status})
  const listConflicts = ({projects} = {}) => all('SELECT * FROM conflicts WHERE status = ? ORDER BY at, id', 'open').filter(row => !projects || projects.includes(row.project_id)).map(conflictRow)
  function conflictRequest(id) {
    const row = one('SELECT * FROM conflicts WHERE id = ?', id)
    return row ? {...conflictRow(row), request: JSON.parse(row.request)} : null
  }

  // "discard" mantém o que está no servidor; "reapply" refaz o envio inteiro sobre as versões atuais.
  function resolveConflict(id, choice, {userId = null, authorize, authority} = {}) {
    const found = conflictRequest(id)
    if (!found || found.status !== 'open') throw Object.assign(Error('Conflito inexistente ou já resolvido.'), {status: 404})
    if (!['discard', 'reapply'].includes(choice)) throw Object.assign(Error('Resolução inválida.'), {status: 400})
    const close = status => run('UPDATE conflicts SET status = ?, resolved_at = ?, resolved_by = ? WHERE op_id = ? AND status = ?', status, at(), userId, found.opId, 'open')
    if (choice === 'discard') { transaction(() => close('discarded')); return {status: 'discarded'} }
    const {epoch} = workspace()
    if (found.request.epoch !== epoch) return {status: 'stale', epoch}
    const ops = []
    for (const op of found.request.ops) {
      const row = readRow(op.collection, op.project, op.key)
      if (op.type === 'create') ops.push(op)
      else if (op.type === 'delete') ops.push({...op, base: row?.version ?? op.base})
      else if (!row) return {status: 'invalid', message: 'O registro foi excluído; não há sobre o que reaplicar.'}
      else {
        const current = JSON.parse(row.body)
        ops.push({...op, base: row.version, fields: Object.fromEntries(Object.entries(op.fields).map(([name, change]) => [name, {before: current[name], after: change.after}]))})
      }
    }
    return applyChanges({opId: 'resolve-' + randomUUID(), epoch, ops, userId, origin: 'conflict-resolution', authorize, authority, after: () => close('reapplied')})
  }

  // Última barreira de toda gravação em bloco (restauração, importação, semente): o esquema declarado vale
  // mesmo para quem chega com a autoridade do servidor. Lança dentro da transação, que desfaz tudo (A-02).
  function insertRecords(items, {userId, origin, opId}) {
    for (const {collection, record} of items) {
      const [issue] = schemaIssues(collection, record)
      if (issue) throw Object.assign(Error('Registro inválido em ' + collection + ': ' + issue.message), {status: 422, code: 'invalid_state'})
    }
    for (const {collection, project, key, record} of items) {
      const version = lastVersion(collection, project, key) + 1
      write(collection, project, key, record, version, userId, false)
      log({userId, origin, opId, project, collection, key, prev: 0, next: version, kind: 'create', fields: Object.keys(record)})
    }
  }
  const ordered = state => {
    const items = [...flatten(state).values()]
    return [...items.filter(i => !PREPENDED.includes(i.collection)), ...items.filter(i => PREPENDED.includes(i.collection)).reverse()]
  }
  // B2 (C4): perfil e supervisor da associação de agente acompanham o papel.
  const restoreMemberships = list => {
    for (const m of list) if (one('SELECT 1 AS x FROM projects WHERE id = ?', m.project_id)) run('INSERT OR IGNORE INTO memberships (project_id, user_id, role, profile, supervisor_id) VALUES (?, ?, ?, ?, ?)', m.project_id, m.user_id, m.role, m.profile ?? null, m.supervisor_id ?? null)
  }
  // As associações saem junto com o projeto.
  function deleteProject(id) {
    run('DELETE FROM memberships WHERE project_id = ?', id)
    for (const collection of RECORD_COLLECTIONS) run('DELETE FROM ' + table(collection) + ' WHERE project_id = ?', id)
    run('DELETE FROM projects WHERE id = ?', id)
  }

  // Substitui o estado inteiro (restauração). Muda a identidade, guarda uma cópia antes e
  // mantém as associações dos projetos que continuam existindo.
  function replaceState(state, {userId = null, origin = 'restore', backupFirst = true} = {}) {
    const copy = backupFirst && one('SELECT count(*) AS n FROM projects').n ? backup('antes-de-substituir') : null
    transaction(() => {
      const opId = 'replace-' + randomUUID()
      const memberships = all('SELECT project_id, user_id, role, profile, supervisor_id FROM memberships')
      for (const {id} of all('SELECT id FROM projects')) deleteProject(id)
      insertRecords(ordered(state), {userId, origin, opId})
      restoreMemberships(memberships)
      run('UPDATE workspace SET epoch = ?, revision = revision + 1 WHERE id = 1', newEpoch())
      run('UPDATE conflicts SET status = ?, resolved_at = ? WHERE status = ?', 'discarded', at(), 'open')
      run('DELETE FROM sync_state')
    })
    return {backup: copy, ...workspace()}
  }

  // Acrescenta projetos inteiros; os informados em "replace" são trocados, na mesma transação.
  function importProjects(state, {replace = [], userId = null, origin = 'migration', record} = {}) {
    const copy = replace.length ? backup('antes-de-importar') : null
    transaction(() => {
      const opId = 'import-' + randomUUID()
      const memberships = all('SELECT project_id, user_id, role, profile, supervisor_id FROM memberships')
      for (const id of replace) deleteProject(id)
      insertRecords(ordered(state), {userId, origin, opId})
      restoreMemberships(memberships.filter(m => replace.includes(m.project_id)))
      // Uma troca de projeto invalida alterações pedidas ao conteúdo anterior.
      if (replace.length) run('UPDATE workspace SET epoch = ? WHERE id = 1', newEpoch())
      bumpRevision()
      record?.(copy)
    })
    return {backup: copy}
  }

  return {
    db, file, one, all, run, transaction, backup, loadState, applyChanges, listConflicts, conflictRequest, resolveConflict, replaceState, importProjects,
    revision: () => workspace().revision, epoch: () => workspace().epoch,
    projectIds: () => all('SELECT id FROM projects ORDER BY pos').map(row => row.id),
    record(collection, project, key) { const row = readRow(collection, project, key); return row ? {version: row.version, record: JSON.parse(row.body)} : null },
    history({project, collection, key, limit = 100}) {
      return all('SELECT seq, at, user_id, origin, prev_version, new_version, kind, fields FROM changes WHERE project_id = ? AND collection = ? AND key = ? ORDER BY seq DESC LIMIT ?', project, collection, key, limit)
        .map(row => ({seq: row.seq, at: row.at, userId: row.user_id, origin: row.origin, prevVersion: row.prev_version, newVersion: row.new_version, kind: row.kind, fields: JSON.parse(row.fields)}))
    },
    imported: hash => { const row = one('SELECT report FROM imports WHERE hash = ?', hash); return row ? JSON.parse(row.report) : null },
    quarantine: () => all('SELECT import_hash, project_id, collection, key, reason, body FROM quarantine ORDER BY id').map(row => ({hash: row.import_hash, project: row.project_id, collection: row.collection, key: row.key, reason: row.reason, record: JSON.parse(row.body)})),
    // Devolve o estado depois da tentativa (closed ou close-failed); não lança, como antes.
    close() { return closeNow() },
    storage: () => storage,
    closeError: () => closeError
  }
}
