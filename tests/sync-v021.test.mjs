// Regressões da v0.2.1: importação, reconciliação e sincronização automática.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {seed} from '../dist/model.mjs'
import {applyImport, markSyncFailure, DEFAULT_MAPPING, suggestMapping} from '../dist/domain/sync.mjs'
import {progressOf} from '../dist/domain/progress.mjs'
import {nextActions} from '../dist/domain/actions.mjs'
import {editableFields, isComplete} from '../dist/domain/states.mjs'
import {createStore} from '../dist/domain/store.mjs'
import {validate} from '../dist/domain/validate.mjs'
import {createAutoSync} from '../dist/domain/autosync.mjs'
import {GitHubClient} from '../server/github/client.mjs'
import {RealGitHubProvider, restrictRepositories} from '../server/github/provider.mjs'
import {richFetch, ref} from './fixtures/github-rich.mjs'

const provider = options => new RealGitHubProvider(new GitHubClient({token: 'x', fetch: richFetch(options), sleep: async () => {}}))
const sync = options => provider(options).syncProject('PVT_1')
const imported = async (options, mapping) => {
  const s = seed(), snap = await sync(options), r = applyImport(s, snap, mapping)
  const node = t => s.nodes.find(n => n.p === r.projectId && n.title === t)
  const deps = () => s.dependencies.filter(d => d.p === r.projectId)
  return {s, snap, p: r.projectId, node, deps}
}
const again = (ctx, change) => { const snap = structuredClone(ctx.snap); change(snap, t => snap.items.find(i => i.title === t)); return applyImport(ctx.s, snap, ctx.s.connections.find(c => c.p === ctx.p).mapping) }
const memory = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k)} }

test('uma consulta consolidada dispensa chamadas REST por Issue', async () => {
  const calls = []
  const snap = await sync({calls})
  assert.equal(snap.complete, true)
  assert.ok(calls.every(path => path === '/graphql'), calls.join())
  assert.equal(calls.length, 2) // duas páginas de itens
})
test('G01: corpo, datas, labels, responsáveis e rascunho com conteúdo', async () => {
  const {node} = await imported()
  const epic = node('Épico')
  assert.match(epic.description, /## Objetivo/); assert.deepEqual(epic.labels, [{name: 'prioridade', color: 'ff0000'}])
  assert.equal(epic.external.createdAt, '2026-11-01T10:00:00Z'); assert.deepEqual(epic.assignees, ['dev-ficticio'])
  assert.equal(node('Rascunho').description, 'Ideia ainda crua'); assert.equal(node('Rascunho').kind, 'draft')
})
test('corpo gigante é limitado e sinalizado', async () => {
  const ctx = await imported()
  again(ctx, (_, item) => { item('Épico').body = 'a'.repeat(50000) })
  assert.equal(ctx.node('Épico').description.length, 20000); assert.equal(ctx.node('Épico').descriptionTruncated, true)
})
test('G02: todos os tipos de campo são preservados e número não vira percentual', async () => {
  const {node} = await imported()
  const fields = Object.fromEntries(node('Épico').fields.map(f => [f.name, f]))
  assert.deepEqual([fields.Pontos.type, fields.Pontos.value], ['number', 40])
  assert.deepEqual([fields.Sprint.type, fields.Sprint.value, fields.Sprint.iterationId, fields.Sprint.duration], ['iteration', 'Sprint 3', 'it3', 14])
  assert.deepEqual([fields.Status.optionId, fields.Status.fieldId], ['opt-a', 'F_status'])
  assert.equal(fields.Nota.value, 'livre'); assert.equal(fields.Entrega.value, '2026-12-24')
  assert.equal(node('Épico').progress, null, 'Pontos=40 sem mapeamento não é 40%')
})
test('G02: mapeamento configurável de progresso, prioridade, prazo e estimativa', async () => {
  const mapping = {...structuredClone(DEFAULT_MAPPING), fields: {progress: 'Pontos', priority: 'Urgência', due: 'Entrega', estimate: 'Pontos'}, progressScale: 100, priorities: {alta: 1}}
  const {node} = await imported({}, mapping)
  const epic = node('Épico')
  assert.deepEqual([epic.progress, epic.priority, epic.due, epic.estimate], [40, 1, '2026-12-24', 40])
  for (const f of ['priority', 'due']) assert.ok(!editableFields(epic).includes(f), f + ' pertence ao GitHub quando mapeado')
  assert.ok(editableFields(node('Dependente')).includes('priority'), 'sem valor na origem continua no Atlas')
})
test('sugestão de mapeamento respeita o tipo e não escolhe progresso sozinha', async () => {
  const s = suggestMapping(await sync())
  assert.equal(s.fields.progress, null); assert.equal(s.fields.due, null)
  assert.deepEqual(s.available.number, ['Pontos']); assert.deepEqual(s.available.date, ['Entrega'])
})
test('S01: nomes de campos externos não corrompem o estado salvo', async () => {
  const ctx = await imported()
  again(ctx, (_, item) => { item('Épico').fields = ['target', 'doc', 'p', 'id', 'parent'].map(name => ({name, type: 'text', value: 'Fim do trimestre', fieldId: 'F x=='})) })
  const store = createStore(memory(), seed); store.save(ctx.s)
  const r = store.load()
  assert.equal(r.status, 'loaded', r.error)
})
test('G03: troca, remoção, atualização e encerramento de marcos', async () => {
  const ctx = await imported(), marks = () => ctx.s.milestones.filter(m => m.p === ctx.p)
  const id = ctx.node('Épico').id, first = marks()[0]
  first.approval = 'approved'
  again(ctx, (_, item) => { item('Épico').milestone = {id: 'M_2', title: 'v2', state: 'OPEN'} })
  assert.deepEqual(marks().map(m => [m.title, m.members.length]), [['v1', 0], ['v2', 1]])
  assert.equal(marks()[0].availability, 'unlinked'); assert.equal(marks()[0].approval, 'approved', 'aprovação local preservada')
  again(ctx, (_, item) => { item('Épico').milestone = {id: 'M_1', title: 'v1 renomeado', state: 'CLOSED', closedAt: '2026-12-01T00:00:00Z', progressPercentage: 50} })
  assert.deepEqual([marks()[0].title, marks()[0].externalState, marks()[0].externalProgress, marks()[0].availability, marks()[0].members], ['v1 renomeado', 'closed', 50, 'available', [id]])
  again(ctx, (_, item) => { item('Épico').milestone = null })
  assert.ok(marks().every(m => !m.members.includes(id)))
  assert.equal(ctx.node('Épico').parent, ctx.p)
})
test('consulta parcial não remove associações de itens não consultados', async () => {
  const ctx = await imported(), before = ctx.s.milestones.find(m => m.p === ctx.p).members.slice()
  again(ctx, snap => { snap.items = snap.items.filter(i => i.title !== 'Épico'); snap.complete = false })
  assert.deepEqual(ctx.s.milestones.find(m => m.p === ctx.p).members, before)
})
test('G04: dependência externa resolvida, pendente e desconhecida', async () => {
  const ctx = await imported(), to = () => ctx.node('Dependente').id
  // Isola o impedimento por dependência: Triagem sem mapeamento exige dados antes de recomendar.
  const set = blockers => again(ctx, (_, item) => { item('Dependente').fields.find(f => f.name === 'Status').value = 'Todo'; item('Dependente').blockedBy = blockers })
  const dep = () => ctx.deps().find(d => d.external && d.to === to())
  const group = () => Object.entries(nextActions(ctx.s, ctx.p).groups).find(([, list]) => list.some(i => i.node.id === to()))[0]
  set([ref(9, 'I_X', 'outra/lib', {state: 'OPEN'})]); assert.deepEqual([dep().resolution, group()], ['pending', 'waiting_deps'])
  set([ref(9, 'I_X', 'outra/lib', {state: 'CLOSED', stateReason: 'COMPLETED'})]); assert.deepEqual([dep().resolution, dep().resolved, group()], ['resolved', true, 'ready'])
  set([ref(9, 'I_X', 'outra/lib', {state: 'CLOSED', stateReason: 'NOT_PLANNED'})]); assert.deepEqual([dep().resolution, group()], ['unknown', 'waiting_deps'])
  set([ref(9, 'I_X', 'outra/lib', {state: null})]); assert.equal(dep().resolution, 'unknown')
  assert.ok(dep().checkedAt); assert.equal(ctx.node('Dependente').blocked, null)
  set([]); assert.equal(dep(), undefined)
})
test('bloqueadores ocultos viram dependência desconhecida', async () => {
  const {deps, node} = await imported({hiddenBlocker: true})
  assert.ok(deps().some(d => d.to === node('Dependente').id && d.resolution === 'unknown'))
})
test('mais bloqueadores que uma página usam REST e falha marca parcial sem apagar relações', async () => {
  const ok = await sync({manyBlockers: true})
  assert.equal(ok.complete, true); assert.equal(ok.items.find(i => i.title === 'Dependente').blockedBy.length, 2)
  const ctx = await imported({manyBlockers: true}), count = ctx.deps().length
  const broken = await sync({manyBlockers: true, failRest: true})
  assert.equal(broken.complete, false); assert.ok(broken.errors.length)
  applyImport(ctx.s, broken)
  assert.equal(ctx.deps().length, count)
})
test('consulta completa por item remove vínculo antigo mesmo quando outro item é parcial', async () => {
  const ctx = await imported()
  again(ctx, (snap, item) => { snap.complete = false; item('Dependente').blockedBy = [] })
  assert.equal(ctx.deps().filter(d => d.to === ctx.node('Dependente').id).length, 0)
})
test('G05: pai e sub-issues fora do Project ficam como referência, sem criar tarefas', async () => {
  const ctx = await imported(), count = ctx.s.nodes.length
  again(ctx, (_, item) => { Object.assign(item('Dependente'), {parent: ref(50, 'I_OUT', 'outra/lib', {title: 'Pai externo'}), parentNodeId: 'I_OUT'}); item('Épico').subIssuesTotal = 3 })
  assert.equal(ctx.node('Dependente').parent, ctx.p); assert.equal(ctx.node('Dependente').parentOutside.title, 'Pai externo')
  assert.equal(ctx.node('Épico').childrenOutside, 2); assert.equal(ctx.s.nodes.length, count)
  again(ctx, () => {}); assert.equal(ctx.node('Dependente').parentOutside, null)
})
test('hierarquia em vários níveis, mudança de pai e consulta parcial', async () => {
  const ctx = await imported(), set = (child, parent, extra) => again(ctx, (snap, item) => { Object.assign(item(child), {parentNodeId: parent && item(parent).nodeId, parent: parent && {nodeId: item(parent).nodeId}}); extra?.(snap, item) })
  set('Dependente', 'Subtarefa'); assert.equal(ctx.node('Dependente').parent, ctx.node('Subtarefa').id)
  set('Dependente', 'Épico'); assert.equal(ctx.node('Dependente').parent, ctx.node('Épico').id)
  set('Dependente', null, (snap, item) => { snap.complete = false; item('Dependente').relationsComplete = false }); assert.equal(ctx.node('Dependente').parent, ctx.node('Épico').id)
  set('Dependente', null); assert.equal(ctx.node('Dependente').parent, ctx.p)
})
test('G06: PRs em três estados, commits com vínculo e nada vira verificado', async () => {
  const ctx = await imported(), closed = ctx.node('Subtarefa')
  const list = () => ctx.s.evidence.filter(e => e.node === closed.id)
  assert.deepEqual(list().map(e => [e.type, e.externalState]).sort(), [['Commit', 'citou a Issue'], ['Commit', 'encerrou a Issue'], ['Pull Request', 'mesclado']])
  assert.ok(list().every(e => e.verification === 'imported')); assert.equal(isComplete(closed), false)
  again(ctx, (_, item) => { item('Subtarefa').pullRequests[0].state = 'CLOSED'; item('Subtarefa').pullRequests.push({id: 'PR_2', number: 11, title: 'Outro', url: 'https://github.com/acme/api/pull/11', state: 'OPEN'}) })
  assert.deepEqual(list().filter(e => e.type === 'Pull Request').map(e => e.externalState).sort(), ['aberto', 'fechado sem merge'])
  again(ctx, (_, item) => { item('Subtarefa').pullRequests = [] })
  assert.ok(list().filter(e => e.type === 'Pull Request').every(e => e.linked === false), 'histórico preservado')
})
test('PR colocado no Project é referência e não conta como tarefa', async () => {
  const {s, p, node} = await imported({pullItem: true})
  assert.equal(node('PR solto').kind, 'pull_request')
  assert.equal(progressOf(s, p).inactive, 1)
  assert.ok(!nextActions(s, p).recommended.some(i => i.node.id === node('PR solto').id))
  assert.equal(progressOf(s, node('PR solto').id).count, 0)
})
test('C03 e D01: removidos e arquivados saem do progresso ativo e das ações', async () => {
  const ctx = await imported(), count = progressOf(ctx.s, ctx.p).count, id = ctx.node('Dependente').id
  again(ctx, snap => { snap.items = snap.items.filter(i => i.title !== 'Dependente') })
  assert.equal(ctx.s.nodes.find(n => n.id === id).sync.state, 'removed')
  assert.equal(progressOf(ctx.s, ctx.p).count, count - 1); assert.equal(progressOf(ctx.s, ctx.p).inactive, 1)
  assert.ok(!Object.values(nextActions(ctx.s, ctx.p).groups).flat().some(i => i.node.id === id))
  again(ctx, (_, item) => { item('Dependente').archived = true })
  assert.equal(ctx.s.nodes.find(n => n.id === id).sync.state, 'archived'); assert.equal(progressOf(ctx.s, ctx.p).count, count - 1)
  again(ctx, () => {}); assert.equal(progressOf(ctx.s, ctx.p).count, count)
})
test('C05: falhas viram estados distintos sem excluir nada', async () => {
  const ctx = await imported(), connection = () => ctx.s.connections.find(c => c.p === ctx.p), total = ctx.s.nodes.length
  for (const [code, status, kind] of [['auth', 'Credencial expirada ou revogada', 'credential'], ['permission', 'Sem autorização', 'forbidden'], ['not_found', 'Não encontrado', 'not_found'], ['rate_limit', 'Erro temporário', 'temporary'], ['timeout', 'Erro temporário', 'temporary'], ['bad_response', 'Erro', 'error']]) {
    markSyncFailure(ctx.s, ctx.p, {code, message: 'falha'})
    assert.deepEqual([connection().status, connection().failure], [status, kind], code)
  }
  assert.equal(ctx.s.nodes.length, total)
  assert.ok(ctx.s.nodes.filter(n => n.p === ctx.p).every(n => n.sync.state === 'stale'))
  again(ctx, () => {}); assert.equal(connection().failure, null); assert.ok(ctx.node('Épico').sync.state === 'current')
})
test('em consulta parcial, o que não veio fica desatualizado', async () => {
  const ctx = await imported()
  again(ctx, snap => { snap.complete = false; snap.items = snap.items.slice(0, 1) })
  assert.equal(ctx.node('Dependente').sync.state, 'stale')
})
test('C01: mudança relevante invalida o aceite e preserva o histórico', async () => {
  for (const [label, change] of [['descrição', i => { i.body = 'novo requisito' }], ['título', i => { i.title = 'Subtarefa v2' }], ['reabertura', i => { i.state = 'OPEN'; i.stateReason = 'REOPENED'; i.fields = [] }]]) {
    const ctx = await imported(), n = ctx.node('Subtarefa')
    Object.assign(n, {review: 'approved', approval: 'approved'})
    again(ctx, (_, item) => change(item('Subtarefa')))
    assert.equal(n.review, 'not_requested', label); assert.equal(n.approval, 'awaiting', label)
    assert.ok(n.reviewStale.reason, label); assert.equal(n.acceptanceHistory.at(-1).review, 'approved', label)
    assert.ok(ctx.s.events.some(e => e.node === n.id && /Aceite desatualizado/.test(e.title)), label)
  }
})
test('mudança irrelevante não invalida; evidência nova apenas sinaliza', async () => {
  const ctx = await imported(), n = ctx.node('Subtarefa')
  n.review = 'approved'
  again(ctx, (_, item) => { item('Subtarefa').labels = [{name: 'x', color: '000000'}] })
  assert.equal(n.review, 'approved'); assert.equal(n.reviewStale, null)
  again(ctx, (_, item) => { item('Subtarefa').pullRequests.push({id: 'PR_3', number: 12, title: 'Novo', url: 'https://github.com/acme/api/pull/12', state: 'OPEN'}) })
  assert.equal(n.review, 'approved'); assert.match(n.reviewStale.reason, /evidência/i); assert.equal(n.reviewStale.invalidated, false)
})
test('repetição idêntica não gera mudanças nem duplicidades e preserva metadados do Atlas', async () => {
  const ctx = await imported(), n = ctx.node('Épico')
  n.weight = 9; n.criteria = [{id: 'c1', text: 'meu', met: false}]
  const sizes = () => JSON.stringify([ctx.s.nodes.length, ctx.s.dependencies.length, ctx.s.evidence.length, ctx.s.milestones.length])
  const before = sizes(), r = again(ctx, () => {})
  assert.deepEqual([r.added, r.updated, sizes()], [0, 0, before]); assert.equal(n.weight, 9); assert.equal(n.criteria.length, 1)
  assert.deepEqual(validate(ctx.s, ctx.s.projects.map(p => p.id)), [])
})
test('SEC01: lista de repositórios oculta itens e referências fora do escopo', async () => {
  const snap = restrictRepositories(await sync(), ['acme/web'])
  assert.ok(snap.items.some(i => i.type === 'REDACTED'))
  const text = JSON.stringify(snap)
  assert.ok(!text.includes('Subtarefa') && !text.includes('acme/api'))
  assert.equal(restrictRepositories(await sync(), []).items.filter(i => i.type === 'REDACTED').length, 0)
})
test('sincronização automática: desligada por padrão, sem sobreposição, offline e recuo', async () => {
  let scheduled = null, online = true, runs = 0, release, mode = 'ok'
  const auto = createAutoSync({run: () => { runs++; return new Promise((ok, no) => { release = () => mode === 'ok' ? ok() : no(Object.assign(Error('x'), {code: mode, retryAfter: mode === 'rate_limit' ? 900 : null})) }) }, isOnline: () => online,
    setTimer: (fn, ms) => (scheduled = {fn, ms}), clearTimer: () => { scheduled = null }})
  assert.equal(auto.enabled, false); assert.equal(scheduled, null)
  const fire = () => { const {fn} = scheduled; scheduled = null; return fn() }
  auto.configure({enabled: true, minutes: 0.1}); assert.equal(scheduled.ms, 60000, 'mínimo de 1 minuto')
  const first = fire(), second = auto.runNow(); assert.equal(runs, 1); release(); await first; await second
  online = false; await fire(); assert.equal(runs, 1); assert.equal(auto.status, 'offline')
  online = true; mode = 'timeout'; let p = fire(); release(); await p; assert.equal(scheduled.ms, 120000)
  mode = 'rate_limit'; p = fire(); release(); await p; assert.equal(scheduled.ms, 900000)
  mode = 'auth'; p = fire(); release(); await p; assert.equal(scheduled, null); assert.equal(auto.status, 'stopped')
  auto.configure({enabled: true, minutes: 5}); auto.pause(); assert.equal(scheduled, null)
})

test('SEC01: PRs e commits de repositório não autorizado não saem do servidor', async () => {
  const snap = await sync()
  const epic = snap.items.find(i => i.title === 'Épico')
  epic.pullRequests = [{id: 'P', number: 1, title: 'segredo do outro repo', url: 'https://github.com/acme/api/pull/1', state: 'OPEN'}]
  epic.commits = [{oid: 'c'.repeat(40), url: 'https://github.com/acme/api/commit/abc', message: 'mensagem do outro repo', relation: 'references'}]
  assert.ok(!JSON.stringify(restrictRepositories(snap, ['acme/web'])).includes('outro repo'))
})
