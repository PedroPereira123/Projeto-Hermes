// Revisão de segurança da v0.4: tentativas de um colaborador de contornar projeto, aceite e histórico.
import test from 'node:test'
import assert from 'node:assert/strict'
import {startHermes} from './helpers/v04-http.mjs'
import {decideApproval, verifyEvidence} from '../dist/domain/ops.mjs'

const find = (list, id) => list.find(x => x.id === id)
async function setup(t) {
  const hermes = await startHermes(t)
  const worker = await hermes.member('caio', {atlas: 'collaborator'}), admin = await hermes.member('ada', {atlas: 'admin'})
  return {...hermes, worker, admin}
}
const raw = async (session, ops) => {
  const loaded = (await session('/api/hermes/state')).json
  return session('/api/hermes/changes', {body: {opId: 'raw-' + Math.random(), epoch: loaded.epoch, ops: ops(loaded)}})
}

test('nenhum registro fica sem projeto ou com o projeto retirado', async t => {
  const {worker, owner} = await setup(t)
  const created = await raw(worker, () => [{type: 'create', collection: 'links', project: 'atlas', key: 'sem-p', record: {id: 'sem-p', node: 'atlas-6'}}])
  assert.equal(created.status, 422)
  // Coleções que a validação do modelo não confere também exigem o projeto.
  assert.equal((await raw(worker, () => [{type: 'create', collection: 'syncRuns', project: 'atlas', key: 'run-sem-p', record: {id: 'run-sem-p', at: '2026-11-30T00:00:00Z'}}])).status, 422)
  const stripped = await raw(worker, loaded => [{type: 'update', collection: 'nodes', project: 'atlas', key: 'atlas-6', base: loaded.versions['nodes\natlas\natlas-6'], fields: {p: {before: 'atlas'}}}])
  assert.equal(stripped.status, 422)
  assert.equal(find((await owner('/api/hermes/state')).json.state.nodes, 'atlas-6').p, 'atlas')
})

test('colaborador não exclui o que registra decisão, aceite ou verificação', async t => {
  const {worker, admin, change} = await setup(t)
  assert.equal((await change(admin, s => verifyEvidence(s, s.evidence[0].id))).status, 200)
  for (const [name, mutate] of [
    ['solicitação', s => { s.approvals = s.approvals.filter(a => a.id !== 'atlas-ap') }],
    ['decisão', s => { s.decisions = s.decisions.filter(d => d.id !== 'atlas-adr-old') }],
    ['evidência verificada', s => { s.evidence.shift() }],
    ['checkpoint', s => { s.snapshots = [] }]
  ]) assert.equal((await change(worker, mutate)).status, 403, name)
})

test('o conteúdo aceito, decidido ou verificado não é trocado por quem não aprova', async t => {
  const {worker, admin, change} = await setup(t)
  assert.equal((await change(admin, s => decideApproval(s, 'atlas-ap', 'Aprovar', 'conferido'))).status, 200)
  assert.equal((await change(admin, s => verifyEvidence(s, s.evidence[0].id))).status, 200)
  for (const [name, mutate] of [
    ['proposta aprovada', s => { find(s.approvals, 'atlas-ap').proposal = 'outra proposta' }],
    ['justificativa da decisão', s => { find(s.decisions, 'atlas-adr0').why = 'outro motivo' }],
    ['referência verificada', s => { s.evidence[0].ref = 'https://exemplo.test/trocada' }]
  ]) assert.equal((await change(worker, mutate)).status, 403, name)
  assert.equal((await change(admin, s => { s.evidence[0].ref = 'https://exemplo.test/corrigida' })).status, 200)
})

test('o histórico de uma solicitação só cresce, para qualquer papel', async t => {
  const {admin, owner, change} = await setup(t)
  assert.equal((await change(admin, s => decideApproval(s, 'atlas-ap', 'Solicitar revisão', 'ajustar'))).status, 200)
  assert.equal((await change(owner, s => { find(s.approvals, 'atlas-ap').history = [] })).status, 403)
  assert.equal((await change(admin, s => { find(s.approvals, 'atlas-ap').history[0].reason = 'reescrito' })).status, 403)
  assert.equal((await change(admin, s => decideApproval(s, 'atlas-ap', 'Aprovar', 'agora sim'))).status, 200)
})

test('nomes de campo especiais são recusados', async t => {
  const {worker} = await setup(t)
  for (const field of ['__proto__', 'constructor', 'prototype']) {
    const response = await raw(worker, loaded => [{type: 'update', collection: 'nodes', project: 'atlas', key: 'atlas-6', base: loaded.versions['nodes\natlas\natlas-6'], fields: JSON.parse('{"' + field + '":{"after":{"x":1}}}')}])
    assert.equal(response.status, 422, field)
  }
})

test('o fluxo normal do colaborador continua funcionando', async t => {
  const {worker, change} = await setup(t)
  assert.equal((await change(worker, s => { find(s.nodes, 'atlas-6').priority = 4 })).status, 200)
  assert.equal((await change(worker, s => { s.links.push({id: 'link-ok', p: 'atlas', node: 'atlas-6', url: 'https://exemplo.test/ok'}) })).status, 200)
  assert.equal((await change(worker, s => { find(s.links, 'link-ok').removedAt = new Date().toISOString() })).status, 200)
  assert.equal((await change(worker, s => { find(s.approvals, 'atlas-ap').proposal = 'proposta ainda em aberto, ajustada' })).status, 200)
})
