// Casos de uso que alteram o estado. Cada um registra o evento no mesmo fluxo.
import {normalizeNode, isComplete} from './states.mjs'
import {progressOf, childIndex} from './progress.mjs'

export const uid = prefix => prefix + '-' + (globalThis.crypto?.randomUUID?.().slice(0, 8) || Math.random().toString(36).slice(2, 10))

export const NATURE = {fact: 'Fato observado', agent_claim: 'Declaração de agente', ai_suggestion: 'Sugestão de IA', human_decision: 'Decisão humana', sync: 'Sincronização', evidence_import: 'Evidência importada', operation: 'Alteração local', external_change: 'Alteração externa detectada'}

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
    if (a.status === 'Aprovada') {
      decision.approver = 'Diretor'; decision.effective = decision.date
      // A decisão anterior só passa a "Substituída" quando a nova é aprovada; ela é preservada.
      const old = decision.replaces && s.decisions.find(d => d.id === decision.replaces)
      if (old && !old.supersededBy) { old.status = 'Substituída'; old.supersededBy = decision.id }
    }
  }
  // Só uma aprovação de entrega altera o aceite da atividade; escopo e arquitetura não.
  const node = s.nodes.find(n => n.id === a.node)
  if (node && a.kind === 'Aprovação de entrega') {
    if (a.status === 'Aprovada' && node.execution === 'executed') { node.approval = 'approved'; node.reviewStale = null }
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

export const APPROVAL_KINDS = ['Aprovação de entrega', 'Mudança de escopo', 'Decisão arquitetural', 'Resolução de inconsistência', 'Alteração de prioridade', 'Mudança de planejamento', 'Aceite de risco', 'Autorização de operação externa']

const required = (value, message) => { const text = String(value || '').trim(); if (!text) throw Error(message); return text }
const lines = value => String(value || '').split('\n').map(x => x.trim()).filter(Boolean)
const inProject = (list, id, p, message) => { const item = (list || []).find(x => x.id === id && x.p === p); if (!item) throw Error(message); return item }

// Registros locais: nada é enviado ao GitHub ou ao Notion.
export function createApproval(s, input) {
  const node = inProject(s.nodes, input.node, input.p, 'Etapa fora deste projeto.')
  if (!APPROVAL_KINDS.includes(input.kind)) throw Error('Tipo de solicitação inválido.')
  const title = required(input.title, 'Dê um título à solicitação.'), justification = required(input.justification, 'Informe uma justificativa.')
  if (input.decision) inProject(s.decisions, input.decision, input.p, 'Decisão fora deste projeto.')
  const a = {id: uid('ap'), p: input.p, node: node.id, kind: input.kind, title, decision: input.decision || null, status: 'Aguardando aprovação', reason: '', gate: !!input.gate, priority: input.priority || 'Média', impact: input.impact || 'Afeta a etapa ' + node.title, created: new Date().toISOString().slice(0, 10),
    proposal: input.proposal?.trim() || title, justification, alternatives: lines(input.alternatives), consequences: input.consequences?.trim() || '', evidenceIds: [], docs: input.docs || [], history: []}
  s.approvals.push(a)
  if (a.kind === 'Aprovação de entrega' && node.approval !== 'approved') node.approval = 'awaiting'
  logEvent(s, {p: a.p, node: a.node, title: 'Solicitação criada · ' + title, entity: a.id})
  return a
}

export function createDecision(s, input) {
  const node = inProject(s.nodes, input.node, input.p, 'Etapa fora deste projeto.')
  const title = required(input.title, 'Dê um título à decisão.')
  if (input.replaces) inProject(s.decisions, input.replaces, input.p, 'Decisão substituída fora deste projeto.')
  if (input.relationTarget) inProject(s.decisions, input.relationTarget, input.p, 'Decisão relacionada fora deste projeto.')
  const d = {id: uid('dec'), p: input.p, title, status: 'Proposta', category: input.category?.trim() || 'Operação', node: node.id, nodes: [node.id], doc: input.doc || null, date: new Date().toISOString().slice(0, 10),
    context: input.context?.trim() || '', problem: input.problem?.trim() || '', alternatives: lines(input.alternatives), rejected: lines(input.rejected), why: input.why?.trim() || '', consequence: input.consequence?.trim() || '', risks: lines(input.risks),
    proposer: 'Diretor', approver: null, effective: null, evidence: [], replaces: input.replaces || null, relations: input.relationTarget && input.relationType ? [{type: input.relationType, target: input.relationTarget}] : []}
  s.decisions.push(d)
  logEvent(s, {p: d.p, node: d.node, title: 'Decisão proposta · ' + title, entity: d.id})
  return d
}

const GITHUB_REF = /^([\w.-]+\/[\w.-]+#\d{1,9}|DEMO:[\w-]+)$/

export function createLink(s, input) {
  inProject(s.nodes, input.node, input.p, 'Etapa fora deste projeto.')
  const value = k => String(input[k] || '').trim()
  const link = {id: uid('link'), p: input.p, node: input.node, githubRef: value('githubRef'), notionRef: value('notionRef'), doc: value('doc'), decision: value('decision'), evidence: value('evidence'), url: value('url'), note: value('note'), createdAt: new Date().toISOString(), createdBy: 'Diretor'}
  if (!['githubRef', 'notionRef', 'doc', 'decision', 'evidence', 'url'].some(k => link[k])) throw Error('Informe ao menos um destino para o vínculo.')
  if (link.url && !/^https:\/\/[^\s"<>]+$/.test(link.url)) throw Error('A URL externa precisa começar com https://.')
  if (link.githubRef && !GITHUB_REF.test(link.githubRef)) throw Error('Use o formato dono/repositorio#numero.')
  if (link.notionRef && !/^(https:\/\/(www\.)?notion\.(so|site)\/[^\s"<>]+|[\w-]{8,64})$/.test(link.notionRef)) throw Error('Informe a URL do Notion ou o ID da página.')
  if (link.doc) inProject(s.docs, link.doc, link.p, 'Documento fora deste projeto.')
  if (link.decision) inProject(s.decisions, link.decision, link.p, 'Decisão fora deste projeto.')
  if (link.evidence) inProject(s.evidence, link.evidence, link.p, 'Evidência fora deste projeto.')
  // O Atlas guarda a referência; o conteúdo da página não é recuperado nesta versão.
  if (link.notionRef) link.notionContent = 'not_retrieved'
  ;(s.links ??= []).push(link)
  logEvent(s, {p: link.p, node: link.node, title: 'Vínculo criado', entity: link.id})
  return link
}

export function removeLink(s, id) {
  const link = (s.links || []).find(l => l.id === id && !l.removedAt)
  if (!link) throw Error('Vínculo inexistente.')
  link.removedAt = new Date().toISOString()
  logEvent(s, {p: link.p, node: link.node, title: 'Vínculo removido', entity: link.id})
  return link
}

// Bloqueio em item importado que não veio do GitHub (por exemplo, trazido por um backup antigo).
// A sincronização o preserva, então a remoção é um ato local, justificado e registrado.
export function removeLegacyBlock(s, nodeId, reason) {
  const node = s.nodes.find(n => n.id === nodeId)
  if (!node?.external?.connectionId || !node.blocked || node.blocked.source === 'github') throw Error('Este item não tem um bloqueio sem origem no GitHub.')
  const why = required(reason, 'Informe por que o bloqueio pode ser removido.')
  const before = node.blocked.reason
  node.blocked = null
  logEvent(s, {p: node.p, node: node.id, title: 'Bloqueio sem origem no GitHub removido · ' + node.title, nature: 'human_decision', before, after: 'sem bloqueio', reason: why})
  return node
}

const CI_URL = /^https:\/\/github\.com\/[^\s"<>]+$/

// Resultado de CI é evidência importada: não é declaração de agente, verificação nem aprovação.
export function importCiResults(s, nodeId, {repository, sha, pullRequest = null, runs, at = new Date().toISOString()}) {
  const node = s.nodes.find(n => n.id === nodeId)
  if (!node) throw Error('Etapa inexistente.')
  let added = 0, updated = 0, skipped = 0
  for (const run of runs) {
    if (!CI_URL.test(run.url || '')) { skipped++; continue }
    const state = run.conclusion || run.status || 'desconhecido'
    const known = s.evidence.find(e => e.node === node.id && e.ref === run.url)
    if (known) {
      if (known.externalState !== state) { Object.assign(known, {externalState: state, date: run.completedAt || at}); updated++ }
      continue
    }
    s.evidence.push({id: uid('evd'), p: node.p, node: node.id, criterion: null, doc: null, type: 'Teste automatizado', origin: run.app === 'github-actions' ? 'GitHub Actions' : 'GitHub', author: run.app || 'GitHub', date: run.completedAt || at,
      verification: 'imported', ref: run.url, externalState: state, title: 'CI · ' + run.name + ' · ' + sha.slice(0, 7), commit: sha, repository, pullRequest, linked: true, ci: true})
    added++
  }
  if (added || updated) logEvent(s, {p: node.p, node: node.id, title: 'Resultados de CI importados · ' + added + ' novos, ' + updated + ' atualizados', by: 'Atlas Connect', source: 'GitHub', nature: 'evidence_import', date: at})
  return {added, updated, skipped}
}

export function markReviewed(s, node) {
  if (!node.reviewStale) return
  logEvent(s, {p: node.p, node: node.id, title: 'Aviso de aceite desatualizado resolvido · ' + node.title, nature: 'human_decision', reason: node.reviewStale.reason})
  node.reviewStale = null
}

// AgentRun (B2, contrato C1): as chaves legadas são preservadas; só os rótulos mudam.
export const RUN_STATES = {started: 'Em execução', awaiting_approval: 'Aguardando aprovação', awaiting_supervision: 'Aguardando supervisão', paused: 'Pausada', interrupted: 'Interrompida', finished: 'Encerrada'}
export const runLabel = state => Object.hasOwn(RUN_STATES, state ?? '') ? RUN_STATES[state] : 'Estado desconhecido'
// Aberta = estado conhecido diferente de encerrada e sem fim registrado (a sessão com fim já é selada no servidor).
export const isOpenRun = run => !!run && Object.hasOwn(RUN_STATES, run.state ?? '') && run.state !== 'finished' && !run.end
// Revisão interna A-04: sessão já retomada (predecessora de outra sessão do mesmo projeto) não conta como aberta
// na agregação nem na sobreposição; a retomada é a sessão nova. O estado registrado dela não muda.
export const isResumed = (run, runs) => !!run && (runs || []).some(other => other !== run && other.p === run.p && other.predecessor === run.id)
export const openRuns = runs => (runs || []).filter(run => isOpenRun(run) && !isResumed(run, runs))

// Presença é derivada, nunca gravada: vem do último sinal carimbado pelo servidor (lastSignal). Sem sinal dentro do
// limite, a presença é desconhecida; o estado da sessão não muda por isso (C1).
export const PRESENCE = {active: 'Ativa', unknown: 'Desconhecida', closed: 'Encerrada'}
export const PRESENCE_LIMIT_MS = 5 * 60 * 1000
// Limite configurado pelo operador em minutos inteiros (ATLAS_PRESENCE_MINUTES, de 1 a 1440). Ausente → 5 min;
// valor inválido é recusado (falha na inicialização do servidor), nunca trocado em silêncio pelo padrão.
export function presenceLimitMs(minutes) {
  if (minutes === undefined || minutes === null || minutes === '') return PRESENCE_LIMIT_MS
  const text = String(minutes).trim()
  if (!/^\d{1,4}$/.test(text) || Number(text) < 1 || Number(text) > 1440) throw Error('ATLAS_PRESENCE_MINUTES aceita minutos inteiros de 1 a 1440.')
  return Number(text) * 60 * 1000
}
export function runPresence(run, now = Date.now(), limitMs = PRESENCE_LIMIT_MS) {
  if (run?.state === 'finished') return 'closed'
  const signal = Date.parse(run?.lastSignal ?? ''), at = now instanceof Date ? now.getTime() : Number(now)
  // Sinal no futuro além do limite (relógio adiantado) também não sustenta presença ativa.
  return Number.isFinite(signal) && Number.isFinite(at) && Math.abs(at - signal) <= limitMs ? 'active' : 'unknown'
}

// Referência de agente nos registros (C2): número = entrada do catálogo demonstrativo (model.mjs, índice estável);
// texto "usr-…" = identidade persistente (conta de agente). Qualquer outro valor não é agente.
const IDENTITY = /^usr-[A-Za-z0-9_-]{1,100}$/
export function agentRef(value) {
  if (Number.isInteger(value) && value >= 0) return {kind: 'demo', index: value}
  if (typeof value === 'string' && IDENTITY.test(value)) return {kind: 'identity', id: value}
  return {kind: 'none'}
}

export const AGENT_STATES = {registered: 'Agente cadastrado', available: 'Agente disponível', assigned: 'Com atividade atribuída', ...RUN_STATES, waiting_review: 'Aguardando revisão', waiting_approval: 'Aguardando aprovação'}
// Ordem de prevalência entre sessões abertas: a mais ativa define o estado mostrado do agente.
const OPEN_ORDER = ['started', 'awaiting_approval', 'awaiting_supervision', 'paused', 'interrupted']

// Estado derivado dos registros. Agrega todas as sessões abertas do agente no projeto (N sessões, C1);
// sem sessão aberta, nenhum agente aparece em execução.
export function agentState(s, agent, p) {
  const leaves = childIndex(s.nodes)
  const mine = s.nodes.filter(n => n.p === p && n.agent === agent && !leaves.has(n.id)).map(normalizeNode)
  const runs = (s.agentRuns || []).filter(r => r.agent === agent && r.p === p).sort((a, b) => String(b.start || '').localeCompare(String(a.start || '')))
  const open = openRuns(runs)
  const result = (key, run) => ({key, label: AGENT_STATES[key], run: run || null, demo: !!run?.demo, runs: open, overlap: open.length > 1})
  if (open.length) {
    const key = OPEN_ORDER.find(k => open.some(r => r.state === k))
    return result(key, open.find(r => r.state === key))
  }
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
