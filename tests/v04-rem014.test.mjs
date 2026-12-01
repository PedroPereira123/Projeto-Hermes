// REM-014: uma consulta ao GitHub sem mudança na origem não pode virar gravação operacional.
// Três momentos distintos: tentativa (lastAttempt), última leitura completa bem-sucedida (lastSuccess),
// última leitura recebida, completa ou parcial (lastObservedAt). A observação de um item atualizado é a
// da conexão; um item que deixou de vir guarda, uma única vez, a última leitura em que ainda veio.
import test from 'node:test'
import assert from 'node:assert/strict'
import {seed} from '../dist/model.mjs'
import {applyImport, markSyncFailure, isSyncBookkeeping, lastObservation} from '../dist/domain/sync.mjs'
import {diffStates} from '../dist/domain/changes.mjs'
import {demoSnapshot} from '../dist/data/github-demo.mjs'
import {createSyncService} from '../server/hermes/sync.mjs'
import {createRemoteStore} from '../dist/features/hermes/store.mjs'
import {temporaryRepository, client} from './helpers/v04.mjs'

const T1 = '2026-12-01T10:00:00.000Z', T2 = '2026-12-01T10:01:00.000Z', T3 = '2026-12-01T10:02:00.000Z', T4 = '2026-12-01T10:03:00.000Z'
const MISSING = 'DEMO_ISSUE_2'
const snap = (at, patch = x => x) => patch({...demoSnapshot(), fetchedAt: at})
const partial = s => ({...s, complete: false, errors: ['página 2 indisponível'], items: s.items.filter(i => i.nodeId !== MISSING)})
const absent = s => ({...s, items: s.items.filter(i => i.nodeId !== MISSING)})
const retitled = s => ({...s, items: s.items.map(i => i.nodeId === MISSING ? {...i, title: 'Título alterado na origem'} : i)})
const operational = ops => ops.filter(op => !isSyncBookkeeping(op))
const nodeOps = ops => ops.filter(op => op.collection === 'nodes')

function imported(...snapshots) {
  const s = seed()
  let result
  for (const x of snapshots) result = applyImport(s, x)
  return {s, p: result.projectId, result}
}
const byExternal = (s, nodeId) => s.nodes.find(n => n.external?.nodeId === nodeId)
const connectionOf = (s, p) => s.connections.find(c => c.p === p)

test('REM-014: sincronização idêntica não altera nós, não cria eventos e só avança as horas da conexão', () => {
  const {s, p} = imported(snap(T1))
  const before = structuredClone(s)
  const result = applyImport(s, snap(T2))
  assert.deepEqual([result.added, result.updated, result.changed], [0, 0, false])
  const ops = diffStates(before, s, {})
  assert.deepEqual(operational(ops), [], 'só metadados de execução mudam')
  assert.deepEqual(nodeOps(ops), [])
  assert.equal(s.events.length, before.events.length, 'nenhum evento no histórico')
  const c = connectionOf(s, p)
  assert.deepEqual([c.lastAttempt, c.lastSuccess, c.lastObservedAt], [T2, T2, T2])
  for (const n of s.nodes.filter(n => n.p === p)) {
    assert.equal(n.sync.state, 'current')
    assert.equal(n.sync.lastSeen, undefined, 'item atualizado não guarda hora própria')
    assert.equal(lastObservation(n, c), T2, 'a observação de um item atualizado é a da conexão')
  }
})

test('REM-014: alteração efetiva muda só o item alterado e registra o evento', () => {
  const {s, p} = imported(snap(T1))
  const before = structuredClone(s)
  const result = applyImport(s, snap(T2, retitled))
  assert.deepEqual([result.updated, result.changed], [1, true])
  const changed = nodeOps(diffStates(before, s, {}))
  assert.deepEqual(changed.map(op => op.key), [byExternal(s, MISSING).id])
  assert.ok(!('sync' in changed[0].fields), 'a mudança não inclui metadados de observação')
  assert.ok(s.events.length > before.events.length)
  assert.equal(connectionOf(s, p).lastObservedAt, T2)
})

test('REM-014: aprovação não é invalidada por consulta sem mudança', () => {
  const {s} = imported(snap(T1))
  const node = byExternal(s, MISSING)
  Object.assign(node, {review: 'approved', approval: 'approved'})
  applyImport(s, snap(T2))
  applyImport(s, snap(T3))
  const after = byExternal(s, MISSING)
  assert.deepEqual([after.review, after.approval, after.reviewStale], ['approved', 'approved', null])
})

test('REM-014: resposta parcial não atribui observação recente ao item que não veio', () => {
  const {s, p} = imported(snap(T1))
  const first = applyImport(s, snap(T2, partial))
  assert.equal(first.changed, true, 'o estado da conexão e do item mudaram')
  const c = connectionOf(s, p), missing = byExternal(s, MISSING)
  assert.deepEqual([c.lastAttempt, c.lastSuccess, c.lastObservedAt], [T2, T1, T2], 'tentativa, última completa e última leitura')
  assert.deepEqual(missing.sync, {state: 'stale', reason: 'partial', lastSeen: T1})
  assert.equal(lastObservation(missing, c), T1)
  for (const n of s.nodes.filter(n => n.p === p && n.id !== missing.id)) assert.equal(lastObservation(n, c), T2)
  // Repetir a mesma resposta parcial não regrava nada do item ausente.
  const before = structuredClone(s)
  const again = applyImport(s, snap(T3, partial))
  assert.equal(again.changed, false)
  assert.deepEqual(operational(diffStates(before, s, {})), [])
  assert.equal(byExternal(s, MISSING).sync.lastSeen, T1)
  // Quando volta, o item passa a seguir a conexão de novo.
  applyImport(s, snap(T4))
  assert.deepEqual(byExternal(s, MISSING).sync, {state: 'current'})
  assert.equal(connectionOf(s, p).lastSuccess, T4)
})

test('REM-014: item ausente de consulta completa vira removido com a última observação real', () => {
  const {s, p} = imported(snap(T1))
  applyImport(s, snap(T2, absent))
  assert.deepEqual(byExternal(s, MISSING).sync, {state: 'removed', lastSeen: T1})
  const before = structuredClone(s)
  assert.equal(applyImport(s, snap(T3, absent)).changed, false)
  assert.deepEqual(operational(diffStates(before, s, {})), [])
  assert.equal(lastObservation(byExternal(s, MISSING), connectionOf(s, p)), T1)
})

test('REM-014: falha repetida não regrava os itens', () => {
  const {s, p} = imported(snap(T1), snap(T2))
  markSyncFailure(s, p, {code: 'timeout', message: 'tempo esgotado'})
  for (const n of s.nodes.filter(n => n.p === p)) assert.deepEqual(n.sync, {state: 'stale', reason: 'temporary', lastSeen: T2})
  const before = structuredClone(s)
  markSyncFailure(s, p, {code: 'timeout', message: 'tempo esgotado'})
  assert.deepEqual(operational(diffStates(before, s, {})), [], 'só a hora da tentativa muda')
})

test('REM-014: dados antigos com lastSeen em item atualizado não são regravados', () => {
  const {s, p} = imported(snap(T1))
  for (const n of s.nodes.filter(n => n.p === p)) n.sync = {state: 'current', lastSeen: T1}
  const before = structuredClone(s)
  applyImport(s, snap(T2))
  assert.deepEqual(nodeOps(diffStates(before, s, {})), [])
  assert.equal(lastObservation(byExternal(s, MISSING), connectionOf(s, p)), T2, 'vale a hora da conexão, não a herdada')
})

// --- servidor: gravações, revisão e sessões concorrentes ---

async function service(t, snapshots) {
  const {repo} = await temporaryRepository(t)
  let clock = Date.parse(T1), next = null
  const provider = {async syncProject() { const x = next(); if (x instanceof Error) throw x; clock = Date.parse(x.fetchedAt); return x }}
  const sync = createSyncService({repo, provider, config: {mode: 'readonly', allowedRepos: []}, now: () => clock})
  const run = async (snapshot, request) => { next = () => snapshot; return sync.sync(request) }
  const rows = () => repo.one('SELECT COUNT(*) AS n FROM changes').n
  const real = s => ({...s, origin: 'github', project: {...s.project, nodeId: 'PVT_REM014'}})
  const first = await run(real(snap(T1)), {externalProjectId: 'PVT_REM014'})
  return {repo, sync, rows, p: first.projectId, run: (snapshot, fail) => run(fail ? Object.assign(Error('indisponível'), {code: 'unavailable'}) : real(snapshot), {project: first.projectId}), first}
}

test('REM-014 (servidor): sincronização idêntica não grava versão, histórico nem revisão', async t => {
  const h = await service(t)
  const before = {rows: h.rows(), revision: h.repo.revision(), versions: h.repo.loadState().versions}
  const result = await h.run(snap(T2))
  assert.deepEqual([result.added, result.updated, result.changed], [0, 0, false])
  assert.equal(h.rows(), before.rows, 'nenhuma linha em changes')
  assert.equal(h.repo.revision(), before.revision, 'revisão inalterada: as outras sessões não recarregam')
  assert.deepEqual(h.repo.loadState().versions, before.versions)
  const [status] = h.sync.status([h.p])
  assert.deepEqual([status.status, status.lastAttempt, status.lastSuccess, status.lastObserved], ['success', T2, T2, T2])
})

test('REM-014 (servidor): a observação congelada de um item usa a última leitura real, mesmo sem gravação', async t => {
  const h = await service(t)
  await h.run(snap(T2))               // sem gravação: a leitura de T2 fica só no estado de sincronização
  const before = h.rows()
  const result = await h.run(snap(T3, partial))
  assert.equal(result.changed, true)
  const state = h.repo.loadState().state
  const missing = byExternal(state, MISSING), c = connectionOf(state, h.p)
  assert.deepEqual(missing.sync, {state: 'stale', reason: 'partial', lastSeen: T2})
  assert.deepEqual([c.lastAttempt, c.lastSuccess, c.lastObservedAt], [T3, T2, T3])
  const [status] = h.sync.status([h.p])
  assert.deepEqual([status.status, status.lastSuccess, status.lastObserved], ['partial', T2, T3])
  // Gravou o item que mudou de estado e a conexão, não todos os itens.
  const nodes = h.repo.all("SELECT key FROM changes WHERE collection = 'nodes' AND seq > ?", before)
  assert.deepEqual(nodes.map(r => r.key), [missing.id])
})

test('REM-014 (servidor): alteração efetiva grava só o item alterado', async t => {
  const h = await service(t)
  const before = h.rows()
  await h.run(snap(T2, retitled))
  const nodes = h.repo.all("SELECT key FROM changes WHERE collection = 'nodes' AND seq > ?", before)
  assert.deepEqual(nodes.map(r => r.key), [byExternal(h.repo.loadState().state, MISSING).id])
})

test('REM-014 (servidor): falha repetida não grava de novo', async t => {
  const h = await service(t)
  await assert.rejects(h.run(null, true))
  const after = {rows: h.rows(), revision: h.repo.revision()}
  await assert.rejects(h.run(null, true))
  assert.deepEqual({rows: h.rows(), revision: h.repo.revision()}, after)
  const [status] = h.sync.status([h.p])
  assert.deepEqual([status.status, status.lastSuccess, status.lastObserved], ['failed', T1, T1])
})

test('REM-014 (servidor): sessões concorrentes não recarregam nem conflitam por causa de consulta sem mudança', async t => {
  const h = await service(t)
  // Uma sessão da interface, ligada ao repositório como o cliente HTTP faria.
  let state = null, loads = 0
  const request = async route => {
    if (route === 'state') { loads++; return {status: 200, json: {...h.repo.loadState(), roles: {}, user: null}} }
    if (route === 'revision') return {status: 200, json: {revision: h.repo.revision(), epoch: h.repo.epoch()}}
    throw Error('rota inesperada ' + route)
  }
  const remote = createRemoteStore({request, getState: () => state, setState: x => { state = x }})
  await remote.load()
  const editor = client(h.repo, {userId: null})
  await h.run(snap(T2))
  await h.run(snap(T3))
  assert.equal(await remote.refresh(), false, 'nenhuma recarga integral')
  assert.equal(loads, 1)
  // Uma edição lida antes das consultas continua válida: nenhuma versão mudou por baixo dela.
  const sent = editor.send(s => { s.nodes.find(n => n.external?.nodeId === MISSING).priority = 1 })
  assert.equal(sent.status, 'applied', JSON.stringify(sent))
  assert.equal(await remote.refresh(), true, 'uma mudança real é trazida')
})

test('REM-014 (HTTP): a sessão vê as horas da conexão sem que a consulta sem mudança grave nada', async t => {
  const {startHermes} = await import('./helpers/v04-http.mjs')
  const hermes = await startHermes(t)
  const first = await hermes.owner('/api/hermes/sync', {body: {externalProjectId: demoSnapshot().project.nodeId}})
  assert.equal(first.status, 200, first.text)
  const revision = (await hermes.owner('/api/hermes/revision')).json.revision
  await new Promise(r => setTimeout(r, 5))
  const again = await hermes.owner('/api/hermes/sync', {body: {project: first.json.projectId}})
  assert.deepEqual([again.json.changed, again.json.written], [false, false])
  assert.ok(again.json.times.lastObservedAt > first.json.times.lastObservedAt, 'a leitura nova chega à sessão que pediu')
  assert.equal((await hermes.owner('/api/hermes/revision')).json.revision, revision)
  const connection = (await hermes.owner('/api/hermes/state')).json.state.connections.find(c => c.p === first.json.projectId)
  assert.deepEqual([connection.lastSuccess, connection.lastObservedAt], [again.json.times.lastSuccess, again.json.times.lastObservedAt], 'quem abre depois vê a hora real')
})
