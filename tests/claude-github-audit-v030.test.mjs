// Regressões da auditoria cruzada da Frente A (GitHub e operações), executada pelo Claude. Fixtures sintéticas.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import test from 'node:test'
import {seed} from '../dist/model.mjs'
import {applyImport} from '../dist/domain/sync.mjs'
import {syncAll} from '../dist/domain/autosync.mjs'
import {restrictRepositories} from '../server/github/provider.mjs'
import {createApp, readConfig} from '../server/app.mjs'

const item = extra => ({itemId: 'PVTI_' + extra.nodeId, type: 'ISSUE', archived: false, updatedAt: '2026-11-01T00:00:00Z', fields: [{name: 'Status', type: 'single_select', value: 'Todo'}],
  body: '', labels: [], assignees: [], pullRequests: [], commits: [], blockedBy: [], hiddenBlockers: 0, truncated: [], relationsComplete: true, repository: 'acme/web', ...extra})
const snapshot = items => ({source: 'github', origin: 'github', project: {nodeId: 'PVT_AUD', title: 'Auditoria', url: 'https://github.com/orgs/acme/projects/1', closed: false},
  items, complete: true, errors: [], fetchedAt: '2026-11-30T00:00:00Z'})

test('COD-AUD-001: PR fechado sem merge é cancelado, PR mesclado é executado e PR aberto segue o Status', () => {
  const s = seed()
  const r = applyImport(s, snapshot([
    item({nodeId: 'PR_closed', type: 'PULL_REQUEST', title: 'Fechado', state: 'CLOSED', number: 1}),
    item({nodeId: 'PR_merged', type: 'PULL_REQUEST', title: 'Mesclado', state: 'MERGED', number: 2}),
    item({nodeId: 'PR_open', type: 'PULL_REQUEST', title: 'Aberto', state: 'OPEN', number: 3, fields: [{name: 'Status', type: 'single_select', value: 'In Progress'}]}),
    item({nodeId: 'I_done', title: 'Issue concluída', state: 'CLOSED', stateReason: 'COMPLETED', number: 4}),
    item({nodeId: 'I_np', title: 'Issue não planejada', state: 'CLOSED', stateReason: 'NOT_PLANNED', number: 5})
  ]))
  const execution = title => s.nodes.find(n => n.p === r.projectId && n.title === title).execution
  assert.deepEqual(['Fechado', 'Mesclado', 'Aberto', 'Issue concluída', 'Issue não planejada'].map(execution), ['cancelled', 'executed', 'in_progress', 'executed', 'cancelled'])
  // Reabrir o PR fechado volta a seguir o Status do Project.
  const again = applyImport(s, snapshot([item({nodeId: 'PR_closed', type: 'PULL_REQUEST', title: 'Fechado', state: 'OPEN', number: 1})]))
  assert.equal(s.nodes.find(n => n.p === again.projectId && n.title === 'Fechado').execution, 'not_started')
})

test('COD-AUD-002: pai fora dos repositórios autorizados fica sinalizado, sem expor título nem referência', () => {
  const child = item({nodeId: 'I_child', title: 'Filho', number: 7, parentNodeId: 'I_parent',
    parent: {nodeId: 'I_parent', ref: 'acme/secreto#9', title: 'Pai secreto', repository: 'acme/secreto', url: 'https://github.com/acme/secreto/issues/9'}})
  const restricted = restrictRepositories(snapshot([child]), ['acme/web'])
  assert.ok(!JSON.stringify(restricted).includes('secreto'))
  const s = seed(), r = applyImport(s, restricted)
  const node = s.nodes.find(n => n.p === r.projectId && n.title === 'Filho')
  assert.equal(node.parent, r.projectId)
  assert.equal(node.parentOutside?.hidden, true)
  assert.equal(node.parentOutside.title, null)
  assert.equal(node.parentOutside.url, null)
})

test('COD-AUD-003: falha em um Project não interrompe a atualização dos demais', async () => {
  const done = [], fail = code => Object.assign(Error(code), {code})
  const run = async p => { if (p === 'b') throw fail('unavailable'); if (p === 'c') throw fail('auth'); done.push(p) }
  await assert.rejects(syncAll(['a', 'b', 'c', 'd'], run), error => error.code === 'auth' && error.failures.length === 2)
  assert.deepEqual(done, ['a', 'd'])
  await syncAll(['a'], run)
})

async function server(t, options = {}) {
  const key = 'chave-ficticia-de-sessao'
  const app = createApp(readConfig({ATLAS_ACCESS_KEY: key, ATLAS_MEMORY_BINDINGS: '{}'}), options)
  app.listen(0, '127.0.0.1')
  await once(app, 'listening')
  t.after(() => new Promise(resolve => app.close(resolve)))
  const base = 'http://127.0.0.1:' + app.address().port, headers = {'x-atlas-request': '1'}
  const login = async () => (await fetch(base + '/api/session', {method: 'POST', headers, body: JSON.stringify({key})})).headers.get('set-cookie').split(';')[0]
  const probe = async cookie => (await fetch(base + '/api/memory/sources?project=atlas', {headers: {...headers, cookie}})).status
  return {base, headers, login, probe}
}

test('CLA-AUD-011: sessão pode ser encerrada e o cookie é apagado', async t => {
  const {base, headers, login, probe} = await server(t)
  const cookie = await login()
  assert.equal(await probe(cookie), 200)
  const out = await fetch(base + '/api/session', {method: 'DELETE', headers: {...headers, cookie}})
  assert.equal(out.status, 200)
  assert.match(out.headers.get('set-cookie'), /atlas_session=;.*Max-Age=0/)
  assert.equal(await probe(cookie), 401)
})

test('CLA-AUD-011: sessões expiradas são descartadas e o total de sessões é limitado', async t => {
  let now = Date.parse('2026-11-30T12:00:00Z')
  const {login, probe} = await server(t, {now: () => now})
  const first = await login()
  now += 9 * 3600e3
  assert.equal(await probe(first), 401)
  const sessions = []
  for (let i = 0; i < 25; i++) sessions.push(await login())
  assert.equal(await probe(sessions[0]), 401)
  assert.equal(await probe(sessions.at(-1)), 200)
  assert.equal((await Promise.all(sessions.slice(-20).map(probe))).every(status => status === 200), true)
})

test('coexistência: GitHub readonly e Atlas Memory no mesmo servidor e na mesma sessão local', async t => {
  const {mkdtempSync, mkdirSync, writeFileSync} = await import('node:fs')
  const {rm} = await import('node:fs/promises')
  const {execFileSync} = await import('node:child_process')
  const {tmpdir} = await import('node:os')
  const path = await import('node:path')
  const {fixtureFetch} = await import('./fixtures/github.mjs')
  const root = mkdtempSync(path.join(tmpdir(), 'atlas-coexist-'))
  // REM-001: os hooks "after" rodam na ordem de registro. Remover a pasta antes de fechar o servidor falhava
  // no Windows (EBUSY: o repositório ainda em uso), o hook lançava, o servidor ficava escutando e o processo
  // do arquivo não terminava até o limite do CI. Agora: fecha o servidor, depois remove com novas tentativas.
  // IND-V04-012: no Node 22.13 do Windows o rmSync ignora maxRetries em EBUSY (falha em milissegundos); a
  // remoção assíncrona repete de fato. A causa (processo Git vivo depois da leitura) foi corrigida no produto;
  // a falha da remoção continua lançando.
  let app = null
  t.after(async () => {
    if (app) await new Promise(resolve => app.close(resolve))
    const started = Date.now()
    await rm(root, {recursive: true, force: true, maxRetries: 50, retryDelay: 100})
    if (Date.now() - started > 1000) console.log('[limpeza] pasta da coexistência liberada em ' + (Date.now() - started) + ' ms')
  })
  const git = (...args) => execFileSync('git', ['-C', root, ...args], {env: {...process.env, GIT_CONFIG_GLOBAL: '/dev/null'}})
  git('init', '-q', '-b', 'main'); git('config', 'user.email', 'a@example.test'); git('config', 'user.name', 'Auditoria'); git('config', 'commit.gpgsign', 'false')
  mkdirSync(path.join(root, 'vault')); writeFileSync(path.join(root, 'vault/nota.md'), '---\nissues:\n  - repository: acme/web\n    number: 1\n---\n# Nota vinculada\n')
  git('add', '.'); git('commit', '-qm', 'vault')
  const key = 'chave-ficticia-coexistencia', token = 'token-ficticio-coexistencia'
  app = createApp(readConfig({ATLAS_GITHUB_MODE: 'readonly', GITHUB_TOKEN: token, ATLAS_ACCESS_KEY: key,
    ATLAS_MEMORY_BINDINGS: JSON.stringify({hermes: {directory: root, projects: ['atlas'], roots: ['vault']}})}), {fetch: fixtureFetch()})
  app.listen(0, '127.0.0.1'); await once(app, 'listening')
  const base = 'http://127.0.0.1:' + app.address().port, headers = {'x-atlas-request': '1'}
  assert.equal((await fetch(base + '/api/integrations/github/capabilities', {headers})).status, 401)
  assert.equal((await fetch(base + '/api/memory/sources?project=atlas', {headers})).status, 401)
  const cookie = (await fetch(base + '/api/session', {method: 'POST', headers, body: JSON.stringify({key})})).headers.get('set-cookie').split(';')[0]
  const authed = {...headers, cookie}
  const sync = await fetch(base + '/api/integrations/github/sync', {method: 'POST', headers: {...authed, 'content-type': 'application/json'}, body: JSON.stringify({projectId: 'PVT_1'})})
  const text = await sync.text()
  assert.equal(sync.status, 200); assert.ok(!text.includes(token))
  assert.ok(JSON.parse(text).items.length > 0)
  const catalog = await fetch(base + '/api/memory/catalog?project=atlas&source=hermes', {method: 'POST', headers: {...authed, 'content-type': 'application/json'}, body: JSON.stringify({roots: ['vault']})})
  const notes = (await catalog.json()).documents
  assert.deepEqual(notes.map(n => [n.path, n.issues[0].repository, n.issues[0].number]), [['vault/nota.md', 'acme/web', 1]])
  await fetch(base + '/api/session', {method: 'DELETE', headers: authed})
  assert.equal((await fetch(base + '/api/integrations/github/capabilities', {headers: authed})).status, 401)
  assert.equal((await fetch(base + '/api/memory/sources?project=atlas', {headers: authed})).status, 401)
})
