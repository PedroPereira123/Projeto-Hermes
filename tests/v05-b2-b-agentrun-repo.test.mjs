// B2 · Frente B (T4): AgentRun de ponta a ponta pelo repositório, com o verificador do servidor
// (authorizeChange com lookup e supervises, contrato C6): matriz 6×6 por ator, selo, presença com relógio injetado,
// predecessor, N sessões, Learning Log e bancos reais anteriores (C1, C2, C5). Sem rede, só dados sintéticos.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp, mkdir, rm, copyFile} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {openRepository, SERVER_AUTHORITY} from '../server/persistence/repository.mjs'
import {table} from '../server/persistence/schema.mjs'
import {authorizeChange} from '../server/auth/permissions.mjs'
import {RUN_STATES, runLabel, runPresence, agentRef, agentState} from '../dist/domain/ops.mjs'
import {nextActions} from '../dist/domain/actions.mjs'
import {validate} from '../dist/domain/validate.mjs'
import {temporaryRepository} from './helpers/v04.mjs'

const P = 'atlas', NODE = 'atlas-12', NODE2 = 'atlas-13'
const DONO = 'usr-b2b-dono', OUTRO = 'usr-b2b-outro', SUPERVISOR = 'usr-b2b-supervisor'
// Atores do AC-11. "Humano" = quem aprova (owner/admin). O supervisor é agente associado que supervisiona o dono.
const ACTORS = {
  dono: {actor: {userId: DONO, kind: 'agent', name: 'Agente dono'}, role: 'agent'},
  owner: {actor: {userId: 'usr-b2b-owner', kind: 'human', name: 'Proprietária', isOwner: true}, role: 'owner'},
  admin: {actor: {userId: 'usr-b2b-admin', kind: 'human', name: 'Administração'}, role: 'admin'},
  colaborador: {actor: {userId: 'usr-b2b-colab', kind: 'human', name: 'Colaboração'}, role: 'collaborator'},
  outroAgente: {actor: {userId: OUTRO, kind: 'agent', name: 'Outro agente'}, role: 'agent'},
  supervisor: {actor: {userId: SUPERVISOR, kind: 'agent', name: 'Supervisor'}, role: 'agent'}
}

// Matriz do contrato C1, escrita à mão a partir do documento (não derivada da tabela de permissões).
// 'B1' = pares legados (owner, admin, collaborator, agent); 'agente' = só o dono; 'agente ou humano' = dono, owner, admin.
const STATES = ['started', 'awaiting_approval', 'awaiting_supervision', 'paused', 'interrupted', 'finished']
const C1 = {
  null: {started: 'B1', interrupted: 'B1', finished: 'B1'},
  started: {awaiting_approval: 'agente', awaiting_supervision: 'agente', paused: 'agente', interrupted: 'B1', finished: 'B1'},
  awaiting_approval: {started: 'agente', paused: 'agente', interrupted: 'agente ou humano', finished: 'agente'},
  awaiting_supervision: {started: 'agente', paused: 'agente', interrupted: 'agente ou humano', finished: 'agente'},
  paused: {started: 'agente', interrupted: 'agente ou humano', finished: 'agente'},
  interrupted: {started: 'B1', finished: 'B1'},
  finished: {started: 'B1', interrupted: 'B1'}
}
const ROLES_OF = {B1: ['owner', 'admin', 'collaborator', 'agent'], agente: ['agent'], 'agente ou humano': ['agent', 'owner', 'admin']}

// Contexto de autorização como a rota passará (C6): lookup lê do repositório; supervises é a relação direta.
function authorizer(repo, name, now) {
  const {actor, role} = ACTORS[name]
  return authorizeChange(actor, project => project === P ? role : null, {
    now,
    lookup: (collection, project, key) => repo.record(collection, project, key)?.record || null,
    supervises: (project, supervisorId, agentId) => project === P && supervisorId === SUPERVISOR && agentId === DONO
  })
}
let count = 0
function send(repo, name, op, now) {
  try {
    return repo.applyChanges({opId: 'b2b-' + (++count), epoch: repo.epoch(), userId: ACTORS[name].actor.userId, origin: 'agent', authorize: authorizer(repo, name, now), ops: [{project: P, ...op}]})
  } catch (error) {
    return {status: 'denied', http: error.status, message: error.message}
  }
}
// Sessão preparada pela autoridade do servidor num estado qualquer (inclusive os que nenhum ator cria diretamente).
function prepare(repo, key, extra = {}) {
  const record = {id: key, p: P, node: NODE, agent: DONO, ownerAccount: DONO, start: '2026-12-02T09:00:00Z', end: null, objective: 'Sessão sintética', state: 'started',
    context: [], actions: [], artifacts: [], errors: [], evidence: [], handoff: null, ...extra}
  const result = repo.applyChanges({opId: 'prep-' + key, epoch: repo.epoch(), userId: null, origin: 'seed', authority: SERVER_AUTHORITY, ops: [{type: 'create', collection: 'agentRuns', project: P, key, record}]})
  assert.equal(result.status, 'applied', key + ': ' + JSON.stringify(result))
  return repo.record('agentRuns', P, key)
}
const update = (repo, key, fields) => {
  const {version, record} = repo.record('agentRuns', P, key)
  return {type: 'update', collection: 'agentRuns', key, base: version, fields: Object.fromEntries(Object.entries(fields).map(([f, after]) => [f, {before: record[f], after}]))}
}

test('AC-11/AC-12: matriz 6×6 de ponta a ponta pelo repositório, por ator, conforme C1', async t => {
  const {repo} = await temporaryRepository(t)
  const expected = (from, to, name) => {
    const rule = C1[from]?.[to]
    if (!rule) return false
    const {role} = ACTORS[name]
    if (!ROLES_OF[rule].includes(role)) return false
    if (name === 'outroAgente' || name === 'supervisor') return false     // R-13: sessão alheia nunca é alterada por agente
    if (from === 'finished' && !['owner', 'admin'].includes(role)) return false   // selo: só encerrada sela
    return true
  }
  let allowed = 0, deniedCount = 0, k = 0
  for (const from of STATES) for (const to of STATES) {
    if (from === to) continue
    for (const name of Object.keys(ACTORS)) {
      const key = 'mx-' + (++k)
      prepare(repo, key, {state: from, ...(from === 'finished' ? {end: '2026-12-02T10:00:00Z'} : {})})
      const result = send(repo, name, update(repo, key, {state: to}))
      const after = repo.record('agentRuns', P, key).record
      const label = name + ': ' + from + ' → ' + to
      if (expected(from, to, name)) {
        assert.equal(result.status, 'applied', label + ' ' + JSON.stringify(result)); allowed++
        assert.equal(after.state, to, label)
      } else {
        assert.equal(result.status, 'denied', label + ' ' + JSON.stringify(result)); deniedCount++
        assert.equal(result.http, 403, label)
        assert.equal(after.state, from, label + ': negado não grava')
      }
    }
  }
  assert.equal(allowed + deniedCount, 30 * 6)
  // Contagem à mão: dono 18 (5 + 4 + 4 + 3 + 2; nada a partir de encerrada); owner e admin 9 cada (4 legados fora do
  // selo, 2 legados a partir de encerrada, 3 interrupções); colaborador 4 (legados fora do selo); outros agentes 0.
  assert.equal(allowed, 18 + 9 + 9 + 4)
})

test('AC-11: criação (ausente → estado) por ator: só os pares legados; o agente cria a própria sessão', async t => {
  const {repo} = await temporaryRepository(t)
  let k = 0
  for (const to of STATES) for (const name of Object.keys(ACTORS)) {
    const key = 'cr-' + (++k)
    const record = {id: key, p: P, node: NODE, agent: 0, start: '2026-12-02T09:00:00Z', end: null, objective: 'Criação', state: to, context: [], actions: [], artifacts: [], errors: [], evidence: [], handoff: null}
    const result = send(repo, name, {type: 'create', collection: 'agentRuns', key, record})
    const ok = !!C1.null[to] && ROLES_OF[C1.null[to]].includes(ACTORS[name].role)
    assert.equal(result.status, ok ? 'applied' : 'denied', name + ' cria ' + to + ': ' + JSON.stringify(result))
    if (ok && ACTORS[name].role === 'agent') {
      const saved = repo.record('agentRuns', P, key).record
      assert.equal(saved.ownerAccount, ACTORS[name].actor.userId)
      assert.equal(saved.agent, ACTORS[name].actor.userId, 'C2: o agente da sessão é a conta autenticada')
    }
  }
})

test('AC-12: sessão encerrada é selada para o dono; sessão aberta alheia é inalterável por qualquer agente', async t => {
  const {repo} = await temporaryRepository(t)
  prepare(repo, 'sel-1', {state: 'finished', end: '2026-12-02T10:00:00Z'})
  assert.equal(send(repo, 'dono', update(repo, 'sel-1', {handoff: 'reescrito'})).status, 'denied')
  assert.equal(send(repo, 'colaborador', update(repo, 'sel-1', {handoff: 'reescrito'})).status, 'denied')
  assert.equal(send(repo, 'admin', update(repo, 'sel-1', {handoff: 'corrigido'})).status, 'applied')
  // Só "encerrada" sela: pausada, aguardando e interrompida (sem fim) continuam editáveis pelo dono.
  for (const state of ['awaiting_approval', 'awaiting_supervision', 'paused', 'interrupted']) {
    prepare(repo, 'sel-' + state, {state})
    assert.equal(send(repo, 'dono', update(repo, 'sel-' + state, {objective: 'Atualizado'})).status, 'applied', state)
    for (const other of ['outroAgente', 'supervisor']) assert.equal(send(repo, other, update(repo, 'sel-' + state, {objective: 'Invadido'})).status, 'denied', other + ' em ' + state)
  }
})

test('AC-13: o sinal é carimbado pelo servidor com o relógio injetado; sem sinal no limite, presença desconhecida e estado intacto', async t => {
  let clock = Date.parse('2026-12-02T12:00:00Z')
  const now = () => clock
  const {repo} = await temporaryRepository(t)
  const record = {id: 'pr-1', p: P, node: NODE, agent: 0, start: '2026-12-02T12:00:00Z', end: null, objective: 'Presença', state: 'started', lastSignal: '2099-01-01T00:00:00Z', declaredAt: '2026-12-02T11:00:00-03:00',
    context: [], actions: [], artifacts: [], errors: [], evidence: [], handoff: null}
  assert.equal(send(repo, 'dono', {type: 'create', collection: 'agentRuns', key: 'pr-1', record}, now).status, 'applied')
  let saved = repo.record('agentRuns', P, 'pr-1').record
  assert.equal(saved.lastSignal, '2026-12-02T12:00:00.000Z', 'carimbo do servidor; o valor do cliente é descartado')
  assert.equal(saved.declaredAt, '2026-12-02T11:00:00-03:00', 'data declarada fica separada da recebida')
  assert.equal(runPresence(saved, clock), 'active')
  clock += 6 * 60e3
  assert.equal(runPresence(saved, clock), 'unknown')
  assert.equal(repo.record('agentRuns', P, 'pr-1').record.state, 'started', 'a ausência de sinal não encerra')
  // Um ato do dono renova o sinal; o de um humano não é sinal do agente.
  assert.equal(send(repo, 'admin', update(repo, 'pr-1', {objective: 'Ajuste humano'}), now).status, 'applied')
  assert.equal(repo.record('agentRuns', P, 'pr-1').record.lastSignal, '2026-12-02T12:00:00.000Z')
  assert.equal(send(repo, 'dono', update(repo, 'pr-1', {actions: ['passo 2']}), now).status, 'applied')
  saved = repo.record('agentRuns', P, 'pr-1').record
  assert.equal(saved.lastSignal, new Date(clock).toISOString())
  assert.equal(runPresence(saved, clock), 'active')
})

test('AC-14: retomada como nova sessão com predecessor válido é aceita; inválida é recusada pelo domínio no repositório', async t => {
  const {repo} = await temporaryRepository(t)
  const create = (name, key, extra) => send(repo, name, {type: 'create', collection: 'agentRuns', key, record: {id: key, p: P, node: NODE, agent: 0, start: '2026-12-02T13:00:00Z', end: null, objective: 'Retomada', state: 'started',
    context: [], actions: [], artifacts: [], errors: [], evidence: [], handoff: null, ...extra}})
  assert.equal(create('dono', 'pd-1', {}).status, 'applied')
  assert.equal(send(repo, 'dono', update(repo, 'pd-1', {state: 'paused'})).status, 'applied')
  // Válida: mesmo projeto, mesma conta de agente, predecessora pausada.
  assert.equal(create('dono', 'pd-2', {predecessor: 'pd-1'}).status, 'applied')
  assert.equal(repo.record('agentRuns', P, 'pd-2').record.predecessor, 'pd-1')
  // O predecessor é fixo depois da criação.
  assert.equal(send(repo, 'dono', update(repo, 'pd-2', {predecessor: null})).status, 'denied')
  // Inválidas: inexistente, a própria sessão, de outra conta de agente, ainda aberta.
  const invalid = [['dono', 'pd-x1', {predecessor: 'nao-existe'}], ['dono', 'pd-x2', {predecessor: 'pd-x2'}], ['outroAgente', 'pd-x3', {predecessor: 'pd-1'}], ['dono', 'pd-x4', {predecessor: 'pd-2'}]]
  for (const [name, key, extra] of invalid) {
    const result = create(name, key, extra)
    assert.equal(result.status, 'invalid', key + ': ' + JSON.stringify(result))
    assert.match(result.message, /predecessora/i, key)
    assert.equal(repo.record('agentRuns', P, key), null, key + ': nada gravado')
  }
  // De outro projeto: predecessora em "orion" (preparada pelo servidor), nova sessão em "atlas".
  const orion = {id: 'pd-o', p: 'orion', node: 'orion-3', agent: DONO, ownerAccount: DONO, start: '2026-12-02T09:00:00Z', end: null, objective: 'Outra', state: 'paused', context: [], actions: [], artifacts: [], errors: [], evidence: [], handoff: null}
  assert.equal(repo.applyChanges({opId: 'prep-orion', epoch: repo.epoch(), origin: 'seed', authority: SERVER_AUTHORITY, ops: [{type: 'create', collection: 'agentRuns', project: 'orion', key: 'pd-o', record: orion}]}).status, 'applied')
  const cross = create('dono', 'pd-x5', {predecessor: 'pd-o'})
  assert.equal(cross.status, 'invalid', JSON.stringify(cross))
  // O repositório valida só os projetos tocados: a sessão de outro projeto nem é vista (inexistente para este projeto).
  assert.match(cross.message, /predecessora (inexistente|de outro projeto)/)
  assert.equal(repo.record('agentRuns', P, 'pd-x5'), null)
})

test('AC-15: duas sessões abertas do mesmo agente no mesmo projeto são aceitas, agregadas e alertadas', async t => {
  const {repo} = await temporaryRepository(t)
  const create = (key, node) => send(repo, 'dono', {type: 'create', collection: 'agentRuns', key, record: {id: key, p: P, node, agent: 0, start: '2026-12-02T14:0' + key.slice(-1) + ':00Z', end: null, objective: 'Paralela', state: 'started',
    context: [], actions: [], artifacts: [], errors: [], evidence: [], handoff: null}})
  assert.equal(create('ns-1', NODE).status, 'applied')
  assert.equal(create('ns-2', NODE2).status, 'applied')
  const state = repo.loadState().state
  const st = agentState(state, DONO, P)
  assert.equal(st.key, 'started')
  assert.deepEqual(st.runs.map(r => r.id).sort(), ['ns-1', 'ns-2'])
  assert.equal(st.overlap, true)
  // Atividade atribuída ao agente (identidade) em outro nó: alerta, sem penalidade.
  const target = state.nodes.find(n => n.p === P && n.id !== NODE && n.id !== NODE2 && n.execution === 'not_started' && !state.nodes.some(c => c.parent === n.id))
  target.agent = DONO
  const item = Object.values(nextActions(state, P).groups).flat().find(i => i.node.id === target.id)
  assert.equal(item.alerts.length, 1)
  assert.match(item.alerts[0], /sobreposição/i)
  const free = structuredClone(state)
  free.agentRuns = free.agentRuns.filter(r => r.agent !== DONO)
  const before = Object.values(nextActions(free, P).groups).flat().find(i => i.node.id === target.id)
  assert.equal(item.score, before.score)
})

test('C5: Learning Log — agente só registra da própria sessão; conteúdo fixo; autoria do servidor', async t => {
  const {repo} = await temporaryRepository(t)
  prepare(repo, 'll-run-dono')
  prepare(repo, 'll-run-outro', {agent: OUTRO, ownerAccount: OUTRO})
  const entry = (key, run) => ({type: 'create', collection: 'learningLog', key, record: {id: key, p: P, run, problem: 'Problema', context: 'Contexto', attempt: 'Tentativa', result: 'Resultado', solution: 'Solução', refs: [], curation: 'candidate', account: 'forjado', at: '2000-01-01'}})
  assert.equal(send(repo, 'dono', entry('ll-1', 'll-run-dono')).status, 'applied')
  const saved = repo.record('learningLog', P, 'll-1').record
  assert.equal(saved.account, DONO)
  assert.notEqual(saved.at, '2000-01-01')
  // Sessão de outra conta: negado ao agente (dono de outra sessão, ou supervisor), permitido a colaborador.
  for (const name of ['dono', 'supervisor']) assert.equal(send(repo, name, entry('ll-2-' + name, 'll-run-outro')).status, 'denied', name)
  assert.equal(send(repo, 'colaborador', entry('ll-3', 'll-run-outro')).status, 'applied')
  // Sessão inexistente ou de outro projeto: recusada (autorização ou domínio), nunca gravada.
  assert.notEqual(send(repo, 'colaborador', entry('ll-4', 'nao-existe')).status, 'applied')
  assert.equal(repo.record('learningLog', P, 'll-4'), null)
  // Conteúdo fixo depois de criado, para todos; exclusão só owner/admin.
  for (const name of ['dono', 'colaborador', 'admin', 'owner']) {
    const {version, record} = repo.record('learningLog', P, 'll-1')
    assert.equal(send(repo, name, {type: 'update', collection: 'learningLog', key: 'll-1', base: version, fields: {solution: {before: record.solution, after: 'Outra'}}}).status, 'denied', name)
  }
  assert.equal(send(repo, 'dono', {type: 'delete', collection: 'learningLog', key: 'll-1', base: repo.record('learningLog', P, 'll-1').version}).status, 'denied')
  assert.equal(send(repo, 'admin', {type: 'delete', collection: 'learningLog', key: 'll-1', base: repo.record('learningLog', P, 'll-1').version}).status, 'applied')
})

test('AC-17: identidade demonstrativa nunca vira conta: humano mantém o índice; conta de agente substitui pelo próprio id', async t => {
  const {repo} = await temporaryRepository(t)
  const record = key => ({id: key, p: P, node: NODE, agent: 1, start: '2026-12-02T15:00:00Z', end: null, objective: 'Demo', state: 'started', context: [], actions: [], artifacts: [], errors: [], evidence: [], handoff: null})
  assert.equal(send(repo, 'colaborador', {type: 'create', collection: 'agentRuns', key: 'dm-1', record: record('dm-1')}).status, 'applied')
  assert.equal(send(repo, 'dono', {type: 'create', collection: 'agentRuns', key: 'dm-2', record: record('dm-2')}).status, 'applied')
  const human = repo.record('agentRuns', P, 'dm-1').record, agent = repo.record('agentRuns', P, 'dm-2').record
  assert.deepEqual(agentRef(human.agent), {kind: 'demo', index: 1})
  assert.deepEqual(agentRef(agent.agent), {kind: 'identity', id: DONO})
  // O catálogo não tem contas: nenhuma linha de users nasce dele.
  assert.equal(repo.one('SELECT count(*) AS n FROM users').n, 0)
})

// Bancos reais de versões anteriores (gerados por scripts/fixtures/make-db-fixture.mjs; T1, D-T1-4).
const FIXTURES = ['db-v0.4.0.db', 'db-b1-5bfad90.db']
const rows = (file, name) => {
  const db = new DatabaseSync(file, {readOnly: true})
  try { return db.prepare(`SELECT * FROM "${name}" ORDER BY 1, 2`).all() } finally { db.close() }
}
test('AC-16/C2: bancos reais anteriores — team, nodes.agent e agentRuns.agent não são regravados; estados legados rotulados', async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'hermes-b2-b-'))
  t.after(() => rm(dir, {recursive: true, force: true}))
  for (const name of FIXTURES) {
    const file = path.join(dir, name, 'hermes.db')
    await mkdir(path.dirname(file), {recursive: true})
    await copyFile(new URL('./fixtures/' + name, import.meta.url), file)
    const before = {projects: rows(file, 'projects'), nodes: rows(file, table('nodes')), runs: rows(file, table('agentRuns'))}
    for (let round = 0; round < 2; round++) {                       // idempotente: abrir de novo não muda nada
      const repo = openRepository(file)
      const state = repo.loadState().state
      repo.close()
      assert.deepEqual(rows(file, 'projects'), before.projects, name + ': projetos (team) regravados')
      assert.deepEqual(rows(file, table('nodes')), before.nodes, name + ': nós (agent) regravados')
      assert.deepEqual(rows(file, table('agentRuns')), before.runs, name + ': sessões regravadas')
      // Domínio: estados legados válidos e rotulados; referências de agente reconhecidas; sem histórico inventado.
      assert.ok(state.agentRuns.length > 0, name)
      for (const r of state.agentRuns) {
        assert.ok(['started', 'interrupted', 'finished'].includes(r.state), r.id)
        assert.ok(Object.values(RUN_STATES).includes(runLabel(r.state)), r.id)
        assert.notEqual(agentRef(r.agent).kind, 'none', name + ': ' + r.id + ' agente ' + JSON.stringify(r.agent))
        assert.equal(r.predecessor, undefined)
        assert.equal(r.lastSignal, undefined)
        assert.equal(runPresence(r, Date.now()), r.state === 'finished' ? 'closed' : 'unknown', 'sessão antiga sem sinal não aparece como ativa')
      }
      for (const p of state.projects) for (const member of p.team || []) assert.notEqual(agentRef(member).kind, 'none', name + ': team ' + JSON.stringify(member))
      for (const n of state.nodes) if (n.agent !== undefined && n.agent !== null) assert.notEqual(agentRef(n.agent).kind, 'none', name + ': ' + n.id)
      assert.deepEqual(validate(state, state.projects.map(p => p.id)).filter(i => /predecessora|Learning|sessão/i.test(i.message)), [])
      for (const p of state.projects) for (const member of p.team || []) assert.doesNotThrow(() => agentState(state, member, p.id))
    }
  }
})
