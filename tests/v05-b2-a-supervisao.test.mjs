// B2 · T3 (frente A): associação de agente com perfil e supervisor, e registros de supervisão (contratos C4 e C6).
// Critérios AC-07 a AC-10 do plano do B2. Só dados sintéticos; sem rede.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp, rm} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {openRepository} from '../server/persistence/repository.mjs'
import {createAuth} from '../server/auth/auth.mjs'
import {authorizeChange} from '../server/auth/permissions.mjs'
import {createAgentCredentials} from '../server/auth/agent-credentials.mjs'
import {createAgents} from '../server/auth/agents.mjs'
import {supervisionIssues} from '../dist/domain/supervision.mjs'
import {validate} from '../dist/domain/validate.mjs'
import {seed} from '../dist/model.mjs'

const CODE = 'codigo-ficticio', PASSWORD = 'senha-ficticia-longa-1'
const START = Date.parse('2026-12-02T12:00:00.000Z')

async function setup(t) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'hermes-b2-a-sup-'))
  const clock = {time: START}
  const now = () => clock.time
  const repo = openRepository(path.join(directory, 'hermes.db'), {now})
  t.after(async () => { repo.close(); await rm(directory, {recursive: true, force: true}) })
  repo.replaceState(seed(), {userId: null, origin: 'seed', backupFirst: false})
  const auth = createAuth(repo, {now, setupCode: CODE, scryptCost: 1024})
  const owner = await auth.createOwner({code: CODE, username: 'dona', password: PASSWORD})
  const agents = createAgents(repo, {now})
  const credentials = createAgentCredentials(repo, {now})
  const agent = async (username, projects = ['atlas']) => {
    const user = await auth.createUser({username, kind: 'agent'})
    for (const project of projects) auth.setRole(project, user.id, 'agent')
    return user
  }
  // Mesmo caminho da rota de alterações: papel por projeto e contexto {lookup, supervises} (contrato C6).
  const principal = user => ({userId: user.id, kind: user.kind, isOwner: user.isOwner, name: user.displayName || user.username})
  const authorizer = user => authorizeChange(principal(user), project => auth.roleOf(user, project), {now, ...agents.context})
  let count = 0
  const apply = (user, ops) => repo.applyChanges({opId: 'op-' + (++count), epoch: repo.epoch(), ops: [].concat(ops), userId: user.id, authorize: authorizer(user)})
  const create = (collection, record) => ({type: 'create', collection, project: record.p, key: record.id, record})
  const update = (collection, project, key, fields) => {
    const current = repo.record(collection, project, key)
    return {type: 'update', collection, project, key, base: current.version, fields: Object.fromEntries(Object.entries(fields).map(([name, after]) => [name, {before: current.record[name], after}]))}
  }
  return {repo, auth, owner, agents, credentials, agent, apply, create, update, clock}
}

const runRecord = (id, p = 'atlas') => ({id, p, node: p === 'atlas' ? 'atlas-5' : undefined, start: '2026-12-02T10:00:00Z', end: null, state: 'started', objective: 'Sessão sintética',
  context: [], actions: [], artifacts: [], errors: [], evidence: []})
const supervisionRecord = (id, targetAgent, extra = {}) => ({id, p: 'atlas', targetAgent, kind: 'guidance', reason: 'Motivo sintético', scope: 'Escopo sintético', result: '', ...extra})
const forbidden = (work, pattern) => assert.throws(work, error => { assert.equal(error.code, 'forbidden', error.message); if (pattern) assert.match(error.message, pattern); return true })

test('AC-07: credencial de agente associado ao projeto A não alcança B; inexistente e não autorizado respondem igual', async t => {
  const {owner, agent, credentials, apply, create, repo} = await setup(t)
  const robo = await agent('robo', ['atlas'])
  const {token} = credentials.issue({ownerId: owner.id, agentId: robo.id, label: 'x'})
  const {agent: verified} = credentials.verify(token)
  assert.equal(verified.id, robo.id)
  // No projeto associado, o agente abre a própria sessão.
  assert.equal(apply(verified, create('agentRuns', runRecord('atlas-run-robo'))).status, 'applied')
  assert.equal(repo.record('agentRuns', 'atlas', 'atlas-run-robo').record.ownerAccount, robo.id)
  const answer = project => {
    try { apply(verified, create('agentRuns', {...runRecord('run-fora', 'atlas'), p: project, node: undefined})) } catch (error) { return {status: error.status, code: error.code, message: error.message} }
    return {status: 'aplicado'}
  }
  const orion = answer('orion'), missing = answer('projeto-que-nao-existe')
  assert.deepEqual(orion, {status: 404, code: 'not_found', message: 'Projeto inexistente.'})
  assert.deepEqual(orion, missing)
  assert.equal(repo.record('agentRuns', 'orion', 'run-fora'), null)
})

test('AC-08: perfil e supervisor validados; ciclos próprios, diretos e indiretos e supervisor de outro projeto são recusados', async t => {
  const {agents, agent, auth, owner} = await setup(t)
  const s = await agent('supervisor'), a = await agent('alvo'), w = await agent('terceiro')
  const fora = await agent('de-outro-projeto', ['orion'])
  const pessoa = await auth.createUser({username: 'pessoa', password: PASSWORD, kind: 'human'})
  auth.setRole('atlas', pessoa.id, 'collaborator')
  const code = (input, expected) => assert.throws(() => agents.setAgentAssociation(input), error => { assert.equal(error.code, expected, error.message); assert.equal(error.status >= 400, true); return true })

  agents.setAgentAssociation({project: 'atlas', agentId: a.id, profile: 'Revisor de código', supervisorId: s.id})
  assert.equal(agents.supervises('atlas', s.id, a.id), true)
  assert.equal(agents.supervises('atlas', a.id, s.id), false)
  assert.equal(agents.supervises('orion', s.id, a.id), false)
  code({project: 'atlas', agentId: s.id, supervisorId: s.id}, 'supervision_cycle')                 // próprio
  code({project: 'atlas', agentId: s.id, supervisorId: a.id}, 'supervision_cycle')                 // direto
  agents.setAgentAssociation({project: 'atlas', agentId: w.id, supervisorId: a.id})
  code({project: 'atlas', agentId: s.id, supervisorId: w.id}, 'supervision_cycle')                 // indireto (s → a → w → s)
  assert.equal(agents.supervises('atlas', s.id, w.id), false, 'a relação é só direta')
  code({project: 'atlas', agentId: a.id, supervisorId: fora.id}, 'invalid_supervisor')             // supervisor de outro projeto
  code({project: 'atlas', agentId: a.id, supervisorId: pessoa.id}, 'invalid_supervisor')           // não é agente
  code({project: 'atlas', agentId: a.id, supervisorId: owner.id}, 'invalid_supervisor')
  code({project: 'atlas', agentId: a.id, supervisorId: 'usr-inexistente'}, 'invalid_supervisor')
  code({project: 'atlas', agentId: fora.id, supervisorId: s.id}, 'not_associated')                 // agente não associado ao projeto
  code({project: 'atlas', agentId: pessoa.id, profile: 'x'}, 'not_associated')
  code({project: 'atlas', agentId: a.id, profile: 'x'.repeat(81)}, 'invalid_profile')
  code({project: 'atlas', agentId: a.id, profile: 12}, 'invalid_profile')
  const inativo = await agent('inativo')
  auth.disable(inativo.id)
  code({project: 'atlas', agentId: a.id, supervisorId: inativo.id}, 'invalid_supervisor')          // conta desativada

  // Nada mudou com as recusas; perfil no limite é aceito; campo omitido é preservado; nulo limpa.
  agents.setAgentAssociation({project: 'atlas', agentId: a.id, profile: 'p'.repeat(80)})
  const list = agents.associations('atlas')
  const of = id => list.find(item => item.agentId === id)
  assert.deepEqual(of(a.id), {agentId: a.id, username: 'alvo', displayName: 'alvo', disabled: false, profile: 'p'.repeat(80), supervisorId: s.id})
  assert.equal(of(s.id).supervisorId, null)
  assert.ok(!list.some(item => item.agentId === fora.id || item.agentId === pessoa.id))
  agents.setAgentAssociation({project: 'atlas', agentId: a.id, supervisorId: null, profile: ''})
  assert.equal(agents.associations('atlas').find(item => item.agentId === a.id).supervisorId, null)
  assert.equal(agents.associations('atlas').find(item => item.agentId === a.id).profile, null)
  assert.equal(agents.supervises('atlas', s.id, a.id), false)
})

test('AC-08: remover a associação de um supervisor limpa quem apontava para ele naquele projeto', async t => {
  const {agents, agent, auth, repo} = await setup(t)
  const s = await agent('supervisor', ['atlas', 'orion']), a = await agent('alvo', ['atlas', 'orion'])
  agents.setAgentAssociation({project: 'atlas', agentId: a.id, supervisorId: s.id})
  agents.setAgentAssociation({project: 'orion', agentId: a.id, supervisorId: s.id})
  repo.transaction(() => { auth.setRole('atlas', s.id, null); agents.detach('atlas', s.id) })
  assert.equal(repo.one('SELECT supervisor_id FROM memberships WHERE project_id = ? AND user_id = ?', 'atlas', a.id).supervisor_id, null)
  assert.equal(repo.one('SELECT supervisor_id FROM memberships WHERE project_id = ? AND user_id = ?', 'orion', a.id).supervisor_id, s.id)
  assert.equal(agents.supervises('atlas', s.id, a.id), false)
  assert.equal(agents.supervises('orion', s.id, a.id), true)
})

test('AC-09: o supervisor cria registros próprios sobre o supervisionado e nunca altera a sessão ou o registro do alvo', async t => {
  const {agents, agent, apply, create, update, repo, owner} = await setup(t)
  const s = await agent('supervisor'), a = await agent('alvo'), u = await agent('outro')
  agents.setAgentAssociation({project: 'atlas', agentId: a.id, supervisorId: s.id})
  assert.equal(apply(a, create('agentRuns', runRecord('run-alvo'))).status, 'applied')
  assert.equal(apply(u, create('agentRuns', runRecord('run-outro'))).status, 'applied')

  // Registro sobre o supervisionado, citando a sessão dele.
  assert.equal(apply(s, create('supervision', supervisionRecord('sv-1', a.id, {targetRun: 'run-alvo'}))).status, 'applied')
  assert.equal(apply(s, create('supervision', supervisionRecord('sv-2', a.id, {kind: 'intervention'}))).status, 'applied')
  // Sobre outro agente: negado.
  forbidden(() => apply(s, create('supervision', supervisionRecord('sv-3', u.id))), /supervisor/)
  forbidden(() => apply(u, create('supervision', supervisionRecord('sv-4', a.id))))
  forbidden(() => apply(a, create('supervision', supervisionRecord('sv-5', a.id))))
  // A sessão do alvo não muda pelo supervisor (estado, conteúdo, exclusão).
  forbidden(() => apply(s, update('agentRuns', 'atlas', 'run-alvo', {state: 'paused'})))
  forbidden(() => apply(s, update('agentRuns', 'atlas', 'run-alvo', {objective: 'Outro objetivo'})))
  forbidden(() => apply(s, {type: 'delete', collection: 'agentRuns', project: 'atlas', key: 'run-alvo', base: repo.record('agentRuns', 'atlas', 'run-alvo').version}))
  assert.equal(repo.record('agentRuns', 'atlas', 'run-alvo').record.state, 'started')
  // O alvo não altera o registro do supervisor; o supervisor só altera o resultado do próprio registro.
  forbidden(() => apply(a, update('supervision', 'atlas', 'sv-1', {result: 'Alterado pelo alvo'})))
  forbidden(() => apply(u, update('supervision', 'atlas', 'sv-1', {result: 'Alterado por outro'})))
  forbidden(() => apply(s, update('supervision', 'atlas', 'sv-1', {reason: 'Outro motivo'})))
  forbidden(() => apply(s, {type: 'delete', collection: 'supervision', project: 'atlas', key: 'sv-1', base: 1}))
  assert.equal(apply(s, update('supervision', 'atlas', 'sv-1', {result: 'Orientação seguida'})).status, 'applied')
  // Deixou de supervisionar: não altera mais o resultado.
  agents.setAgentAssociation({project: 'atlas', agentId: a.id, supervisorId: null})
  forbidden(() => apply(s, update('supervision', 'atlas', 'sv-2', {result: 'Tarde demais'})))
  forbidden(() => apply(s, create('supervision', supervisionRecord('sv-6', a.id))))
  // Proprietário segue podendo registrar.
  assert.equal(apply(owner, create('supervision', supervisionRecord('sv-7', a.id))).status, 'applied')
})

test('AC-09 (domínio): targetRun é sessão do mesmo projeto cujo dono é o agente-alvo', async t => {
  const {agents, agent, apply, create, owner, repo} = await setup(t)
  const s = await agent('supervisor', ['atlas', 'orion']), a = await agent('alvo', ['atlas', 'orion']), u = await agent('outro')
  agents.setAgentAssociation({project: 'atlas', agentId: a.id, supervisorId: s.id})
  apply(a, create('agentRuns', runRecord('run-alvo')))
  apply(u, create('agentRuns', runRecord('run-outro')))
  apply(a, create('agentRuns', {...runRecord('run-alvo-orion', 'orion'), node: undefined}))
  for (const actor of [s, owner]) {
    const wrongOwner = apply(actor, create('supervision', supervisionRecord('sv-x', a.id, {targetRun: 'run-outro'})))
    assert.equal(wrongOwner.status, 'invalid')
    assert.match(wrongOwner.message, /sessão/i)
    const elsewhere = apply(actor, create('supervision', supervisionRecord('sv-y', a.id, {targetRun: 'run-alvo-orion'})))
    assert.equal(elsewhere.status, 'invalid')
    // Sessão demonstrativa (sem dono) também não é do alvo.
    assert.equal(apply(actor, create('supervision', supervisionRecord('sv-z', a.id, {targetRun: 'atlas-run1'}))).status, 'invalid')
  }
  assert.equal(repo.record('supervision', 'atlas', 'sv-x'), null)

  // Função de domínio isolada.
  const state = {agentRuns: [{id: 'r1', p: 'p1', ownerAccount: 'usr-a'}, {id: 'r2', p: 'p2', ownerAccount: 'usr-a'}, {id: 'r3', p: 'p1', ownerAccount: 'usr-b'}],
    supervision: [{id: 's1', p: 'p1', targetAgent: 'usr-a', targetRun: 'r1'}, {id: 's2', p: 'p1', targetAgent: 'usr-a'}, {id: 's3', p: 'p1', targetAgent: 'usr-a', targetRun: 'r2'},
      {id: 's4', p: 'p1', targetAgent: 'usr-a', targetRun: 'r3'}, {id: 's5', p: 'p1', targetAgent: 'usr-a', targetRun: 'r9'}]}
  assert.deepEqual(supervisionIssues(state).map(i => i.id), ['s3', 's4', 's5'])
  assert.deepEqual(supervisionIssues({}), [])
  // Ligada a validate: os mesmos problemas aparecem lá.
  const full = {...seed(), ...state, projects: [{id: 'p1'}, {id: 'p2'}]}
  assert.deepEqual(validate(full, ['p1', 'p2']).filter(i => ['s3', 's4', 's5'].includes(i.id)).map(i => i.id), ['s3', 's4', 's5'])
})

test('AC-10: autoria do servidor nos registros de supervisão; valores do cliente ignorados', async t => {
  const {agents, agent, apply, create, repo, clock, owner} = await setup(t)
  const s = await agent('supervisor'), a = await agent('alvo')
  agents.setAgentAssociation({project: 'atlas', agentId: a.id, supervisorId: s.id})
  clock.time = START + 5000
  const result = apply(s, create('supervision', supervisionRecord('sv-1', a.id, {account: 'usr-forjado', at: '1999-01-01T00:00:00.000Z'})))
  assert.equal(result.status, 'applied')
  assert.equal(result.reload, true)
  const stored = repo.record('supervision', 'atlas', 'sv-1').record
  assert.equal(stored.account, s.id)
  assert.equal(stored.at, new Date(START + 5000).toISOString())
  // Sem valores do cliente, o servidor carimba do mesmo jeito; o dono também.
  apply(owner, create('supervision', supervisionRecord('sv-2', a.id, {account: a.id})))
  assert.equal(repo.record('supervision', 'atlas', 'sv-2').record.account, owner.id)
  // A autoria não muda depois: tentar regravar account/at é descartado.
  const current = repo.record('supervision', 'atlas', 'sv-1')
  apply(s, {type: 'update', collection: 'supervision', project: 'atlas', key: 'sv-1', base: current.version, fields: {account: {before: s.id, after: 'usr-forjado'}, at: {before: stored.at, after: '2000-01-01T00:00:00.000Z'}}})
  assert.deepEqual(repo.record('supervision', 'atlas', 'sv-1').record, stored)
  // Campos de autoria que não existem na coleção ("by", "author") são recusados pelo esquema, nunca gravados.
  for (const field of ['by', 'author']) {
    const refused = apply(s, create('supervision', supervisionRecord('sv-' + field, a.id, {[field]: 'Outra pessoa'})))
    assert.equal(refused.status, 'invalid')
    assert.equal(repo.record('supervision', 'atlas', 'sv-' + field), null)
  }
})

test('restauração e troca de projeto preservam perfil e supervisor das associações', async t => {
  const {agents, agent, repo} = await setup(t)
  const s = await agent('supervisor', ['atlas', 'orion']), a = await agent('alvo', ['atlas', 'orion'])
  agents.setAgentAssociation({project: 'atlas', agentId: a.id, profile: 'Documentação', supervisorId: s.id})
  agents.setAgentAssociation({project: 'orion', agentId: a.id, profile: 'Testes', supervisorId: s.id})
  const row = project => repo.one('SELECT role, profile, supervisor_id FROM memberships WHERE project_id = ? AND user_id = ?', project, a.id)
  repo.replaceState(seed(), {userId: null, origin: 'restore', backupFirst: false})
  assert.deepEqual({...row('atlas')}, {role: 'agent', profile: 'Documentação', supervisor_id: s.id})
  const {state} = repo.loadState(['orion'])
  repo.importProjects(state, {replace: ['orion']})
  assert.deepEqual({...row('orion')}, {role: 'agent', profile: 'Testes', supervisor_id: s.id})
  assert.equal(agents.supervises('orion', s.id, a.id), true)
})
