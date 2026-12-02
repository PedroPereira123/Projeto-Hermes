// B2 · Frente B (T4): rótulos dos seis estados, presença derivada, referência de agente nos dois formatos,
// agregação de N sessões, alerta de sobreposição e validação de domínio (predecessor e Learning Log).
// Contratos C1, C2 e C5 (vault/04 - Development/V05_B2_CONTRACTS.md).
import test from 'node:test'
import assert from 'node:assert/strict'
import {RUN_STATES, runLabel, runPresence, PRESENCE, PRESENCE_LIMIT_MS, agentRef, agentState, isOpenRun} from '../dist/domain/ops.mjs'
import {nextActions} from '../dist/domain/actions.mjs'
import {validate} from '../dist/domain/validate.mjs'
import {STATE_VALUES} from '../dist/domain/schema.mjs'
import {seed, agents} from '../dist/model.mjs'

const N = (id, p, extra = {}) => ({id, p, parent: p, title: id, progress: 0, execution: 'not_started', review: 'not_requested', approval: 'not_required', blocked: null, requiresReview: false, criteria: [], priority: 3, weight: 1, ...extra})
const S = (nodes, runs = [], extra = {}) => ({projects: [{id: 'x'}, {id: 'y'}], nodes, docs: [], decisions: [], events: [], approvals: [], dependencies: [], evidence: [], links: [], agentRuns: runs, supervision: [], learningLog: [], ...extra})
const AG = 'usr-agente-a', OUTRO = 'usr-agente-b'
const run = (id, extra = {}) => ({id, p: 'x', node: 'a', agent: AG, ownerAccount: AG, start: '2026-12-01T10:00:00Z', end: null, state: 'started', ...extra})

test('C1: os seis estados têm rótulo em português, na ordem do esquema, sem chave nova', () => {
  assert.deepEqual(Object.keys(RUN_STATES), STATE_VALUES.runState)
  assert.deepEqual(Object.values(RUN_STATES), ['Em execução', 'Aguardando aprovação', 'Aguardando supervisão', 'Pausada', 'Interrompida', 'Encerrada'])
  assert.equal(runLabel('started'), 'Em execução')
  assert.equal(runLabel('finished'), 'Encerrada')
  // Valor fora do esquema não é traduzido para um estado conhecido.
  assert.equal(runLabel('desconhecido'), 'Estado desconhecido')
  assert.equal(runLabel(undefined), 'Estado desconhecido')
})

test('AC-13: presença derivada do último sinal, com relógio injetado; nunca muda o estado', () => {
  const now = Date.parse('2026-12-02T12:00:00Z')
  assert.equal(PRESENCE_LIMIT_MS, 5 * 60 * 1000)
  assert.deepEqual(PRESENCE, {active: 'Ativa', unknown: 'Desconhecida', closed: 'Encerrada'})
  const r = run('r1', {lastSignal: '2026-12-02T11:57:00Z'})
  const before = structuredClone(r)
  assert.equal(runPresence(r, now), 'active')
  assert.equal(runPresence(r, now + 2 * 60e3), 'active')                    // exatamente no limite
  assert.equal(runPresence(r, now + 2 * 60e3 + 1), 'unknown')               // passou do limite
  assert.equal(runPresence(r, new Date(now + 10 * 60e3)), 'unknown')        // aceita Date
  assert.equal(runPresence(r, now + 10 * 60e3, 30 * 60e3), 'active')        // limite configurável
  assert.deepEqual(r, before, 'a presença é derivada: o registro não muda')
  assert.equal(r.state, 'started')
  // Sem sinal registrado (dados antigos, demonstração, sessão criada por humano): desconhecida, não ativa.
  assert.equal(runPresence(run('r2'), now), 'unknown')
  assert.equal(runPresence(run('r3', {lastSignal: 'lixo'}), now), 'unknown')
  // Sinal muito no futuro (relógio adiantado) não sustenta presença ativa indefinida.
  assert.equal(runPresence(run('r4', {lastSignal: '2026-12-03T12:00:00Z'}), now), 'unknown')
  // Encerrada é encerrada, com ou sem sinal; os demais estados abertos seguem o sinal.
  assert.equal(runPresence(run('r5', {state: 'finished', lastSignal: '2026-12-02T11:59:00Z'}), now), 'closed')
  for (const state of ['awaiting_approval', 'awaiting_supervision', 'paused', 'interrupted']) assert.equal(runPresence(run('r6', {state, lastSignal: '2026-12-02T11:59:00Z'}), now), 'active', state)
})

test('C2/AC-17: agentRef distingue catálogo demonstrativo, identidade e ausência', () => {
  assert.deepEqual(agentRef(0), {kind: 'demo', index: 0})
  assert.deepEqual(agentRef(4), {kind: 'demo', index: 4})
  assert.deepEqual(agentRef('usr-1b2c3d4e-0000-4000-8000-000000000000'), {kind: 'identity', id: 'usr-1b2c3d4e-0000-4000-8000-000000000000'})
  for (const value of [null, undefined, '', '0', 'Vega', -1, 1.5, NaN, Infinity, 'usr-', 'usr-<b>', {}, [], true]) assert.deepEqual(agentRef(value), {kind: 'none'}, JSON.stringify(value) ?? String(value))
  // IDs estáveis: o índice do catálogo continua apontando o mesmo nome (dados antigos usam o índice).
  assert.deepEqual(agents.map(a => a[0]), ['Vega', 'Nexus', 'Argus', 'Iris', 'Kepler'])
  // O catálogo é só demonstrativo: nenhuma entrada é uma identidade de conta.
  for (let i = 0; i < agents.length; i++) assert.equal(agentRef(i).kind, 'demo')
  for (const p of seed().projects) for (const member of p.team) assert.equal(agentRef(member).kind, 'demo')
})

test('AC-15: agentState agrega N sessões abertas do mesmo agente no mesmo projeto', () => {
  const s = S([N('a', 'x', {agent: AG}), N('b', 'x', {agent: AG})], [
    run('r1', {node: 'a', start: '2026-12-01T09:00:00Z', state: 'paused'}),
    run('r2', {node: 'b', start: '2026-12-01T10:00:00Z', state: 'started'}),
    run('r3', {node: 'a', start: '2026-12-01T08:00:00Z', state: 'finished', end: '2026-12-01T08:30:00Z'}),
    run('r4', {p: 'y', node: 'a', start: '2026-12-01T11:00:00Z'})                 // outro projeto: fora da agregação
  ])
  const st = agentState(s, AG, 'x')
  assert.equal(st.key, 'started')
  assert.equal(st.label, 'Em execução')
  assert.deepEqual(st.runs.map(r => r.id), ['r2', 'r1'])
  assert.equal(st.overlap, true)
  assert.equal(st.run.id, 'r2')
  // Sem sessão em execução, prevalece o estado aberto mais ativo.
  s.agentRuns.find(r => r.id === 'r2').state = 'awaiting_supervision'
  assert.equal(agentState(s, AG, 'x').key, 'awaiting_supervision')
  assert.equal(agentState(s, AG, 'x').label, 'Aguardando supervisão')
  // Uma única sessão aberta: sem sobreposição.
  s.agentRuns = s.agentRuns.filter(r => r.id !== 'r1')
  assert.equal(agentState(s, AG, 'x').overlap, false)
  // Abertas = estado conhecido diferente de encerrada e sem fim registrado (a trava runClosed sela as com fim).
  assert.equal(isOpenRun(run('z', {state: 'finished'})), false)
  assert.equal(isOpenRun(run('z', {state: 'interrupted', end: '2026-12-01T10:00:00Z'})), false)
  assert.equal(isOpenRun(run('z', {state: 'interrupted'})), true)
  assert.equal(isOpenRun(run('z', {state: undefined})), false)
})

test('agentState preserva o comportamento anterior com o catálogo demonstrativo', () => {
  const s = S([N('a', 'x', {agent: 0})])
  assert.equal(agentState(s, 0, 'x').key, 'assigned')
  assert.equal(agentState(s, 1, 'x').key, 'available')
  s.agentRuns.push({id: 'r', agent: 0, p: 'x', node: 'a', start: '2026-11-30T10:00:00Z', end: null, state: 'started', demo: true})
  assert.equal(agentState(s, 0, 'x').key, 'started')
  assert.equal(agentState(s, 0, 'x').demo, true)
  s.agentRuns[0] = {...s.agentRuns[0], state: 'interrupted', end: '2026-11-30T11:00:00Z'}
  assert.equal(agentState(s, 0, 'x').key, 'interrupted')
  assert.deepEqual(agentState(s, 0, 'x').runs, [])
})

test('AC-15: nextActions troca a penalidade por alerta de sobreposição, sem rebaixar a ação', () => {
  const nodes = [N('a', 'x', {agent: AG}), N('b', 'x', {agent: OUTRO})]
  const alone = nextActions(S(nodes), 'x', new Date('2026-12-02')).groups.ready.find(i => i.node.id === 'a')
  const busy = nextActions(S(nodes, [run('r1', {node: 'outro-no'}), run('r2', {node: 'outro-no-2', state: 'paused'})]), 'x', new Date('2026-12-02')).groups.ready.find(i => i.node.id === 'a')
  assert.equal(busy.score, alone.score, 'a pontuação não muda')
  assert.deepEqual(alone.alerts, [])
  assert.equal(busy.alerts.length, 1)
  assert.match(busy.alerts[0], /sobreposição/i)
  assert.match(busy.alerts[0], /2 sessões abertas/)
  assert.ok(busy.reasons.includes(busy.alerts[0]), 'o alerta é visível junto às razões')
  assert.ok(!busy.reasons.some(r => r === 'Agente com outra execução aberta'))
  // Sessão no próprio nó, encerrada ou de outro agente não gera alerta.
  for (const runs of [[run('r1', {node: 'a'})], [run('r1', {node: 'z', state: 'finished', end: '2026-12-01T11:00:00Z'})], [run('r1', {node: 'z', agent: OUTRO, ownerAccount: OUTRO})]]) {
    const item = nextActions(S(nodes, runs), 'x', new Date('2026-12-02')).groups.ready.find(i => i.node.id === 'a')
    assert.deepEqual(item.alerts, [], JSON.stringify(runs))
  }
  // Nó sem agente não casa com sessões sem agente.
  const loose = nextActions(S([N('c', 'x')], [run('r1', {agent: undefined, node: 'z'})]), 'x').groups.ready[0]
  assert.deepEqual(loose.alerts, [])
})

const issuesOf = s => validate(s, s.projects.map(p => p.id)).filter(i => i.code !== 'missing-ref' || /predecessora|sessão/i.test(i.message))

test('AC-14: predecessor válido é aceito pelo domínio', () => {
  for (const state of ['paused', 'interrupted', 'finished']) {
    const s = S([N('a', 'x')], [run('r1', {state}), run('r2', {predecessor: 'r1'})])
    assert.deepEqual(issuesOf(s), [], state)
  }
  // Contrato R2 (remediação B2-S04): a retomada exige o mesmo ownerAccount também para dono humano.
  // Caso positivo equivalente: sessão de dono humano retoma outra do mesmo dono humano.
  const human = S([N('a', 'x')], [run('r1', {state: 'paused', agent: 0, ownerAccount: 'usr-humano'}), run('r2', {predecessor: 'r1', agent: 0, ownerAccount: 'usr-humano'})])
  assert.deepEqual(issuesOf(human), [])
  // Antes (C1 original) aceito; pelo R2, dono humano retomando sessão de outra conta é recusado.
  const otherOwner = S([N('a', 'x')], [run('r1', {state: 'paused'}), run('r2', {predecessor: 'r1', agent: 0, ownerAccount: 'usr-humano'})])
  assert.match(issuesOf(otherOwner).find(i => i.id === 'r2')?.message || '', /outra conta/)
})

test('AC-14: predecessor inválido é recusado pelo domínio', () => {
  const cases = [
    ['inexistente', [run('r2', {predecessor: 'r-nao-existe'})], /inexistente/],
    ['própria sessão', [run('r2', {predecessor: 'r2', state: 'started'})], /si mesma/],
    ['outro projeto', [run('r1', {p: 'y', state: 'paused'}), run('r2', {predecessor: 'r1'})], /outro projeto/],
    ['outra conta de agente', [run('r1', {state: 'paused', agent: OUTRO, ownerAccount: OUTRO}), run('r2', {predecessor: 'r1'})], /outra conta/],
    ['ainda em execução', [run('r1', {state: 'started'}), run('r2', {predecessor: 'r1'})], /pausada, interrompida ou encerrada/],
    ['aguardando aprovação', [run('r1', {state: 'awaiting_approval'}), run('r2', {predecessor: 'r1'})], /pausada, interrompida ou encerrada/]
  ]
  for (const [name, runs, pattern] of cases) {
    const issues = issuesOf(S([N('a', 'x'), N('a', 'y')], runs)).filter(i => i.id === 'r2')
    assert.equal(issues.length, 1, name + ': ' + JSON.stringify(issues))
    assert.match(issues[0].message, pattern, name)
  }
})

test('C5: learningLog.run aponta sessão existente do mesmo projeto', () => {
  const entry = extra => ({id: 'll1', p: 'x', run: 'r1', problem: 'p', curation: 'candidate', ...extra})
  assert.deepEqual(issuesOf(S([N('a', 'x')], [run('r1')], {learningLog: [entry()]})), [])
  const bad = [[entry({run: 'r9'}), /inexistente/], [entry({run: undefined}), /sem sessão/], [entry({p: 'y'}), /outro projeto/]]
  for (const [record, pattern] of bad) {
    const issues = issuesOf(S([N('a', 'x')], [run('r1')], {learningLog: [record]})).filter(i => i.id === 'll1')
    assert.equal(issues.length, 1, JSON.stringify(record))
    assert.match(issues[0].message, pattern)
  }
})

test('a semente demonstrativa continua íntegra e sem sessões com estado desconhecido', () => {
  const s = seed()
  assert.deepEqual(validate(s, s.projects.map(p => p.id)), [])
  for (const r of s.agentRuns) assert.notEqual(runLabel(r.state), 'Estado desconhecido', r.id)
})
