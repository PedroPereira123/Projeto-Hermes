import {test} from 'node:test'
import assert from 'node:assert/strict'
import {seed} from '../dist/model.mjs'
import {applyImport, DEFAULT_MAPPING} from '../dist/domain/sync.mjs'
import {progressOf, progressText} from '../dist/domain/progress.mjs'
import {nextActions} from '../dist/domain/actions.mjs'
import {createStore} from '../dist/domain/store.mjs'

// Fixture independente das respostas usadas na estabilização v0.2.1.
const snapshot = () => ({origin: 'github', complete: true, fetchedAt: '2026-11-30T12:00:00Z', errors: [],
  project: {nodeId: 'PVT_AUDIT', title: 'Auditoria sintética', closed: false},
  items: [1, 2].map(number => ({nodeId: 'ISSUE_AUDIT_' + number, itemId: 'ITEM_AUDIT_' + number,
    type: 'ISSUE', number, title: 'Item ' + number, body: 'Requisito sintético', state: 'OPEN',
    repository: 'fixture/audit', relationsComplete: true, parentNodeId: null, blockedBy: [],
    fields: [{fieldId: 'STATUS', name: 'Status', type: 'single_select', value: 'Todo'}],
    milestone: number === 1 ? {id: 'M_AUDIT', title: 'Marco', state: 'OPEN'} : null}))})
const setup = (change = () => {}, mapping = DEFAULT_MAPPING) => {
  const s = seed(), snap = snapshot(); change(snap)
  const {projectId: p} = applyImport(s, snap, mapping)
  return {s, snap, p, n: number => s.nodes.find(n => n.external?.nodeId === 'ISSUE_AUDIT_' + number),
    again: () => applyImport(s, snap, mapping)}
}

test('COD-AUD-005: marco nulo em resposta parcial preserva membro e identidade conhecida', () => {
  const c = setup(), mark = c.s.milestones.find(m => m.p === c.p)
  c.snap.complete = false; c.snap.items[0].relationsComplete = false; c.snap.items[0].milestone = null
  c.again()
  assert.deepEqual(mark.members, [c.n(1).id]); assert.equal(c.n(1).external.milestoneId, 'M_AUDIT')
  c.snap.complete = true; c.snap.items[0].relationsComplete = true; c.again()
  assert.deepEqual(mark.members, []); assert.equal(c.n(1).external.milestoneId, null)
})

test('COD-AUD-006: status desconhecido não é exibido como zero confirmado', () => {
  const c = setup(s => { s.items[0].fields[0].value = 'Triagem' })
  assert.equal(progressText(progressOf(c.s, c.n(1).id)), 'desconhecido')
})

test('COD-AUD-006: Triagem e Todo mudam conhecimento mesmo mantendo not_started', () => {
  const c = setup(s => { s.items[0].fields[0].value = 'Triagem' })
  c.snap.items[0].fields[0].value = 'Todo'; c.again(); assert.equal(c.n(1).progress, 0)
  c.snap.items[0].fields[0].value = 'Triagem'; c.again(); assert.equal(c.n(1).progress, null)
})

test('COD-AUD-007: percentual removido ou inválido não conserva valor antigo', () => {
  const mapping = {...structuredClone(DEFAULT_MAPPING), fields: {progress: 'Percentual'}}
  const c = setup(s => {
    s.items[0].fields[0].value = 'In Progress'
    s.items[0].fields.push({fieldId: 'PERCENT', name: 'Percentual', type: 'number', value: 40})
  }, mapping)
  assert.equal(c.n(1).progress, 40)
  const field = c.snap.items[0].fields.pop(); c.again(); assert.equal(c.n(1).progress, null)
  c.snap.items[0].fields.push(field); c.again(); assert.equal(c.n(1).progress, 40)
  field.value = 200; c.again(); assert.equal(c.n(1).progress, null)
})

test('COD-AUD-008: relação local sobrevive à inclusão e remoção da mesma dependência GitHub', () => {
  const c = setup(), local = {p: c.p, from: c.n(1).id, to: c.n(2).id, source: 'local', note: 'Restrição humana'}
  c.s.dependencies.push(local)
  c.snap.items[1].blockedBy = [{nodeId: 'ISSUE_AUDIT_1', state: 'OPEN'}]; c.again(); c.again()
  assert.ok(c.s.dependencies.includes(local)); assert.equal(c.s.dependencies.filter(d => d.p === c.p).length, 2)
  c.snap.items[1].blockedBy = []; c.again()
  assert.deepEqual(c.s.dependencies.filter(d => d.p === c.p), [local])
})

test('COD-AUD-008: ciclo Blocked → Todo não destrói bloqueio manual legado', () => {
  const c = setup(), manual = {source: 'local', reason: 'Impedimento humano'}
  c.n(1).blocked = manual
  c.snap.items[0].fields[0].value = 'Blocked'; c.again(); assert.deepEqual(c.n(1).blocked, manual)
  c.snap.items[0].fields[0].value = 'Todo'; c.again(); assert.deepEqual(c.n(1).blocked, manual)
  c.n(1).blocked = null
  c.snap.items[0].fields[0].value = 'Blocked'; c.again(); assert.equal(c.n(1).blocked.source, 'github')
  c.snap.items[0].fields[0].value = 'Todo'; c.again(); assert.equal(c.n(1).blocked, null)
})

test('COD-AUD-006: item sem status conhecido ou desatualizado aguarda dados antes de recomendação', () => {
  const c = setup(s => { s.items[0].fields[0].value = 'Triagem' })
  c.n(2).sync = {state: 'stale', reason: 'credential'}
  const actions = nextActions(c.s, c.p)
  assert.equal(actions.recommended.length, 0)
  assert.equal(actions.groups.waiting_deps.length, 2)
  assert.ok(actions.groups.waiting_deps.every(a => a.reasons.some(r => /sincroniza|dados/i.test(r))))
})

test('COD-AUD-005/008: estado reconciliado recarrega sem migração ou perda de vínculos', () => {
  const c = setup(), manual = {source: 'local', reason: 'Revisão externa pendente'}
  c.n(1).blocked = manual
  c.s.dependencies.push({p: c.p, from: c.n(1).id, to: c.n(2).id, source: 'local'})
  c.snap.items[0].fields[0].value = 'Blocked'
  c.snap.items[1].blockedBy = [{nodeId: 'ISSUE_AUDIT_1', state: 'OPEN'}]; c.again()
  c.snap.complete = false; c.snap.items[0].relationsComplete = false; c.snap.items[0].milestone = null; c.again()
  const values = new Map(), storage = {getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, v), removeItem: k => values.delete(k)}
  const store = createStore(storage, seed); store.save(c.s)
  const loaded = store.load()
  assert.equal(loaded.status, 'loaded')
  const state = loaded.state
  assert.deepEqual(state.nodes.find(n => n.id === c.n(1).id).blocked, manual)
  assert.equal(state.dependencies.filter(d => d.p === c.p).length, 2)
  assert.deepEqual(state.milestones.find(m => m.p === c.p).members, [c.n(1).id])
})
