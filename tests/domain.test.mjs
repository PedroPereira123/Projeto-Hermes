import {test} from 'node:test'
import assert from 'node:assert/strict'
import {progressOf} from '../dist/domain/progress.mjs'
import {isComplete, setExecution, reopen} from '../dist/domain/states.mjs'
import {nextActions} from '../dist/domain/actions.mjs'
import {validate} from '../dist/domain/validate.mjs'
import {decideApproval, checkpoint, agentState, addEvidence} from '../dist/domain/ops.mjs'
import {createStore, migrate, KEY, LEGACY_KEY, CORRUPT_KEY} from '../dist/domain/store.mjs'
import {seed} from '../dist/model.mjs'

const N = (id, parent, extra = {}) => ({id, p: 'x', parent, title: id, weight: 1, progress: 0,
  execution: 'not_started', review: 'not_requested', approval: 'not_required', blocked: null,
  requiresReview: false, criteria: [], priority: 3, ...extra})
const done = {execution: 'executed', progress: 100}
const S = (nodes, extra = {}) => ({nodes, dependencies: [], approvals: [], decisions: [], docs: [],
  events: [], evidence: [], milestones: [], agentRuns: [], snapshots: [], integrations: [], ...extra})

test('árvore vazia não é concluída', () => {
  const r = progressOf(S([]), 'x')
  assert.equal(r.state, 'empty'); assert.equal(r.complete, false); assert.equal(r.execution, 0)
})
test('subárvore toda cancelada não é concluída', () => {
  const r = progressOf(S([N('a', 'x', {execution: 'cancelled'})]), 'x')
  assert.equal(r.state, 'cancelled'); assert.equal(r.complete, false); assert.equal(r.cancelled, 1)
})
test('execução e conclusão efetiva são separadas', () => {
  const r = progressOf(S([N('a', 'x', {...done, requiresReview: true, review: 'awaiting'}), N('b', 'x', done)]), 'x')
  assert.equal(r.execution, 100); assert.equal(r.completion, 50); assert.equal(r.done, 1); assert.equal(r.complete, false)
})
test('pesos inválidos valem 1 e são contados', () => {
  const r = progressOf(S([N('a', 'x', {...done, weight: -2}), N('b', 'x', {weight: NaN})]), 'x')
  assert.equal(r.execution, 50); assert.equal(r.invalidWeights, 2)
})
test('progresso desconhecido é contado e não inventado', () => {
  const r = progressOf(S([N('a', 'x', {execution: 'in_progress', progress: null})]), 'x')
  assert.equal(r.unknown, 1); assert.equal(r.execution, 0)
})
test('conclusão exige revisão, aprovação, critérios e ausência de bloqueio', () => {
  assert.equal(isComplete(N('a', 'x', done)), true)
  assert.equal(isComplete(N('a', 'x', {...done, requiresReview: true})), false)
  assert.equal(isComplete(N('a', 'x', {...done, review: 'changes_requested'})), false)
  assert.equal(isComplete(N('a', 'x', {...done, approval: 'awaiting'})), false)
  assert.equal(isComplete(N('a', 'x', {...done, blocked: {reason: 'z'}})), false)
  assert.equal(isComplete(N('a', 'x', {...done, criteria: [{id: 'c', text: 't', met: false}]})), false)
})
test('reabertura zera revisão e exige nova aprovação', () => {
  const n = N('a', 'x', {...done, review: 'approved', approval: 'approved'})
  reopen(n)
  assert.deepEqual([n.execution, n.review, n.approval], ['in_progress', 'not_requested', 'awaiting'])
  setExecution(n, 'not_started'); assert.equal(n.progress, 0)
})
test('motor: bloqueada e dependente não são executáveis; paralelas aparecem com motivo', () => {
  const s = S([N('a', 'x', {priority: 1}), N('b', 'x'), N('c', 'x', {blocked: {reason: 'sem acesso'}}),
    N('d', 'x'), N('e', 'x', {...done, approval: 'awaiting'}), N('f', 'x', {...done, requiresReview: true, review: 'awaiting'})],
  {dependencies: [{from: 'a', to: 'd'}]})
  const r = nextActions(s, 'x'), ids = k => r.groups[k].map(i => i.node.id)
  assert.deepEqual(ids('ready'), ['a', 'b']); assert.deepEqual(ids('blocked'), ['c'])
  assert.deepEqual(ids('waiting_deps'), ['d']); assert.deepEqual(ids('waiting_human'), ['e'])
  assert.deepEqual(ids('waiting_review'), ['f'])
  assert.ok(r.groups.ready[0].reasons.some(t => t.includes('1 atividade')))
  assert.deepEqual(r.recommended.map(i => i.node.id), ['a', 'b'])
})
test('motor: dependência de grupo e dependência externa', () => {
  const s = S([N('g', 'x'), N('g1', 'g', done), N('h', 'x'), N('i', 'x')],
    {dependencies: [{from: 'g', to: 'h'}, {from: 'ext:owner/repo#1', to: 'i', external: true, resolved: false}]})
  const r = nextActions(s, 'x')
  assert.deepEqual(r.groups.ready.map(i => i.node.id), ['h'])
  assert.deepEqual(r.groups.waiting_deps.map(i => i.node.id), ['i'])
})
test('validação aponta problemas de integridade', () => {
  const s = S([N('a', 'b'), N('b', 'a'), N('c', 'x', {weight: 0}), N('c', 'x'), N('d', 'nada'),
    N('e', 'x', {review: 'approved'}), {...N('f', 'y'), p: 'y'}],
  {dependencies: [{from: 'c', to: 'zz'}, {from: 'f', to: 'c'}]})
  const codes = new Set(validate(s, ['x', 'y']).map(i => i.code))
  for (const c of ['hierarchy-cycle', 'invalid-weight', 'duplicate-id', 'missing-ref', 'invalid-state', 'cross-project']) assert.ok(codes.has(c), c)
})
test('semente íntegra, com quatro projetos e ao menos 54 nós e 56 documentos', () => {
  const s = seed()
  assert.deepEqual(validate(s, s.projects.map(p => p.id)), [])
  assert.ok(s.nodes.length >= 54); assert.ok(s.docs.length >= 56)
})
test('decisão de supervisão preserva histórico e separa eixos', () => {
  const s = seed(), a = s.approvals.find(a => a.status === 'Aguardando aprovação' && a.p === 'atlas'), n = s.events.length
  assert.throws(() => decideApproval(s, a.id, 'Aprovar', '  '))
  decideApproval(s, a.id, 'Rejeitar', 'sem evidência')
  assert.equal(a.status, 'Rejeitada'); assert.equal(s.events.length, n + 1)
  assert.equal(s.events[0].nature, 'human_decision'); assert.equal(s.events[0].before, 'Aguardando aprovação')
  assert.equal(a.history.length, 1)
  assert.throws(() => decideApproval(s, a.id, 'Aprovar', 'de novo'))
})
test('evidência declarada não nasce verificada', () => {
  const s = seed(), e = addEvidence(s, {p: 'atlas', node: 'atlas-3', type: 'Commit', title: 'c', author: 'Diretor', verification: 'verified'})
  assert.equal(e.verification, 'declared'); assert.ok(e.id)
})
test('checkpoint registra o estado daquele momento', () => {
  const s = seed(), c = checkpoint(s, 'atlas', 'antes'), before = c.nodes[0].execution
  s.nodes.find(n => n.id === c.nodes[0].id).execution = 'cancelled'
  assert.equal(c.nodes[0].execution, before); assert.equal(c.kind, 'recorded')
})
test('agente só aparece em execução com AgentRun aberto', () => {
  const s = S([N('a', 'x', {agent: 0})])
  assert.equal(agentState(s, 0, 'x').key, 'assigned')
  assert.equal(agentState(s, 1, 'x').key, 'available')
  s.agentRuns.push({id: 'r', agent: 0, p: 'x', node: 'a', start: '2026-11-30T10:00:00Z', end: null, state: 'started'})
  assert.equal(agentState(s, 0, 'x').key, 'started')
})

const mem = init => { const m = new Map(Object.entries(init || {})); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k)} }
const v1 = () => ({nodes: [{id: 'atlas-3', p: 'atlas', parent: 'atlas', title: 'Título editado', progress: 100, status: 'Em andamento', weight: 5, agent: 0, external: {}}],
  docs: [], decisions: [], events: [], approvals: [], dependencies: [], evidence: [{p: 'atlas', node: 'atlas-3', title: 'ok', doc: 'atlas-doc11'}], integrations: []})
test('migração v1 preserva edições e separa os estados', () => {
  const s = migrate(v1()), n = s.nodes[0]
  assert.equal(s.version, 3); assert.equal(n.weight, 5); assert.equal(n.title, 'Título editado')  // B2: v1 migra direto para a v3
  assert.deepEqual([n.execution, n.review], ['executed', 'awaiting']); assert.equal(s.evidence[0].verification, 'declared')
})
test('armazenamento migra a chave antiga sem apagá-la', () => {
  const st = mem({[LEGACY_KEY]: JSON.stringify(v1())}), r = createStore(st, seed).load()
  assert.equal(r.status, 'migrated'); assert.ok(st.getItem(LEGACY_KEY))
})
test('estado corrompido é guardado e a demonstração é recuperada', () => {
  const st = mem({[KEY]: '{quebrado'}), r = createStore(st, seed).load()
  assert.equal(r.status, 'recovered'); assert.equal(st.getItem(CORRUPT_KEY), '{quebrado'); assert.ok(r.state.nodes.length)
})
test('backup exporta, importa e recusa conteúdo inválido', () => {
  const store = createStore(mem(), seed), s = seed(), text = store.exportBackup(s)
  assert.equal(store.importBackup(text).nodes.length, s.nodes.length)
  assert.throws(() => store.importBackup('{"nodes":1}'))
  const bad = JSON.parse(text); bad.state.nodes.push(bad.state.nodes[0])
  assert.throws(() => store.importBackup(JSON.stringify(bad)))
})

test('IDs e títulos da v0.1 permanecem estáveis', async () => {
  const old = (await import('./fixtures/model-v1.mjs')).seed(), now = new Map(seed().nodes.map(n => [n.id, n.title]))
  for (const n of old.nodes) assert.equal(now.get(n.id), n.title, n.id)
})

test('backup com identificador capaz de quebrar o HTML é recusado', () => {
  const store = createStore(mem(), seed)
  for (const field of ['id', 'parent']) {
    const data = JSON.parse(store.exportBackup(seed()))
    data.state.nodes[3][field] = 'x"><img src=x onerror=alert(1)>'
    assert.throws(() => store.importBackup(JSON.stringify(data)), /inseguro/, field)
  }
})

test('estado com decisão, edição e importação recarrega sem ser tratado como corrompido', async () => {
  const {applyImport} = await import('../dist/domain/sync.mjs'), {demoSnapshot} = await import('../dist/data/github-demo.mjs')
  const st = mem(), store = createStore(st, seed), s = seed()
  decideApproval(s, 'atlas-ap', 'Rejeitar', 'falta evidência')
  addEvidence(s, {p: 'atlas', node: 'atlas-3', type: 'Commit', title: 'x', author: 'Diretor'})
  checkpoint(s, 'atlas', 'c'); applyImport(s, demoSnapshot()); store.save(s)
  const r = store.load()
  assert.equal(r.status, 'loaded', r.error)
  assert.equal(r.state.approvals.find(a => a.id === 'atlas-ap').status, 'Rejeitada')
})

test('em item do GitHub só os metadados do Atlas são editáveis', async () => {
  const {editableFields} = await import('../dist/domain/states.mjs')
  assert.ok(editableFields(N('a', 'x')).includes('execution'))
  const github = editableFields(N('a', 'x', {external: {connectionId: 'conn-x'}}))
  for (const f of ['execution', 'progress', 'blocked']) assert.ok(!github.includes(f), f)
  for (const f of ['weight', 'priority', 'due', 'review', 'approval', 'requiresReview', 'criteria']) assert.ok(github.includes(f), f)
})
