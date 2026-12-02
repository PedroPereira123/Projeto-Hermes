// B2 · revisão interna A-04: uma sessão retomada (já é predecessora de outra sessão do mesmo projeto) não conta como
// aberta para a agregação nem para o alerta de sobreposição. A retomada é uma sessão nova (arquitetura), não duas abertas.
import test from 'node:test'
import assert from 'node:assert/strict'
import {agentState, isResumed} from '../dist/domain/ops.mjs'
import {nextActions} from '../dist/domain/actions.mjs'
import {seed} from '../dist/model.mjs'

const A = 'usr-robo'
const run = (id, extra) => ({id, p: 'atlas', agent: A, ownerAccount: A, node: 'atlas-5', start: '2026-12-02T10:00:00Z', ...extra})

test('A-04: predecessora interrompida ou pausada não gera sobreposição com a sessão que a retomou', () => {
  for (const state of ['interrupted', 'paused']) {
    const s = {...seed(), agentRuns: [run('old', {state}), run('new', {state: 'started', predecessor: 'old', start: '2026-12-02T11:00:00Z'})]}
    const result = agentState(s, A, 'atlas')
    assert.equal(result.overlap, false, state)
    assert.deepEqual(result.runs.map(r => r.id), ['new'], state)
    assert.equal(isResumed(s.agentRuns[0], s.agentRuns), true)
    assert.equal(isResumed(s.agentRuns[1], s.agentRuns), false)
  }
  // Duas sessões abertas sem vínculo continuam sobrepostas (C1: N sessões permitidas, com alerta).
  const both = {...seed(), agentRuns: [run('a', {state: 'interrupted'}), run('b', {state: 'started'})]}
  assert.equal(agentState(both, A, 'atlas').overlap, true)
  // Predecessora de OUTRO projeto não esconde a sessão.
  const other = {...seed(), agentRuns: [run('x', {state: 'paused'}), {...run('y', {state: 'started', predecessor: 'x'}), p: 'orion'}]}
  assert.equal(isResumed(other.agentRuns[0], other.agentRuns), false)
})

test('A-04: nextActions não alerta por sessão já retomada', () => {
  const s = seed()
  const node = s.nodes.find(n => n.p === 'atlas' && !s.nodes.some(c => c.parent === n.id) && n.execution !== 'executed')
  node.agent = A
  s.agentRuns = [run('old', {state: 'interrupted', node: 'outro'}), run('new', {state: 'started', node: 'outro2', predecessor: 'old'})]
  const find = state => Object.values(nextActions(state, 'atlas').groups).flat().find(item => item.node.id === node.id)
  const item = find(s)
  assert.ok(item, 'a atividade aparece nas próximas ações')
  // Só a sessão nova está aberta: uma sessão em outra atividade, não duas.
  assert.deepEqual(item.alerts, ['Alerta de sobreposição: o agente tem 1 sessão aberta em outra atividade'])
  // Controle: sem o vínculo de retomada, as duas contam.
  const unlinked = structuredClone(s)
  delete unlinked.agentRuns[1].predecessor
  assert.deepEqual(find(unlinked).alerts, ['Alerta de sobreposição: o agente tem 2 sessões abertas em outra atividade'])
})
