// Fase H: paginação, falhas isoladas, transferência de Issue, bloqueio legado, CI como evidência e sincronização persistente.
import test from 'node:test'
import assert from 'node:assert/strict'
import {GitHubClient} from '../server/github/client.mjs'
import {RealGitHubProvider} from '../server/github/provider.mjs'
import {applyImport} from '../dist/domain/sync.mjs'
import {importCiResults, removeLegacyBlock} from '../dist/domain/ops.mjs'
import {isComplete} from '../dist/domain/states.mjs'
import {demoSnapshot} from '../dist/data/github-demo.mjs'
import {seed} from '../dist/model.mjs'
import {fixtureFetch, response} from './fixtures/github.mjs'
import {startHermes} from './helpers/v04-http.mjs'

const SHA = 'c'.repeat(40), HEAD = 'd'.repeat(40)
const pageOf = (nodes, next) => ({totalCount: nodes.length, pageInfo: {hasNextPage: !!next, endCursor: next || null}, nodes})
const label = name => ({name, color: '999999'})

// Um item com labels e campos além da primeira página; "broken" faz a continuação falhar.
function pagedFetch({broken = null, calls = []} = {}) {
  const issue = {__typename: 'Issue', id: 'I_1', number: 1, title: 'Grande', url: 'https://github.com/acme/web/issues/1', state: 'OPEN', repository: {id: 'R', nameWithOwner: 'acme/web'}, labels: pageOf([label('um')], 'L1'), assignees: pageOf([{login: 'a'}], 'A1')}
  const item = {id: 'PVTI_1', type: 'ISSUE', updatedAt: '2026-11-30T10:00:00Z', fieldValues: pageOf([], 'F1'), content: issue}
  return async (url, init) => {
    const {query, variables} = JSON.parse(init.body)
    calls.push(variables)
    if (query.includes('items(')) return response({data: {node: {id: 'PVT_1', title: 'P', items: {pageInfo: {hasNextPage: false}, nodes: [item]}}}})
    const list = /\b(labels|assignees|fieldValues)\(first: 100/.exec(query)?.[1]
    if (list === broken) return response({data: {node: null}, errors: [{type: 'FORBIDDEN'}]})
    if (list === 'labels') return response({data: {node: {labels: variables.cursor === 'L1' ? pageOf([label('dois')], 'L2') : pageOf([label('três')])}}})
    if (list === 'assignees') return response({data: {node: {assignees: pageOf([{login: 'b'}])}}})
    if (list === 'fieldValues') return response({data: {node: {fieldValues: pageOf([{__typename: 'ProjectV2ItemFieldSingleSelectValue', name: 'In Progress', field: {id: 'S', name: 'Status'}}])}}})
    return response({message: 'inesperado'}, {status: 500})
  }
}
const provider = fetch => new RealGitHubProvider(new GitHubClient({token: 'token-ficticio', fetch, sleep: async () => {}}))

test('as listas truncadas são paginadas até o fim e a consulta fica completa', async () => {
  const snapshot = await provider(pagedFetch()).syncProject('PVT_1')
  assert.equal(snapshot.complete, true, snapshot.errors.join('; '))
  const [item] = snapshot.items
  assert.deepEqual(item.labels.map(l => l.name), ['um', 'dois', 'três'])
  assert.deepEqual(item.assignees, ['a', 'b'])
  assert.deepEqual(item.fields.map(f => f.value), ['In Progress'])
  assert.deepEqual(item.truncated, [])
})

test('falha ao paginar uma lista fica isolada nela', async () => {
  const snapshot = await provider(pagedFetch({broken: 'assignees'})).syncProject('PVT_1')
  assert.equal(snapshot.complete, false)
  const [item] = snapshot.items
  assert.deepEqual(item.truncated, ['assignees'])
  assert.equal(item.labels.length, 3)
  assert.match(snapshot.errors.join(' '), /assignees/)
})

test('a paginação tem teto: uma lista sem fim continua marcada como truncada', async () => {
  const base = pagedFetch()
  const endless = async (url, init) => /labels\(first: 100/.test(JSON.parse(init.body).query)
    ? response({data: {node: {labels: pageOf([label('x')], 'mais')}}}) : base(url, init)
  const snapshot = await provider(endless).syncProject('PVT_1')
  assert.equal(snapshot.complete, false)
  assert.ok(snapshot.items[0].truncated.includes('labels'))
})

test('Issue transferida entre repositórios mantém o nó e os registros locais', () => {
  const s = seed(), first = demoSnapshot()
  const {projectId: p} = applyImport(s, first)
  const before = s.nodes.find(n => n.p === p && n.external.nodeId === 'DEMO_ISSUE_3')
  Object.assign(before, {weight: 7, criteria: [{id: 'c-local', text: 'critério local', met: false}]})
  const moved = demoSnapshot()
  Object.assign(moved.items[2], {nodeId: 'DEMO_ISSUE_3_NOVA', repository: 'demo/api', number: 40})
  const result = applyImport(s, moved)
  const nodes = s.nodes.filter(n => n.p === p)
  assert.equal(result.added, 0)
  const after = nodes.find(n => n.external.nodeId === 'DEMO_ISSUE_3_NOVA')
  assert.deepEqual([after.id, after.weight, after.criteria.length, after.external.repository], [before.id, 7, 1, 'demo/api'])
  assert.deepEqual(after.external.previousIdentities.map(x => [x.nodeId, x.repository, x.issueNumber]), [['DEMO_ISSUE_3', 'demo/web', 3]])
  assert.equal(nodes.length, first.items.length)
  assert.ok(s.events.some(e => e.p === p && /Identidade externa alterada/.test(e.title)))
  applyImport(s, moved)
  assert.equal(s.nodes.filter(n => n.p === p).length, first.items.length)
})

test('o bloqueio sem origem no GitHub pode ser removido, com justificativa e histórico', () => {
  const s = seed()
  const {projectId: p} = applyImport(s, demoSnapshot())
  const node = s.nodes.find(n => n.p === p && n.external.nodeId === 'DEMO_ISSUE_3')
  assert.throws(() => removeLegacyBlock(s, node.id, 'sem bloqueio'))
  node.blocked = {reason: 'bloqueio antigo de um backup'}
  assert.throws(() => removeLegacyBlock(s, node.id, '  '))
  removeLegacyBlock(s, node.id, 'conferido com a equipe')
  assert.equal(node.blocked, null)
  const event = s.events[0]
  assert.deepEqual([event.node, event.reason, event.before], [node.id, 'conferido com a equipe', 'bloqueio antigo de um backup'])
  node.blocked = {reason: 'Status "Blocked" no GitHub', source: 'github'}
  assert.throws(() => removeLegacyBlock(s, node.id, 'não pode'))
})

test('resultado de CI entra como evidência importada, sem verificar nem aprovar', () => {
  const s = seed(), {projectId: p} = applyImport(s, demoSnapshot())
  const node = s.nodes.find(n => n.p === p && n.external.nodeId === 'DEMO_ISSUE_2')
  const runs = [{name: 'Testes', status: 'completed', conclusion: 'success', url: 'https://github.com/demo/api/actions/runs/1/job/2', app: 'github-actions', completedAt: '2026-11-30T10:00:00Z'},
    {name: 'Externo', status: 'in_progress', conclusion: null, url: 'https://github.com/demo/api/runs/3', app: 'outro-app'},
    {name: 'Link hostil', status: 'completed', conclusion: 'success', url: 'javascript:alert(1)', app: 'github-actions'}]
  const input = {repository: 'demo/api', sha: SHA, pullRequest: 9, runs}
  const before = {review: node.review, approval: node.approval, complete: isComplete(node)}
  const first = importCiResults(s, node.id, input)
  assert.deepEqual([first.added, first.skipped], [2, 1])
  const evidence = s.evidence.filter(e => e.node === node.id && e.commit === SHA)
  assert.deepEqual(evidence.map(e => [e.type, e.origin, e.verification, e.externalState]), [['Teste automatizado', 'GitHub Actions', 'imported', 'success'], ['Teste automatizado', 'GitHub', 'imported', 'in_progress']])
  assert.deepEqual([evidence[0].repository, evidence[0].pullRequest], ['demo/api', 9])
  assert.deepEqual({review: node.review, approval: node.approval, complete: isComplete(node)}, before)
  runs[1] = {...runs[1], status: 'completed', conclusion: 'failure'}
  assert.deepEqual([importCiResults(s, node.id, input).added, s.evidence.filter(e => e.node === node.id && e.commit === SHA).length], [0, 2])
  assert.equal(s.evidence.find(e => e.ref === runs[1].url).externalState, 'failure')
  // A reconciliação de PRs e commits não desvincula o que veio do CI.
  applyImport(s, demoSnapshot())
  assert.ok(s.evidence.filter(e => e.node === node.id && e.commit === SHA).every(e => e.linked !== false))
})

// Servidor em modo readonly com o GitHub substituído: item 2 tem o PR #9 em acme/api.
function readonlyFetch(log = [], {fail = () => false} = {}) {
  const base = fixtureFetch()
  return async (url, init) => {
    const {pathname} = new URL(url)
    log.push(pathname + ' ' + (init?.method || 'GET') + (init?.body && /mutation/i.test(init.body) ? ' MUTAÇÃO' : ''))
    if (fail()) return response({message: 'indisponível'}, {status: 503})
    if (pathname === '/repos/acme/api/pulls/9') return response({number: 9, head: {sha: HEAD}})
    if (pathname === '/repos/acme/api/commits/' + HEAD + '/check-runs') return response({total_count: 1, check_runs: [{name: 'build', status: 'completed', conclusion: 'success', html_url: 'https://github.com/acme/api/actions/runs/7/job/8', app: {slug: 'github-actions'}, completed_at: '2026-11-30T10:00:00Z'}]})
    return base(url, init)
  }
}
const readonly = {ATLAS_GITHUB_MODE: 'readonly', GITHUB_TOKEN: 'token-ficticio-de-teste'}

test('a sincronização do servidor persiste o resultado, registra sucesso e falha e não se sobrepõe', async t => {
  const calls = []
  let broken = false
  const base = readonlyFetch(calls, {fail: () => broken})
  // A resposta externa demora o bastante para os dois pedidos se sobreporem.
  const slow = async (url, init) => { await new Promise(r => setTimeout(r, 150)); return base(url, init) }
  const hermes = await startHermes(t, {env: readonly, options: {fetch: slow}})
  const [a, b] = await Promise.all([hermes.owner('/api/hermes/sync', {body: {externalProjectId: 'PVT_1'}}), hermes.owner('/api/hermes/sync', {body: {externalProjectId: 'PVT_1'}})])
  assert.equal(a.status, 200, a.text)
  assert.deepEqual(a.json, b.json)
  assert.equal(calls.filter(c => c.startsWith('/graphql')).length, 2, 'duas páginas, uma única consulta')
  const p = a.json.projectId
  let state = (await hermes.owner('/api/hermes/state')).json.state
  assert.equal(state.nodes.filter(n => n.p === p).length, 4)
  const [ok] = (await hermes.owner('/api/hermes/sync')).json.sync
  assert.equal(ok.status, 'success'); assert.ok(ok.lastSuccess)
  broken = true
  assert.equal((await hermes.owner('/api/hermes/sync', {body: {project: p}})).status, 502)
  const [failed] = (await hermes.owner('/api/hermes/sync')).json.sync
  assert.deepEqual([failed.status, failed.failureCode, failed.lastSuccess], ['failed', 'unavailable', ok.lastSuccess])
  state = (await hermes.owner('/api/hermes/state')).json.state
  assert.ok(state.nodes.filter(n => n.p === p).every(n => n.sync.state === 'stale'), 'falha não é exclusão')
  assert.ok(!calls.some(c => c.includes('MUTAÇÃO') || / (PATCH|PUT|DELETE)$/.test(c)), 'nenhuma escrita externa')
})

test('resposta de sincronização pedida antes de uma restauração é descartada', async t => {
  let release, started
  const gate = new Promise(resolve => release = resolve), entered = new Promise(resolve => started = resolve)
  let held = false
  const base = readonlyFetch()
  const hermes = await startHermes(t, {env: readonly, options: {fetch: async (url, init) => { if (held) { started(); await gate } return base(url, init) }}})
  held = true
  const pending = hermes.owner('/api/hermes/sync', {body: {externalProjectId: 'PVT_1'}})
  await entered
  assert.equal((await hermes.owner('/api/hermes/replace', {body: {demo: true}})).status, 200)
  held = false
  release()
  const result = await pending
  assert.equal(result.status, 409)
  assert.equal(result.json.error.code, 'stale_state')
  assert.equal((await hermes.owner('/api/hermes/state')).json.state.projects.length, 4)
})

test('o CI só é consultado para commits e PRs já vinculados ao item', async t => {
  const calls = []
  const hermes = await startHermes(t, {env: readonly, options: {fetch: readonlyFetch(calls)}})
  const {projectId: p} = (await hermes.owner('/api/hermes/sync', {body: {externalProjectId: 'PVT_1'}})).json
  const state = (await hermes.owner('/api/hermes/state')).json.state
  const node = state.nodes.find(n => n.p === p && n.pullRequests?.length)
  const imported = await hermes.owner('/api/hermes/ci', {body: {project: p, node: node.id, pullRequest: 9}})
  assert.equal(imported.status, 200, imported.text)
  assert.equal(imported.json.added, 1)
  const evidence = (await hermes.owner('/api/hermes/state')).json.state.evidence.find(e => e.commit === HEAD)
  assert.deepEqual([evidence.verification, evidence.origin, evidence.repository, evidence.pullRequest], ['imported', 'GitHub Actions', 'acme/api', 9])
  const before = calls.length
  for (const body of [{pullRequest: 1234}, {commit: SHA}, {commit: 'nao-e-hash'}, {}]) assert.equal((await hermes.owner('/api/hermes/ci', {body: {project: p, node: node.id, ...body}})).status, 404, JSON.stringify(body))
  assert.equal(calls.length, before, 'nada fora do vínculo chega ao GitHub')
  const observer = await hermes.member('olga', {[p]: 'observer'})
  assert.equal((await observer('/api/hermes/ci', {body: {project: p, node: node.id, pullRequest: 9}})).status, 403)
  const outsider = await hermes.member('bia', {orion: 'collaborator'})
  assert.equal((await outsider('/api/hermes/ci', {body: {project: p, node: node.id, pullRequest: 9}})).status, 404)
})
