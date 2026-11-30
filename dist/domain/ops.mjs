// Casos de uso que alteram o estado. Cada um registra o evento no mesmo fluxo.
import {normalizeNode, isComplete} from './states.mjs'
import {progressOf, childIndex} from './progress.mjs'

export const uid = prefix => prefix + '-' + (globalThis.crypto?.randomUUID?.().slice(0, 8) || Math.random().toString(36).slice(2, 10))

export const NATURE = {fact: 'Fato observado', agent_claim: 'Declaração de agente', ai_suggestion: 'Sugestão de IA', human_decision: 'Decisão humana', sync: 'Sincronização', evidence_import: 'Evidência importada', operation: 'Alteração operacional'}

export function logEvent(s, e) {
  const event = {id: uid('ev'), date: new Date().toISOString(), by: 'Diretor', source: 'Local', nature: 'operation', ai: false, ...e}
  s.events.unshift(event)
  return event
}

const VERDICT = {Aprovar: 'Aprovada', Rejeitar: 'Rejeitada', 'Solicitar revisão': 'Revisão solicitada'}
export const OPEN_APPROVAL = ['Aguardando aprovação', 'Revisão solicitada']

export function decideApproval(s, approvalId, verdict, reason) {
  const a = s.approvals.find(x => x.id === approvalId)
  if (!a) throw Error('Solicitação inexistente')
  if (!VERDICT[verdict]) throw Error('Decisão inválida')
  if (!reason?.trim()) throw Error('Informe uma justificativa.')
  if (!OPEN_APPROVAL.includes(a.status)) throw Error('Solicitação já decidida')
  const before = a.status, at = new Date().toISOString()
  a.status = VERDICT[verdict]; a.reason = reason.trim()
  ;(a.history ??= []).push({at, by: 'Diretor', from: before, to: a.status, reason: a.reason})
  const decision = s.decisions.find(d => d.id === a.decision)
  if (decision) {
    decision.status = a.status === 'Revisão solicitada' ? 'Proposta' : a.status
    decision.reason = a.reason
    decision.date = at.slice(0, 10)
    if (a.status === 'Aprovada') { decision.approver = 'Diretor'; decision.effective = decision.date }
  }
  // Só uma aprovação de entrega altera o aceite da atividade; escopo e arquitetura não.
  const node = s.nodes.find(n => n.id === a.node)
  if (node && a.kind === 'Aprovação de entrega') {
    if (a.status === 'Aprovada' && node.execution === 'executed') node.approval = 'approved'
    if (a.status === 'Rejeitada') node.approval = 'rejected'
    if (a.status === 'Revisão solicitada') { node.review = 'changes_requested'; node.approval = 'awaiting' }
  }
  logEvent(s, {p: a.p, node: a.node, title: a.status + ' · ' + a.title, nature: 'human_decision', entity: a.id, before, after: a.status, reason: a.reason})
  return a
}

export const EVIDENCE_TYPES = ['Commit', 'Pull Request', 'Teste automatizado', 'Relatório de auditoria', 'Documento', 'Captura de tela', 'Artefato produzido', 'Aprovação humana', 'Resultado de validação']
export const VERIFICATION = {declared: 'Declarada', imported: 'Importada', verified: 'Verificada'}

// Quem registra apenas declara. Verificação é um ato separado e explícito.
export function addEvidence(s, input) {
  if (!EVIDENCE_TYPES.includes(input.type)) throw Error('Tipo de evidência inválido')
  if (!input.title?.trim()) throw Error('Descreva a evidência.')
  const e = {origin: 'Local', ref: '', criterion: null, doc: null, ...input, id: uid('evd'), date: new Date().toISOString(), verification: 'declared'}
  s.evidence.push(e)
  logEvent(s, {p: e.p, node: e.node, title: 'Evidência declarada · ' + e.title, entity: e.id})
  return e
}

export function verifyEvidence(s, id, verifier = 'Diretor') {
  const e = s.evidence.find(x => x.id === id)
  if (!e) throw Error('Evidência inexistente')
  const before = e.verification
  e.verification = 'verified'; e.verifiedBy = verifier; e.verifiedAt = new Date().toISOString()
  logEvent(s, {p: e.p, node: e.node, title: 'Evidência verificada · ' + e.title, nature: 'human_decision', entity: e.id, before, after: 'verified'})
  return e
}

export function checkpoint(s, p, label, kind = 'recorded') {
  const nodes = s.nodes.filter(n => n.p === p).map(n => {
    const {id, parent, title, weight, execution, review, approval, blocked, progress, requiresReview, criteria} = normalizeNode(n)
    return structuredClone({id, p, parent, title, weight, execution, review, approval, blocked, progress, requiresReview, criteria})
  })
  const m = progressOf({nodes}, p)
  const snap = {id: uid('snap'), p, label: label || 'Checkpoint', date: new Date().toISOString(), kind, metrics: {execution: m.execution, completion: m.completion, done: m.done, count: m.count, blocked: m.blocked}, nodes}
  ;(s.snapshots ??= []).push(snap)
  return snap
}

export const AGENT_STATES = {registered: 'Agente cadastrado', available: 'Agente disponível', assigned: 'Com atividade atribuída', started: 'Execução iniciada', interrupted: 'Execução interrompida', finished: 'Execução concluída', waiting_review: 'Aguardando revisão', waiting_approval: 'Aguardando aprovação'}

// Estado derivado dos registros. Sem AgentRun aberto, nenhum agente aparece em execução.
export function agentState(s, agent, p) {
  const leaves = childIndex(s.nodes)
  const mine = s.nodes.filter(n => n.p === p && n.agent === agent && !leaves.has(n.id)).map(normalizeNode)
  const runs = (s.agentRuns || []).filter(r => r.agent === agent && r.p === p).sort((a, b) => b.start.localeCompare(a.start))
  const open = runs.find(r => !r.end && r.state === 'started')
  const result = (key, run) => ({key, label: AGENT_STATES[key], run: run || null, demo: !!run?.demo})
  if (open) return result('started', open)
  const last = runs[0]
  if (last) {
    const node = mine.find(n => n.id === last.node)
    if (last.state === 'interrupted') return result('interrupted', last)
    if (node && node.execution === 'executed' && !isComplete(node)) {
      if (['awaiting', 'in_review'].includes(node.review)) return result('waiting_review', last)
      if (node.approval === 'awaiting') return result('waiting_approval', last)
    }
    if (last.state === 'finished') return result('finished', last)
  }
  if (mine.some(n => !isComplete(n) && n.execution !== 'cancelled')) return result('assigned')
  return result(s.nodes.some(n => n.p === p) ? 'available' : 'registered')
}
