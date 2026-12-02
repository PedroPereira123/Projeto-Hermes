// Fase A: persistência estruturada, integridade, transações e recuperação.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import path from 'node:path'
import {readdir, writeFile} from 'node:fs/promises'
import {temporaryRepository, client, node} from './helpers/v04.mjs'
import {openRepository, SCHEMA_VERSION, restoreDatabase, SERVER_AUTHORITY} from '../server/persistence/repository.mjs'
import {seed} from '../dist/model.mjs'

const byKey = list => [...list].map(x => JSON.stringify(x)).sort()

test('o estado volta do banco com os mesmos registros, IDs e ordem', async t => {
  const {repo, file} = await temporaryRepository(t)
  const original = seed(), {state} = repo.loadState()
  for (const key of ['projects', 'nodes', 'docs', 'decisions', 'approvals', 'evidence', 'milestones', 'agentRuns', 'snapshots', 'links']) assert.deepEqual(state[key].map(x => x.id), original[key].map(x => x.id), key)
  assert.deepEqual(state.events.map(x => x.id), original.events.map(x => x.id))
  assert.deepEqual(byKey(state.dependencies), byKey(original.dependencies))
  assert.deepEqual(node(state, 'atlas-6'), node(original, 'atlas-6'))
  repo.close()
  const reopened = openRepository(file)
  assert.equal(reopened.loadState().state.nodes.length, original.nodes.length)
  reopened.close()
})

test('o banco recusa relações quebradas e entre projetos', async t => {
  const {repo} = await temporaryRepository(t)
  const c = client(repo)
  const orphan = c.send(s => s.evidence.push({id: 'evd-orfa', p: 'atlas', node: 'nao-existe', type: 'Documento', title: 'x', verification: 'declared'}))
  assert.equal(orphan.status, 'invalid')
  const crossing = c.send(s => { node(s, 'atlas-6').parent = 'orion-2' })
  assert.equal(crossing.status, 'invalid')
  assert.equal(node(repo.loadState().state, 'atlas-6').parent, node(seed(), 'atlas-6').parent)
})

test('um conjunto de alterações é atômico: uma falha desfaz tudo', async t => {
  const {repo} = await temporaryRepository(t)
  const before = repo.loadState()
  const result = client(repo).send(s => {
    node(s, 'atlas-6').priority = 4
    node(s, 'atlas-7').weight = -1
  })
  assert.equal(result.status, 'invalid')
  const after = repo.loadState()
  assert.equal(after.revision, before.revision)
  assert.deepEqual(node(after.state, 'atlas-6'), node(before.state, 'atlas-6'))
})

test('repetir o mesmo envio não duplica (opId)', async t => {
  const {repo} = await temporaryRepository(t)
  const loaded = repo.loadState()
  const request = {opId: 'op-fixo', epoch: loaded.epoch, userId: null, origin: 'ui', authority: SERVER_AUTHORITY, ops: [{type: 'create', collection: 'links', project: 'atlas', key: 'link-x', record: {id: 'link-x', p: 'atlas', node: 'atlas-6', url: 'https://exemplo.test/a'}}]}
  assert.equal(repo.applyChanges(request).status, 'applied')
  assert.equal(repo.applyChanges(request).status, 'duplicate')
  assert.equal(repo.loadState().state.links.filter(l => l.id === 'link-x').length, 1)
})

test('cada alteração registra autor, origem, versões e campos', async t => {
  const {repo} = await temporaryRepository(t)
  client(repo).send(s => { node(s, 'atlas-6').priority = 4 })
  const [entry] = repo.history({project: 'atlas', collection: 'nodes', key: 'atlas-6'})
  assert.equal(entry.origin, 'ui')
  assert.equal(entry.prevVersion + 1, entry.newVersion)
  assert.deepEqual(entry.fields, ['priority'])
  assert.ok(entry.at)
})

test('o histórico de eventos é só de acréscimo', async t => {
  const {repo} = await temporaryRepository(t)
  assert.equal(client(repo).send(s => { s.events[0].title = 'reescrito' }).status, 'invalid')
  assert.equal(client(repo).send(s => { s.events.shift() }).status, 'invalid')
  assert.equal(client(repo).send(s => { s.events.unshift({id: 'ev-novo', p: 'atlas', node: 'atlas-6', title: 'novo', date: new Date().toISOString()}) }).status, 'applied')
  assert.equal(repo.loadState().state.events[0].id, 'ev-novo')
})

test('esquema é versionado e um banco mais novo é recusado', async t => {
  const {repo, file} = await temporaryRepository(t)
  repo.close()
  const raw = new DatabaseSync(file)
  assert.equal(raw.prepare('PRAGMA user_version').get().user_version, SCHEMA_VERSION)
  raw.exec('PRAGMA user_version = ' + (SCHEMA_VERSION + 1))
  raw.close()
  assert.throws(() => openRepository(file), /versão mais nova/)
})

test('backup é íntegro e a restauração preserva o banco substituído', async t => {
  const {repo, file, directory} = await temporaryRepository(t)
  const backup = repo.backup('manual')
  client(repo).send(s => { node(s, 'atlas-6').priority = 4 })
  repo.close()
  const {previous} = restoreDatabase(backup, file)
  const restored = openRepository(file)
  assert.equal(node(restored.loadState().state, 'atlas-6').priority, node(seed(), 'atlas-6').priority)
  restored.close()
  assert.ok((await readdir(path.dirname(previous))).includes(path.basename(previous)))
  const broken = path.join(directory, 'quebrado.db')
  await writeFile(broken, 'não é um banco')
  assert.throws(() => restoreDatabase(broken, file))
  const intact = openRepository(file)
  assert.ok(intact.loadState().state.nodes.length)
  intact.close()
})

test('substituir o estado muda a identidade e gera backup antes', async t => {
  const {repo} = await temporaryRepository(t)
  const first = repo.loadState()
  const result = repo.replaceState(seed(), {userId: null, origin: 'restore'})
  assert.notEqual(repo.loadState().epoch, first.epoch)
  assert.ok(result.backup)
})
