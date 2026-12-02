// INVESTIGAÇÃO ADICIONAL, separada da ressalva da reauditoria: transições do AGENTE a partir de estado ausente.
// Na matriz golden há seis decisões `A` do agente em registros SEM o campo de estado (contextos `sem-<campo>`):
//   events.nature: null>agent_claim, null>operation        evidence.verification: null>declared
//   agentRuns.state: null>started, null>interrupted, null>finished
// ATENÇÃO: isto NÃO são os "seis estados sintéticos" da reauditoria do Codex. Aqueles eram seis registros gerados
// com estrutura aninhada inválida (nodes.external e snapshots.nodes) e estão cobertos por
// tests/v05-authorization-golden.test.mjs ("validade estrutural"). Esta investigação é só caracterização do comportamento
// vigente (não é decisão de política) e não resolve aquela ressalva: 2 transições não são alcançáveis (eventos só
// recebem acréscimos) e 4 são alcançáveis sem elevar privilégio.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {authorizeChange} from '../server/auth/permissions.mjs'
import {validate} from '../dist/domain/validate.mjs'
import {temporaryRepository} from './helpers/v04.mjs'

const golden = JSON.parse(readFileSync(new URL('./fixtures/v05-authorization-golden.json', import.meta.url), 'utf8'))

// B2: acréscimos explícitos; os seis do B1 continuam exatamente os mesmos.
const B2_ABSENT = ['learningLog.estado:curation:null>candidate@sem-curation']
test('a matriz tem exatamente seis decisões `A` do agente a partir de estado ausente (mais as do B2, listadas)', () => {
  assert.deepEqual(golden.cases.filter(c => /@sem-/.test(c.id) && c.expected[4] === 'A').map(c => c.id).sort(), [
    'agentRuns.estado:state:null>finished@sem-state', 'agentRuns.estado:state:null>interrupted@sem-state', 'agentRuns.estado:state:null>started@sem-state',
    'events.estado:nature:null>agent_claim@sem-nature', 'events.estado:nature:null>operation@sem-nature', 'evidence.estado:verification:null>declared@sem-verification',
    // B2 (contratos C4 e C5): registros sem o campo de estado nas coleções novas, só na sessão própria (Learning Log)
    // e só sobre o agente supervisionado (supervisão); a fotografia usa o contexto sintético da golden (CONTEXT).
    ...B2_ABSENT].sort())
})

test('alcançabilidade: eventos não (só acréscimos); evidência e sessão sem estado, sim — sem escalada nem inconsistência de domínio', async t => {
  const {repo} = await temporaryRepository(t)
  const state = repo.loadState().state, node = state.nodes[0], p = node.p
  const agent = authorizeChange({userId: 'ag', kind: 'agent', name: 'Agente'}, project => project === p ? 'agent' : null)
  const apply = (collection, type, key, extra) => { try { return repo.applyChanges({opId: 'sint-' + Math.random(), epoch: repo.epoch(), userId: 'ag', origin: 'agent', authorize: agent, ops: [{type, collection, project: p, key, ...extra}]}) } catch (error) { return {status: 'negado', http: error.status} } }
  const base = (collection, key) => repo.record(collection, p, key).version

  // Eventos: o repositório recusa qualquer alteração antes do verificador.
  const event = state.events.find(e => e.p === p)
  assert.equal(apply('events', 'update', event.id, {base: base('events', event.id), fields: {nature: {before: event.nature, after: 'agent_claim'}}}).status, 'invalid')

  // Evidência sem `verification`: o agente cria e depois declara; verificar continua negado.
  assert.equal(apply('evidence', 'create', 'ev-sint', {record: {id: 'ev-sint', p, node: node.id, title: 'Sem estado', type: 'Documento', origin: 'Local', author: 'Agente'}}).status, 'applied')
  assert.equal(apply('evidence', 'update', 'ev-sint', {base: base('evidence', 'ev-sint'), fields: {verification: {before: undefined, after: 'declared'}}}).status, 'applied')
  assert.equal(apply('evidence', 'update', 'ev-sint', {base: base('evidence', 'ev-sint'), fields: {verification: {before: 'declared', after: 'verified'}}}).http, 403)

  // Sessão própria sem `state`: o agente a inicia; a de outra conta continua fora do seu alcance.
  assert.equal(apply('agentRuns', 'create', 'run-sint', {record: {id: 'run-sint', p, node: node.id, agent: 'ag', start: '2026-01-01'}}).status, 'applied')
  assert.equal(apply('agentRuns', 'update', 'run-sint', {base: base('agentRuns', 'run-sint'), fields: {state: {before: undefined, after: 'started'}}}).status, 'applied')

  const after = repo.loadState().state
  assert.deepEqual(validate(after, after.projects.map(x => x.id)).filter(issue => /ev-sint|run-sint/.test(JSON.stringify(issue))), [])
})
