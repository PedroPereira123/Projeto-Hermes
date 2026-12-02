// Remediação B2 · Agente A (contrato R2): integridade do Agent Core.
// B2-S01: ciclo de predecessores de qualquer comprimento, por projeto, é recusado; um predecessor tem no máximo uma
//         sucessora direta. Provado no validador puro e no repositório (lote que fecha o ciclo em duas operações).
// B2-S04: a invariância do predecessor usa ownerAccount (carimbo do servidor), nunca o campo de apresentação `agent`.
// B2-S03: o domínio recusa Learning Log sem `curation`.
// B2-S02: limite de presença configurável de ponta a ponta (ATLAS_PRESENCE_MINUTES → /api/hermes/status → interface).
// Só dados sintéticos, sem rede.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp, rm} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {SERVER_AUTHORITY} from '../server/persistence/repository.mjs'
import {authorizeChange} from '../server/auth/permissions.mjs'
import {createHermes} from '../server/hermes/api.mjs'
import {MockGitHubProvider} from '../server/github/provider.mjs'
import {validate} from '../dist/domain/validate.mjs'
import * as ops from '../dist/domain/ops.mjs'
import {temporaryRepository} from './helpers/v04.mjs'

// Acesso pelo namespace: antes da correção, presenceLimitMs não existe e só os testes de S02 falham.
const {openRuns, runPresence, PRESENCE_LIMIT_MS} = ops
const presenceLimitMs = (...args) => ops.presenceLimitMs(...args)

const A = 'usr-rem-a-dono', B = 'usr-rem-a-outro', H = 'usr-rem-a-humano'
const run = (id, extra = {}) => ({id, p: 'x', node: 'a', agent: A, ownerAccount: A, start: '2026-12-02T10:00:00Z', end: null, state: 'paused', ...extra})
const S = (runs, extra = {}) => ({projects: [{id: 'x'}, {id: 'y'}], nodes: [], agentRuns: runs, learningLog: [], ...extra})
const problems = s => validate(s, s.projects.map(p => p.id))
const about = (s, id) => problems(s).filter(i => i.id === id)

// ---------------------------------------------------------------- B2-S01 (validador puro)
test('S01: ciclo indireto de dois, três e quatro elos é recusado e cada sessão do ciclo é apontada', () => {
  for (const size of [2, 3, 4]) {
    const ids = Array.from({length: size}, (_, i) => 'c' + i)
    const runs = ids.map((id, i) => run(id, {predecessor: ids[(i + 1) % size]}))
    const issues = problems(S(runs))
    for (const id of ids) assert.ok(issues.some(i => i.id === id && /ciclo/i.test(i.message)), size + ': ' + id + ' ' + JSON.stringify(issues))
  }
})

test('S01: cadeia linear continua aceita; ciclo com cauda aponta só os elos do ciclo', () => {
  const linear = [run('r1'), run('r2', {predecessor: 'r1', state: 'interrupted'}), run('r3', {predecessor: 'r2', state: 'started'})]
  assert.deepEqual(problems(S(linear)), [])
  assert.deepEqual(openRuns(linear).map(r => r.id), ['r3'])
  // c0 → c1 → c0 (ciclo) e t → c0 (cauda): t só tem problema por ser segunda sucessora de c0, não por ciclo.
  const tail = [run('c0', {predecessor: 'c1'}), run('c1', {predecessor: 'c0'}), run('t', {predecessor: 'c0', state: 'started'})]
  const issues = problems(S(tail))
  assert.ok(!issues.some(i => i.id === 't' && /ciclo/i.test(i.message)), JSON.stringify(issues))
})

test('S01: o ciclo é por projeto; chaves iguais em projetos diferentes não formam ciclo', () => {
  const runs = [run('k1', {p: 'x'}), run('k2', {p: 'x', predecessor: 'k1'}), run('k2', {p: 'y'}), run('k1', {p: 'y', predecessor: 'k2'})]
  assert.deepEqual(problems(S(runs)), [])
})

test('S01: um predecessor tem no máximo uma sucessora direta (R2)', () => {
  const runs = [run('base'), run('s1', {predecessor: 'base', state: 'started'}), run('s2', {predecessor: 'base', state: 'started'})]
  const issues = problems(S(runs)).filter(i => /sucessora/i.test(i.message))
  assert.deepEqual(issues.map(i => i.id).sort(), ['s1', 's2'])
  // Sucessoras em projetos diferentes não contam juntas.
  assert.deepEqual(problems(S([run('base'), run('s1', {predecessor: 'base'}), run('base', {p: 'y'}), run('s2', {p: 'y', predecessor: 'base'})])), [])
})

// ---------------------------------------------------------------- B2-S01 (repositório: validação depois do lote)
const P = 'atlas', NODE = 'atlas-12'
const record = (key, extra) => ({id: key, p: P, node: NODE, agent: 0, start: '2026-12-02T09:00:00Z', end: null, objective: 'Sessão sintética', state: 'interrupted',
  context: [], actions: [], artifacts: [], errors: [], evidence: [], handoff: null, ...extra})
const colaborador = {userId: H, kind: 'human', name: 'Colaboração'}
let count = 0
function send(repo, ops, actor = colaborador, role = 'collaborator') {
  const authorize = authorizeChange(actor, project => project === P ? role : null, {lookup: (c, p, k) => repo.record(c, p, k)?.record || null, supervises: () => false})
  try {
    return repo.applyChanges({opId: 'rem-a-' + (++count), epoch: repo.epoch(), userId: actor.userId, origin: 'ui', authorize, ops: ops.map(op => ({project: P, ...op}))})
  } catch (error) { return {status: 'denied', message: error.message} }
}
const create = (key, extra) => ({type: 'create', collection: 'agentRuns', key, record: record(key, extra)})

test('S01 (repositório): lote que fecha o ciclo em duas operações é recusado e nada é gravado', async t => {
  const {repo} = await temporaryRepository(t)
  const result = send(repo, [create('ciclo-1', {predecessor: 'ciclo-2'}), create('ciclo-2', {predecessor: 'ciclo-1'})])
  assert.equal(result.status, 'invalid', JSON.stringify(result))
  assert.match(result.message, /ciclo/i)
  assert.equal(repo.record('agentRuns', P, 'ciclo-1'), null)
  assert.equal(repo.record('agentRuns', P, 'ciclo-2'), null)
  // Ciclo de três em um lote também.
  const three = send(repo, [create('t1', {predecessor: 't3'}), create('t2', {predecessor: 't1'}), create('t3', {predecessor: 't2'})])
  assert.equal(three.status, 'invalid', JSON.stringify(three))
  // Controle: a mesma cadeia sem fechar o ciclo é aceita.
  assert.equal(send(repo, [create('l1', {}), create('l2', {predecessor: 'l1'})]).status, 'applied')
})

test('S01 (repositório): segunda sucessora do mesmo predecessor é recusada, no mesmo lote ou depois', async t => {
  const {repo} = await temporaryRepository(t)
  assert.equal(send(repo, [create('b0', {})]).status, 'applied')
  const both = send(repo, [create('b1', {predecessor: 'b0'}), create('b2', {predecessor: 'b0'})])
  assert.equal(both.status, 'invalid', JSON.stringify(both))
  assert.match(both.message, /sucessora/i)
  assert.equal(send(repo, [create('b1', {predecessor: 'b0'})]).status, 'applied')
  const later = send(repo, [create('b3', {predecessor: 'b0'})])
  assert.equal(later.status, 'invalid', JSON.stringify(later))
  assert.equal(repo.record('agentRuns', P, 'b3'), null)
})

// ---------------------------------------------------------------- B2-S04
test('S04: o predecessor precisa ter o mesmo ownerAccount, qualquer que seja o campo agent', () => {
  const base = run('r1', {ownerAccount: B, agent: B})
  // Sessão do dono A com predecessor de B: recusada, com agent igual, diferente, demo ou ausente.
  for (const agent of [A, B, 0, 'rotulo livre', undefined]) {
    const issues = about(S([base, run('r2', {agent, predecessor: 'r1'})]), 'r2')
    assert.equal(issues.length, 1, String(agent) + ': ' + JSON.stringify(issues))
    assert.match(issues[0].message, /outra conta/, String(agent))
  }
  // Mesmo ownerAccount: aceita, também com agent diferente do dono.
  for (const agent of [A, B, 0]) assert.deepEqual(about(S([run('r1'), run('r2', {agent, predecessor: 'r1'})]), 'r2'), [], String(agent))
  // Sessão sem ownerAccount (registro legado/demonstrativo): a invariância de conta não se aplica.
  assert.deepEqual(about(S([base, run('r2', {ownerAccount: undefined, agent: 0, predecessor: 'r1'})]), 'r2'), [])
})

test('S04 (repositório): editar agent (papel humano autorizado) não desliga a verificação', async t => {
  const {repo} = await temporaryRepository(t)
  const robo = {userId: A, kind: 'agent', name: 'Robô'}
  // Sessão de B preparada pelo servidor; o agente A cria uma sessão própria válida.
  assert.equal(repo.applyChanges({opId: 'prep-s04', epoch: repo.epoch(), origin: 'seed', authority: SERVER_AUTHORITY,
    ops: [{type: 'create', collection: 'agentRuns', project: P, key: 'de-b', record: record('de-b', {agent: B, ownerAccount: B, state: 'paused'})},
      {type: 'create', collection: 'agentRuns', project: P, key: 'de-a', record: record('de-a', {agent: A, ownerAccount: A, state: 'paused'})}]}).status, 'applied')
  // A retoma B: recusado.
  assert.equal(send(repo, [create('a-retoma-b', {predecessor: 'de-b'})], robo, 'agent').status, 'invalid')
  // Humano cria sessão com agent = conta de B e predecessor de B: o dono é o humano, então é recusada (R2).
  const human = send(repo, [create('h-retoma-b', {agent: B, predecessor: 'de-b'})])
  assert.equal(human.status, 'invalid', JSON.stringify(human))
  assert.match(human.message, /outra conta/)
  // Sessão válida do agente A (retoma a própria); um humano edita o campo agent dela; o estado continua íntegro
  // e a verificação continua ativa: nova tentativa com predecessor de outra conta segue recusada.
  assert.equal(send(repo, [create('a-retoma-a', {predecessor: 'de-a'})], robo, 'agent').status, 'applied')
  const {version, record: current} = repo.record('agentRuns', P, 'a-retoma-a')
  assert.equal(current.ownerAccount, A)
  assert.equal(send(repo, [{type: 'update', collection: 'agentRuns', key: 'a-retoma-a', base: version, fields: {agent: {before: current.agent, after: B}}}], {userId: 'usr-rem-a-admin', kind: 'human', name: 'Adm'}, 'admin').status, 'applied')
  const state = repo.loadState().state
  assert.deepEqual(validate(state, state.projects.map(p => p.id)).filter(i => i.id === 'a-retoma-a'), [])
  const edited = structuredClone(state)
  edited.agentRuns.find(r => r.id === 'a-retoma-a').predecessor = 'de-b'
  assert.match(validate(edited, edited.projects.map(p => p.id)).find(i => i.id === 'a-retoma-a')?.message || '', /outra conta/,
    'com agent editado para B, o predecessor de B continua recusado porque o dono (ownerAccount) é A')
})

// ---------------------------------------------------------------- B2-S03
test('S03: o domínio recusa Learning Log sem curation', () => {
  const entry = extra => ({id: 'll', p: 'x', run: 'r1', problem: 'p', ...extra})
  assert.deepEqual(about(S([run('r1')], {learningLog: [entry({curation: 'candidate'})]}), 'll'), [])
  for (const curation of [undefined, null, '']) {
    const issues = about(S([run('r1')], {learningLog: [entry({curation})]}), 'll')
    assert.equal(issues.length, 1, String(curation))
    assert.match(issues[0].message, /curadoria/i)
  }
})

test('S03 (repositório): criação com autoridade do servidor sem curation é recusada; pela rota, recebe candidate', async t => {
  const {repo} = await temporaryRepository(t)
  const session = repo.loadState().state.agentRuns.find(r => r.p === P)
  const op = key => ({type: 'create', collection: 'learningLog', project: P, key, record: {id: key, p: P, run: session.id, problem: 'Observação'}})
  const raw = repo.applyChanges({opId: 'll-raw', epoch: repo.epoch(), origin: 'seed', authority: SERVER_AUTHORITY, ops: [op('ll-sem')]})
  assert.equal(raw.status, 'invalid', JSON.stringify(raw))
  assert.equal(repo.record('learningLog', P, 'll-sem'), null)
  assert.equal(send(repo, [op('ll-rota')]).status, 'applied')
  assert.equal(repo.record('learningLog', P, 'll-rota').record.curation, 'candidate')
})

// ---------------------------------------------------------------- B2-S02
test('S02: presenceLimitMs lê minutos válidos e recusa valores inválidos', () => {
  assert.equal(presenceLimitMs(undefined), PRESENCE_LIMIT_MS)
  assert.equal(presenceLimitMs(''), PRESENCE_LIMIT_MS)
  assert.equal(presenceLimitMs('15'), 15 * 60 * 1000)
  assert.equal(presenceLimitMs(1), 60 * 1000)
  assert.equal(presenceLimitMs('1440'), 1440 * 60 * 1000)
  for (const bad of ['0', '-3', 'abc', '2.5', '1441', 'Infinity', '5min']) assert.throws(() => presenceLimitMs(bad), /ATLAS_PRESENCE_MINUTES/, bad)
})

async function statusOf(t, config) {
  const dataDir = await mkdtemp(path.join(os.tmpdir(), 'hermes-rem-a-'))
  let hermes = null
  t.after(async () => { hermes?.close(); await rm(dataDir, {recursive: true, force: true}) })
  hermes = createHermes({dataDir, setupCode: 'codigo-ficticio', scryptCost: 1024, ...config}, {provider: new MockGitHubProvider()})
  const [code, body] = await hermes.handle('status', {method: 'GET', headers: {}}, new URL('http://127.0.0.1/api/hermes/status'))
  assert.equal(code, 200)
  return body
}

test('S02: o servidor entrega o limite de presença no status; padrão de 5 minutos', async t => {
  const previous = process.env.ATLAS_PRESENCE_MINUTES
  delete process.env.ATLAS_PRESENCE_MINUTES
  t.after(() => { if (previous === undefined) delete process.env.ATLAS_PRESENCE_MINUTES; else process.env.ATLAS_PRESENCE_MINUTES = previous })
  assert.equal((await statusOf(t, {})).presenceLimitMs, PRESENCE_LIMIT_MS)
  assert.equal((await statusOf(t, {presenceMinutes: '12'})).presenceLimitMs, 12 * 60 * 1000)
  process.env.ATLAS_PRESENCE_MINUTES = '20'
  assert.equal((await statusOf(t, {})).presenceLimitMs, 20 * 60 * 1000)
  process.env.ATLAS_PRESENCE_MINUTES = 'zero'
  await assert.rejects(async () => statusOf(t, {}), /ATLAS_PRESENCE_MINUTES/)
})

test('S02: o limite recebido muda a presença derivada sem mudar o estado da sessão', () => {
  const now = Date.parse('2026-12-02T12:00:00Z'), r = {state: 'started', lastSignal: '2026-12-02T11:50:00Z'}
  assert.equal(runPresence(r, now), 'unknown')
  assert.equal(runPresence(r, now, presenceLimitMs('15')), 'active')
  assert.equal(r.state, 'started')
})
