import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'
import {authorizeChange} from '../../../server/auth/permissions.mjs'
import {schemaIssues} from '../../../dist/domain/schema.mjs'
import {readImport} from '../../../server/persistence/migration.mjs'
import {openRepository, restoreDatabase, SERVER_AUTHORITY} from '../../../server/persistence/repository.mjs'
import {temporaryRepository} from '../../../tests/helpers/v04.mjs'

test('A-02: alteração estruturalmente inválida desfaz todo o lote interno', async t => {
  const {repo} = await temporaryRepository(t)
  const project = repo.projectIds()[0]
  const doc = repo.loadState().state.docs.find(item => item.p === project)
  const before = repo.record('docs', project, doc.id)
  const revision = repo.revision()
  const create = {type: 'create', collection: 'docs', project, key: 'doc-reaudit',
    record: {id: 'doc-reaudit', p: project, title: 'Documento sintético'}}
  const malformed = {type: 'update', collection: 'docs', project, key: doc.id, base: before.version,
    fields: {ref: {before: doc.ref, after: ['Referência em formato incorreto']}}}
  const outcome = repo.applyChanges({opId: 'reaudit-batch', epoch: repo.epoch(),
    authority: SERVER_AUTHORITY, ops: [create, malformed]})
  assert.equal(outcome.status, 'invalid')
  assert.match(outcome.message, /docs\.ref/)
  assert.equal(repo.revision(), revision)
  assert.equal(repo.record('docs', project, create.key), null)
  assert.deepEqual(repo.record('docs', project, doc.id), before)
})

test('A-02: SQLite restaurado preserva metadado legado; JSON aplica a validação integral', async t => {
  const {repo, file, directory} = await temporaryRepository(t)
  const project = repo.projectIds()[0]
  const record = repo.record('projects', project, project).record
  repo.run('UPDATE projects SET body = ? WHERE id = ?', JSON.stringify({...record, marcadorLegado: 'exportado'}), project)
  repo.close()

  const restoredFile = path.join(directory, 'restaurado.db')
  restoreDatabase(file, restoredFile)
  const restored = openRepository(restoredFile)
  t.after(() => restored.close())
  const loaded = restored.record('projects', project, project)
  assert.equal(loaded.record.marcadorLegado, 'exportado')
  assert.throws(() => readImport(JSON.stringify({format: 'atlas-backup', state: restored.loadState().state})),
    /marcadorLegado/)
  const saved = restored.applyChanges({opId: 'reaudit-legacy', epoch: restored.epoch(), authority: SERVER_AUTHORITY,
    ops: [{type: 'update', collection: 'projects', project, key: project, base: loaded.version,
      fields: {description: {before: loaded.record.description, after: 'Descrição atualizada'}}}]})
  assert.equal(saved.status, 'applied')
  const after = restored.record('projects', project, project)
  assert.equal(after.record.description, 'Descrição atualizada')
  assert.equal(after.record.marcadorLegado, 'exportado')
})

test('A-03: campo delegado ao GitHub fica protegido quando a origem o inclui explicitamente', () => {
  const permit = authorizeChange({userId: 'c'}, () => 'collaborator')
  const op = {type: 'update', collection: 'nodes', project: 'p', key: 'n'}
  const base = {id: 'n', p: 'p', priority: 'Normal'}
  const local = {...base, external: {connectionId: 'demo', ownedFields: ['title']}}
  const external = {...base, external: {connectionId: 'demo', ownedFields: ['title', 'priority']}}
  assert.equal(permit(op, local, {...local, priority: 'Alta'}).priority, 'Alta')
  assert.throws(() => permit(op, external, {...external, priority: 'Alta'}), {status: 403})
})

test('A-03: recusa no campo remoto torna atômico o lote com alteração local legítima', async t => {
  const {repo} = await temporaryRepository(t)
  const project = repo.projectIds()[0]
  const node = repo.loadState().state.nodes.find(item => item.p === project)
  const permit = authorizeChange({userId: 'c'}, () => 'collaborator')
  const current = repo.record('nodes', project, node.id)
  const marked = repo.applyChanges({opId: 'reaudit-demo-source', epoch: repo.epoch(), authority: SERVER_AUTHORITY,
    ops: [{type: 'update', collection: 'nodes', project, key: node.id, base: current.version,
      fields: {external: {before: node.external, after: {connectionId: 'demo', ownedFields: ['priority']}}}}]})
  assert.equal(marked.status, 'applied')
  const before = repo.revision()
  assert.throws(() => repo.applyChanges({opId: 'reaudit-mixed', epoch: repo.epoch(), authorize: permit,
    ops: [
      {type: 'create', collection: 'docs', project, key: 'doc-reaudit',
        record: {id: 'doc-reaudit', p: project, title: 'Documento sintético'}},
      {type: 'update', collection: 'nodes', project, key: node.id, base: current.version + 1,
        fields: {priority: {before: node.priority, after: 'Alta'}}}
    ]}), {status: 403})
  assert.equal(repo.revision(), before)
  assert.equal(repo.record('docs', project, 'doc-reaudit'), null)
})

test('A-03: o selo de snapshot se aplica também a dados aninhados que passam pelo esquema', () => {
  const op = {type: 'update', collection: 'snapshots', project: 'p', key: 's'}
  const node = {id: 'n', p: 'p', parent: 'p', title: 'Original',
    blocked: {reason: 'Revisão', source: 'local'}, criteria: [{id: 'c', text: 'Validado', met: true}]}
  const current = {id: 's', p: 'p', nodes: [node]}
  const next = {...current, nodes: [{...node, title: 'Revisado'}]}
  assert.deepEqual(schemaIssues('snapshots', current), [])
  assert.deepEqual(schemaIssues('snapshots', next), [])
  for (const role of ['collaborator', 'agent', 'observer']) {
    const check = authorizeChange({userId: 'auditoria'}, () => role)
    assert.throws(() => check(op, current, next), {status: 403}, role)
  }
  const approve = authorizeChange({userId: 'auditoria'}, () => 'admin')
  assert.deepEqual(approve(op, current, next), next)
})
