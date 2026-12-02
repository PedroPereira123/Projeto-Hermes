// B1 · E1 (matriz): regras obrigatórias de autorização escritas à mão, como enunciados, sem importar a tabela.
// Fontes: ADR-V05-001, DA-03 e o comportamento aceito da v0.4 (IND-V04-001/002/003, I03, I06/I07, REM-009/010,
// guardas do GitHub). Rápida (sem HTTP): é o conjunto que mata as mutações semânticas da tabela (E2).
import test from 'node:test'
import assert from 'node:assert/strict'
import {authorizeChange} from '../server/auth/permissions.mjs'

const ALL = ['owner', 'admin', 'collaborator', 'observer', 'agent']
const APPROVERS = ['owner', 'admin'], WRITERS = ['owner', 'admin', 'collaborator'], NOBODY = []
const ME = 'u-eu'
const check = role => authorizeChange({userId: ME, kind: role === 'agent' ? 'agent' : 'human', isOwner: role === 'owner', name: 'Eu'}, () => role)
const op = (collection, type) => ({type, collection, project: 'p', key: 'k'})
const can = (role, collection, current, next) => {
  const type = !current ? 'create' : !next ? 'delete' : 'update'
  try { check(role)(op(collection, type), current, next); return true } catch (error) { if (![403, 404].includes(error.status)) throw error; return false }
}
// Enunciado: o ato só é permitido aos papéis listados.
const only = (roles, collection, current, next, what) => { for (const role of ALL) assert.equal(can(role, collection, current, next), roles.includes(role), what + ' · ' + role) }

const NODE = {id: 'n', p: 'p', title: 'N', execution: 'not_started', review: 'not_requested', approval: 'not_required', requiresReview: false, weight: 1}
const NODE_STATES = {execution: ['not_started', 'in_progress', 'executed', 'cancelled'], review: ['not_requested', 'awaiting', 'in_review', 'approved', 'changes_requested'], approval: ['not_required', 'awaiting', 'approved', 'rejected']}
const OPEN_AP = {id: 'a', p: 'p', title: 'A', status: 'Aguardando aprovação', history: []}
const AP_STATUS = ['Aguardando aprovação', 'Revisão solicitada', 'Aprovada', 'Rejeitada']
const DEC = {id: 'd', p: 'p', title: 'D', status: 'Proposta'}
const DEC_STATUS = ['Proposta', 'Em análise', 'Aprovada', 'Rejeitada', 'Substituída'], DECIDED = ['Aprovada', 'Rejeitada', 'Substituída']
const EVD = {id: 'e', p: 'p', title: 'E', origin: 'Local', verification: 'declared'}
const NATURES = ['fact', 'agent_claim', 'ai_suggestion', 'human_decision', 'sync', 'evidence_import', 'operation', 'external_change']
const MILESTONE = {id: 'm', p: 'p', title: 'M', approval: 'not_required'}
const RUN = {id: 'r', p: 'p', state: 'started', ownerAccount: ME}

test('regra · observador não cria, não altera e não exclui nada', () => {
  for (const [collection, record, change] of [['nodes', NODE, {weight: 2}], ['approvals', OPEN_AP, {title: 'x'}], ['decisions', DEC, {why: 'x'}], ['evidence', EVD, {title: 'x'}],
    ['links', {id: 'l', p: 'p'}, {note: 'x'}], ['docs', {id: 'doc', p: 'p'}, {title: 'x'}], ['milestones', MILESTONE, {title: 'x'}], ['snapshots', {id: 's', p: 'p'}, {label: 'x'}],
    ['agentRuns', RUN, {handoff: 'x'}], ['syncRuns', {id: 'y', p: 'p'}, {summary: 'x'}], ['integrations', {p: 'p', source: 'GitHub'}, {time: 'x'}], ['events', {id: 'ev', p: 'p', nature: 'operation'}, null]]) {
    assert.equal(can('observer', collection, null, record), false, 'criar ' + collection)
    if (change) assert.equal(can('observer', collection, record, {...record, ...change}), false, 'alterar ' + collection)
    assert.equal(can('observer', collection, record, null), false, 'excluir ' + collection)
  }
})

test('regra · aceite de item: aprovar ou rejeitar só por quem aprova; pedir aceite por quem escreve', () => {
  for (const from of NODE_STATES.approval) for (const to of NODE_STATES.approval) {
    if (from === to) continue
    const roles = ['approved', 'rejected'].includes(to) || to === 'not_required' ? APPROVERS : WRITERS
    only(roles, 'nodes', {...NODE, approval: from}, {...NODE, approval: to}, `approval ${from} → ${to}`)
  }
  // Na criação, nascer sem exigência de aceite ou aguardando é de quem escreve; nascer aceito ou rejeitado, de quem aprova.
  for (const to of NODE_STATES.approval) only(['approved', 'rejected'].includes(to) ? APPROVERS : WRITERS, 'nodes', null, {...NODE, approval: to}, 'criar com approval ' + to)
})

test('regra · revisão: só quem aprova marca como aprovada; o resto é de quem escreve', () => {
  for (const from of [null, ...NODE_STATES.review]) for (const to of NODE_STATES.review) {
    if (from === to) continue
    const current = from === null ? null : {...NODE, review: from}
    only(to === 'approved' ? APPROVERS : WRITERS, 'nodes', current, {...NODE, review: to}, `review ${from} → ${to}`)
  }
})

test('regra · execução é de quem escreve, em qualquer direção', () => {
  for (const from of [null, ...NODE_STATES.execution]) for (const to of NODE_STATES.execution) {
    if (from !== to) only(WRITERS, 'nodes', from === null ? null : {...NODE, execution: from}, {...NODE, execution: to}, `execution ${from} → ${to}`)
  }
})

test('regra · exigência de revisão: colocar é de quem escreve; retirar é de quem aprova (I07)', () => {
  only(WRITERS, 'nodes', {...NODE, requiresReview: false}, {...NODE, requiresReview: true}, 'false → true')
  only(APPROVERS, 'nodes', {...NODE, requiresReview: true}, {...NODE, requiresReview: false}, 'true → false')
  only(WRITERS, 'nodes', null, {...NODE, requiresReview: true}, 'criar exigindo revisão')
  only(WRITERS, 'nodes', null, {...NODE, requiresReview: false}, 'criar sem exigir revisão')
})

test('regra · solicitação: nasce aguardando por quem escreve; qualquer decisão é de quem aprova', () => {
  only(WRITERS, 'approvals', null, OPEN_AP, 'criar aguardando')
  for (const status of AP_STATUS.slice(1)) only(APPROVERS, 'approvals', null, {...OPEN_AP, status}, 'criar já ' + status)
  for (const from of AP_STATUS) for (const to of AP_STATUS) if (from !== to) only(APPROVERS, 'approvals', {...OPEN_AP, status: from}, {...OPEN_AP, status: to}, `status ${from} → ${to}`)
  only(NOBODY, 'approvals', OPEN_AP, null, 'excluir solicitação')
})

test('regra · decisão: decidir (aprovar, rejeitar, substituir) e definir aprovador são de quem aprova', () => {
  for (const from of [null, ...DEC_STATUS]) for (const to of DEC_STATUS) {
    if (from === to) continue
    const current = from === null ? null : {...DEC, status: from}
    // Registro já decidido é selado: até voltar a "Proposta" é de quem aprova.
    const roles = DECIDED.includes(to) || DECIDED.includes(from) ? APPROVERS : WRITERS
    only(roles, 'decisions', current, {...DEC, status: to}, `status ${from} → ${to}`)
  }
  only(APPROVERS, 'decisions', DEC, {...DEC, approver: 'Alguém'}, 'definir aprovador')
  only(APPROVERS, 'decisions', null, {...DEC, approver: 'Alguém'}, 'criar com aprovador')
  only(WRITERS, 'decisions', {...DEC, approver: 'Alguém'}, {...DEC, approver: null}, 'limpar aprovador de decisão aberta')
  only(NOBODY, 'decisions', DEC, null, 'excluir decisão')
})

test('regra · evidência: declarar é de quem escreve e do agente; verificar é de quem aprova; importar é do servidor', () => {
  only([...WRITERS, 'agent'], 'evidence', null, EVD, 'declarar')
  only(APPROVERS, 'evidence', null, {...EVD, verification: 'verified'}, 'criar verificada')
  only(NOBODY, 'evidence', null, {...EVD, verification: 'imported'}, 'criar importada')
  only(NOBODY, 'evidence', null, {...EVD, origin: 'GitHub'}, 'criar com origem do GitHub')
  only(NOBODY, 'evidence', null, {...EVD, origin: 'GitHub Actions'}, 'criar com origem do CI')
  only(APPROVERS, 'evidence', EVD, {...EVD, verification: 'verified'}, 'declarada → verificada')
  only(APPROVERS, 'evidence', {...EVD, verification: 'imported'}, {...EVD, verification: 'verified'}, 'importada → verificada')
  only(NOBODY, 'evidence', EVD, {...EVD, verification: 'imported'}, 'declarada → importada')
  only(NOBODY, 'evidence', {...EVD, verification: 'verified'}, {...EVD, verification: 'imported'}, 'verificada → importada')
  only(APPROVERS, 'evidence', {...EVD, verification: 'verified'}, {...EVD, verification: 'declared'}, 'verificada → declarada')
  // DA-V05-B1-01 (decisão do proprietário, opção A): rebaixar a importada é de quem aprova. Antes (v0.4): quem escreve.
  only(APPROVERS, 'evidence', {...EVD, verification: 'imported'}, {...EVD, verification: 'declared'}, 'importada → declarada (DA-V05-B1-01)')
})

test('regra · eventos só recebem acréscimos; natureza do servidor nunca vem de cliente; decisão humana é de quem aprova', () => {
  for (const nature of NATURES) {
    const roles = nature === 'human_decision' ? APPROVERS : ['sync', 'evidence_import', 'external_change'].includes(nature) ? NOBODY
      : ['operation', 'agent_claim'].includes(nature) ? [...WRITERS, 'agent'] : WRITERS
    only(roles, 'events', null, {id: 'ev', p: 'p', title: 'x', nature}, 'criar evento ' + nature)
    for (const to of NATURES) if (to !== nature) only(NOBODY, 'events', {id: 'ev', p: 'p', nature}, {id: 'ev', p: 'p', nature: to}, `natureza ${nature} → ${to}`)
  }
  only(NOBODY, 'events', {id: 'ev', p: 'p', nature: 'operation'}, null, 'excluir evento')
})

test('regra · marco: aprovar ou rejeitar é de quem aprova; marco do GitHub só muda o aceite', () => {
  for (const from of NODE_STATES.approval) for (const to of NODE_STATES.approval) if (from !== to)
    only(['approved', 'rejected'].includes(to) ? APPROVERS : WRITERS, 'milestones', {...MILESTONE, approval: from}, {...MILESTONE, approval: to}, `marco ${from} → ${to}`)
  for (const to of NODE_STATES.approval) only(['approved', 'rejected'].includes(to) ? APPROVERS : WRITERS, 'milestones', null, {...MILESTONE, approval: to}, 'criar marco ' + to)
  const external = {...MILESTONE, externalId: 'MS1'}
  for (const field of ['title', 'node', 'members', 'description', 'due']) only(NOBODY, 'milestones', external, {...external, [field]: field === 'members' ? ['x'] : 'outro'}, 'marco do GitHub · ' + field)
  only(APPROVERS, 'milestones', external, {...external, approval: 'approved'}, 'aceite local de marco do GitHub')
  only(NOBODY, 'milestones', null, external, 'criar marco do GitHub')
  only(NOBODY, 'milestones', external, null, 'excluir marco do GitHub')
  only(APPROVERS, 'milestones', MILESTONE, null, 'excluir marco')
  for (const field of ['availability', 'checkedAt', 'closedAt', 'externalId', 'externalProgress', 'externalState', 'url']) only(NOBODY, 'milestones', MILESTONE, {...MILESTONE, [field]: 'x'}, 'campo do servidor ' + field)
})

test('regra · históricos: só acréscimo coerente por quem aprova; ninguém cria com histórico; aceite é do servidor', () => {
  const entry = (from, to) => ({at: 'x', by: 'x', from, to, reason: 'r'})
  only(APPROVERS, 'approvals', OPEN_AP, {...OPEN_AP, status: 'Aprovada', history: [entry('Aguardando aprovação', 'Aprovada')]}, 'decidir com entrada coerente')
  only(NOBODY, 'approvals', OPEN_AP, {...OPEN_AP, status: 'Aprovada', history: [entry('Aguardando aprovação', 'Rejeitada')]}, 'entrada incoerente')
  only(NOBODY, 'approvals', OPEN_AP, {...OPEN_AP, status: 'Aprovada', history: [entry('Aguardando aprovação', 'Aprovada'), entry('Aprovada', 'Aprovada')]}, 'duas entradas num ato')
  const decided = {...OPEN_AP, status: 'Revisão solicitada', history: [entry('Aguardando aprovação', 'Revisão solicitada')]}
  only(NOBODY, 'approvals', decided, {...decided, history: [{...decided.history[0], reason: 'reescrito'}]}, 'reescrever entrada')
  only(NOBODY, 'approvals', decided, {...decided, history: []}, 'apagar histórico')
  only(NOBODY, 'approvals', null, {...OPEN_AP, history: [entry('Aguardando aprovação', 'Aprovada')]}, 'criar com histórico')
  only(NOBODY, 'nodes', NODE, {...NODE, acceptanceHistory: [{at: 'x', reason: 'r', review: 'approved', approval: 'approved'}]}, 'histórico de aceite')
  only(NOBODY, 'nodes', null, {...NODE, acceptanceHistory: [{at: 'x', reason: 'r', review: 'approved', approval: 'approved'}]}, 'criar item com histórico de aceite')
})

test('regra · selos: aprovado, decidido, verificado, encerrado e históricos só mudam por quem aprova', () => {
  const closedAp = {...OPEN_AP, status: 'Aprovada'}
  for (const field of ['title', 'proposal', 'justification', 'consequences', 'kind', 'node', 'decision', 'reason']) only(APPROVERS, 'approvals', closedAp, {...closedAp, [field]: 'outro'}, 'solicitação decidida · ' + field)
  for (const field of ['alternatives', 'evidenceIds', 'docs']) only(APPROVERS, 'approvals', closedAp, {...closedAp, [field]: ['x']}, 'solicitação decidida · ' + field)
  only(WRITERS, 'approvals', OPEN_AP, {...OPEN_AP, title: 'outro'}, 'solicitação aberta · título')
  for (const status of DECIDED) {
    const d = {...DEC, status}
    for (const field of ['title', 'why', 'context', 'problem', 'consequence', 'node', 'doc', 'effective', 'replaces']) only(APPROVERS, 'decisions', d, {...d, [field]: 'outro'}, `decisão ${status} · ${field}`)
    for (const field of ['alternatives', 'rejected', 'risks']) only(APPROVERS, 'decisions', d, {...d, [field]: ['x']}, `decisão ${status} · ${field}`)
  }
  only(WRITERS, 'decisions', DEC, {...DEC, why: 'outro'}, 'decisão aberta · porquê')
  const verified = {...EVD, verification: 'verified'}
  for (const field of ['title', 'ref', 'type', 'node', 'criterion', 'doc']) only(APPROVERS, 'evidence', verified, {...verified, [field]: 'outro'}, 'evidência verificada · ' + field)
  only(APPROVERS, 'evidence', verified, null, 'excluir evidência verificada')
  only(WRITERS, 'evidence', EVD, null, 'excluir evidência declarada')
  only(WRITERS, 'evidence', EVD, {...EVD, title: 'outro'}, 'evidência declarada · título')
  for (const field of ['label', 'date', 'kind']) only(APPROVERS, 'snapshots', {id: 's', p: 'p', label: 'S'}, {id: 's', p: 'p', label: 'S', [field]: 'outro'}, 'checkpoint · ' + field)
  only(APPROVERS, 'snapshots', {id: 's', p: 'p'}, null, 'excluir checkpoint')
  only(WRITERS, 'snapshots', null, {id: 's', p: 'p', label: 'S'}, 'criar checkpoint')
  for (const field of ['added', 'summary', 'complete']) only(APPROVERS, 'syncRuns', {id: 'y', p: 'p', added: 0}, {id: 'y', p: 'p', added: 0, [field]: 9}, 'registro de sincronização · ' + field)
  only(APPROVERS, 'syncRuns', {id: 'y', p: 'p'}, null, 'excluir registro de sincronização')
  only(WRITERS, 'syncRuns', null, {id: 'y', p: 'p', summary: 'verificação simulada'}, 'acrescentar registro de sincronização')
})

test('regra · sessão de agente: encerrada é selada; só o dono agente altera; exclusão é de quem aprova', () => {
  for (const sealed of [{...RUN, state: 'finished'}, {...RUN, end: '2026-01-01'}]) only(APPROVERS, 'agentRuns', sealed, {...sealed, handoff: 'outro'}, 'sessão encerrada')
  only([...WRITERS, 'agent'], 'agentRuns', RUN, {...RUN, handoff: 'x'}, 'sessão aberta da própria conta')
  const other = {...RUN, ownerAccount: 'u-outro'}
  only(WRITERS, 'agentRuns', other, {...other, handoff: 'x'}, 'sessão de outra conta')
  only(WRITERS, 'agentRuns', {id: 'r', p: 'p', state: 'started'}, {id: 'r', p: 'p', state: 'started', handoff: 'x'}, 'sessão antiga sem dono')
  for (const from of ['started', 'interrupted']) for (const to of ['started', 'interrupted', 'finished']) if (from !== to) only([...WRITERS, 'agent'], 'agentRuns', {...RUN, state: from}, {...RUN, state: to}, `sessão ${from} → ${to}`)
  for (const to of ['started', 'interrupted']) only(APPROVERS, 'agentRuns', {...RUN, state: 'finished'}, {...RUN, state: to}, 'reabrir sessão encerrada')
  only([...WRITERS, 'agent'], 'agentRuns', null, RUN, 'abrir sessão')
  only(APPROVERS, 'agentRuns', RUN, null, 'excluir sessão')
})

test('regra · GitHub é a autoridade dos seus dados, inclusive para o proprietário', () => {
  const item = {...NODE, external: {connectionId: 'c', ownedFields: ['priority', 'due']}}
  for (const field of ['title', 'description', 'parent', 'estimate', 'priority', 'due']) only(NOBODY, 'nodes', item, {...item, [field]: 'outro'}, 'item do GitHub · ' + field)
  for (const [field, to] of [['execution', 'executed'], ['progress', 50]]) only(NOBODY, 'nodes', item, {...item, [field]: to}, 'item do GitHub · ' + field)
  only(WRITERS, 'nodes', item, {...item, weight: 3}, 'item do GitHub · campo do Atlas')
  only(NOBODY, 'nodes', item, {...item, blocked: {reason: 'manual'}}, 'bloqueio novo em item do GitHub')
  const githubBlock = {...item, blocked: {reason: 'x', source: 'github'}}
  only(NOBODY, 'nodes', githubBlock, {...githubBlock, blocked: null}, 'remover bloqueio do GitHub')
  const legacy = {...item, blocked: {reason: 'antigo'}}
  only(WRITERS, 'nodes', legacy, {...legacy, blocked: null}, 'remover bloqueio legado')
  only(NOBODY, 'nodes', null, item, 'criar item do GitHub')
  only(NOBODY, 'nodes', item, null, 'excluir item do GitHub')
  only(APPROVERS, 'nodes', NODE, null, 'excluir item local')
  for (const field of ['external', 'fields', 'labels', 'assignees', 'pullRequests', 'commits', 'sync', 'kind', 'preliminary', 'parentOutside', 'childrenOutside', 'descriptionTruncated'])
    only(NOBODY, 'nodes', NODE, {...NODE, [field]: field === 'external' ? {connectionId: 'c'} : field === 'sync' ? {state: 'current'} : field === 'fields' ? {x: 1} : ['labels', 'assignees', 'pullRequests', 'commits'].includes(field) ? [] .concat(field === 'labels' ? [{name: 'x'}] : field === 'assignees' ? ['x'] : [{x: 1}]) : 'x'}, 'campo do GitHub · ' + field)
  const imported = {...EVD, origin: 'GitHub', verification: 'imported'}
  for (const field of ['ref', 'title', 'node']) only(NOBODY, 'evidence', imported, {...imported, [field]: 'outro'}, 'evidência importada · ' + field)
  only(NOBODY, 'evidence', imported, null, 'excluir evidência importada')
  for (const field of ['externalState', 'linked', 'ci', 'commit', 'repository', 'pullRequest']) only(NOBODY, 'evidence', EVD, {...EVD, [field]: 'x'}, 'campo de importação · ' + field)
  const dependency = {from: 'a', to: 'b', p: 'p', source: 'github'}
  only(NOBODY, 'dependencies', null, dependency, 'criar dependência do GitHub')
  only(NOBODY, 'dependencies', dependency, null, 'excluir dependência do GitHub')
  only(NOBODY, 'dependencies', dependency, {...dependency, resolved: true}, 'alterar dependência do GitHub')
  for (const field of ['external', 'resolution', 'resolved', 'title', 'url', 'state', 'stateReason', 'updatedAt', 'checkedAt']) only(NOBODY, 'dependencies', {from: 'a', to: 'b', p: 'p'}, {from: 'a', to: 'b', p: 'p', [field]: 'x'}, 'dependência · ' + field)
  only(WRITERS, 'dependencies', null, {from: 'a', to: 'b', p: 'p'}, 'dependência local')
  only(WRITERS, 'dependencies', {from: 'a', to: 'b', p: 'p'}, null, 'remover dependência local')
  const connection = {id: 'c', p: 'p', mode: 'demo'}
  only(NOBODY, 'connections', null, connection, 'criar conexão')
  only(NOBODY, 'connections', connection, {...connection, mode: 'readonly'}, 'alterar conexão')
  only(NOBODY, 'connections', connection, null, 'excluir conexão')
})

test('regra · projeto: só o proprietário cria; alterar é da administração; projeto do GitHub só pela sincronização', () => {
  only(['owner'], 'projects', null, {id: 'p', name: 'P', origin: 'demo'}, 'criar projeto')
  for (const field of ['name', 'description', 'type', 'color', 'code']) only(APPROVERS, 'projects', {id: 'p', name: 'P', origin: 'demo'}, {id: 'p', name: 'P', origin: 'demo', [field]: 'outro'}, 'projeto · ' + field)
  only(APPROVERS, 'projects', {id: 'p', team: [0]}, {id: 'p', team: [1]}, 'projeto · equipe')
  for (const field of ['url', 'closed']) only(NOBODY, 'projects', {id: 'p', origin: 'demo'}, {id: 'p', origin: 'demo', [field]: 'x'}, 'projeto · ' + field)
  const gh = {id: 'p', name: 'P', origin: 'github'}
  for (const field of ['name', 'description']) only(NOBODY, 'projects', gh, {...gh, [field]: 'outro'}, 'projeto do GitHub · ' + field)
  only(NOBODY, 'projects', {id: 'p', origin: 'demo'}, {id: 'p', origin: 'github'}, 'trocar a origem')
  only(NOBODY, 'projects', null, {...gh}, 'criar projeto do GitHub')
  only(APPROVERS, 'projects', {id: 'p', origin: 'demo'}, null, 'excluir projeto (o repositório ainda recusa a exclusão direta)')
  only(NOBODY, 'projects', gh, null, 'excluir projeto do GitHub')
})

test('regra · registros comuns são de quem escreve; "presets" não tem escritor e fica negado', () => {
  for (const [collection, record, change] of [['links', {id: 'l', p: 'p'}, {note: 'x'}], ['docs', {id: 'doc', p: 'p'}, {title: 'x'}], ['integrations', {p: 'p', source: 'GitHub'}, {time: 'x'}]]) {
    only(WRITERS, collection, null, record, 'criar ' + collection)
    only(WRITERS, collection, record, {...record, ...change}, 'alterar ' + collection)
    only(WRITERS, collection, record, null, 'excluir ' + collection)
  }
  for (const [collection, record] of [['nodes', NODE], ['approvals', OPEN_AP], ['decisions', DEC], ['links', {id: 'l', p: 'p'}], ['milestones', MILESTONE], ['snapshots', {id: 's', p: 'p'}], ['syncRuns', {id: 'y', p: 'p'}], ['docs', {id: 'doc', p: 'p'}]])
    only(WRITERS, collection, null, record, 'criar ' + collection + ' (agente e observador não)')
  only(NOBODY, 'presets', null, {id: 'x', p: 'p'}, 'criar preset')
  only(NOBODY, 'presets', {id: 'x', p: 'p'}, null, 'excluir preset')
})

test('regra · identificadores e origem não mudam; campos e coleções desconhecidos são negados', () => {
  // Identificadores de todas as coleções (o repositório também recusa; a regra vale no verificador).
  for (const collection of ['nodes', 'approvals', 'decisions', 'evidence', 'events', 'milestones', 'agentRuns', 'snapshots', 'syncRuns', 'links', 'docs', 'presets'])
    for (const field of ['id', 'p']) only(NOBODY, collection, {id: 'x', p: 'p', state: 'started', ownerAccount: ME, nature: 'operation'}, {id: 'x', p: 'p', state: 'started', ownerAccount: ME, nature: 'operation', [field]: 'outro'}, `${collection}.${field} é fixo`)
  for (const [collection, record, field] of [['projects', {id: 'p', origin: 'demo'}, 'id'], ['evidence', EVD, 'origin'], ['projects', {id: 'p', origin: 'demo'}, 'origin'],
    ['dependencies', {from: 'a', to: 'b', p: 'p'}, 'source'], ['dependencies', {from: 'a', to: 'b', p: 'p'}, 'from'], ['dependencies', {from: 'a', to: 'b', p: 'p'}, 'to'], ['dependencies', {from: 'a', to: 'b', p: 'p'}, 'p'],
    ['integrations', {p: 'p', source: 'GitHub'}, 'source'], ['integrations', {p: 'p', source: 'GitHub'}, 'p']])
    only(NOBODY, collection, record, {...record, [field]: 'outro'}, `${collection}.${field} é fixo`)
  only(NOBODY, 'nodes', NODE, {...NODE, inventado: 1}, 'campo desconhecido')
  only(NOBODY, 'nodes', null, {...NODE, inventado: 1}, 'campo desconhecido na criação')
  only(NOBODY, 'nodes', NODE, {...NODE, criteria: [{id: 'c', text: 't', escondido: 1}]}, 'campo aninhado desconhecido')
  only(NOBODY, 'colecao-nova', null, {id: 'x', p: 'p'}, 'coleção desconhecida')
})

test('regra · autoria é do servidor: o valor do cliente é trocado pela conta autenticada', () => {
  const admin = check('admin'), worker = check('collaborator')
  assert.deepEqual(['by', 'account'].map(f => worker(op('events', 'create'), null, {id: 'ev', p: 'p', nature: 'operation', by: 'Outra', account: 'u-outra'})[f]), ['Eu', ME])
  const link = worker(op('links', 'create'), null, {id: 'l', p: 'p', createdBy: 'Outra', account: 'u-outra'})
  assert.deepEqual([link.createdBy, link.account], ['Eu', ME])
  const decision = worker(op('decisions', 'create'), null, {...DEC, proposer: 'Outra', account: 'u-outra'})
  assert.deepEqual([decision.proposer, decision.account], ['Eu', ME])
  const approved = admin(op('decisions', 'update'), DEC, {...DEC, approver: 'Outra'})
  assert.deepEqual([approved.approver, approved.approverAccount], ['Eu', ME])
  const evidence = admin(op('evidence', 'update'), EVD, {...EVD, verification: 'verified', verifiedBy: 'Outra', verifiedAt: '2000-01-01', verifiedAccount: 'u-outra'})
  assert.deepEqual([evidence.verifiedBy, evidence.verifiedAccount], ['Eu', ME])
  assert.notEqual(evidence.verifiedAt, '2000-01-01')
  const declared = worker(op('evidence', 'create'), null, {...EVD, account: 'u-outra', verifiedBy: 'Outra'})
  assert.deepEqual([declared.account, declared.verifiedBy], [ME, undefined])
  const run = check('agent')(op('agentRuns', 'create'), null, {...RUN, ownerAccount: 'u-outra'})
  assert.equal(run.ownerAccount, ME)
  const ap = worker(op('approvals', 'create'), null, {...OPEN_AP, account: 'u-outra'})
  assert.equal(ap.account, ME)
  const decided = admin(op('approvals', 'update'), OPEN_AP, {...OPEN_AP, status: 'Aprovada', history: [{at: '2000-01-01', by: 'Outra', from: 'Aguardando aprovação', to: 'Aprovada', reason: 'r', account: 'u-outra'}]})
  assert.deepEqual([decided.history[0].by, decided.history[0].account], ['Eu', ME])
  assert.notEqual(decided.history[0].at, '2000-01-01')
  // Campos de autoria alterados isoladamente: o valor anterior é mantido.
  assert.equal(worker(op('events', 'update'), {id: 'ev', p: 'p', nature: 'operation', by: 'Original'}, {id: 'ev', p: 'p', nature: 'operation', by: 'Forjado'})?.by ?? 'Original', 'Original')
  assert.equal(worker(op('links', 'update'), {id: 'l', p: 'p', createdBy: 'Original'}, {id: 'l', p: 'p', createdBy: 'Forjado'}).createdBy, 'Original')
})

test('regra · observador e agente não criam registros comuns, mesmo sem campo de estado', () => {
  for (const [collection, record] of [['nodes', {id: 'n', p: 'p', title: 'x'}], ['approvals', {id: 'a', p: 'p', title: 'x'}], ['decisions', {id: 'd', p: 'p', title: 'x'}],
    ['milestones', {id: 'm', p: 'p', title: 'x'}], ['links', {id: 'l', p: 'p'}], ['docs', {id: 'doc', p: 'p'}], ['snapshots', {id: 's', p: 'p'}], ['syncRuns', {id: 'y', p: 'p'}],
    ['integrations', {p: 'p', source: 'GitHub'}], ['dependencies', {from: 'a', to: 'b', p: 'p'}]])
    for (const role of ['observer', 'agent']) assert.equal(can(role, collection, null, record), false, `${role} cria ${collection}`)
  for (const [collection, record] of [['connections', {id: 'c', p: 'p'}], ['presets', {id: 'x', p: 'p'}]]) only(NOBODY, collection, null, record, 'criar ' + collection + ' sem campos')
  only(NOBODY, 'connections', {id: 'c', p: 'p'}, null, 'excluir conexão sem campos')
})

test('regra · agente não altera marco, checkpoint, registro de sincronização nem marca sessão como demonstração', () => {
  assert.equal(can('agent', 'milestones', MILESTONE, {...MILESTONE, title: 'outro'}), false)
  assert.equal(can('agent', 'snapshots', {id: 's', p: 'p', label: 'S'}, {id: 's', p: 'p', label: 'outro'}), false)
  assert.equal(can('agent', 'syncRuns', {id: 'y', p: 'p', added: 0}, {id: 'y', p: 'p', added: 1}), false)
  assert.equal(can('agent', 'agentRuns', RUN, {...RUN, demo: true}), false)
  for (const role of ['observer', 'agent']) for (const [collection, record, field] of [['snapshots', {id: 's', p: 'p', label: 'S'}, 'label'], ['syncRuns', {id: 'y', p: 'p', summary: 'S'}, 'summary'], ['events', {id: 'ev', p: 'p', nature: 'operation', title: 'T'}, 'title']])
    assert.equal(can(role, collection, record, {...record, [field]: 'outro'}), false, `${role} altera ${collection}.${field}`)
})

test('regra · eventos não mudam: nenhum campo de um evento é alterável por cliente algum', () => {
  const event = {id: 'ev', p: 'p', nature: 'operation', node: 'n', title: 'T', date: 'd', source: 'Local', ai: false, demo: false, entity: 'e', before: 'b', after: 'a', reason: 'r'}
  for (const field of ['node', 'title', 'date', 'source', 'ai', 'demo', 'entity', 'before', 'after', 'reason']) only(NOBODY, 'events', event, {...event, [field]: field === 'ai' || field === 'demo' ? true : 'outro'}, 'evento · ' + field)
})

test('regra · campos de autoria alterados isoladamente não são gravados (o valor anterior fica)', () => {
  for (const [collection, record, field, role] of [
    ['approvals', OPEN_AP, 'account', 'collaborator'], ['decisions', DEC, 'proposer', 'collaborator'], ['decisions', DEC, 'account', 'collaborator'], ['decisions', DEC, 'approverAccount', 'admin'],
    ['evidence', EVD, 'verifiedAt', 'collaborator'], ['evidence', EVD, 'verifiedAccount', 'collaborator'], ['evidence', EVD, 'verifiedBy', 'collaborator'], ['evidence', EVD, 'account', 'collaborator'],
    ['links', {id: 'l', p: 'p'}, 'account', 'collaborator'], ['links', {id: 'l', p: 'p'}, 'createdBy', 'collaborator'], ['agentRuns', RUN, 'ownerAccount', 'agent'], ['agentRuns', RUN, 'ownerAccount', 'collaborator']]) {
    const current = {...record, [field]: 'original'}
    const final = check(role)(op(collection, 'update'), current, {...current, [field]: 'forjado'})
    assert.equal((final || current)[field], 'original', `${collection}.${field} por ${role}`)
  }
  for (const field of ['by', 'account']) {
    const event = {id: 'ev', p: 'p', nature: 'operation', [field]: 'original'}
    let kept = true
    try { kept = (check('collaborator')(op('events', 'update'), event, {...event, [field]: 'forjado'}) || event)[field] === 'original' } catch (error) { kept = error.status === 403 }
    assert.ok(kept, 'evento.' + field)
  }
})

test('regra · campo aninhado desconhecido e valor de estado desconhecido são negados também na criação', () => {
  only(NOBODY, 'nodes', null, {id: 'n', p: 'p', criteria: [{id: 'c', text: 't', escondido: 1}]}, 'aninhado na criação')
  only(NOBODY, 'decisions', null, {...DEC, relations: [{type: 't', target: 'x', extra: 1}]}, 'aninhado em decisão')
  for (const [collection, record, field] of [['nodes', NODE, 'approval'], ['nodes', NODE, 'execution'], ['evidence', EVD, 'verification'], ['approvals', OPEN_AP, 'status'], ['agentRuns', RUN, 'state']]) {
    only(NOBODY, collection, record, {...record, [field]: 'valor-inventado'}, `${collection}.${field} inventado`)
    only(NOBODY, collection, null, {...record, [field]: 'valor-inventado'}, `${collection}.${field} inventado na criação`)
  }
})

test('regra · entrada de histórico sem mudança de situação é negada, mesmo a quem aprova', () => {
  only(NOBODY, 'approvals', OPEN_AP, {...OPEN_AP, history: [{at: 'x', by: 'x', from: 'Aguardando aprovação', to: 'Aguardando aprovação', reason: 'r'}]}, 'entrada sem transição')
})
