import {test} from 'node:test'
import assert from 'node:assert/strict'
import {GitHubClient, GitHubError} from '../server/github/client.mjs'
import {RealGitHubProvider, MockGitHubProvider, OPERATIONS, WRITE_OPERATIONS} from '../server/github/provider.mjs'
import {applyImport, previewImport, DEFAULT_MAPPING, markSyncFailure} from '../dist/domain/sync.mjs'
import {validate} from '../dist/domain/validate.mjs'
import {progressOf} from '../dist/domain/progress.mjs'
import {isComplete} from '../dist/domain/states.mjs'
import {seed} from '../dist/model.mjs'
import {fixtureFetch, response} from './fixtures/github.mjs'

const client = (fetch, extra = {}) => new GitHubClient({token: 'ghp_SEGREDO123', fetch, sleep: async () => {}, ...extra})
const provider = options => new RealGitHubProvider(client(fixtureFetch(options)))
const valid = s => validate(s, s.projects.map(p => p.id))

test('REST pagina pelo cabeçalho Link e envia a versão da API', async () => {
  const calls = []
  const c = client(async (url, init) => { calls.push([url, init]); return calls.length === 1 ? response([1], {headers: {link: '<https://api.github.com/user/repos?page=2>; rel="next"'}}) : response([2]) })
  assert.deepEqual((await c.paginate('/user/repos')).items, [1, 2])
  assert.equal(calls[0][1].headers['X-GitHub-Api-Version'], '2026-03-10'); assert.equal(calls[0][1].method, 'GET')
})
test('paginação não segue outro host', async () => {
  let calls = 0
  const r = await client(async () => (calls++, response([1], {headers: {link: '<https://mal.test/x>; rel="next"'}}))).paginate('/user/repos')
  assert.equal(r.complete, false); assert.deepEqual(r.items, [1]); assert.equal(calls, 1)
})
test('401, 403, 404 e limite viram códigos distintos sem vazar o token', async () => {
  for (const [status, headers, code] of [[401, {}, 'auth'], [403, {}, 'permission'], [404, {}, 'not_found'], [403, {'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '9999999999'}, 'rate_limit']]) {
    const c = client(async () => response({message: 'x ghp_SEGREDO123'}, {status, headers}))
    await assert.rejects(c.rest('/user'), e => e instanceof GitHubError && e.code === code && !(e.message + JSON.stringify(c.errors)).includes('SEGREDO'))
  }
})
test('retry com backoff em 502 e desistência controlada', async () => {
  let n = 0
  const waits = []
  const c = client(async () => (++n < 3 ? response({}, {status: 502}) : response({ok: 1})), {sleep: async ms => waits.push(ms)})
  assert.deepEqual((await c.rest('/user')).data, {ok: 1}); assert.ok(waits[1] > waits[0])
  n = -99
  await assert.rejects(c.rest('/x'), {code: 'unavailable'})
})
test('timeout e cancelamento', async () => {
  const hang = (url, {signal}) => new Promise((_, reject) => { if (signal.aborted) reject(signal.reason); signal.addEventListener('abort', () => reject(signal.reason)) })
  const keepAlive = setTimeout(() => {}, 1000)
  await assert.rejects(client(hang, {timeout: 5, retries: 0}).rest('/user'), {code: 'timeout'})
  const a = new AbortController(); a.abort()
  await assert.rejects(client(hang).rest('/user', {signal: a.signal}), {code: 'cancelled'})
  clearTimeout(keepAlive)
})
test('GraphQL: limite com status 200 e resposta parcial', async () => {
  const limited = client(async () => response({errors: [{type: 'RATE_LIMITED', message: 'x'}]}, {headers: {'x-ratelimit-remaining': '0'}}))
  await assert.rejects(limited.graphql('query{viewer{login}}'), {code: 'rate_limit'})
  const r = await client(async () => response({data: {a: 1}, errors: [{message: 'campo restrito'}]})).graphql('query{a}')
  assert.equal(r.partial, true); assert.deepEqual(r.data, {a: 1})
})
test('cliente recusa mutações e endereços fora da API', async () => {
  let calls = 0
  const c = client(async () => (calls++, response({})))
  await assert.rejects(c.graphql('mutation { x }'), {code: 'read_only'})
  await assert.rejects(c.rest('https://mal.test/'), {code: 'invalid_path'})
  assert.equal(calls, 0)
})
test('provedores compartilham o contrato e recusam escrita', async () => {
  for (const p of [provider(), new MockGitHubProvider()]) {
    for (const op of OPERATIONS) assert.equal(typeof p[op], 'function', op)
    for (const op of WRITE_OPERATIONS) await assert.rejects(p[op]({}), {code: 'write_disabled'})
  }
})
test('sincronização percorre todas as páginas e normaliza vários repositórios', async () => {
  const snap = await provider().syncProject('PVT_1')
  assert.equal(snap.complete, true); assert.equal(snap.items.length, 4)
  assert.deepEqual([...new Set(snap.items.map(i => i.repository).filter(Boolean))].sort(), ['acme/api', 'acme/web'])
  assert.equal(snap.items[1].parentNodeId, 'I_1'); assert.deepEqual(snap.items[2].blockedBy.map(b => [b.nodeId, b.ref, b.state]), [['I_2', 'acme/api#2', 'CLOSED']])
})
test('falha em uma relação marca a sincronização como parcial', async () => {
  const snap = await provider({fail: '/issues/3/dependencies/blocked_by'}).syncProject('PVT_1')
  assert.equal(snap.complete, false); assert.ok(snap.errors.length)
})
test('mapeamento: fechada não é aprovada e marco não vira pai', async () => {
  const s = seed(), r = applyImport(s, await provider().syncProject('PVT_1'))
  const by = t => s.nodes.find(n => n.p === r.projectId && n.title === t)
  assert.equal(by('Épico').parent, r.projectId); assert.equal(by('Subtarefa').parent, by('Épico').id)
  const closed = by('Subtarefa')
  assert.deepEqual([closed.execution, closed.approval, closed.review, isComplete(closed)], ['executed', 'not_required', 'not_requested', false])
  assert.equal(by('Rascunho').preliminary, true); assert.equal(by('Dependente').progress, null)
  assert.notEqual(by('Épico').external.issueId, by('Épico').external.projectItemId)
  assert.deepEqual(valid(s), [])
  assert.equal(s.projects.at(-1).origin, 'github'); assert.equal(s.milestones.filter(m => m.p === r.projectId).length, 1)
  assert.equal(s.evidence.filter(e => e.p === r.projectId)[0].verification, 'imported')
})
test('importação idempotente preserva IDs e metadados do Atlas', async () => {
  const snap = await provider().syncProject('PVT_1'), s = seed(), first = applyImport(s, snap)
  const n = s.nodes.find(x => x.title === 'Épico' && x.p === first.projectId), id = n.id
  n.weight = 7; n.priority = 1
  const sizes = () => [s.nodes.length, s.dependencies.length, s.evidence.length, s.milestones.length, s.projects.length]
  const before = sizes(), again = applyImport(s, structuredClone(snap))
  assert.equal(again.projectId, first.projectId); assert.deepEqual([again.added, again.updated], [0, 0]); assert.deepEqual(sizes(), before)
  assert.deepEqual([n.id, n.weight, n.priority], [id, 7, 1])
  assert.ok(progressOf(s, first.projectId).count > 0)
})
test('ausência só vira remoção quando a sincronização é completa', async () => {
  const snap = await provider().syncProject('PVT_1'), s = seed(), r = applyImport(s, snap)
  const mine = () => s.nodes.filter(n => n.p === r.projectId)
  const fewer = {...structuredClone(snap), items: snap.items.slice(0, 2)}
  applyImport(s, {...structuredClone(fewer), complete: false, errors: ['x']})
  assert.ok(mine().every(n => n.sync.state !== 'removed'))
  applyImport(s, fewer)
  assert.equal(mine().filter(n => n.sync.state === 'removed').length, 2); assert.equal(mine().length, 4)
})
test('acesso revogado mantém os dados e marca como desatualizados', async () => {
  const s = seed(), r = applyImport(s, await provider().syncProject('PVT_1')), count = s.nodes.length
  markSyncFailure(s, r.projectId, {code: 'auth', message: 'revogado'})
  assert.equal(s.nodes.length, count); assert.equal(s.connections.find(c => c.p === r.projectId).status, 'Credencial expirada ou revogada')
  assert.ok(s.nodes.filter(n => n.p === r.projectId).every(n => n.sync.state === 'stale'))
})
test('item redigido fica fora do escopo e a prévia não altera o estado', async () => {
  const snap = await provider({redacted: true}).syncProject('PVT_1'), s = seed(), before = JSON.stringify(s)
  const preview = previewImport(s, snap, DEFAULT_MAPPING)
  assert.equal(JSON.stringify(s), before); assert.equal(preview.redacted, 1); assert.ok(preview.statuses.includes('In Progress'))
  assert.deepEqual(preview.issues, [])
})
test('dados importados não alteram os demonstrativos', async () => {
  const s = seed(), demo = JSON.stringify(s.nodes), r = applyImport(s, await provider().syncProject('PVT_1'))
  assert.equal(JSON.stringify(s.nodes.filter(n => n.p !== r.projectId)), demo)
})
