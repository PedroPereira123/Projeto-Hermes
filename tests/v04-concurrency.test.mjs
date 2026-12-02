// Fase C: controle otimista por registro, conflitos explícitos e identidade do estado.
import test from 'node:test'
import assert from 'node:assert/strict'
import {temporaryRepository, client, node} from './helpers/v04.mjs'
import {SERVER_AUTHORITY} from '../server/persistence/repository.mjs'
import {diffStates, mergeRecord} from '../dist/domain/changes.mjs'
import {decideApproval} from '../dist/domain/ops.mjs'
import {seed} from '../dist/model.mjs'

test('a diferença leva só os campos alterados e a versão lida', () => {
  const base = seed(), next = structuredClone(base)
  node(next, 'atlas-6').priority = 4
  const ops = diffStates(base, next, {})
  assert.equal(ops.length, 1)
  assert.deepEqual(Object.keys(ops[0].fields), ['priority'])
  assert.equal(ops[0].type, 'update')
})

test('mesclagem: campos independentes convivem e o mesmo campo conflita', () => {
  const current = {id: 'a', priority: 2, weight: 1}
  assert.deepEqual(mergeRecord('nodes', current, {weight: {before: 1, after: 3}}), {record: {id: 'a', priority: 2, weight: 3}, changed: ['weight'], conflicts: []})
  assert.deepEqual(mergeRecord('nodes', current, {priority: {before: 1, after: 4}}).conflicts, ['priority'])
  assert.deepEqual(mergeRecord('nodes', current, {priority: {before: 1, after: 2}}).changed, [])
})

test('alterações independentes de duas sessões são preservadas', async t => {
  const {repo} = await temporaryRepository(t)
  const a = client(repo), b = client(repo)
  assert.equal(a.send(s => { node(s, 'atlas-6').priority = 4 }).status, 'applied')
  assert.equal(b.send(s => { node(s, 'atlas-6').weight = 5 }).status, 'applied')
  const saved = node(repo.loadState().state, 'atlas-6')
  assert.deepEqual([saved.priority, saved.weight], [4, 5])
})

test('o mesmo campo gera conflito explícito e nada do envio é aplicado', async t => {
  const {repo} = await temporaryRepository(t)
  const a = client(repo), b = client(repo)
  a.send(s => { node(s, 'atlas-6').priority = 4 })
  const result = b.send(s => { node(s, 'atlas-6').priority = 2; node(s, 'atlas-7').weight = 9 })
  assert.equal(result.status, 'conflict')
  assert.deepEqual(result.conflicts.map(c => [c.collection, c.key, c.fields]), [['nodes', 'atlas-6', ['priority']]])
  const {state} = repo.loadState()
  assert.equal(node(state, 'atlas-6').priority, 4)
  assert.equal(node(state, 'atlas-7').weight, 1)
  const [open] = repo.listConflicts({projects: ['atlas']})
  assert.equal(open.status, 'open')
  assert.deepEqual(open.details.fields.priority, {base: 3, theirs: 4, mine: 2})
})

test('um conflito pode ser descartado ou reaplicado sobre a versão atual', async t => {
  const {repo} = await temporaryRepository(t)
  const a = client(repo), b = client(repo)
  a.send(s => { node(s, 'atlas-6').priority = 4 })
  b.send(s => { node(s, 'atlas-6').priority = 2 })
  const [conflict] = repo.listConflicts({projects: ['atlas']})
  assert.equal(repo.resolveConflict(conflict.id, 'reapply', {userId: null, authority: SERVER_AUTHORITY}).status, 'applied')
  assert.equal(node(repo.loadState().state, 'atlas-6').priority, 2)
  assert.deepEqual(repo.listConflicts({projects: ['atlas']}), [])
  assert.throws(() => repo.resolveConflict(conflict.id, 'discard', {userId: null, authority: SERVER_AUTHORITY}))
})

test('aceite não se aplica a um trabalho que mudou em paralelo (campos acoplados)', async t => {
  const {repo} = await temporaryRepository(t)
  const human = client(repo), sync = client(repo, {origin: 'ui'})
  sync.send(s => { node(s, 'atlas-6').description = 'Escopo ampliado' })
  const result = human.send(s => { const n = node(s, 'atlas-6'); n.execution = 'executed'; n.progress = 100; n.review = 'approved' })
  assert.equal(result.status, 'conflict')
  assert.equal(node(repo.loadState().state, 'atlas-6').review, 'not_requested')
})

test('duas decisões simultâneas sobre a mesma solicitação: só a primeira vale', async t => {
  const {repo} = await temporaryRepository(t)
  const a = client(repo), b = client(repo)
  assert.equal(a.send(s => decideApproval(s, 'atlas-ap', 'Aprovar', 'primeira')).status, 'applied')
  assert.equal(b.send(s => decideApproval(s, 'atlas-ap', 'Rejeitar', 'segunda')).status, 'conflict')
  const {state} = repo.loadState()
  assert.equal(state.approvals.find(x => x.id === 'atlas-ap').status, 'Aprovada')
  assert.equal(state.events.filter(e => e.entity === 'atlas-ap').length, 1)
})

test('alterar um registro excluído é conflito, sem recriá-lo', async t => {
  const {repo} = await temporaryRepository(t)
  const setup = client(repo)
  setup.send(s => s.links.push({id: 'link-y', p: 'atlas', node: 'atlas-6', url: 'https://exemplo.test/y'}))
  const a = client(repo), b = client(repo)
  a.send(s => { s.links = s.links.filter(l => l.id !== 'link-y') })
  assert.equal(b.send(s => { s.links.find(l => l.id === 'link-y').note = 'tarde' }).status, 'conflict')
  assert.ok(!repo.loadState().state.links.some(l => l.id === 'link-y'))
})

test('excluir um registro alterado em paralelo é conflito', async t => {
  const {repo} = await temporaryRepository(t)
  client(repo).send(s => s.links.push({id: 'link-z', p: 'atlas', node: 'atlas-6', url: 'https://exemplo.test/z'}))
  const a = client(repo), b = client(repo)
  a.send(s => { s.links.find(l => l.id === 'link-z').note = 'mantenha' })
  assert.equal(b.send(s => { s.links = s.links.filter(l => l.id !== 'link-z') }).status, 'conflict')
})

test('resposta pedida a um estado substituído é recusada e não recria nada', async t => {
  const {repo} = await temporaryRepository(t)
  const old = client(repo)
  const smaller = seed()
  for (const key of Object.keys(smaller)) if (Array.isArray(smaller[key])) smaller[key] = smaller[key].filter(x => (x.p || x.id) !== 'orion' && !String(x.to || '').startsWith('orion'))
  repo.replaceState(smaller, {userId: null, origin: 'restore'})
  const result = old.send(s => { node(s, 'orion-2').priority = 1 })
  assert.equal(result.status, 'stale')
  assert.ok(!repo.loadState().state.projects.some(p => p.id === 'orion'))
})

test('muitas sessões simultâneas não perdem alterações independentes', async t => {
  const {repo} = await temporaryRepository(t)
  const ids = repo.loadState().state.nodes.filter(n => n.p === 'atlas').map(n => n.id).slice(0, 12)
  const sessions = ids.map(() => client(repo))
  await Promise.all(sessions.map(async (session, i) => { await null; assert.equal(session.send(s => { node(s, ids[i]).weight = i + 2 }).status, 'applied') }))
  const {state} = repo.loadState()
  assert.deepEqual(ids.map(id => node(state, id).weight), ids.map((_, i) => i + 2))
})
