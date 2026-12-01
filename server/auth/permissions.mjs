// Autorização por projeto e preservação da autoridade externa. Decidido no servidor, registro a registro.
import {same} from '../../dist/domain/changes.mjs'

const denied = message => Object.assign(Error(message), {status: 403, code: 'forbidden'})
const hidden = () => Object.assign(Error('Projeto inexistente.'), {status: 404, code: 'not_found'})

export const canWrite = role => ['owner', 'admin', 'collaborator'].includes(role)
export const canApprove = role => ['owner', 'admin'].includes(role)
export const canManage = canApprove
export const canExport = role => ['owner', 'admin', 'collaborator', 'observer'].includes(role)

const moved = (current, next, field) => !same(current?.[field], next?.[field])
const becomes = (current, next, field, values) => values.includes(next?.[field]) && moved(current, next, field)

const OPEN = ['Aguardando aprovação', 'Revisão solicitada']
const DECIDED = ['Aprovada', 'Rejeitada', 'Substituída']
// Conteúdo sobre o qual o aceite, a decisão ou a verificação foram dados.
const SEALED = {
  approvals: {when: current => !OPEN.includes(current.status), fields: ['title', 'proposal', 'justification', 'alternatives', 'consequences', 'kind', 'node', 'decision', 'reason', 'history', 'evidenceIds', 'docs']},
  decisions: {when: current => DECIDED.includes(current.status), fields: ['title', 'status', 'why', 'context', 'problem', 'alternatives', 'rejected', 'risks', 'consequence', 'node', 'doc', 'approver', 'effective', 'replaces']},
  evidence: {when: current => current.verification === 'verified', fields: ['title', 'ref', 'type', 'node', 'criterion', 'doc', 'verification', 'verifiedBy', 'verifiedAt']},
  // REM-010: registros históricos. "fields: null" sela todos os campos; excluir já exigia aprovação.
  snapshots: {when: () => true, fields: null},
  agentRuns: {when: current => current.state !== 'started' || !!current.end, fields: null},
  // IND-V04-003: registro das execuções de sincronização; a interface só acrescenta (verificação simulada).
  syncRuns: {when: () => true, fields: null}
}
// IND-V04-002: entradas de histórico registram decisões e aceites. Só a decisão de quem aprova (ou a
// sincronização do servidor, que não passa por aqui) as acrescenta; ninguém cria um registro com elas prontas.
const HISTORY_OF_ACTS = {approvals: 'history', nodes: 'acceptanceHistory'}
const writesHistory = (collection, current, next) => {
  const field = HISTORY_OF_ACTS[collection]
  return !!field && (current ? moved(current, next, field) : !!next[field]?.length)
}
const sealedChange = (sealed, current, next) => (sealed.fields || Object.keys({...current, ...next})).some(field => moved(current, next, field))
const startsWith = (list, prefix) => prefix.every((entry, i) => same(entry, list?.[i]))

// Vale para qualquer papel: registros de decisão não somem e os históricos só crescem.
function guardHistory(op, current, next) {
  if (!current) return
  if (!next && ['approvals', 'decisions'].includes(op.collection)) throw denied('Solicitações e decisões não são excluídas: registre uma nova.')
  for (const field of ['history', 'acceptanceHistory']) if (next && current[field]?.length && !startsWith(next[field], current[field])) throw denied('O histórico de um registro só aceita acréscimos.')
}

// Atos de aceite, decisão e verificação.
function requiresApproval(collection, current, next) {
  // Excluir o que sustenta aceite, planejamento ou histórico também é um ato de quem aprova.
  if (!next) return ['nodes', 'snapshots', 'milestones', 'agentRuns', 'syncRuns'].includes(collection) || (collection === 'evidence' && current?.verification === 'verified')
  const sealed = SEALED[collection]
  if (current && sealed?.when(current) && sealedChange(sealed, current, next)) return true
  if (writesHistory(collection, current, next)) return true
  if (collection === 'approvals') return current ? moved(current, next, 'status') : !['Aguardando aprovação'].includes(next.status)
  if (collection === 'decisions') return becomes(current, next, 'status', ['Aprovada', 'Rejeitada', 'Substituída']) || (!!next.approver && moved(current, next, 'approver'))
  if (collection === 'nodes') return becomes(current, next, 'approval', ['approved', 'rejected']) || becomes(current, next, 'review', ['approved']) ||
    // Retirar uma exigência de aceite conclui o trabalho sem aceite. IND-V04-001: vale também para o item
    // rejeitado ou aprovado; dispensar a aprovação apagaria a rejeição.
    (!!current?.requiresReview && !next.requiresReview) || (!!current?.approval && current.approval !== 'not_required' && next.approval === 'not_required')
  if (collection === 'milestones') return becomes(current, next, 'approval', ['approved', 'rejected'])
  if (collection === 'evidence') return becomes(current, next, 'verification', ['verified'])
  if (collection === 'events') return next.nature === 'human_decision'
  return false
}

const GITHUB_NODE_FIELDS = ['title', 'description', 'descriptionTruncated', 'kind', 'preliminary', 'execution', 'progress', 'parent', 'parentOutside', 'childrenOutside', 'external', 'fields', 'labels', 'assignees', 'pullRequests', 'commits', 'sync', 'estimate']
const IMPORTED_ORIGINS = ['GitHub', 'GitHub Actions']
const externalNode = record => !!record?.external?.connectionId

// Dados do GitHub só mudam pela sincronização feita pelo próprio servidor.
function guardExternal(op, current, next) {
  const protect = message => { throw denied(message || 'Este dado vem do GitHub. Altere na origem e sincronize.') }
  const record = current || next
  if (op.collection === 'connections') protect('A conexão é mantida pela sincronização.')
  if (op.collection === 'dependencies' && (current?.source === 'github' || next?.source === 'github')) protect()
  if (op.collection === 'projects' && String(record?.origin || '').startsWith('github') && (!current || !next || moved(current, next, 'name') || moved(current, next, 'description') || moved(current, next, 'origin') || moved(current, next, 'url'))) protect()
  if (op.collection === 'nodes') {
    if (!current) { if (externalNode(next)) protect() }
    else if (externalNode(current)) {
      if (!next) protect()
      if (GITHUB_NODE_FIELDS.some(field => moved(current, next, field))) protect()
      for (const field of current.external.ownedFields || []) if (moved(current, next, field)) protect()
      // Só um bloqueio sem origem no GitHub pode ser removido aqui (bloqueio legado).
      if (moved(current, next, 'blocked') && (next.blocked || current.blocked?.source === 'github')) protect()
    } else if (next && externalNode(next)) protect()
  }
  if (op.collection === 'milestones' && (current?.externalId || next?.externalId) && (!current || !next || Object.keys({...current, ...next}).some(field => field !== 'approval' && moved(current, next, field)))) protect()
  if (op.collection === 'evidence') {
    if (!current && next && (next.verification === 'imported' || IMPORTED_ORIGINS.includes(next.origin))) protect('Evidência importada só é criada pela importação do servidor.')
    if (current && IMPORTED_ORIGINS.includes(current.origin) && (!next || ['origin', 'ref', 'title', 'node', 'externalState', 'linked', 'commit'].some(field => moved(current, next, field)))) protect()
    if (current && next && next.verification === 'imported' && current.verification !== 'imported') protect()
  }
}

function guardAgent(op, current, next) {
  const create = op.type === 'create' && next
  if (create && op.collection === 'evidence' && next.verification === 'declared' && !IMPORTED_ORIGINS.includes(next.origin)) return
  if (create && op.collection === 'events' && ['agent_claim', 'operation'].includes(next.nature)) return
  if (op.collection === 'agentRuns' && next) return
  throw denied('Identidades de agente apenas declaram evidências, eventos e sessões.')
}

// Devolve o verificador usado dentro da transação. roleOf responde o papel no projeto, ou null.
export function authorizeChange(user, roleOf, origin = 'ui') {
  return (op, current, next) => {
    // Só o proprietário da instância cria projetos.
    const creating = op.collection === 'projects' && op.type === 'create' && !current
    const role = user.isOwner ? 'owner' : roleOf(op.project)
    if (!role) throw hidden()
    if (creating && !user.isOwner) throw denied('Só o proprietário cria projetos.')
    if (origin !== 'ui') return
    if (role === 'agent') guardAgent(op, current, next)
    else if (!canWrite(role)) throw denied('Seu papel neste projeto é somente leitura.')
    if (op.collection === 'projects' && current && !canManage(role)) throw denied('Alterar o projeto exige administração.')
    guardHistory(op, current, next)
    if (requiresApproval(op.collection, current, next) && !canApprove(role)) throw denied('Aprovar, decidir, verificar ou alterar o que já foi aceito exige papel de administrador ou proprietário.')
    guardExternal(op, current, next)
  }
}
