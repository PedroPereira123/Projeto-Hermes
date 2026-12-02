import assert from 'node:assert/strict'
import test from 'node:test'
import {openRuns, presenceLimitMs, runPresence} from '../../../../dist/domain/ops.mjs'
import {validate} from '../../../../dist/domain/validate.mjs'

const now = Date.parse('2026-12-02T12:00:00Z')
const owner = 'usr-auditoria-local'
const sameProject = (id, data = {}) => ({id, p: 'p-audit', state: 'paused', ownerAccount: owner, ...data})
const check = (runs) => validate({nodes: [], agentRuns: runs}, ['p-audit', 'p-other'])

test('R2: uma cadeia longa com o mesmo proprietário admite rótulos distintos e mantém a projeção por projeto', () => {
  const chain = Array.from({length: 2048}, (_, index) => sameProject('run-' + index, {
    state: index === 2047 ? 'started' : index % 2 ? 'interrupted' : 'paused',
    agent: index % 2 ? 'usr-exibicao' : 2,
    ...(index ? {predecessor: 'run-' + (index - 1)} : {})
  }))
  const other = chain.slice(0, 2).map(run => ({...run, p: 'p-other', ownerAccount: 'usr-outra-conta'}))
  assert.deepEqual(check([...chain, ...other]), [])
  assert.deepEqual(openRuns([...chain, ...other]).map(run => [run.p, run.id]),
    [['p-audit', 'run-2047'], ['p-other', 'run-1']])
})

test('R7: sessão legada sem dono permanece válida; retomada por dono não adota o legado', () => {
  const legacy = sameProject('legacy', {ownerAccount: undefined, agent: 2})
  const next = sameProject('next', {agent: 2, state: 'started'})
  assert.deepEqual(check([legacy, next]), [])
  const report = check([legacy, {...next, predecessor: legacy.id}])
  assert.deepEqual(report.map(({code, id}) => [code, id]), [['invalid-predecessor', next.id]])
})

test('R7: a configuração altera a projeção de presença e preserva estado e proprietário', () => {
  const run = sameProject('present', {state: 'awaiting_supervision', lastSignal: '2026-12-02T11:40:00Z'})
  const before = structuredClone(run)
  assert.equal(runPresence(run, now, presenceLimitMs('1')), 'unknown')
  assert.equal(runPresence(run, now, presenceLimitMs('1440')), 'active')
  assert.deepEqual(run, before)
})
