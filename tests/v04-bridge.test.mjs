// Fase E: Hermes Local Bridge em conexão local, com repositório sintético.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp, mkdir, rm, writeFile, readFile, readdir} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {generateKeyPairSync} from 'node:crypto'
import {startHermes} from './helpers/v04-http.mjs'
import {parseMemoryBindings} from '../server/memory/api.mjs'
import {pairBridge, runBridge, createExecutor, assertCoreUrl} from '../bridge/agent.mjs'
import {signRequest, signJob, OPERATIONS} from '../server/bridge/protocol.mjs'

async function fixtureRepository(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'hermes-bridge-repo-'))
  t.after(() => rm(root, {recursive: true, force: true, maxRetries: 5}))
  const run = (...args) => execFileSync('git', ['-C', root, ...args], {encoding: 'utf8'}).trim()
  run('init', '-q', '-b', 'main'); run('config', 'user.email', 'fixture@example.test'); run('config', 'user.name', 'Fixture')
  await mkdir(path.join(root, 'vault'))
  await writeFile(path.join(root, 'vault', 'index.md'), '---\nid: IDX\n---\n# Índice da ponte\n')
  await writeFile(path.join(root, 'segredo-fora.md'), '# Fora da raiz autorizada')
  run('add', '.'); run('commit', '-q', '-m', 'Base')
  return {root, run}
}
const bindingsFor = root => parseMemoryBindings(JSON.stringify({ponte: {directory: root, label: 'Repositório da ponte', projects: ['atlas'], roots: ['vault'], initialize: 'vault'}}))
const waitFor = async (check, label) => {
  for (let i = 0; i < 200; i++) { if (await check()) return; await new Promise(r => setTimeout(r, 25)) }
  assert.fail('tempo esgotado: ' + label)
}
const memory = (session, route, {project = 'atlas', source = 'ponte', params = {}, body} = {}) =>
  session('/api/memory/' + route + '?' + new URLSearchParams({project, source, ...params}), body ? {body} : {})

async function connect(t, hermes, {pollMs = 300} = {}) {
  const {root, run} = await fixtureRepository(t)
  const stateDirectory = await mkdtemp(path.join(os.tmpdir(), 'hermes-bridge-state-'))
  const coreUrl = 'http://127.0.0.1:' + hermes.port
  const {code} = (await hermes.owner('/api/hermes/bridge/pairing', {body: {}})).json
  const identity = await pairBridge({coreUrl, code, name: 'Computador de teste', directory: stateDirectory})
  const stop = new AbortController()
  const finished = runBridge({directory: stateDirectory, bindings: bindingsFor(root), signal: stop.signal, retryMs: 50, pollMs})
  t.after(async () => { stop.abort(); await finished.catch(() => {}); await rm(stateDirectory, {recursive: true, force: true}) })
  await waitFor(async () => (await memory(hermes.owner, 'sources')).json.sources.some(s => s.source === 'ponte' && s.connected), 'ponte conectada')
  return {root, run, stateDirectory, identity, coreUrl, stop, finished, code}
}

test('a ponte só aceita endereço local ou HTTPS', () => {
  assert.doesNotThrow(() => assertCoreUrl('http://127.0.0.1:8000'))
  assert.doesNotThrow(() => assertCoreUrl('https://hermes.exemplo.test'))
  for (const url of ['http://hermes.exemplo.test', 'http://192.168.0.10:8000', 'ftp://127.0.0.1', 'https://usuario:senha@exemplo.test']) assert.throws(() => assertCoreUrl(url), undefined, url)
})

test('pareia, consulta o repositório pelo núcleo e não revela caminhos da máquina', async t => {
  const hermes = await startHermes(t)
  const {root, run} = await connect(t, hermes)
  const sources = await memory(hermes.owner, 'sources')
  const [source] = sources.json.sources
  assert.deepEqual([source.via, source.device, source.connected, source.initialize], ['bridge', 'Computador de teste', true, null])
  assert.ok(!sources.text.includes(path.basename(root)), 'o diretório não sai da máquina')
  const catalog = await memory(hermes.owner, 'catalog', {body: {roots: ['vault'], exclude: []}})
  assert.equal(catalog.status, 200, catalog.text)
  assert.deepEqual(catalog.json.documents.map(d => d.path), ['vault/index.md'])
  const document = await memory(hermes.owner, 'document', {body: {roots: ['vault'], path: 'vault/index.md'}})
  assert.match(document.json.document.body, /Índice da ponte/)
  const overview = await memory(hermes.owner, 'git')
  assert.equal(overview.json.commit, run('rev-parse', 'HEAD'))
  assert.ok(!overview.text.includes(root.replaceAll('\\', '/')))
  const compared = await memory(hermes.owner, 'compare', {params: {base: 'main', target: 'HEAD'}})
  assert.equal(compared.status, 200, compared.text)
})

test('a ponte não amplia o acesso: raízes, projetos, escrita e identidade', async t => {
  const hermes = await startHermes(t)
  const {root} = await connect(t, hermes)
  assert.equal((await memory(hermes.owner, 'initialize', {body: {}})).status, 403)
  assert.deepEqual(await readdir(path.join(root, 'vault')), ['index.md'])
  assert.equal((await memory(hermes.owner, 'catalog', {body: {roots: ['.'], exclude: []}})).status, 400)
  assert.equal((await memory(hermes.owner, 'document', {body: {roots: ['vault'], path: '../segredo-fora.md'}})).status, 404)
  assert.equal((await memory(hermes.owner, 'catalog', {project: 'orion', body: {roots: ['vault'], exclude: []}})).status, 404)
  assert.equal((await memory(hermes.owner, 'catalog', {source: 'outra', body: {roots: ['vault']}})).status, 404)
  const outsider = await hermes.member('bia', {orion: 'collaborator'})
  assert.equal((await memory(outsider, 'git')).status, 404)
  assert.equal((await outsider('/api/hermes/bridge/pairing', {body: {}})).status, 403)
  assert.equal((await outsider('/api/hermes/bridge')).status, 403)
})

test('o executor recusa pedidos fora do protocolo, mesmo assinados', async t => {
  const {root} = await fixtureRepository(t)
  const core = generateKeyPairSync('ed25519'), intruder = generateKeyPairSync('ed25519')
  const execute = createExecutor({bindings: bindingsFor(root), deviceId: 'dev-1', serverPublicKey: core.publicKey})
  const job = (patch = {}) => ({id: 'job-' + Math.random(), deviceId: 'dev-1', expiresAt: Date.now() + 30000, route: 'git', params: {project: 'atlas', source: 'ponte'}, body: null, ...patch})
  const send = (value, key = core.privateKey) => execute({job: value, signature: signJob(value, key)})
  assert.equal((await send(job())).status, 200)
  const repeated = job(); await send(repeated)
  for (const [name, result] of [
    ['assinatura de outra chave', await send(job(), intruder.privateKey)],
    ['outro dispositivo', await send(job({deviceId: 'dev-2'}))],
    ['expirado', await send(job({expiresAt: Date.now() - 1}))],
    ['repetido', await send(repeated)],
    ['escrita', await send(job({route: 'initialize'}))],
    ['rota livre', await send(job({route: '../../exec'}))],
    ['parâmetro extra', await send(job({params: {project: 'atlas', source: 'ponte', directory: 'C:/'}}))],
    ['fonte desconhecida', await send(job({params: {project: 'atlas', source: 'x'}}))]
  ]) assert.ok(result.status >= 400, name)
  assert.ok(!('initialize' in OPERATIONS))
  const altered = job(), signature = signJob(altered, core.privateKey)
  assert.ok((await execute({job: {...altered, route: 'commits'}, signature})).status >= 400)
})

test('respostas acima do limite são recusadas pela ponte', async t => {
  const {root} = await fixtureRepository(t)
  const core = generateKeyPairSync('ed25519')
  const execute = createExecutor({bindings: bindingsFor(root), deviceId: 'd', serverPublicKey: core.publicKey, maxResponseBytes: 100})
  const value = {id: 'j', deviceId: 'd', expiresAt: Date.now() + 30000, route: 'git', params: {project: 'atlas', source: 'ponte'}, body: null}
  assert.equal((await execute({job: value, signature: signJob(value, core.privateKey)})).status, 413)
})

test('o núcleo recusa requisições sem assinatura válida, antigas ou repetidas', async t => {
  const hermes = await startHermes(t)
  const {stateDirectory, code, coreUrl} = await connect(t, hermes)
  const identity = JSON.parse(await readFile(path.join(stateDirectory, 'identity.json'), 'utf8'))
  const anonymous = hermes.agent()
  assert.equal((await anonymous('/api/bridge/poll', {body: {sources: []}})).status, 401)
  assert.equal((await anonymous('/api/bridge/pair', {body: {code, name: 'reuso', publicKey: identity.publicKey}})).status, 401, 'código de uso único')
  const body = JSON.stringify({jobId: 'job-inexistente', status: 200, data: {}})
  const headers = signRequest({deviceId: identity.deviceId, privateKey: identity.privateKey, method: 'POST', route: '/api/bridge/result', body})
  assert.equal((await anonymous('/api/bridge/result', {body, headers})).status, 404, 'assinatura válida, pedido inexistente')
  assert.equal((await anonymous('/api/bridge/result', {body, headers})).status, 401, 'repetição')
  assert.equal((await anonymous('/api/bridge/result', {body: body + ' ', headers: signRequest({deviceId: identity.deviceId, privateKey: identity.privateKey, method: 'POST', route: '/api/bridge/result', body})})).status, 401, 'corpo alterado')
  const old = signRequest({deviceId: identity.deviceId, privateKey: identity.privateKey, method: 'POST', route: '/api/bridge/result', body, time: Date.now() - 10 * 60e3})
  assert.equal((await anonymous('/api/bridge/result', {body, headers: old})).status, 401, 'antiga')
  assert.ok(coreUrl)
})

test('código de pareamento expira', async t => {
  let time = Date.parse('2026-11-30T12:00:00Z')
  const hermes = await startHermes(t, {options: {now: () => time}})
  const {code} = (await hermes.owner('/api/hermes/bridge/pairing', {body: {}})).json
  time += 11 * 60e3
  await assert.rejects(pairBridge({coreUrl: 'http://127.0.0.1:' + hermes.port, code, name: 'tarde', directory: path.join(hermes.directory, 'p')}), /pareamento/i)
})

test('revogar o dispositivo encerra a ponte e retira as fontes; a atividade fica registrada', async t => {
  const hermes = await startHermes(t)
  const {identity, finished, stateDirectory} = await connect(t, hermes)
  await memory(hermes.owner, 'git')
  const before = (await hermes.owner('/api/hermes/bridge')).json
  assert.equal(before.devices[0].connected, true)
  assert.ok(before.activity.some(a => a.route === 'git' && a.outcome === 'ok' && a.bytes > 0))
  assert.equal((await hermes.owner('/api/hermes/bridge/devices/' + identity.deviceId, {method: 'DELETE'})).status, 200)
  assert.equal(await finished, 'revoked')
  assert.deepEqual((await memory(hermes.owner, 'sources')).json.sources, [])
  assert.equal((await memory(hermes.owner, 'git')).status, 404)
  const log = await readFile(path.join(stateDirectory, 'atividade.log'), 'utf8')
  assert.match(log, /"route":"git"/)
  assert.ok(!log.includes('PRIVATE KEY'))
})

test('ponte desconectada responde com indisponibilidade, sem travar', async t => {
  let time = null
  const hermes = await startHermes(t, {options: {now: () => time ?? Date.now()}})
  const {stop, finished} = await connect(t, hermes)
  stop.abort()
  assert.equal(await finished, 'stopped')
  time = Date.now() + 5 * 60e3
  // A sessão continua válida: passaram só alguns minutos.
  const response = await memory(hermes.owner, 'git')
  assert.equal(response.status, 503)
  assert.equal(response.json.error.code, 'bridge_offline')
})

// REM-011 (meta-auditoria): mutações M05 e M07 passavam sem nenhum teste falhar.
test('REM-011/M05 e M07: método trocado é recusado e o dispositivo revogado cai já na autenticação', async t => {
  const hermes = await startHermes(t)
  const {stateDirectory, finished} = await connect(t, hermes)
  // "git" é uma operação GET: o mesmo nome por POST não chega ao executor.
  assert.equal((await memory(hermes.owner, 'git', {body: {}})).status, 403)
  const identity = JSON.parse(await readFile(path.join(stateDirectory, 'identity.json'), 'utf8'))
  assert.equal((await hermes.owner('/api/hermes/bridge/devices/' + identity.deviceId, {method: 'DELETE'})).status, 200)
  assert.equal(await finished, 'revoked')
  const anonymous = hermes.agent()
  for (const [route, payload] of [['/api/bridge/result', {jobId: 'job-inexistente', status: 200, data: {}}], ['/api/bridge/poll', {sources: [], waitMs: 50}]]) {
    const body = JSON.stringify(payload)
    const headers = signRequest({deviceId: identity.deviceId, privateKey: identity.privateKey, method: 'POST', route, body})
    assert.equal((await anonymous(route, {body, headers})).status, 401, route)
  }
})
