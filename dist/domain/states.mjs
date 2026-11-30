// Quatro dimensões independentes do trabalho e a regra de conclusão efetiva.
export const EXECUTION = {not_started: 'Não iniciada', in_progress: 'Em andamento', executed: 'Executada', cancelled: 'Cancelada'}
export const REVIEW = {not_requested: 'Não solicitada', awaiting: 'Aguardando revisão', in_review: 'Em revisão', approved: 'Revisão aprovada', changes_requested: 'Correções necessárias'}
export const APPROVAL = {not_required: 'Não exigida', awaiting: 'Aguardando aprovação', approved: 'Aprovada', rejected: 'Rejeitada'}

const LEGACY = {Pendente: 'not_started', 'Em andamento': 'in_progress', Concluído: 'executed', Cancelado: 'cancelled'}

// Aceita também nós no formato v1 (campo status).
export function normalizeNode(n) {
  if (n.execution) return n
  const execution = n.status === 'Bloqueado' ? (n.progress > 0 ? 'in_progress' : 'not_started') : LEGACY[n.status] || 'not_started'
  const unaccepted = n.status === 'Em andamento' && n.progress === 100
  return {...n, execution: unaccepted ? 'executed' : execution, review: unaccepted ? 'awaiting' : 'not_requested',
    approval: 'not_required', blocked: n.status === 'Bloqueado' ? {reason: 'Bloqueio registrado na versão anterior'} : null,
    requiresReview: unaccepted, criteria: [], priority: 3}
}

// Regra explícita: executada, sem bloqueio, revisão e aprovação satisfeitas e critérios atendidos.
export function isComplete(node) {
  const n = normalizeNode(node)
  return n.execution === 'executed' && !n.blocked &&
    (n.review === 'approved' || (n.review === 'not_requested' && !n.requiresReview)) &&
    (n.approval === 'approved' || n.approval === 'not_required') &&
    (n.criteria || []).every(c => c.met || c.required === false)
}

export function setExecution(n, execution, progress = n.progress) {
  if (!EXECUTION[execution]) throw Error('Estado de execução inválido')
  if (n.execution === 'executed' && execution !== 'executed' && execution !== 'cancelled') resetAcceptance(n)
  n.execution = execution
  if (execution === 'executed') n.progress = 100
  else if (execution === 'not_started') n.progress = 0
  else n.progress = progress === null || progress === '' ? null : Math.max(0, Math.min(99, Number(progress) || 0))
  return n
}

function resetAcceptance(n) {
  n.review = 'not_requested'
  if (n.approval !== 'not_required') n.approval = 'awaiting'
}

export function reopen(n) {
  resetAcceptance(n)
  n.execution = 'in_progress'
  n.progress = Math.min(n.progress ?? 0, 90)
  ;(n.criteria || []).forEach(c => { c.met = false })
  return n
}

// O GitHub é a fonte do estado operacional: em itens importados, o Atlas edita só o que é dele.
// Campos mapeados de um campo do GitHub também passam a ser da origem.
export const editableFields = node => ['weight', 'priority', 'due', 'review', 'approval', 'requiresReview', 'criteria', ...(node.external?.connectionId ? [] : ['execution', 'progress', 'blocked'])].filter(f => !node.external?.ownedFields?.includes(f))

// Itens arquivados, removidos na origem e PRs soltos são referência: não contam como trabalho ativo.
export const isActive = node => !['removed', 'archived'].includes(node.sync?.state) && node.kind !== 'pull_request'

// Rótulo curto para listagens; os quatro eixos continuam visíveis no detalhe.
export function statusLabel(node) {
  const n = normalizeNode(node)
  if (n.execution === 'cancelled') return 'Cancelada'
  if (n.blocked) return 'Bloqueada'
  if (isComplete(n)) return 'Concluída'
  if (n.approval === 'rejected') return 'Rejeitada'
  if (n.review === 'changes_requested') return 'Correções necessárias'
  if (n.execution === 'executed') return n.approval === 'awaiting' && n.review !== 'awaiting' ? 'Aguardando aprovação' : 'Aguardando revisão'
  return EXECUTION[n.execution]
}
