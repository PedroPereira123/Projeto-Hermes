// B2 · Frente B (T4): a interface mostra os seis estados, os dois formatos de agente (C2), a presença
// desconhecida com honestidade e escapa todo texto vindo do estado. Renderização em Node, como tests/ui.test.mjs.
import {test, before} from 'node:test'
import assert from 'node:assert/strict'

let app, ops, nav, core
before(async () => {
  const memory = new Map()
  globalThis.window = {localStorage: {getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v), removeItem: k => memory.delete(k)}}
  core = await import('../dist/ui/core.mjs')
  app = core.app
  ops = await import('../dist/ui/operations.mjs')
  nav = await import('../dist/ui/navigation.mjs')
})

const AG = 'usr-0f3a9c1e-1111-4222-8333-444455556666', SEM_NOME = 'usr-9a8b7c6d-1111-4222-8333-444455556666'
const open = (area = 'agents', id = '') => {
  const project = app.s.projects.find(p => p.id === 'atlas')
  app.project = project; app.p = project.id; app.area = area; app.id = id
  return area === 'agents' ? ops.agentsPage() : nav.roadmap()
}

test('C2: nomes de agente nos dois formatos; catálogo marcado como demonstrativo; identidade sem nome tem rótulo neutro', () => {
  assert.equal(core.agentName(0), 'Vega (demonstrativo)')
  assert.equal(core.agentName(99), 'Agente demonstrativo desconhecido')
  assert.equal(core.agentName(null), 'Sem agente')
  assert.equal(core.agentName('Vega'), 'Sem agente')
  // Nome de identidade: só o que o estado registra (autoria carimbada pelo servidor em eventos e vínculos).
  app.s.events.push({id: 'ev-ag', p: 'atlas', node: 'atlas-3', title: 'Declaração', by: 'Agente <Codex>', account: AG, nature: 'agent_claim', date: '2026-12-02T10:00:00Z'})
  assert.equal(core.agentName(AG), 'Agente <Codex>')
  assert.equal(core.agentName(SEM_NOME), 'Agente sem nome registrado (9a8b7c6d)')
})

test('agentes: identidade, N sessões, rótulos novos, presença desconhecida e escape', () => {
  const p = app.s.projects.find(x => x.id === 'atlas')
  p.team = [...p.team, AG]
  const node = app.s.nodes.find(n => n.p === 'atlas' && n.id === 'atlas-12')
  node.agent = AG
  const base = {p: 'atlas', agent: AG, ownerAccount: AG, end: null, context: [], actions: [], artifacts: [], errors: [], evidence: [], handoff: null}
  app.s.agentRuns.push({...base, id: 'run-b2-1', node: 'atlas-12', start: '2026-12-02T09:00:00Z', state: 'awaiting_supervision', objective: 'Objetivo <script>alert(1)</script>', lastSignal: '2000-01-01T00:00:00Z'},
    {...base, id: 'run-b2-2', node: 'atlas-13', start: '2026-12-02T10:00:00Z', state: 'paused', objective: 'Segunda frente', predecessor: 'run-b2-0'},
    {...base, id: 'run-b2-3', node: 'atlas-13', start: '2026-12-02T11:00:00Z', state: 'started', objective: 'Terceira', lastSignal: new Date().toISOString()})
  const html = open('agents')
  assert.doesNotMatch(html, /undefined|\[object |NaN/)
  assert.doesNotMatch(html, /<script>alert/, 'texto do estado escapado')
  assert.match(html, /Objetivo &lt;script&gt;/)
  assert.match(html, /Agente &lt;Codex&gt;/)
  assert.doesNotMatch(html, /Agente <Codex>/)
  for (const label of ['Aguardando supervisão', 'Pausada', 'Em execução']) assert.match(html, new RegExp(label), label)
  assert.match(html, /3 sessões abertas ao mesmo tempo/)
  assert.match(html, /Presença: Desconhecida/)
  assert.match(html, /a sessão não foi encerrada/)
  assert.match(html, /Presença: Ativa/)
  assert.match(html, /Identidade de agente/)
  // O catálogo continua aparecendo como demonstrativo.
  assert.match(html, /Vega \(demonstrativo\)/)
  // Estados legados com o rótulo novo.
  assert.match(html, /Encerrada/)
})

test('estado desconhecido de sessão aparece como tal, sem ser traduzido para outro', () => {
  app.s.agentRuns.push({p: 'atlas', agent: AG, ownerAccount: AG, id: 'run-b2-x', node: 'atlas-12', start: '2026-12-02T12:00:00Z', end: null, state: 'inventado', objective: 'Antiga',
    context: [], actions: [], artifacts: [], errors: [], evidence: [], handoff: null})
  const html = open('agents')
  assert.match(html, /Antiga · Estado desconhecido/)
})

test('roadmap e minimapa renderizam com agentes de identidade sem lacunas', () => {
  app.view.mode = 'segments'; app.view.tab = 'Visão geral'
  const html = open('road', 'atlas-12')
  assert.doesNotMatch(html, /undefined|\[object |NaN/)
})
