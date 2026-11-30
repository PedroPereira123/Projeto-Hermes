// Normalização e reconciliação de um snapshot do GitHub. Idempotente e sem rede.
import {setExecution} from './states.mjs'
import {logEvent, uid} from './ops.mjs'
import {validate} from './validate.mjs'

export const DEFAULT_MAPPING = {statusField: 'Status', statuses: {todo: 'not_started', backlog: 'not_started', 'in progress': 'in_progress', 'in review': 'in_review', done: 'executed', blocked: 'blocked'}}
export const TARGETS = {not_started: 'Não iniciada', in_progress: 'Em andamento', in_review: 'Aguardando revisão', executed: 'Executada', blocked: 'Bloqueada', cancelled: 'Cancelada'}

function slug(text) {
  let h = 0x811c9dc5
  for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(-12) + h.toString(36)
}
const safeUrl = u => /^https:\/\/github\.com\//.test(u || '') ? u : null
const statusOf = (item, mapping) => item.fields?.[mapping.statusField] ?? null

// Fechamento, campo Status, progresso, aprovação e bloqueio são tratados separadamente.
function mapState(item, mapping) {
  const status = statusOf(item, mapping), target = status ? mapping.statuses[status.toLowerCase()] : undefined
  if (item.state === 'CLOSED') return {execution: ['NOT_PLANNED', 'DUPLICATE'].includes(item.stateReason) ? 'cancelled' : 'executed', blocked: false}
  if (target === 'blocked') return {execution: 'in_progress', blocked: true}
  if (target === 'in_review') return {execution: 'executed', blocked: false, review: 'awaiting'}
  return {execution: target || 'not_started', blocked: false, unknown: !target}
}

const projectIdFor = (s, snap) => s.connections.find(c => c.externalProjectId === snap.project.nodeId)?.p || 'gh-' + slug(snap.project.nodeId)

export function applyImport(s, snap, mapping = DEFAULT_MAPPING) {
  const p = projectIdFor(s, snap), now = snap.fetchedAt || new Date().toISOString()
  s.connections ??= []; s.syncRuns ??= []; s.milestones ??= []
  let project = s.projects.find(x => x.id === p)
  if (!project) s.projects.push(project = {id: p, type: 'GitHub Project', color: '#9fb4c8', code: 'GH', team: [], origin: snap.origin === 'demo' ? 'github-demo' : 'github'})
  project.name = snap.project.title
  project.description = snap.origin === 'demo' ? 'Importação demonstrativa de um Project fictício.' : 'Project importado do GitHub em somente leitura.'
  project.url = safeUrl(snap.project.url)

  const visible = snap.items.filter(i => i.type !== 'REDACTED' && i.nodeId)
  const redacted = snap.items.length - visible.length
  // Remoção só pode ser concluída quando tudo foi consultado e nada está oculto.
  const conclusive = snap.complete === true && !redacted
  const mine = s.nodes.filter(n => n.p === p), byExternal = new Map(mine.map(n => [n.external.nodeId, n]))
  const ids = new Map(visible.map(i => [i.nodeId, byExternal.get(i.nodeId)?.id || p + '-' + slug(i.nodeId)]))
  let added = 0, updated = 0
  const changes = []

  for (const item of visible) {
    let node = byExternal.get(item.nodeId)
    const fresh = !node
    if (fresh) {
      node = {id: ids.get(item.nodeId), p, parent: p, title: item.title, description: '', weight: 1, priority: 3, due: null, agent: null, execution: 'not_started', progress: null, review: 'not_requested', approval: 'not_required', blocked: null, requiresReview: true, criteria: [], external: {nodeId: item.nodeId}}
      s.nodes.push(node); byExternal.set(item.nodeId, node)
    }
    const before = JSON.stringify([node.title, node.parent, node.execution, node.blocked, node.external, node.preliminary])
    node.title = String(item.title || 'Sem título')
    node.preliminary = item.type === 'DRAFT_ISSUE'
    const state = mapState(item, mapping)
    if (fresh || node.external.mappedExecution !== state.execution) {
      setExecution(node, state.execution, null)
      if (state.execution === 'not_started') node.progress = state.unknown ? null : 0
      if (state.review && node.review === 'not_requested') node.review = state.review
    }
    node.blocked = state.blocked ? {reason: 'Status "' + statusOf(item, mapping) + '" no GitHub', source: 'github'} : node.blocked?.source === 'github' ? null : node.blocked
    const parentId = ids.get(item.parentNodeId)
    // Com consulta parcial, um pai desconhecido não apaga a hierarquia já registrada.
    if (parentId || conclusive || fresh) node.parent = parentId || p
    node.external = {nodeId: item.nodeId, projectId: snap.project.nodeId, projectItemId: item.itemId, repositoryId: item.repositoryId || null, repository: item.repository || null, issueId: item.databaseId ?? null, issueNumber: item.number ?? null, milestoneId: item.milestone?.id || null, parentIssueId: item.parentNodeId || null, url: safeUrl(item.url), updatedAt: item.updatedAt, connectionId: 'conn-' + p, state: item.state || null, stateReason: item.stateReason || null, status: statusOf(item, mapping), mappedExecution: state.execution}
    node.fields = item.fields || {}
    node.assignees = item.assignees || []
    node.pullRequests = (item.pullRequests || []).map(x => ({...x, url: safeUrl(x.url)}))
    node.sync = {state: item.archived ? 'archived' : 'current', lastSeen: now}
    if (fresh) added++
    else if (before !== JSON.stringify([node.title, node.parent, node.execution, node.blocked, node.external, node.preliminary])) { updated++; changes.push(node.id) }

    if (item.milestone) {
      const id = p + '-ms-' + slug(item.milestone.id)
      const m = s.milestones.find(x => x.id === id) || s.milestones[s.milestones.push({id, p, approval: 'not_required', node: null, members: []}) - 1]
      Object.assign(m, {title: item.milestone.title, due: item.milestone.dueOn || null, url: safeUrl(item.milestone.url), externalId: item.milestone.id})
      if (!m.members.includes(node.id)) m.members.push(node.id)
    }
    // Pull Request mesclado é evidência potencial importada, nunca verificada.
    for (const pr of node.pullRequests.filter(x => x.state === 'MERGED' && x.url)) {
      if (!s.evidence.some(e => e.node === node.id && e.ref === pr.url)) s.evidence.push({id: uid('evd'), p, node: node.id, criterion: null, type: 'Pull Request', origin: 'GitHub', author: 'GitHub', date: now, ref: pr.url, verification: 'imported', title: 'PR #' + pr.number + ' · ' + pr.title, doc: null})
    }
  }

  // Quebra ciclos vindos da origem sem descartar elementos.
  const byId = new Map(s.nodes.filter(n => n.p === p).map(n => [n.id, n]))
  for (const node of byId.values()) {
    const path = new Set([node.id])
    for (let x = byId.get(node.parent); x; x = byId.get(x.parent)) {
      if (path.has(x.id)) { node.parent = p; break }
      path.add(x.id)
    }
  }
  const seen = new Set(visible.map(i => i.nodeId))
  for (const node of byId.values()) if (!seen.has(node.external.nodeId) && conclusive) node.sync = {...node.sync, state: 'removed'}

  const incoming = []
  for (const item of visible) for (const dep of item.blockedBy || []) {
    const from = ids.get(dep.nodeId), to = ids.get(item.nodeId)
    incoming.push(from ? {from, to, source: 'github', p} : {from: 'ext:' + dep.ref, to, source: 'github', p, external: true, resolved: false})
  }
  if (conclusive) s.dependencies = s.dependencies.filter(d => !(d.source === 'github' && d.p === p))
  for (const d of incoming) if (!s.dependencies.some(x => x.from === d.from && x.to === d.to)) s.dependencies.push(d)

  const complete = snap.complete === true
  const connection = s.connections.find(c => c.p === p) || s.connections[s.connections.push({id: 'conn-' + p, p, provider: 'github', externalProjectId: snap.project.nodeId}) - 1]
  Object.assign(connection, {mode: snap.origin === 'demo' ? 'demo' : 'readonly', status: complete ? (snap.origin === 'demo' ? 'Modo demonstração' : 'Conectado') : 'Sincronização parcial', lastAttempt: now, lastSuccess: complete ? now : connection.lastSuccess || null, counts: {items: visible.length, redacted, dependencies: incoming.length}, errors: snap.errors || [], mapping: structuredClone(mapping), scope: snap.project.url || null})
  s.syncRuns.push({id: uid('sync'), p, at: now, complete, added, updated, redacted, errors: snap.errors || [], changes})
  logEvent(s, {p, node: p, title: 'Sincronização ' + (complete ? '' : 'parcial ') + '· ' + added + ' novos, ' + updated + ' atualizados', by: 'Atlas Connect', source: 'GitHub', nature: 'sync', date: now})
  return {projectId: p, added, updated, redacted, complete}
}

// Falha de acesso nunca é tratada como exclusão.
export function markSyncFailure(s, p, error) {
  const connection = s.connections.find(c => c.p === p)
  if (!connection) return
  const at = new Date().toISOString()
  Object.assign(connection, {status: error.code === 'auth' ? 'Credencial expirada ou revogada' : error.code === 'permission' ? 'Acesso insuficiente' : 'Erro', lastAttempt: at, errors: [String(error.message)]})
  for (const n of s.nodes) if (n.p === p && n.sync?.state === 'current') n.sync.state = 'stale'
  logEvent(s, {p, node: p, title: 'Falha de sincronização · ' + connection.status, by: 'Atlas Connect', source: 'GitHub', nature: 'sync'})
}

export function previewImport(s, snap, mapping = DEFAULT_MAPPING) {
  const copy = structuredClone(s), result = applyImport(copy, snap, mapping)
  const nodes = copy.nodes.filter(n => n.p === result.projectId)
  return {...result, nodes: nodes.length, roots: nodes.filter(n => n.parent === result.projectId).length,
    statuses: [...new Set(snap.items.map(i => statusOf(i, mapping)).filter(Boolean))],
    repositories: [...new Set(snap.items.map(i => i.repository).filter(Boolean))],
    drafts: snap.items.filter(i => i.type === 'DRAFT_ISSUE').length,
    errors: snap.errors || [],
    issues: validate(copy, copy.projects.map(p => p.id)).filter(i => String(i.id).startsWith(result.projectId))}
}
