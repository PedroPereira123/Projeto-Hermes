import assert from 'node:assert/strict'
import test from 'node:test'
import {authorizeChange} from '../../../server/auth/permissions.mjs'
import {createRemoteStore} from '../../../dist/features/hermes/store.mjs'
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

test('Risco 1: carimbo adiado durante edição pendente permanece local até leitura explícita', async () => {
  let local
  let loads = 0
  let sends = 0
  const server = {docs: [{id: 'd', p: 'p', summary: 'Inicial'}], events: []}
  const store = createRemoteStore({
    getState: () => local,
    setState: value => { local = value },
    async request(route, options) {
      if (route === 'state') {
        loads++
        return {status: 200, json: {state: structuredClone(server), versions: {}, epoch: 'e', revision: sends}}
      }
      assert.equal(route, 'changes')
      const [op] = options.body.ops
      sends++
      if (sends === 1) {
        server.events.push({...op.record, by: 'Conta autenticada'})
        local.docs[0].summary = 'Edição durante envio'
        return {status: 200, json: {status: 'applied', revision: 1, reload: true}}
      }
      assert.equal(op.collection, 'docs')
      server.docs[0].summary = op.fields.summary.after
      return {status: 200, json: {status: 'applied', revision: 2}}
    }
  })
  await store.load()
  local.events.push({id: 'e', p: 'p', by: 'Rótulo provisório'})
  await store.save()
  assert.equal(loads, 1)
  assert.equal(local.events[0].by, 'Rótulo provisório')
  assert.equal(server.docs[0].summary, 'Edição durante envio')
  await store.load()
  assert.equal(local.events[0].by, 'Conta autenticada')
})

test('Risco 4: reclassificação mantém proveniência da evidência', () => {
  const current = {id: 'e', p: 'p', origin: 'GitHub Actions', verification: 'imported', title: 'CI'}
  const op = {type: 'update', collection: 'evidence', project: 'p', key: current.id}
  const saved = authorizer('collaborator')(op, current, {...current, verification: 'declared'})
  assert.deepEqual([saved.verification, saved.origin, saved.title], ['declared', 'GitHub Actions', 'CI'])
})

test('Risco 5: exclusão interna direta de projeto exige o fluxo de substituição', async t => {
  const {repo} = await temporaryRepository(t)
  const [project] = repo.projectIds()
  const result = repo.applyChanges({
    opId: 'auditoria-exclusao', epoch: repo.epoch(), authority: SERVER_AUTHORITY,
    ops: [{type: 'delete', collection: 'projects', project, key: project, base: 1}]
  })
  assert.equal(result.status, 'invalid')
  assert.match(result.message, /substituição explícita/)
  assert.ok(repo.projectIds().includes(project))
})
