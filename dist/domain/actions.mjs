import {normalizeNode, isComplete, isActive} from './states.mjs'
import {childIndex, progressOf, ancestors, descendants} from './progress.mjs'
import {agentRef, openRuns} from './ops.mjs'

export const GROUPS = {ready: 'Prontas para execução', in_progress: 'Em andamento', waiting_deps: 'Aguardando dependências', waiting_human: 'Aguardando decisão humana', waiting_review: 'Aguardando revisão', needs_data: 'Aguardando dados da origem', blocked: 'Bloqueadas'}
const DAY = 864e5

function dependencyText(d, byId) {
  if (!d.external) {
    const from = byId.get(d.from)
    return (from?.title || d.from) + (from && normalizeNode(from).execution === 'cancelled' ? ' (cancelada: revise a dependência)' : from && !isActive(from) ? ' (fora do trabalho ativo)' : '')
  }
  return (d.title ? d.title + ' · ' : '') + d.from.replace(/^ext:/, '') + (d.resolution === 'pending' ? ' (externa, pendente)' : ' (externa, situação desconhecida)')
}

// Classifica cada atividade terminal aberta e explica a recomendação.
// Não calcula caminho crítico: os dados não têm durações.
export function nextActions(s, p, now = new Date()) {
  const index = childIndex(s.nodes), byId = new Map(s.nodes.map(n => [n.id, n]))
  const edges = s.dependencies || []
  // Adjacências montadas uma vez: sem elas o custo cresce com nós × dependências.
  const incoming = new Map(), outgoing = new Map()
  for (const d of edges) {
    (incoming.get(d.to) || incoming.set(d.to, []).get(d.to)).push(d)
    ;(outgoing.get(d.from) || outgoing.set(d.from, []).get(d.from)).push(d)
  }
  const memo = new Map()
  const groups = Object.fromEntries(Object.keys(GROUPS).map(k => [k, []]))
  const groupDone = id => memo.has(id) ? memo.get(id) : memo.set(id, progressOf(s, id, index, byId).complete).get(id)
  const satisfied = d => d.external ? d.resolved === true : byId.has(d.from) && (index.has(d.from)
    ? groupDone(d.from) : isComplete(byId.get(d.from)))
  const impact = ids => {
    const seen = new Set(), queue = [...ids]
    while (queue.length) {
      const from = queue.pop()
      for (const d of outgoing.get(from) || []) if (!seen.has(d.to)) { seen.add(d.to); queue.push(d.to) }
    }
    return seen.size
  }
  // Project encerrado na origem não gera recomendações.
  const closed = (s.projects || []).some(x => x.id === p && x.closed)
  for (const raw of closed ? [] : s.nodes) {
    if (raw.p !== p || index.has(raw.id)) continue
    const node = normalizeNode(raw), chain = ancestors(s, node.id, byId)
    if (!isActive(node) || isComplete(node) || chain.some(a => normalizeNode(a).execution === 'cancelled')) continue
    const scope = chain.map(a => a.id)
    // Dependências do próprio nó e as herdadas dos grupos acima dele.
    const unmet = scope.flatMap(id => incoming.get(id) || []).filter(d => !satisfied(d))
    const missingDocs = (node.requires || []).filter(id => !(s.docs || []).some(d => d.id === id && d.available !== false))
    const pending = (s.approvals || []).filter(a => a.node === node.id && a.gate && a.status === 'Aguardando aprovação')
    const blockedUp = chain.find(a => a.blocked)
    // Dado desatualizado ou Status sem correspondência não sustenta uma recomendação.
    const missingData = chain.some(a => a.sync?.state === 'stale') || (!!node.external?.connectionId && node.execution === 'not_started' && !Number.isFinite(node.progress))
    const unblocks = impact(scope)
    const reasons = []
    let group
    if (blockedUp) { group = 'blocked'; reasons.push('Bloqueio: ' + (blockedUp.blocked.reason || 'sem motivo registrado')) }
    else if (unmet.length) { group = 'waiting_deps'; reasons.push('Depende de ' + [...new Set(unmet.map(d => dependencyText(d, byId)))].join(', ')) }
    else if (pending.length) { group = 'waiting_human'; reasons.push('Decisão pendente: ' + pending[0].title) }
    else if (missingData) { group = 'needs_data'; reasons.push('Dados incompletos ou desatualizados: sincronize e confira o mapeamento de status') }
    else if (node.review === 'changes_requested' || node.approval === 'rejected') { group = 'ready'; reasons.push('Correções solicitadas') }
    else if (node.execution === 'executed') {
      if (['awaiting', 'in_review'].includes(node.review) || (node.requiresReview && node.review !== 'approved')) { group = 'waiting_review'; reasons.push('Execução entregue; falta revisão') }
      else if (node.approval === 'awaiting') { group = 'waiting_human'; reasons.push('Execução entregue; falta aprovação humana') }
      else { group = 'ready'; reasons.push('Faltam critérios de aceite') }
    } else if (missingDocs.length) { group = 'waiting_deps'; reasons.push('Requisito indisponível: ' + missingDocs.join(', ')) }
    else if (node.execution === 'in_progress') { group = 'in_progress'; reasons.push('Execução já iniciada') }
    else { group = 'ready'; reasons.push('Sem dependências ou bloqueios registrados') }

    const priority = node.priority || 3
    let score = (5 - priority) * 10 + unblocks * 3 + (group === 'in_progress' ? 8 : 0)
    if (priority < 3) reasons.push('Prioridade ' + priority)
    if (node.due) {
      const days = Math.ceil((new Date(node.due) - now) / DAY)
      score += days < 0 ? 30 : Math.max(0, 14 - days)
      reasons.push(days < 0 ? 'Prazo vencido em ' + node.due : 'Prazo em ' + node.due)
    }
    if (unblocks) reasons.push('Libera ' + unblocks + (unblocks === 1 ? ' atividade' : ' atividades'))
    // N sessões por agente são permitidas (C1): outra sessão aberta vira alerta de sobreposição, sem rebaixar a ação.
    const alerts = []
    const others = agentRef(node.agent).kind === 'none' ? [] : openRuns((s.agentRuns || []).filter(r => r.p === p)).filter(r => r.agent === node.agent && r.node !== node.id)
    if (others.length) alerts.push('Alerta de sobreposição: o agente tem ' + (others.length === 1 ? '1 sessão aberta' : others.length + ' sessões abertas') + ' em outra atividade')
    reasons.push(...alerts)
    groups[group].push({node: raw, group, score, reasons, unblocks, alerts})
  }
  for (const list of Object.values(groups)) list.sort((a, b) => b.score - a.score)
  const recommended = [...groups.in_progress, ...groups.ready].sort((a, b) => b.score - a.score)
  return {groups, recommended}
}

export const scopedActions = (s, p, id) => {
  const ids = new Set([id, ...descendants(s, id).map(n => n.id)]), r = nextActions(s, p)
  return id === p ? r.recommended : r.recommended.filter(i => ids.has(i.node.id))
}
