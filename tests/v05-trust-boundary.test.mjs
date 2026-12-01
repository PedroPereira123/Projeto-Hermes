// B1 · E3: fronteira entre operações autenticadas de clientes e operações internas confiáveis do servidor.
// Toda escrita vinda de cliente passa pelo verificador, qualquer que seja a origem informada. Só código do
// servidor alcança a autoridade interna (sincronização, importação, restauração, semente).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile, readdir} from 'node:fs/promises'
import path from 'node:path'
import {startHermes} from './helpers/v04-http.mjs'
import {temporaryRepository} from './helpers/v04.mjs'
import {authorizeChange} from '../server/auth/permissions.mjs'
import {SERVER_AUTHORITY} from '../server/persistence/repository.mjs'
import {decideApproval} from '../dist/domain/ops.mjs'
import {demoSnapshot} from '../dist/data/github-demo.mjs'

const op = (collection, type) => ({type, collection, project: 'atlas', key: 'k'})

test('E3 · o repositório recusa escrita sem verificador e sem autoridade do servidor', async t => {
  const {repo} = await temporaryRepository(t)
  const {epoch} = repo.loadState()
  const ops = [{type: 'create', collection: 'links', project: 'atlas', key: 'l-e3', record: {id: 'l-e3', p: 'atlas', node: 'atlas-6'}}]
  assert.throws(() => repo.applyChanges({opId: 'e3-sem', epoch, ops, origin: 'github-sync'}), /autoriza/i)
  assert.throws(() => repo.applyChanges({opId: 'e3-falsa', epoch, ops, authority: 'server'}), /autoriza/i, 'texto "server" não é a autoridade')
  assert.throws(() => repo.applyChanges({opId: 'e3-simbolo', epoch, ops, authority: Symbol('server-authority')}), /autoriza/i, 'outro símbolo de mesmo nome não vale')
  assert.equal(repo.applyChanges({opId: 'e3-servidor', epoch, ops, authority: SERVER_AUTHORITY, origin: 'github-sync'}).status, 'applied')
})

test('E3 · o verificador ignora a origem informada: nenhuma origem dispensa a tabela', () => {
  for (const origin of ['ui', 'github-sync', 'restore', 'seed', 'migration', 'conflict-resolution', 'server', {origin: 'github-sync'}, {authority: 'server'}]) {
    const observer = authorizeChange({userId: 'u', kind: 'human', isOwner: false, name: 'x'}, () => 'observer', origin)
    assert.throws(() => observer(op('nodes', 'update'), {id: 'n', p: 'atlas', weight: 1}, {id: 'n', p: 'atlas', weight: 2}), {status: 403}, JSON.stringify(origin))
    const worker = authorizeChange({userId: 'u', kind: 'human', isOwner: false, name: 'x'}, () => 'collaborator', origin)
    assert.throws(() => worker(op('events', 'create'), null, {id: 'e', p: 'atlas', title: 'x', nature: 'sync'}), {status: 403}, JSON.stringify(origin))
  }
})

test('E3 · origem e autoridade enviadas no corpo da requisição são ignoradas', async t => {
  const hermes = await startHermes(t)
  const worker = await hermes.member('caio', {atlas: 'collaborator'})
  const loaded = (await worker('/api/hermes/state')).json
  const approval = loaded.state.approvals.find(a => a.id === 'atlas-ap')
  const draft = structuredClone(loaded.state)
  decideApproval(draft, 'atlas-ap', 'Aprovar', 'forjado')
  const after = draft.approvals.find(a => a.id === 'atlas-ap')
  const ops = [{type: 'update', collection: 'approvals', project: 'atlas', key: 'atlas-ap', base: loaded.versions['approvals\natlas\natlas-ap'],
    fields: {status: {before: approval.status, after: after.status}, history: {before: approval.history, after: after.history}}}]
  for (const extra of [{origin: 'github-sync'}, {authority: 'server'}, {origin: 'restore', authority: 'server', userId: null}]) {
    const sent = await worker('/api/hermes/changes', {body: {opId: 'e3-' + Object.keys(extra).join(''), epoch: loaded.epoch, ops, ...extra}})
    assert.equal(sent.status, 403, JSON.stringify(extra))
  }
})

test('E3 · a reaplicação de um conflito usa a autorização atual de quem pediu', async t => {
  const hermes = await startHermes(t)
  const admin = await hermes.member('ada', {atlas: 'admin'})
  const stale = (await admin('/api/hermes/state')).json
  const before = stale.state.nodes.find(n => n.id === 'atlas-6').approval
  assert.equal((await hermes.change(hermes.owner, s => { s.nodes.find(n => n.id === 'atlas-6').approval = 'awaiting' })).status, 200)
  // Enviado como administrador sobre uma versão antiga: vira conflito (o ato de aprovar foi autorizado na época).
  const conflicted = await admin('/api/hermes/changes', {body: {opId: 'e3-conflito', epoch: stale.epoch, ops: [{type: 'update', collection: 'nodes', project: 'atlas', key: 'atlas-6',
    base: stale.versions['nodes\natlas\natlas-6'], fields: {approval: {before, after: 'approved'}}}]}})
  assert.equal(conflicted.status, 409)
  const id = (await admin('/api/hermes/conflicts')).json.conflicts[0].id
  // O papel cai para colaborador (que ainda vê o conflito): o pedido antigo não carrega a permissão de antes.
  assert.equal((await hermes.owner('/api/hermes/members', {body: {project: 'atlas', userId: admin.userId, role: 'collaborator'}})).status, 200)
  assert.equal((await admin('/api/hermes/conflicts/' + id, {body: {choice: 'reapply'}})).status, 403)
  assert.equal((await hermes.owner('/api/hermes/state')).json.state.nodes.find(n => n.id === 'atlas-6').approval, 'awaiting')
  // Quem perdeu a escrita nem enxerga o conflito.
  assert.equal((await hermes.owner('/api/hermes/members', {body: {project: 'atlas', userId: admin.userId, role: 'observer'}})).status, 200)
  assert.equal((await admin('/api/hermes/conflicts/' + id, {body: {choice: 'reapply'}})).status, 404)
})

test('E3 · operações internas do servidor seguem funcionando e ficam registradas com a origem interna', async t => {
  const hermes = await startHermes(t, {env: {ATLAS_GITHUB_MODE: 'demo'}})
  const synced = await hermes.owner('/api/hermes/sync', {body: {externalProjectId: demoSnapshot().project.nodeId}})
  assert.equal(synced.status, 200)
  const origins = hermes.server.hermes.repo.all('SELECT DISTINCT origin FROM changes').map(r => r.origin)
  assert.ok(origins.includes('github-sync'), origins.join(','))
  const admin = await hermes.member('ada', {atlas: 'admin'})
  assert.equal((await admin('/api/hermes/replace', {body: {demo: true}})).status, 403, 'restaurar a semente é do proprietário')
  assert.equal((await admin('/api/hermes/migration/preview', {body: {content: '{}'}})).status, 403, 'migração é do proprietário')
})

// Inventário dos pontos de entrada internos: toda chamada a applyChanges no servidor passa um verificador
// (requisição de cliente) ou a autoridade do servidor (código interno). A lista é conferida aqui e no checkpoint.
test('E3 · inventário: só código interno usa a autoridade do servidor', async () => {
  const root = path.resolve(import.meta.dirname, '..', 'server')
  const files = []
  const walk = async dir => { for (const entry of await readdir(dir, {withFileTypes: true})) entry.isDirectory() ? await walk(path.join(dir, entry.name)) : entry.name.endsWith('.mjs') && files.push(path.join(dir, entry.name)) }
  await walk(root)
  const calls = []
  for (const file of files) {
    const text = await readFile(file, 'utf8')
    for (const match of text.matchAll(/applyChanges\(\{[^\n]*\}\)/g)) calls.push({file: path.relative(root, file).replaceAll('\\', '/'), call: match[0]})
  }
  const trusted = calls.filter(c => c.call.includes('SERVER_AUTHORITY')).map(c => c.file)
  const client = calls.filter(c => /authorize[,:} ]/.test(c.call)).map(c => c.file)
  assert.deepEqual(trusted.sort(), ['hermes/sync.mjs'], 'autoridade interna só na sincronização')
  assert.ok(client.includes('hermes/api.mjs'), 'a rota de alterações usa o verificador')
  assert.equal(calls.length, trusted.length + client.length, 'nenhuma chamada sem verificador nem autoridade: ' + JSON.stringify(calls))
})
