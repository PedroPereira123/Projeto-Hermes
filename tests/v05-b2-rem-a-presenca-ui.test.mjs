// Remediação B2-S02 (AC-13, R2): a página de agentes usa o limite de presença entregue pelo servidor
// (app.presenceLimitMs, vindo de /api/hermes/status); sem ele, o padrão de 5 minutos. O estado da sessão não muda.
import {test, before} from 'node:test'
import assert from 'node:assert/strict'

let app, ops
before(async () => {
  const memory = new Map()
  globalThis.window = {localStorage: {getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v), removeItem: k => memory.delete(k)}}
  app = (await import('../dist/ui/core.mjs')).app
  ops = await import('../dist/ui/operations.mjs')
})

const AG = 'usr-7e1d2c3b-1111-4222-8333-444455556666'
test('S02: limite configurado no servidor muda a presença mostrada; sem ele, vale o padrão', () => {
  const project = app.s.projects.find(p => p.id === 'atlas')
  project.team = [...project.team, AG]
  const signal = new Date(Date.now() - 10 * 60 * 1000).toISOString()
  app.s.agentRuns.push({id: 'run-rem-a-presenca', p: 'atlas', agent: AG, ownerAccount: AG, node: 'atlas-12', start: signal, end: null, state: 'started', objective: 'Presença configurada',
    context: [], actions: [], artifacts: [], errors: [], evidence: [], handoff: null, lastSignal: signal})
  app.project = project; app.p = 'atlas'; app.area = 'agents'; app.id = ''
  const presence = () => /Presença configurada · Em execução · Presença: (\w+)/.exec(ops.agentsPage())?.[1]
  delete app.presenceLimitMs
  assert.equal(presence(), 'Desconhecida', 'padrão de 5 minutos: sinal de 10 minutos atrás não sustenta presença')
  app.presenceLimitMs = 15 * 60 * 1000
  assert.equal(presence(), 'Ativa', 'limite de 15 minutos recebido do servidor')
  assert.equal(app.s.agentRuns.find(r => r.id === 'run-rem-a-presenca').state, 'started')
  delete app.presenceLimitMs
})
