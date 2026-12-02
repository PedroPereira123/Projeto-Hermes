// B2 · T9 (E1 do B2): regras de autorização das estruturas novas escritas à mão, como enunciados, SEM importar a
// tabela nem a fotografia. Fontes: matriz de estados do AgentRun (AGENT_INTEGRATION_ARCHITECTURE.md), ADR-V05-003
// (supervisão por registros próprios) e os contratos C1, C4, C5 e C6 do B2 (V05_B2_CONTRACTS.md).
import test from 'node:test'
import assert from 'node:assert/strict'
import {authorizeChange} from '../server/auth/permissions.mjs'

const ALL = ['owner', 'admin', 'collaborator', 'observer', 'agent']
const HUMAN = ['owner', 'admin'], WRITERS = ['owner', 'admin', 'collaborator']
const ME = 'u-eu', OTHER = 'u-outro', SUPERVISED = 'u-supervisionado'
// Contexto sintético: ME supervisiona SUPERVISED no projeto p; a sessão r-minha é de ME, r-alheia de OTHER.
const RUNS = {'r-minha': {id: 'r-minha', p: 'p', ownerAccount: ME}, 'r-alheia': {id: 'r-alheia', p: 'p', ownerAccount: OTHER}}
const CONTEXT = {
  supervises: (project, supervisor, agent) => project === 'p' && supervisor === ME && agent === SUPERVISED,
  lookup: (collection, project, key) => collection === 'agentRuns' && project === 'p' ? RUNS[key] || null : null
}
const check = (role, context = CONTEXT) => authorizeChange({userId: ME, kind: role === 'agent' ? 'agent' : 'human', isOwner: role === 'owner', name: 'Eu'}, () => role, context)
const op = (collection, type) => ({type, collection, project: 'p', key: 'k'})
const can = (role, collection, current, next, context) => {
  const type = !current ? 'create' : !next ? 'delete' : 'update'
  try { check(role, context)(op(collection, type), current, next); return true } catch (error) { if (![403, 404].includes(error.status)) throw error; return false }
}
const only = (roles, collection, current, next, what, context) => { for (const role of ALL) assert.equal(can(role, collection, current, next, context), roles.includes(role), what + ' · ' + role) }

const STATES = ['started', 'awaiting_approval', 'awaiting_supervision', 'paused', 'interrupted', 'finished']
const LEGACY = ['started', 'interrupted', 'finished']
const RUN = {id: 'r', p: 'p', ownerAccount: ME}
// Matriz da arquitetura (Estados do AgentRun): "agente" = dono da sessão; "humano" = quem aprova.
// Os pares entre estados legados seguem a regra já aprovada no B1 (quem escreve e o agente).
const MATRIX = {
  started: {awaiting_approval: 'agente', awaiting_supervision: 'agente', paused: 'agente'},
  awaiting_approval: {started: 'agente', paused: 'agente', interrupted: 'agente ou humano', finished: 'agente'},
  awaiting_supervision: {started: 'agente', paused: 'agente', interrupted: 'agente ou humano', finished: 'agente'},
  paused: {started: 'agente', interrupted: 'agente ou humano', finished: 'agente'}
}
const rolesFor = who => who === 'agente' ? ['agent'] : who === 'agente ou humano' ? ['agent', ...HUMAN] : []

test('regra · AgentRun: cada par que envolve estado novo segue a matriz da arquitetura; o resto é negado', () => {
  for (const from of STATES) for (const to of STATES) {
    if (from === to || (LEGACY.includes(from) && LEGACY.includes(to))) continue
    only(rolesFor(MATRIX[from]?.[to]), 'agentRuns', {...RUN, state: from}, {...RUN, state: to}, `sessão própria ${from} → ${to}`)
  }
})

test('regra · AgentRun: pares entre estados legados mantêm a regra do B1 (quem escreve e o agente dono)', () => {
  for (const from of LEGACY) for (const to of LEGACY) {
    if (from === to || from === 'finished') continue
    only([...WRITERS, 'agent'], 'agentRuns', {...RUN, state: from}, {...RUN, state: to}, `${from} → ${to}`)
  }
})

test('regra · AgentRun: nenhuma sessão nasce num estado novo; nasce em execução (ou nos legados, como no B1)', () => {
  for (const state of ['awaiting_approval', 'awaiting_supervision', 'paused']) only([], 'agentRuns', null, {...RUN, state}, 'criar em ' + state)
  only([...WRITERS, 'agent'], 'agentRuns', null, {...RUN, state: 'started'}, 'criar em execução')
})

test('regra · AgentRun: outro agente (inclusive o supervisor) nunca muda o estado da sessão alheia', () => {
  const alien = {...RUN, ownerAccount: OTHER}
  for (const [from, targets] of Object.entries(MATRIX)) for (const to of Object.keys(targets)) {
    assert.equal(can('agent', 'agentRuns', {...alien, state: from}, {...alien, state: to}), false, `${from} → ${to}`)
  }
  const supervised = {...RUN, ownerAccount: SUPERVISED, state: 'started'}
  assert.equal(can('agent', 'agentRuns', supervised, {...supervised, state: 'paused'}), false, 'supervisor não pausa a sessão do supervisionado')
})

test('regra · AgentRun: encerrada é selada para o agente, também nos campos novos', () => {
  const closed = {...RUN, state: 'finished'}
  for (const change of [{declaredAt: 'x'}, {objective: 'x'}, {state: 'paused'}]) assert.equal(can('agent', 'agentRuns', closed, {...closed, ...change}), false, JSON.stringify(change))
})

test('regra · AgentRun: predecessor é fixo depois da criação; lastSignal é do servidor', () => {
  only([], 'agentRuns', {...RUN, state: 'started', predecessor: 'a'}, {...RUN, state: 'started', predecessor: 'b'}, 'trocar predecessor')
  const run = {...RUN, state: 'started'}
  const saved = check('agent')(op('agentRuns', 'update'), run, {...run, objective: 'novo', lastSignal: '1999-01-01T00:00:00Z'})
  assert.notEqual(saved.lastSignal, '1999-01-01T00:00:00Z', 'o valor do cliente é descartado')
  assert.match(saved.lastSignal, /^\d{4}-\d{2}-\d{2}T/, 'o servidor carimba o sinal do dono agente')
  const human = check('owner')(op('agentRuns', 'update'), run, {...run, objective: 'novo', lastSignal: '1999-01-01T00:00:00Z'})
  assert.equal(human.lastSignal, undefined, 'ato humano não vira sinal do agente')
})

test('regra · AgentRun: conta de agente que cria a sessão é o agente da sessão (autoria do servidor)', () => {
  const saved = check('agent')(op('agentRuns', 'create'), null, {id: 'r', p: 'p', state: 'started', agent: 3, ownerAccount: 'forjado'})
  assert.deepEqual([saved.agent, saved.ownerAccount], [ME, ME])
})

const SUP = {id: 's', p: 'p', targetAgent: SUPERVISED, kind: 'guidance', reason: 'r'}
test('regra · supervisão: registra quem aprova ou o agente que supervisiona o alvo; ninguém mais', () => {
  only([...HUMAN, 'agent'], 'supervision', null, SUP, 'registrar sobre o supervisionado')
  only(HUMAN, 'supervision', null, {...SUP, targetAgent: OTHER}, 'registrar sobre quem não é supervisionado')
  only(HUMAN, 'supervision', null, SUP, 'sem o contexto, nega ao agente (Default Deny)', {})
})

test('regra · supervisão: registro próprio só muda no resultado; nada se exclui; autoria é do servidor', () => {
  const mine = {...SUP, account: ME}, theirs = {...SUP, account: OTHER}
  only([...HUMAN, 'agent'], 'supervision', mine, {...mine, result: 'ok'}, 'resultado do próprio registro')
  only(HUMAN, 'supervision', theirs, {...theirs, result: 'ok'}, 'resultado de registro de outro supervisor')
  for (const field of ['targetAgent', 'targetRun', 'reason', 'scope']) only([], 'supervision', mine, {...mine, [field]: 'outro'}, 'mudar ' + field)
  only([], 'supervision', mine, {...mine, kind: 'intervention'}, 'mudar o tipo')
  only([], 'supervision', mine, null, 'excluir')
  const saved = check('agent')(op('supervision', 'create'), null, {...SUP, account: 'forjado', at: '1999-01-01'})
  assert.equal(saved.account, ME)
  assert.notEqual(saved.at, '1999-01-01')
})

const LOG = {id: 'l', p: 'p', run: 'r-minha', problem: 'x', curation: 'candidate'}
test('regra · Learning Log: agente registra só da própria sessão; quem escreve também; conteúdo fixo', () => {
  only([...WRITERS, 'agent'], 'learningLog', null, LOG, 'sessão própria')
  only(WRITERS, 'learningLog', null, {...LOG, run: 'r-alheia'}, 'sessão alheia')
  only(WRITERS, 'learningLog', null, {...LOG, run: undefined}, 'sem sessão')
  only(WRITERS, 'learningLog', null, LOG, 'sem o contexto, nega ao agente (Default Deny)', {})
  for (const field of ['run', 'problem', 'context', 'attempt', 'result', 'solution']) only([], 'learningLog', LOG, {...LOG, [field]: 'outro'}, 'mudar ' + field)
  only(HUMAN, 'learningLog', LOG, null, 'excluir')
  const saved = check('agent')(op('learningLog', 'create'), null, {...LOG, account: 'forjado'})
  assert.equal(saved.account, ME)
})

// Revisão interna A-01: o servidor grava agent = conta na criação; depois, a conta de agente dona não reatribui a
// sessão a outra identidade (sessão com agente identidade). Sessões com índice do catálogo seguem a regra do B1.
test('regra · AgentRun: agente dono não reatribui a sessão de identidade a outro agente', () => {
  // Identidade = texto usr-… (contrato C2).
  const run = {...RUN, state: 'started', agent: 'usr-eu'}
  only(WRITERS, 'agentRuns', run, {...run, agent: 'usr-outro'}, 'trocar a identidade do agente')
  only(WRITERS, 'agentRuns', run, {...run, agent: 3}, 'trocar a identidade por índice do catálogo')
  only([...WRITERS, 'agent'], 'agentRuns', {...RUN, state: 'started', agent: 3}, {...RUN, state: 'started', agent: 4}, 'sessão com índice do catálogo (B1)')
})

// Base das equivalências do B2 na campanha de mutações: as travas relacionais só alcançam o papel agent.
// Para todo papel humano, a condição é falsa em qualquer registro; assim, tirar ou dar um papel humano à trava não muda nada.
import {CONDITIONS} from '../server/auth/permissions.mjs'
test('equivalências · travas relacionais do B2 nunca valem para papel humano', () => {
  const records = [null, {}, {targetAgent: SUPERVISED}, {targetAgent: OTHER, account: OTHER}, {run: 'r-alheia'}, {run: undefined}, {agent: 'usr-x'}]
  for (const name of ['notSupervisorOfTarget', 'recordOfAnotherAccount', 'learningOfAnotherAgent', 'runOfIdentity']) {
    for (const role of ['owner', 'admin', 'collaborator', 'observer']) for (const current of records) for (const next of records) {
      for (const context of [CONTEXT, {}]) assert.equal(CONDITIONS[name](current, next || {}, {actor: {userId: ME}, role, project: 'p', ...context}), false, name + ' · ' + role)
    }
    assert.equal(CONDITIONS[name]({targetAgent: OTHER, account: OTHER, run: 'r-alheia', agent: 'usr-x'}, {targetAgent: OTHER, run: 'r-alheia'}, {actor: {userId: ME}, role: 'agent', project: 'p', ...CONTEXT}), true, name + ' vale para o agente')
  }
})
