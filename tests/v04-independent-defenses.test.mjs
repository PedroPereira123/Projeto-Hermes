// IND-V04-006: defesas cuja desativação não derrubava nenhum teste (mutações I01–I38 da auditoria
// independente). Cada teste cita a mutação que passa a matar. Dados, contas e chaves fictícios.
import assert from 'node:assert/strict'
import test from 'node:test'
import {mkdtemp, rm} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {generateKeyPairSync} from 'node:crypto'
import {startHermes} from './helpers/v04-http.mjs'
import {demoSnapshot} from '../dist/data/github-demo.mjs'
import {authorizeChange} from '../server/auth/permissions.mjs'
import {createMemoryApi} from '../server/memory/api.mjs'
import {openRepository} from '../server/persistence/repository.mjs'
import {createHub} from '../server/bridge/hub.mjs'

test('I14/I15: só o proprietário cria usuários e gera código de pareamento', async t => {
  const hermes = await startHermes(t)
  const admin = await hermes.member('ada', {atlas: 'admin'})
  assert.equal((await admin('/api/hermes/users', {body: {username: 'intrusa', password: 'senha-ficticia-longa-9', displayName: 'x', kind: 'human'}})).status, 403)
  assert.equal((await admin('/api/hermes/users')).status, 403)
  assert.equal((await admin('/api/hermes/bridge/pairing', {body: {}})).status, 403)
  assert.ok(!(await hermes.owner('/api/hermes/users')).json.users.some(u => u.username === 'intrusa'))
})

test('I11: observador não dispara a sincronização de um projeto conectado', async t => {
  const hermes = await startHermes(t)
  const imported = await hermes.owner('/api/hermes/sync', {body: {externalProjectId: demoSnapshot().project.nodeId}})
  assert.equal(imported.status, 200)
  const project = imported.json.projectId
  const observer = await hermes.member('olga', {[project]: 'observer'}), worker = await hermes.member('caio', {[project]: 'collaborator'})
  assert.equal((await observer('/api/hermes/sync', {body: {project}})).status, 403)
  assert.equal((await worker('/api/hermes/sync', {body: {project}})).status, 200)
})

test('I01/I02: o registro do projeto muda só com administração, e o importado só pela sincronização', async t => {
  const hermes = await startHermes(t)
  const imported = (await hermes.owner('/api/hermes/sync', {body: {externalProjectId: demoSnapshot().project.nodeId}})).json.projectId
  const worker = await hermes.member('caio', {atlas: 'collaborator'}), admin = await hermes.member('ada', {atlas: 'admin', [imported]: 'admin'})
  assert.equal((await hermes.change(worker, s => { s.projects.find(p => p.id === 'atlas').name = 'Renomeado' })).status, 403)
  assert.equal((await hermes.change(admin, s => { s.projects.find(p => p.id === 'atlas').name = 'Renomeado' })).status, 200)
  assert.equal((await hermes.change(admin, s => { s.projects.find(p => p.id === imported).name = 'Outro nome' })).status, 403)
})

test('I06/I07: colaborador não define aprovador nem retira a exigência de revisão', async t => {
  const hermes = await startHermes(t)
  const worker = await hermes.member('caio', {atlas: 'collaborator'})
  const state = (await worker('/api/hermes/state')).json.state
  const decision = state.decisions.find(d => d.p === 'atlas' && !['Aprovada', 'Rejeitada', 'Substituída'].includes(d.status))
  assert.ok(decision, 'a semente traz decisão em aberto')
  assert.equal((await hermes.change(worker, s => { s.decisions.find(d => d.id === decision.id).approver = 'Diretor' })).status, 403)
  const reviewed = state.nodes.find(n => n.p === 'atlas' && n.requiresReview && !n.external?.connectionId)
  if (reviewed) assert.equal((await hermes.change(worker, s => { s.nodes.find(n => n.id === reviewed.id).requiresReview = false })).status, 403)
  else {
    assert.equal((await hermes.change(await hermes.member('ada', {atlas: 'admin'}), s => { s.nodes.find(n => n.id === 'atlas-5').requiresReview = true })).status, 200)
    assert.equal((await hermes.change(worker, s => { s.nodes.find(n => n.id === 'atlas-5').requiresReview = false })).status, 403)
  }
})

test('I17: a edição não troca o identificador do registro', async t => {
  const hermes = await startHermes(t)
  const loaded = (await hermes.owner('/api/hermes/state')).json
  const key = 'nodes\natlas\natlas-5'
  const sent = await hermes.owner('/api/hermes/changes', {body: {opId: 'i17', epoch: loaded.epoch,
    ops: [{type: 'update', collection: 'nodes', project: 'atlas', key: 'atlas-5', base: loaded.versions[key], fields: {id: {before: 'atlas-5', after: 'atlas-outro'}}}]}})
  assert.equal(sent.status, 422)
})

test('I03: sessão de agente encerrada é selada mesmo sem horário de fim', () => {
  const run = {id: 'r1', p: 'atlas', state: 'finished', handoff: 'original'}
  const check = authorizeChange({userId: 'u1', kind: 'human', isOwner: false}, () => 'collaborator', 'ui')
  assert.throws(() => check({type: 'update', collection: 'agentRuns', project: 'atlas', key: 'r1'}, run, {...run, handoff: 'reescrito'}), {status: 403})
})

test('I25: a memória não serve fonte vinculada a outro projeto', async () => {
  const memory = createMemoryApi(new Map([['fonte-b', {source: 'fonte-b', label: 'B', directory: path.join(os.tmpdir(), 'inexistente-hermes-i25'), roots: ['vault'], trust: 'local', projects: ['projeto-b'], exclude: []}]]))
  await assert.rejects(memory('git', 'GET', new URLSearchParams({project: 'projeto-a', source: 'fonte-b'})), {status: 404, message: /não autorizada/})
  assert.deepEqual((await memory('sources', 'GET', new URLSearchParams({project: 'projeto-a'}))).sources, [])
})

async function hubWithDevice(t, sources) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'hermes-hub-'))
  const repo = openRepository(path.join(directory, 'hermes.db'))
  const hub = createHub(repo, {jobMs: 60000})
  t.after(async () => { hub.close(); repo.close(); await rm(directory, {recursive: true, force: true, maxRetries: 5}) })
  repo.run("INSERT INTO users (id, username, display_name, kind, is_owner, created_at) VALUES ('u1', 'dona', 'Dona', 'human', 1, '2026-01-01')")
  const {publicKey} = generateKeyPairSync('ed25519', {publicKeyEncoding: {type: 'spki', format: 'pem'}, privateKeyEncoding: {type: 'pkcs8', format: 'pem'}})
  repo.run('INSERT INTO devices (id, name, public_key, owner_id, sources, created_at, last_seen) VALUES (?, ?, ?, ?, ?, ?, ?)',
    'dev-1', 'Teste', publicKey, 'u1', JSON.stringify(sources), new Date().toISOString(), new Date().toISOString())
  return hub
}

test('I26: fonte anunciada pela ponte só aparece no projeto declarado', async t => {
  const hub = await hubWithDevice(t, [{source: 'ponte', label: 'P', projects: ['atlas'], roots: ['vault'], repository: null, includeUncommitted: false, trust: 'local'}])
  assert.equal(hub.sourcesFor('atlas').length, 1)
  assert.deepEqual(hub.sourcesFor('orion'), [])
})

test('I21: a fila da ponte recusa pedidos acima do limite por dispositivo', async t => {
  const hub = await hubWithDevice(t, [{source: 'ponte', label: 'P', projects: ['atlas'], roots: ['vault'], repository: null, includeUncommitted: false, trust: 'local'}])
  const ask = () => hub.dispatch({deviceId: 'dev-1', route: 'git', method: 'GET', project: 'atlas', source: 'ponte', params: new URLSearchParams(), body: null, userId: 'u1'})
  const pending = Array.from({length: 8}, ask)
  pending.forEach(p => p.catch(() => {}))
  assert.throws(ask, {status: 429})
})

test('I30: rotas da ponte recusam Origin e Host forjados', async t => {
  const hermes = await startHermes(t)
  const client = hermes.agent()
  const body = {code: 'codigo-qualquer', name: 'x', publicKey: 'x'}
  assert.equal((await client('/api/bridge/pair', {body, headers: {origin: 'http://evil.example'}})).status, 403)
  assert.equal((await client('/api/bridge/pair', {body, headers: {host: 'evil.example:' + hermes.port}})).status, 403)
  assert.equal((await client('/api/bridge/pair', {body})).status, 401, 'sem forjar, só o código é recusado')
})

test('I31: inicializar o vault exige administração do projeto', async t => {
  const {execFileSync} = await import('node:child_process')
  const root = await mkdtemp(path.join(os.tmpdir(), 'hermes-i31-'))
  t.after(() => rm(root, {recursive: true, force: true, maxRetries: 5}))
  execFileSync('git', ['-C', root, 'init', '-q'])
  const bindings = JSON.stringify({fonte: {directory: root, projects: ['atlas'], roots: ['vault'], initialize: 'vault'}})
  const hermes = await startHermes(t, {env: {ATLAS_MEMORY_BINDINGS: bindings}})
  const worker = await hermes.member('caio', {atlas: 'collaborator'}), admin = await hermes.member('ada', {atlas: 'admin'})
  const init = session => session('/api/memory/initialize?' + new URLSearchParams({project: 'atlas', source: 'fonte'}), {body: {}})
  assert.equal((await init(worker)).status, 403)
  assert.equal((await init(admin)).status, 200)
})
