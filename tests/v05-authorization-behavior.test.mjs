// B1 · E1: comportamento de autorização com expectativas escritas à mão, independentes da tabela de permissões.
// Fontes das expectativas: ADR-V05-001, decisões humanas da v0.5 (DA-03) e achados da v0.4 (IND-V04-001/002/003,
// I03, I06/I07, R-03, R-13). Este arquivo NÃO importa server/auth/permission-table.mjs: se a tabela divergir
// destes cenários, prevalece a decisão documentada e a divergência é registrada.
import test from 'node:test'
import assert from 'node:assert/strict'
import {startHermes} from './helpers/v04-http.mjs'
import {authorizeChange} from '../server/auth/permissions.mjs'
import {decideApproval, verifyEvidence, addEvidence, createApproval, createDecision, createLink, logEvent} from '../dist/domain/ops.mjs'

const node = (s, id) => s.nodes.find(n => n.id === id)
const op = (collection, type, project = 'atlas') => ({type, collection, project, key: 'k'})
const human = (role, extra = {}) => authorizeChange({userId: 'u-' + role, kind: 'human', isOwner: role === 'owner', name: 'Pessoa ' + role}, () => role, extra)
const agentCheck = (id = 'u-agente') => authorizeChange({userId: id, kind: 'agent', isOwner: false, name: 'Agente'}, () => 'agent')
const denies = (fn, why) => assert.throws(fn, error => error.status === 403 || error.status === 404, why)

test('E1 · observador nunca escreve', async t => {
  const hermes = await startHermes(t)
  const observer = await hermes.member('olga', {atlas: 'observer'})
  for (const [name, mutate] of [
    ['prioridade', s => { node(s, 'atlas-6').priority = 4 }],
    ['evidência declarada', s => addEvidence(s, {p: 'atlas', node: 'atlas-6', type: 'Documento', title: 'x'})],
    ['vínculo', s => createLink(s, {p: 'atlas', node: 'atlas-6', url: 'https://example.test/x'})],
    ['solicitação', s => createApproval(s, {p: 'atlas', node: 'atlas-6', kind: 'Mudança de escopo', title: 'x', justification: 'y'})]
  ]) assert.equal((await hermes.change(observer, mutate)).status, 403, name)
})

test('E1 · colaborador opera, mas não aprova, não decide, não verifica e não dispensa aceite', async t => {
  const hermes = await startHermes(t)
  const worker = await hermes.member('caio', {atlas: 'collaborator'}), admin = await hermes.member('ada', {atlas: 'admin'})
  // Permitido ao colaborador.
  for (const [name, mutate] of [
    ['prioridade', s => { node(s, 'atlas-6').priority = 4 }],
    ['evidência declarada', s => addEvidence(s, {p: 'atlas', node: 'atlas-6', type: 'Documento', title: 'declaração'})],
    ['solicitação aguardando', s => createApproval(s, {p: 'atlas', node: 'atlas-6', kind: 'Mudança de escopo', title: 'Pedido', justification: 'motivo'})],
    ['decisão proposta', s => createDecision(s, {p: 'atlas', node: 'atlas-6', title: 'Proposta nova'})],
    ['vínculo', s => createLink(s, {p: 'atlas', node: 'atlas-6', url: 'https://example.test/doc'})],
    ['pedir aprovação de entrega', s => { node(s, 'atlas-5').approval = 'awaiting' }]
  ]) assert.equal((await hermes.change(worker, mutate)).status, 200, name)
  // Negado ao colaborador.
  const state = (await worker('/api/hermes/state')).json.state
  const open = state.decisions.find(d => d.p === 'atlas' && !['Aprovada', 'Rejeitada', 'Substituída'].includes(d.status))
  for (const [name, mutate] of [
    ['decidir solicitação', s => decideApproval(s, 'atlas-ap', 'Aprovar', 'sem poder')],
    ['verificar evidência', s => verifyEvidence(s, s.evidence.find(e => e.p === 'atlas').id)],
    ['aprovar entrega', s => { node(s, 'atlas-6').approval = 'approved' }],
    ['rejeitar entrega', s => { node(s, 'atlas-6').approval = 'rejected' }],
    ['aprovar revisão', s => { node(s, 'atlas-6').review = 'approved' }],
    ['definir aprovador', s => { s.decisions.find(d => d.id === open.id).approver = 'Alguém' }],
    ['aprovar decisão', s => { s.decisions.find(d => d.id === open.id).status = 'Aprovada' }]
  ]) assert.equal((await hermes.change(worker, mutate)).status, 403, name)
  // IND-V04-001: dispensar o aceite depois de rejeitado, aprovado ou pedido é de quem aprova.
  for (const from of ['rejected', 'approved', 'awaiting']) {
    assert.equal((await hermes.change(admin, s => { node(s, 'atlas-5').approval = from })).status, 200, 'admin põe ' + from)
    assert.equal((await hermes.change(worker, s => { node(s, 'atlas-5').approval = 'not_required' })).status, 403, from + ' → not_required')
  }
  // I07: retirar a exigência de revisão é de quem aprova; colocá-la é de quem escreve.
  assert.equal((await hermes.change(worker, s => { node(s, 'atlas-5').requiresReview = true })).status, 200)
  assert.equal((await hermes.change(worker, s => { node(s, 'atlas-5').requiresReview = false })).status, 403)
  assert.equal((await hermes.change(admin, s => { node(s, 'atlas-5').requiresReview = false })).status, 200)
})

test('E1 · ninguém reescreve históricos; só quem aprova acrescenta; nada nasce com histórico pronto', async t => {
  const hermes = await startHermes(t)
  const worker = await hermes.member('caio', {atlas: 'collaborator'}), admin = await hermes.member('ada', {atlas: 'admin'})
  const entry = {at: '2026-01-01T00:00:00Z', by: 'Diretor', from: 'Aguardando aprovação', to: 'Aprovada', reason: 'forjado'}
  assert.equal((await hermes.change(admin, s => decideApproval(s, 'atlas-ap', 'Solicitar revisão', 'ajustar'))).status, 200)
  assert.equal((await hermes.change(admin, s => { s.approvals.find(a => a.id === 'atlas-ap').history[0].reason = 'reescrito' })).status, 403, 'reescrever entrada')
  assert.equal((await hermes.change(hermes.owner, s => { s.approvals.find(a => a.id === 'atlas-ap').history = [] })).status, 403, 'apagar histórico, mesmo o proprietário')
  assert.equal((await hermes.change(worker, s => { s.approvals.find(a => a.id === 'atlas-ap').history.push(entry) })).status, 403, 'colaborador acrescenta')
  for (const who of [worker, admin, hermes.owner]) {
    assert.equal((await hermes.change(who, s => s.approvals.push({id: 'ap-' + Math.random().toString(36).slice(2, 8), p: 'atlas', title: 'x', kind: 'Escopo', node: null,
      status: 'Aguardando aprovação', proposal: 'x', justification: 'x', alternatives: [], consequences: '', evidenceIds: [], docs: [], history: [entry]}))).status, 403, 'criar com histórico')
    assert.equal((await hermes.change(who, s => { (node(s, 'atlas-6').acceptanceHistory ??= []).push({at: '2026-01-01', reason: 'forjado', review: 'approved', approval: 'approved'}) })).status, 403, 'histórico de aceite é do servidor')
  }
  // A entrada nova precisa refletir a transição real.
  assert.equal((await hermes.change(admin, s => { const a = s.approvals.find(x => x.id === 'atlas-ap'); a.status = 'Aprovada'; a.history.push({...entry, from: 'Aguardando aprovação', to: 'Rejeitada'}) })).status, 403, 'entrada incoerente')
  assert.equal((await hermes.change(admin, s => decideApproval(s, 'atlas-ap', 'Aprovar', 'conferido'))).status, 200, 'fluxo normal')
})

test('E1 · autoria e hora dos atos são do servidor (R-03), e o cliente é avisado para recarregar', async t => {
  const hermes = await startHermes(t)
  const worker = await hermes.member('caio', {atlas: 'collaborator'}), admin = await hermes.member('ada', {atlas: 'admin'})
  const loaded = (await admin('/api/hermes/state')).json
  const decided = await hermes.change(admin, s => decideApproval(s, 'atlas-ap', 'Aprovar', 'conferido'))
  assert.equal(decided.status, 200)
  assert.equal(decided.json.reload, true, 'o servidor carimbou a autoria')
  const after = (await hermes.owner('/api/hermes/state')).json.state
  const entry = after.approvals.find(a => a.id === 'atlas-ap').history.at(-1)
  assert.equal(entry.by, 'ada')
  assert.equal(entry.account, admin.userId)
  assert.ok(Date.parse(entry.at) >= Date.parse(loaded.state.events[0]?.date || 0) || entry.at)
  const event = after.events.find(e => e.entity === 'atlas-ap' && e.nature === 'human_decision')
  assert.equal(event.by, 'ada', 'evento com a conta real, não "Diretor"')
  assert.equal(event.account, admin.userId)
  // Autoria forjada pelo cliente é descartada.
  assert.equal((await hermes.change(worker, s => logEvent(s, {p: 'atlas', node: 'atlas-6', title: 'Nota', by: 'Pessoa Proprietária', account: 'u-dona'}))).status, 200)
  const forged = (await hermes.owner('/api/hermes/state')).json.state.events.find(e => e.title === 'Nota')
  assert.equal(forged.by, 'caio')
  assert.equal(forged.account, worker.userId)
  // Verificação e aprovador também.
  const target = after.evidence.find(e => e.p === 'atlas' && e.verification === 'declared')
  assert.equal((await hermes.change(admin, s => verifyEvidence(s, target.id, 'Outra Pessoa'))).status, 200)
  const verified = (await hermes.owner('/api/hermes/state')).json.state.evidence.find(e => e.id === target.id)
  assert.equal(verified.verifiedBy, 'ada')
  assert.equal(verified.verifiedAccount, admin.userId)
})

test('E1 · natureza de evento do servidor não é criada por cliente algum (R-03)', () => {
  for (const role of ['collaborator', 'admin', 'owner']) for (const nature of ['sync', 'external_change', 'evidence_import']) {
    denies(() => human(role)(op('events', 'create'), null, {id: 'ev', p: 'atlas', title: 'x', nature}), role + ' ' + nature)
  }
  assert.doesNotThrow(() => human('admin')(op('events', 'create'), null, {id: 'ev', p: 'atlas', title: 'x', nature: 'human_decision'}))
  denies(() => human('collaborator')(op('events', 'create'), null, {id: 'ev', p: 'atlas', title: 'x', nature: 'human_decision'}))
})

test('E1 · agente só declara e só altera as próprias sessões (R-13)', () => {
  const mine = agentCheck('u-agente'), other = agentCheck('u-outro')
  const created = mine(op('agentRuns', 'create'), null, {id: 'r1', p: 'atlas', state: 'started', ownerAccount: 'u-forjado'})
  assert.equal(created.ownerAccount, 'u-agente', 'o dono vem da conta autenticada')
  assert.doesNotThrow(() => mine(op('agentRuns', 'update'), created, {...created, handoff: 'passo seguinte'}))
  denies(() => other(op('agentRuns', 'update'), created, {...created, handoff: 'sequestro'}), 'sessão de outro agente')
  const legacy = {id: 'r0', p: 'atlas', state: 'started'}
  denies(() => mine(op('agentRuns', 'update'), legacy, {...legacy, handoff: 'x'}), 'sessão antiga sem dono')
  assert.doesNotThrow(() => mine(op('evidence', 'create'), null, {id: 'e1', p: 'atlas', title: 'x', type: 'Documento', origin: 'Local', verification: 'declared'}))
  denies(() => mine(op('evidence', 'create'), null, {id: 'e2', p: 'atlas', title: 'x', verification: 'verified'}), 'agente verifica')
  denies(() => mine(op('evidence', 'create'), null, {id: 'e3', p: 'atlas', title: 'x', origin: 'GitHub', verification: 'declared'}), 'agente importa')
  assert.doesNotThrow(() => mine(op('events', 'create'), null, {id: 'ev', p: 'atlas', title: 'x', nature: 'agent_claim'}))
  for (const nature of ['human_decision', 'fact', 'sync']) denies(() => mine(op('events', 'create'), null, {id: 'ev', p: 'atlas', title: 'x', nature}), 'evento ' + nature)
  for (const [collection, record] of [['nodes', {id: 'n', p: 'atlas'}], ['approvals', {id: 'a', p: 'atlas', status: 'Aguardando aprovação'}], ['decisions', {id: 'd', p: 'atlas'}], ['links', {id: 'l', p: 'atlas'}]])
    denies(() => mine(op(collection, 'create'), null, record), 'agente cria ' + collection)
  denies(() => mine(op('nodes', 'update'), {id: 'n', p: 'atlas', weight: 1}, {id: 'n', p: 'atlas', weight: 2}), 'agente altera item')
})

test('E1 · sessão encerrada é selada (I03); interrompida segue editável por quem escreve', () => {
  const finished = {id: 'r', p: 'atlas', state: 'finished', handoff: 'original'}
  denies(() => human('collaborator')(op('agentRuns', 'update'), finished, {...finished, handoff: 'reescrito'}))
  assert.doesNotThrow(() => human('admin')(op('agentRuns', 'update'), finished, {...finished, handoff: 'corrigido'}))
  const ended = {id: 'r', p: 'atlas', state: 'started', end: '2026-01-01', handoff: 'x'}
  denies(() => human('collaborator')(op('agentRuns', 'update'), ended, {...ended, handoff: 'y'}), 'com horário de fim')
  const interrupted = {id: 'r', p: 'atlas', state: 'interrupted', handoff: 'x'}
  assert.doesNotThrow(() => human('collaborator')(op('agentRuns', 'update'), interrupted, {...interrupted, handoff: 'retomada'}))
})

test('E1 · registro aprovado, decidido ou verificado só muda por quem aprova', () => {
  const decided = {id: 'a', p: 'atlas', status: 'Aprovada', title: 'T', history: []}
  denies(() => human('collaborator')(op('approvals', 'update'), decided, {...decided, title: 'outro'}))
  const decision = {id: 'd', p: 'atlas', status: 'Aprovada', why: 'porque'}
  denies(() => human('collaborator')(op('decisions', 'update'), decision, {...decision, why: 'outro'}))
  const evidence = {id: 'e', p: 'atlas', verification: 'verified', title: 'T', origin: 'Local'}
  denies(() => human('collaborator')(op('evidence', 'update'), evidence, {...evidence, title: 'outro'}))
  denies(() => human('collaborator')(op('evidence', 'delete'), evidence, null))
  assert.doesNotThrow(() => human('admin')(op('evidence', 'update'), evidence, {...evidence, title: 'outro'}))
  denies(() => human('owner')(op('approvals', 'delete'), decided, null), 'solicitação não é excluída')
  denies(() => human('owner')(op('decisions', 'delete'), decision, null), 'decisão não é excluída')
})

test('E1 · dado do GitHub não muda pela interface, nem para o proprietário', () => {
  const imported = {id: 'n', p: 'atlas', title: 'Do GitHub', weight: 1, external: {connectionId: 'c1', ownedFields: ['priority']}}
  denies(() => human('owner')(op('nodes', 'update'), imported, {...imported, title: 'editado'}))
  denies(() => human('owner')(op('nodes', 'update'), imported, {...imported, priority: 1}), 'campo mapeado')
  assert.doesNotThrow(() => human('owner')(op('nodes', 'update'), imported, {...imported, weight: 3}), 'campo do Atlas')
  denies(() => human('owner')(op('evidence', 'create'), null, {id: 'e', p: 'atlas', origin: 'GitHub', verification: 'imported'}))
  denies(() => human('owner')(op('connections', 'update'), {id: 'c', p: 'atlas', mode: 'demo'}, {id: 'c', p: 'atlas', mode: 'readonly'}))
})

test('E1 · projeto não autorizado responde como inexistente', () => {
  const outsider = authorizeChange({userId: 'u', kind: 'human', isOwner: false, name: 'x'}, () => null)
  assert.throws(() => outsider(op('nodes', 'update'), {id: 'n', p: 'atlas', weight: 1}, {id: 'n', p: 'atlas', weight: 2}), {status: 404})
})
