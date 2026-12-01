// Regressões de HOM-031-003, 004, 005, 007, 008 e 009. Vários cenários partem dos testes não
// commitados do Codex, preservados em recovery/codex-audit-v030, revisados e adaptados.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {GitHubClient} from '../server/github/client.mjs'
import {RealGitHubProvider} from '../server/github/provider.mjs'
import {richFetch} from './fixtures/github-rich.mjs'
import {response} from './fixtures/github.mjs'
import {seed} from '../dist/model.mjs'
import {applyImport, DEFAULT_MAPPING} from '../dist/domain/sync.mjs'
import {progressOf, progressText} from '../dist/domain/progress.mjs'
import {nextActions, GROUPS} from '../dist/domain/actions.mjs'
import {createStore, KEY, CORRUPT_KEY} from '../dist/domain/store.mjs'

const status = value => ({fieldId: 'STATUS', name: 'Status', type: 'single_select', value})
const snapshot = () => ({origin: 'github', complete: true, fetchedAt: '2026-11-30T12:00:00Z', errors: [],
  project: {nodeId: 'PVT_HOM', title: 'Projeto sintético', closed: false},
  items: [1, 2].map(number => ({nodeId: 'ISSUE_HOM_' + number, itemId: 'ITEM_HOM_' + number, type: 'ISSUE', number,
    title: 'Item ' + number, body: 'Requisito sintético', state: 'OPEN', repository: 'fixture/hom', relationsComplete: true,
    parentNodeId: null, blockedBy: [], fields: [status('Todo')], milestone: number === 1 ? {id: 'M_HOM', title: 'Marco', state: 'OPEN'} : null}))})
function setup(change = () => {}, mapping = DEFAULT_MAPPING) {
  const s = seed(), snap = snapshot()
  change(snap)
  const {projectId: p} = applyImport(s, snap, mapping)
  const node = number => s.nodes.find(n => n.p === p && n.external?.nodeId === 'ISSUE_HOM_' + number)
  const actions = () => nextActions(s, p)
  const groupOf = number => Object.entries(actions().groups).find(([, list]) => list.some(i => i.node.id === node(number).id))?.[0]
  return {s, snap, p, node, actions, groupOf, again: () => applyImport(s, snap, mapping)}
}

// HOM-031-003
for (const field of ['labels', 'assignees', 'closedByPullRequestsReferences', 'timelineItems', 'fieldValues']) {
  test('HOM-031-003: lista truncada de ' + field + ' torna a consulta parcial', async () => {
    const source = richFetch()
    const provider = new RealGitHubProvider(new GitHubClient({fetch: async (url, init) => {
      const body = await (await source(url, init)).json()
      const first = body.data.node.items.nodes[0]
      const connection = field === 'fieldValues' ? first.fieldValues : first.content[field]
      if (connection) connection.pageInfo.hasNextPage = true
      return response(body)
    }}))
    const result = await provider.syncProject('PVT_1')
    assert.equal(result.complete, false)
    const s = seed(), applied = applyImport(s, result)
    assert.equal(applied.complete, false)
    assert.equal(s.connections.find(c => c.p === applied.projectId).lastSuccess, null)
  })
}

test('HOM-031-003: bloqueadores paginados com sucesso continuam completos', async () => {
  const result = await new RealGitHubProvider(new GitHubClient({fetch: richFetch({manyBlockers: true})})).syncProject('PVT_1')
  assert.equal(result.complete, true)
})

test('HOM-031-003: Status cortado da resposta não rebaixa o estado conhecido', () => {
  const c = setup(s => { s.items[0].fields = [status('In Progress')] })
  assert.equal(c.node(1).execution, 'in_progress')
  c.snap.complete = false; c.snap.items[0].fields = []; c.snap.items[0].truncated = ['fieldValues']
  c.again()
  assert.equal(c.node(1).execution, 'in_progress')
  assert.equal(c.node(1).external.status, 'In Progress')
})

test('HOM-031-003: fechamento da Issue vale mesmo com os campos cortados', () => {
  const c = setup(s => { s.items[0].fields = [status('In Progress')] })
  Object.assign(c.snap.items[0], {state: 'CLOSED', stateReason: 'COMPLETED', fields: [], truncated: ['fieldValues']})
  c.again()
  assert.equal(c.node(1).execution, 'executed')
})

// HOM-031-004
test('HOM-031-004: marco nulo em resposta parcial preserva membro e identidade', () => {
  const c = setup(), mark = c.s.milestones.find(m => m.p === c.p)
  c.snap.complete = false; c.snap.items[0].relationsComplete = false; c.snap.items[0].milestone = null
  c.again()
  assert.deepEqual(mark.members, [c.node(1).id])
  assert.equal(c.node(1).external.milestoneId, 'M_HOM')
  c.snap.complete = true; c.snap.items[0].relationsComplete = true
  c.again()
  assert.deepEqual(mark.members, [])
  assert.equal(c.node(1).external.milestoneId, null)
})

// HOM-031-005
test('HOM-031-005: status sem mapeamento é desconhecido, não 0% confirmado', () => {
  const c = setup(s => { s.items[0].fields = [status('Triagem')] })
  assert.equal(progressText(progressOf(c.s, c.node(1).id)), 'desconhecido')
})

test('HOM-031-005: alternar Triagem e Todo atualiza o conhecimento', () => {
  const c = setup(s => { s.items[0].fields = [status('Triagem')] })
  assert.equal(c.node(1).progress, null)
  c.snap.items[0].fields = [status('Todo')]; c.again()
  assert.equal(c.node(1).progress, 0)
  c.snap.items[0].fields = [status('Triagem')]; c.again()
  assert.equal(c.node(1).progress, null)
})

test('HOM-031-005: item sem status ou desatualizado aguarda dados e não é recomendado', () => {
  const c = setup(s => { s.items[0].fields = [status('Triagem')] })
  c.node(2).sync = {state: 'stale', reason: 'credential'}
  const result = c.actions()
  assert.equal(GROUPS.needs_data, 'Aguardando dados da origem')
  assert.deepEqual(result.groups.needs_data.map(i => i.node.id).sort(), [c.node(1).id, c.node(2).id].sort())
  assert.equal(result.recommended.length, 0)
  assert.ok(result.groups.needs_data.every(i => i.reasons[0].includes('sincronize')))
})

test('HOM-031-005: bloqueio continua tendo precedência sobre a falta de dados', () => {
  const c = setup(s => { s.items[0].fields = [status('Triagem')] })
  c.node(1).blocked = {reason: 'Impedimento'}
  assert.equal(c.groupOf(1), 'blocked')
})

test('HOM-031-005: tarefas locais não iniciadas continuam conhecidas e acionáveis', () => {
  const s = seed()
  const local = s.nodes.find(n => n.p === 'atlas' && n.execution === 'not_started' && !s.nodes.some(k => k.parent === n.id))
  delete local.progress
  assert.equal(progressOf(s, local.id).unknown, 0)
  assert.equal(nextActions(s, 'atlas').groups.needs_data.length, 0)
})

test('HOM-031-005: dependência não atendida continua visível em item sem status', () => {
  const c = setup(s => {
    s.items[0].fields = [status('Triagem')]
    s.items[0].blockedBy = [{nodeId: 'ISSUE_FORA', ref: 'fixture/lib#7', state: 'OPEN'}]
  })
  assert.equal(c.groupOf(1), 'waiting_deps')
  assert.match(c.actions().groups.waiting_deps[0].reasons[0], /externa, pendente/)
  assert.ok(!c.actions().recommended.some(i => i.node.id === c.node(1).id))
})

// HOM-031-007
const percentMapping = {...structuredClone(DEFAULT_MAPPING), fields: {progress: 'Percentual'}}
const percent = value => ({fieldId: 'PERCENT', name: 'Percentual', type: 'number', value})
const withPercent = s => { s.items[0].fields = [status('In Progress'), percent(40)] }

test('HOM-031-007: percentual removido ou fora da escala não conserva o valor antigo', () => {
  const c = setup(withPercent, percentMapping)
  assert.equal(c.node(1).progress, 40)
  const field = c.snap.items[0].fields.pop(); c.again()
  assert.equal(c.node(1).progress, null)
  c.snap.items[0].fields.push(field); c.again()
  assert.equal(c.node(1).progress, 40)
  field.value = 200; c.again()
  assert.equal(c.node(1).progress, null)
})

test('HOM-031-007: desfazer o mapeamento do percentual também limpa o valor', () => {
  const c = setup(withPercent, percentMapping)
  applyImport(c.s, c.snap, DEFAULT_MAPPING)
  assert.equal(c.node(1).progress, null)
})

test('HOM-031-007: resposta parcial ou com campos cortados preserva o percentual', () => {
  const c = setup(withPercent, percentMapping)
  c.snap.complete = false; c.snap.items[0].relationsComplete = false; c.snap.items[0].fields = [status('In Progress')]
  c.again()
  assert.equal(c.node(1).progress, 40)
  c.snap.items[0].relationsComplete = true; c.snap.items[0].truncated = ['fieldValues']
  c.again()
  assert.equal(c.node(1).progress, 40)
})

// HOM-031-008
test('HOM-031-008: dependência local sobrevive à inclusão e remoção da mesma dependência do GitHub', () => {
  const c = setup(), local = {p: c.p, from: c.node(1).id, to: c.node(2).id, source: 'local', note: 'Restrição humana'}
  c.s.dependencies.push(local)
  c.snap.items[1].blockedBy = [{nodeId: 'ISSUE_HOM_1', state: 'OPEN'}]
  c.again(); c.again()
  assert.ok(c.s.dependencies.includes(local))
  assert.equal(c.s.dependencies.filter(d => d.p === c.p).length, 2)
  const reason = c.actions().groups.waiting_deps.find(i => i.node.id === c.node(2).id).reasons[0]
  assert.equal(reason, 'Depende de Item 1', 'o motivo não repete a mesma origem')
  c.snap.items[1].blockedBy = []; c.again()
  assert.deepEqual(c.s.dependencies.filter(d => d.p === c.p), [local])
})

// HOM-031-009
function fullStorage(original) {
  const values = new Map([[KEY, original]])
  let full = true
  return {values, free: () => { full = false },
    getItem: k => values.get(k) ?? null, removeItem: k => values.delete(k),
    setItem: (k, v) => { if (full && k === CORRUPT_KEY) throw Error('QuotaExceededError'); values.set(k, v) }}
}

test('HOM-031-009: sem espaço para o backup, a recuperação abre e o original não é sobrescrito', () => {
  const storage = fullStorage('{quebrado'), store = createStore(storage, seed)
  const result = store.load()
  assert.equal(result.status, 'recovered')
  assert.equal(result.backupSaved, false)
  assert.ok(result.state.nodes.length)
  assert.throws(() => store.save(result.state), {code: 'unrecovered'})
  assert.equal(storage.values.get(KEY), '{quebrado')
  assert.equal(store.unrecovered(), '{quebrado')
})

test('HOM-031-009: uma substituição explícita libera a gravação', () => {
  for (const release of [store => store.reset(), store => store.discardUnrecovered()]) {
    const storage = fullStorage('{quebrado'), store = createStore(storage, seed)
    const {state} = store.load()
    release(store)
    store.save(state)
    assert.equal(store.unrecovered(), null)
    assert.notEqual(storage.values.get(KEY), '{quebrado')
  }
})

test('HOM-031-009: com o backup gravado, nada é suspenso', () => {
  const storage = fullStorage('{quebrado'); storage.free()
  const store = createStore(storage, seed), result = store.load()
  assert.equal(result.backupSaved, true)
  assert.equal(storage.values.get(CORRUPT_KEY), '{quebrado')
  store.save(result.state)
  assert.equal(store.unrecovered(), null)
})

test('HOM-031-009: carregar um estado válido depois encerra a suspensão', () => {
  const storage = fullStorage('{quebrado'), store = createStore(storage, seed)
  store.load()
  storage.values.set(KEY, JSON.stringify(seed()))
  assert.equal(store.load().status, 'loaded')
  assert.equal(store.unrecovered(), null)
})

test('HOM-031-004/008: o estado reconciliado recarrega sem perder vínculos', () => {
  const c = setup()
  c.s.dependencies.push({p: c.p, from: c.node(1).id, to: c.node(2).id, source: 'local'})
  c.snap.items[1].blockedBy = [{nodeId: 'ISSUE_HOM_1', state: 'OPEN'}]; c.again()
  c.snap.complete = false; c.snap.items[0].relationsComplete = false; c.snap.items[0].milestone = null; c.again()
  const values = new Map(), store = createStore({getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, v), removeItem: k => values.delete(k)}, seed)
  store.save(c.s)
  const {state, status: loaded} = store.load()
  assert.equal(loaded, 'loaded')
  assert.equal(state.dependencies.filter(d => d.p === c.p).length, 2)
  assert.deepEqual(state.milestones.find(m => m.p === c.p).members, [c.node(1).id])
})
