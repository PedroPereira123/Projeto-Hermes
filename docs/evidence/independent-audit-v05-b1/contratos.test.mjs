import assert from 'node:assert/strict'
import test from 'node:test'
import {authorizeChange} from '../../../server/auth/permissions.mjs'
import {SERVER_AUTHORITY} from '../../../server/persistence/repository.mjs'
import {client, temporaryRepository} from '../../../tests/helpers/v04.mjs'

const authorizer = (role, project = 'p') => authorizeChange(
  {userId: 'auditoria-local', name: 'Conta de auditoria'},
  id => id === project ? role : null
)

test('A-02: a escrita interna rejeita vínculo incoerente e mantém a revisão', async t => {
  const {repo} = await temporaryRepository(t)
  const [project, other] = repo.projectIds()
  const before = repo.revision()
  const result = repo.applyChanges({
    opId: 'auditoria-interna-invalida', epoch: repo.epoch(), authority: SERVER_AUTHORITY,
    ops: [{type: 'create', collection: 'docs', project, key: 'auditoria-doc',
      record: {id: 'auditoria-doc', p: other, title: 'Documento de auditoria'}}]
  })
  assert.equal(result.status, 'invalid')
  assert.match(result.message, /pertencer ao projeto/)
  assert.equal(repo.revision(), before)
  assert.equal(repo.record('docs', project, 'auditoria-doc'), null)
})

test('A-03: o papel não se transfere entre projetos', () => {
  const permit = authorizer('collaborator')
  const current = {id: 'd', p: 'outro', title: 'Documento'}
  const op = {type: 'update', project: 'outro', collection: 'docs', key: 'd'}
  assert.throws(() => permit(op, current, {...current, title: 'Revisado'}), {status: 404})
})

test('A-03: propriedade autenticada, sessão interrompida e selo de encerramento', () => {
  const permit = authorizer('agent')
  const op = {type: 'update', collection: 'agentRuns', project: 'p', key: 'r'}
  const own = {id: 'r', p: 'p', state: 'interrupted', ownerAccount: 'auditoria-local'}
  assert.equal(permit(op, own, {...own, objective: 'Objetivo revisto'}).ownerAccount, own.ownerAccount)
  for (const current of [{...own, ownerAccount: 'outra-conta'}, {...own, ownerAccount: undefined}, {...own, state: 'finished'}]) {
    assert.throws(() => permit(op, current, {...current, objective: 'Objetivo revisto'}), {status: 403})
  }
  assert.throws(() => permit(op, own, {...own, state: 'estado inválido'}), {status: 403})
})

test('A-03: observador não altera cada campo de documento testado', () => {
  const current = {id: 'd', p: 'p', title: 'Documento', summary: 'Resumo', version: '1'}
  const op = {type: 'update', project: 'p', collection: 'docs', key: 'd'}
  for (const field of ['title', 'summary', 'version']) {
    const next = {...current, [field]: 'Revisado'}
    assert.throws(() => authorizer('observer')(op, current, next), {status: 403}, field)
    assert.equal(authorizer('collaborator')(op, current, next)[field], 'Revisado')
  }
})

test('A-03: gravação com autoria e recarga preservam edição independente', async t => {
  const {repo} = await temporaryRepository(t)
  const project = repo.projectIds().find(id => repo.loadState().state.docs.some(doc => doc.p === id))
  const one = client(repo, {userId: 'auditoria-local'})
  const two = client(repo, {userId: 'auditoria-local'})
  const options = {authorize: authorizer('collaborator', project)}
  assert.equal(one.send(state => state.events.push({
    id: 'auditoria-evento', p: project, title: 'Registro de auditoria', nature: 'operation'
  }), options).reload, true)
  const target = two.state.docs.find(doc => doc.p === project)
  assert.equal(two.send(state => { state.docs.find(doc => doc.id === target.id).summary = 'Resumo auditado' }, options).status, 'applied')
  const final = two.reload().state
  const event = final.events.find(item => item.id === 'auditoria-evento')
  assert.deepEqual([event.by, event.account], ['Conta de auditoria', 'auditoria-local'])
  assert.equal(final.docs.find(doc => doc.id === target.id).summary, 'Resumo auditado')
})
