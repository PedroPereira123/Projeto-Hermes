// Normalização e reconciliação de um snapshot do GitHub. Idempotente e sem rede.
// Fonte da verdade por campo: veja DATA_MODEL.md.
import {setExecution} from './states.mjs'
import {logEvent, uid} from './ops.mjs'
import {validate} from './validate.mjs'

export const BODY_LIMIT = 20000
export const DEFAULT_MAPPING = {statusField: 'Status', statuses: {todo: 'not_started', backlog: 'not_started', 'in progress': 'in_progress', 'in review': 'in_review', done: 'executed', blocked: 'blocked'},
  fields: {priority: null, due: null, progress: null, estimate: null}, progressScale: 100,
  priorities: {p0: 1, p1: 2, p2: 3, p3: 4, urgente: 1, urgent: 1, alta: 2, high: 2, média: 3, medium: 3, baixa: 4, low: 4}}
export const TARGETS = {not_started: 'Não iniciada', in_progress: 'Em andamento', in_review: 'Aguardando revisão', executed: 'Executada', blocked: 'Bloqueada', cancelled: 'Cancelada'}
// Campo interno → tipos de campo externo aceitos. Nada é mapeado só pelo nome.
export const FIELD_TARGETS = {priority: {label: 'Prioridade', types: ['single_select', 'number', 'text']}, due: {label: 'Prazo', types: ['date', 'iteration']}, progress: {label: 'Percentual de progresso', types: ['number']}, estimate: {label: 'Estimativa', types: ['number']}}

function slug(text) {
  let h = 0x811c9dc5
  for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(-12) + h.toString(36)
}
export const safeUrl = u => /^https:\/\/github\.com\//.test(u || '') ? u : null

// Aceita o formato atual (lista) e o antigo (objeto nome → valor).
export const fieldList = fields => Array.isArray(fields) ? fields : Object.entries(fields || {}).map(([name, value]) => ({fieldId: null, name, type: 'text', value}))
const fieldOf = (item, name) => name ? fieldList(item.fields).find(f => f.name === name) : undefined
const statusOf = (item, mapping) => fieldOf(item, mapping.statusField)?.value ?? null
const withDefaults = mapping => ({...structuredClone(DEFAULT_MAPPING), ...structuredClone(mapping || {}), fields: {...DEFAULT_MAPPING.fields, ...mapping?.fields}})

// Campos disponíveis por tipo, para a tela de mapeamento. Nenhum é escolhido automaticamente.
export function suggestMapping(snap) {
  const available = {}
  for (const item of snap.items) for (const f of fieldList(item.fields)) if (!(available[f.type] ??= []).includes(f.name)) available[f.type].push(f.name)
  return {...structuredClone(DEFAULT_MAPPING), available}
}

// Fechamento, campo Status, progresso, aprovação e bloqueio são tratados separadamente.
function mapState(item, mapping) {
  const status = statusOf(item, mapping), target = status ? mapping.statuses[String(status).toLowerCase()] : undefined
  // Pull Request: mesclado conclui; fechado sem merge não entrega o trabalho.
  if (item.type === 'PULL_REQUEST' && item.state === 'MERGED') return {execution: 'executed', blocked: false}
  if (item.type === 'PULL_REQUEST' && item.state === 'CLOSED') return {execution: 'cancelled', blocked: false}
  if (item.state === 'CLOSED') return {execution: ['NOT_PLANNED', 'DUPLICATE'].includes(item.stateReason) ? 'cancelled' : 'executed', blocked: false}
  if (target === 'blocked') return {execution: 'in_progress', blocked: true}
  if (target === 'in_review') return {execution: 'executed', blocked: false, review: 'awaiting'}
  return {execution: target || 'not_started', blocked: false, unknown: !target}
}

// Valores mapeados passam a pertencer ao GitHub; sem valor, o campo continua do Atlas.
function applyFields(node, item, mapping, whole) {
  const owned = [], read = target => fieldOf(item, mapping.fields[target])
  const priority = read('priority')
  if (priority) {
    const value = priority.type === 'number' ? priority.value : mapping.priorities[String(priority.value).toLowerCase()]
    if (Number.isInteger(value) && value >= 1 && value <= 4) { node.priority = value; owned.push('priority') }
  }
  const due = read('due')
  if (due) {
    let value = due.type === 'date' ? due.value : null
    if (due.type === 'iteration' && due.startDate && due.duration) value = new Date(Date.parse(due.startDate) + (due.duration - 1) * 864e5).toISOString().slice(0, 10)
    if (value) { node.due = value; owned.push('due') }
  }
  const estimate = read('estimate')
  node.estimate = estimate?.type === 'number' ? estimate.value : null
  const progress = read('progress')
  // Em item do GitHub o percentual só vem da origem: uma leitura completa não conserva o anterior.
  if (whole && !item.truncated?.includes('fieldValues') && node.execution === 'in_progress') node.progress = null
  if (progress?.type === 'number' && node.execution === 'in_progress') {
    const percent = progress.value * (mapping.progressScale === 1 ? 100 : 1)
    // Fora da escala escolhida, o valor fica só como metadado.
    if (percent >= 0 && percent <= 100) node.progress = Math.min(99, percent)
  }
  return owned
}

function dependencyState(ref) {
  if (ref?.state === 'OPEN') return 'pending'
  if (ref?.state === 'CLOSED' && !['NOT_PLANNED', 'DUPLICATE'].includes(ref.stateReason)) return 'resolved'
  // Cancelada, inacessível ou sem estado: não dá para afirmar que foi atendida.
  return 'unknown'
}

const PR_STATE = pr => pr.state === 'MERGED' ? 'mesclado' : pr.state === 'CLOSED' ? 'fechado sem merge' : pr.isDraft ? 'aberto (rascunho)' : 'aberto'

function reconcileEvidence(s, node, item, now) {
  const incoming = [
    ...(item.pullRequests || []).filter(x => safeUrl(x.url)).map(x => ({type: 'Pull Request', ref: x.url, externalState: PR_STATE(x), title: 'PR #' + x.number + ' · ' + x.title})),
    ...(item.commits || []).filter(x => safeUrl(x.url)).map(x => ({type: 'Commit', ref: x.url, externalState: x.relation === 'closes' ? 'encerrou a Issue' : 'citou a Issue', title: 'Commit ' + x.oid.slice(0, 7) + ' · ' + x.message}))]
  let created = 0
  for (const data of incoming) {
    const known = s.evidence.find(e => e.node === node.id && e.ref === data.ref)
    if (known) Object.assign(known, {title: data.title, externalState: data.externalState, linked: true})
    else { s.evidence.push({id: uid('evd'), p: node.p, node: node.id, criterion: null, origin: 'GitHub', author: 'GitHub', date: now, verification: 'imported', doc: null, linked: true, ...data}); created++ }
  }
  // O vínculo sumiu na origem: o registro permanece no histórico, marcado como desvinculado.
  if (item.relationsComplete !== false && !item.truncated?.some(k => k === 'closedByPullRequestsReferences' || k === 'timelineItems')) {
    // Evidências de CI têm importação própria e não dependem da lista de PRs e commits.
    for (const e of s.evidence) if (e.node === node.id && e.origin === 'GitHub' && !e.ci && !incoming.some(x => x.ref === e.ref)) e.linked = false
  }
  return created
}

// Uma aprovação continua no histórico, mas deixa de valer para um trabalho que mudou.
function invalidateAcceptance(s, node, previous, reason, now) {
  if (previous.review !== 'approved' && previous.approval !== 'approved') return
  ;(node.acceptanceHistory ??= []).push({at: now, reason, ...previous})
  node.review = 'not_requested'
  if (previous.approval !== 'not_required') node.approval = 'awaiting'
  node.reviewStale = {at: now, reason, invalidated: true}
  logEvent(s, {p: node.p, node: node.id, title: 'Aceite desatualizado · ' + node.title, by: 'Atlas Connect', source: 'GitHub', nature: 'sync', date: now, before: previous.review + ' / ' + previous.approval, after: node.review + ' / ' + node.approval, reason})
}

const projectIdFor = (s, snap) => s.connections.find(c => c.externalProjectId === snap.project.nodeId)?.p || 'gh-' + slug(snap.project.nodeId)
const fingerprint = (title, body) => slug(title + '\u0000' + body) + ':' + (title.length + body.length)
const tracked = n => JSON.stringify([n.title, n.parent, n.execution, n.progress, n.blocked, n.description, n.fields, n.labels, n.assignees, n.pullRequests, n.commits, n.external, n.kind, n.parentOutside, n.childrenOutside, n.priority, n.due])

// Metadados de execução: horas da conexão e o registro de cada consulta. Não são versionamento operacional;
// sozinhos não justificam uma gravação central (REM-014).
export const SYNC_TIMES = ['lastAttempt', 'lastSuccess', 'lastObservedAt']
// Registro igual ao anterior, exceto pela hora: mantém a hora anterior.
const withoutTime = ({checkedAt, ...rest}) => JSON.stringify(rest)
const unchangedSince = (old, fresh) => old?.checkedAt && withoutTime(old) === withoutTime(fresh) ? old.checkedAt : fresh.checkedAt

// Tudo menos os metadados de execução: base para saber se uma consulta mudou algo.
const semantic = s => JSON.stringify(Object.entries(s).filter(([key]) => key !== 'syncRuns')
  .map(([key, value]) => key === 'connections' ? value.map(c => ({...c, lastAttempt: null, lastSuccess: null, lastObservedAt: null})) : value))
export const isSyncBookkeeping = op => op.collection === 'syncRuns' ||
  (op.collection === 'connections' && op.type === 'update' && Object.keys(op.fields).every(name => SYNC_TIMES.includes(name)))
// Última vez em que o item veio da origem: a leitura da conexão, se veio na última; senão, a hora guardada
// quando deixou de vir.
export const lastObservation = (node, connection) => node.sync?.state === 'current' || node.sync?.state === 'archived'
  ? connection?.lastObservedAt || connection?.lastSuccess || node.sync?.lastSeen || null
  : node.sync?.lastSeen || null

export function applyImport(s, snap, requested = DEFAULT_MAPPING) {
  const mapping = withDefaults(requested)
  delete mapping.available
  const p = projectIdFor(s, snap), now = snap.fetchedAt || new Date().toISOString()
  s.connections ??= []; s.syncRuns ??= []; s.milestones ??= []
  const semanticBefore = semantic(s)
  const known = s.connections.find(c => c.p === p)
  // Item que deixa de vir guarda a última leitura em que ainda veio, nunca a desta consulta.
  const seenBefore = node => node.sync?.state === 'current' || node.sync?.state === 'archived' ? lastObservation(node, known) : node.sync?.lastSeen || null
  let project = s.projects.find(x => x.id === p)
  if (!project) s.projects.push(project = {id: p, type: 'GitHub Project', color: '#9fb4c8', code: 'GH', team: [], origin: snap.origin === 'demo' ? 'github-demo' : 'github'})
  project.name = snap.project.title
  project.description = snap.origin === 'demo' ? 'Importação demonstrativa de um Project fictício.' : 'Project importado do GitHub em somente leitura.'
  project.url = safeUrl(snap.project.url)
  project.closed = !!snap.project.closed

  const visible = snap.items.filter(i => i.type !== 'REDACTED' && i.nodeId)
  const redacted = snap.items.length - visible.length
  // Remoção só pode ser concluída quando tudo foi consultado e nada está oculto.
  const conclusive = snap.complete === true && !redacted
  const byExternal = new Map(s.nodes.filter(n => n.p === p).map(n => [n.external.nodeId, n]))
  // Issue transferida entre repositórios pode voltar com outro nodeId no mesmo item do Project:
  // o nó local é reaproveitado, com seus registros (comportamento não homologado com a API real).
  const present = new Set(visible.map(i => i.nodeId))
  const byItem = new Map([...byExternal.values()].filter(n => n.external.projectItemId && !present.has(n.external.nodeId)).map(n => [n.external.projectItemId, n]))
  const transferred = new Map()
  for (const item of visible) {
    const old = !byExternal.has(item.nodeId) && item.itemId ? byItem.get(item.itemId) : null
    if (!old) continue
    transferred.set(item.nodeId, {nodeId: old.external.nodeId, repository: old.external.repository || null, issueNumber: old.external.issueNumber ?? null, until: now})
    byExternal.delete(old.external.nodeId)
    byExternal.set(item.nodeId, old)
    byItem.delete(item.itemId)
  }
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
    // Item com relações incompletas não pode apagar o que já se sabia sobre ele.
    const whole = item.relationsComplete ?? snap.complete === true
    const before = tracked(node)
    const previous = {review: node.review, approval: node.approval, execution: node.execution}
    const wasState = node.external.state, wasPrint = node.external.fingerprint
    node.title = String(item.title || 'Sem título')
    node.kind = item.type === 'DRAFT_ISSUE' ? 'draft' : item.type === 'PULL_REQUEST' ? 'pull_request' : 'issue'
    node.preliminary = node.kind === 'draft'
    const body = String(item.body ?? '')
    node.description = body.slice(0, BODY_LIMIT)
    node.descriptionTruncated = body.length > BODY_LIMIT
    // Com os campos cortados, a falta do Status não informa nada: o estado conhecido é mantido.
    const keepState = !fresh && !!item.truncated?.includes('fieldValues') && statusOf(item, mapping) === null &&
      !['CLOSED', 'MERGED'].includes(item.state) && (wasState || null) === (item.state || null)
    const known = {execution: node.external.mappedExecution, status: node.external.status}
    const state = keepState ? {execution: known.execution, blocked: false} : mapState(item, mapping)
    if (fresh || node.external.mappedExecution !== state.execution) {
      setExecution(node, state.execution, null)
      if (state.review && node.review === 'not_requested') node.review = state.review
    }
    // Aplicado a cada leitura: o Status pode deixar de ter correspondência sem mudar a execução.
    if (!keepState && state.execution === 'not_started') node.progress = state.unknown ? null : 0
    const owned = applyFields(node, item, mapping, whole)
    // Só o bloqueio vindo do GitHub segue a origem; um bloqueio sem essa marca é preservado.
    if (!keepState && (!node.blocked || node.blocked.source === 'github')) node.blocked = state.blocked ? {reason: 'Status "' + statusOf(item, mapping) + '" no GitHub', source: 'github'} : null

    const parentId = ids.get(item.parentNodeId)
    if (parentId) { node.parent = parentId; node.parentOutside = null }
    else if (item.parentNodeId) { node.parent = p; node.parentOutside = {ref: item.parent?.ref || null, title: item.parent?.title || null, url: safeUrl(item.parent?.url), state: item.parent?.state || null} }
    // Pai em repositório não autorizado: registra que existe, sem título nem referência.
    else if (item.parentHidden) { node.parent = p; node.parentOutside = {ref: null, title: null, url: null, state: null, hidden: true} }
    else if (whole || fresh) { node.parent = p; node.parentOutside = null }

    const print = fingerprint(node.title, body)
    const previousMilestone = node.external.milestoneId
    const moved = transferred.get(item.nodeId)
    const identities = [...(node.external.previousIdentities || []), ...(moved ? [moved] : [])]
    node.external = {nodeId: item.nodeId, projectId: snap.project.nodeId, projectItemId: item.itemId, repositoryId: item.repositoryId || null, repository: item.repository || null, issueId: item.databaseId ?? null, issueNumber: item.number ?? null, milestoneId: item.milestone?.id || null, parentIssueId: item.parentNodeId || null, url: safeUrl(item.url), createdAt: item.createdAt || null, updatedAt: item.updatedAt, connectionId: 'conn-' + p, type: item.type, state: item.state || null, stateReason: item.stateReason || null, status: keepState ? known.status : statusOf(item, mapping), mappedExecution: state.execution, ownedFields: owned, fingerprint: print, subIssuesTotal: item.subIssuesTotal || 0}
    if (identities.length) node.external.previousIdentities = identities
    if (moved) {
      node.external.nodeId = item.nodeId
      logEvent(s, {p, node: node.id, title: 'Identidade externa alterada (transferência) · ' + node.title, by: 'Atlas Connect', source: 'GitHub', nature: 'sync', date: now, before: (moved.repository || '?') + '#' + (moved.issueNumber ?? '?'), after: (item.repository || '?') + '#' + (item.number ?? '?')})
    }
    // Resposta incompleta sem marco não prova que ele foi removido.
    if (!whole && !item.milestone) node.external.milestoneId = previousMilestone || null
    node.fields = structuredClone(fieldList(item.fields))
    node.labels = structuredClone(item.labels || [])
    node.assignees = [...(item.assignees || [])]
    node.pullRequests = (item.pullRequests || []).map(x => ({...x, url: safeUrl(x.url)}))
    node.commits = (item.commits || []).map(x => ({...x, url: safeUrl(x.url)}))
    // Item recebido segue a hora da conexão: nada a regravar quando o estado não muda (REM-014).
    const observed = item.archived ? 'archived' : 'current'
    if (node.sync?.state !== observed) node.sync = {state: observed}
    node.reviewStale ??= null
    const newEvidence = reconcileEvidence(s, node, item, now)

    if (!fresh) {
      const reopened = wasState === 'CLOSED' && item.state === 'OPEN'
      // Sem impressão anterior (importação da v0.2) não há base para afirmar que o texto mudou.
      const rewritten = !!wasPrint && wasPrint !== print
      if (reopened || rewritten) invalidateAcceptance(s, node, previous, reopened ? 'Issue reaberta no GitHub' : 'Título ou descrição alterados no GitHub', now)
      else if (previous.execution === 'executed' && node.execution !== 'executed') invalidateAcceptance(s, node, previous, 'A execução mudou na origem', now)
      else if (newEvidence && (node.review === 'approved' || node.approval === 'approved')) node.reviewStale = {at: now, reason: 'Nova evidência importada depois do aceite', invalidated: false}
      if (before !== tracked(node)) { updated++; changes.push(node.id) }
    } else added++
  }

  const mine = s.nodes.filter(n => n.p === p), byId = new Map(mine.map(n => [n.id, n]))
  // Quebra ciclos vindos da origem sem descartar elementos.
  for (const node of mine) {
    const path = new Set([node.id])
    for (let x = byId.get(node.parent); x; x = byId.get(x.parent)) {
      if (path.has(x.id)) { node.parent = p; break }
      path.add(x.id)
    }
  }
  const seen = new Set(visible.map(i => i.nodeId))
  for (const node of mine) {
    if (seen.has(node.external.nodeId)) continue
    if (conclusive) { if (node.sync.state !== 'removed') node.sync = {state: 'removed', lastSeen: seenBefore(node)} }
    else if (node.sync.state === 'current') node.sync = {state: 'stale', reason: 'partial', lastSeen: seenBefore(node)}
  }
  for (const node of mine) {
    const inside = mine.filter(x => x.external.parentIssueId === node.external.nodeId && x.sync.state !== 'removed').length
    node.childrenOutside = Math.max(0, (node.external.subIssuesTotal || 0) - inside)
  }

  reconcileDependencies(s, snap, p, visible, ids, conclusive, now)
  reconcileMilestones(s, snap, p, visible, ids, byId, conclusive, now)

  const complete = snap.complete === true
  const demo = snap.origin === 'demo'
  const connection = s.connections.find(c => c.p === p) || s.connections[s.connections.push({id: 'conn-' + p, p, provider: 'github', externalProjectId: snap.project.nodeId}) - 1]
  Object.assign(connection, {mode: demo ? 'demo' : 'readonly', status: complete ? (demo ? 'Modo demonstração' : 'Conectado') : 'Sincronização parcial', failure: null, lastAttempt: now, lastSuccess: complete ? now : connection.lastSuccess || null, lastObservedAt: now,
    counts: {items: visible.length, redacted, outOfScope: snap.items.filter(i => i.outOfScope).length, dependencies: s.dependencies.filter(d => d.p === p && d.source === 'github').length, hierarchyOutside: mine.filter(n => n.parentOutside || n.childrenOutside).length},
    errors: snap.errors || [], mapping, available: suggestMapping(snap).available, scope: safeUrl(snap.project.url), projectClosed: !!snap.project.closed})
  // Consulta sem mudança semântica não entra no histórico operacional; fica só no registro de execuções.
  const changed = semantic(s) !== semanticBefore
  s.syncRuns.push({id: uid('sync'), p, at: now, complete, added, updated, redacted, errors: snap.errors || [], changes, changed})
  s.syncRuns = s.syncRuns.slice(-100)
  if (changed) logEvent(s, {p, node: p, title: 'Sincronização ' + (complete ? '' : 'parcial ') + '· ' + added + ' novos, ' + updated + ' atualizados', by: 'Atlas Connect', source: 'GitHub', nature: 'sync', date: now})
  for (const id of changes.slice(0, 20)) logEvent(s, {p, node: id, title: 'Alteração externa detectada · ' + byId.get(id).title, by: 'GitHub', source: 'GitHub', nature: 'external_change', date: now})
  return {projectId: p, added, updated, redacted, complete, changed}
}

function reconcileDependencies(s, snap, p, visible, ids, conclusive, now) {
  const incoming = [], replace = new Set()
  for (const item of visible) {
    const to = ids.get(item.nodeId)
    if (item.relationsComplete ?? snap.complete === true) replace.add(to)
    for (const ref of item.blockedBy || []) {
      const from = ids.get(ref.nodeId)
      if (from) incoming.push({from, to, source: 'github', p})
      else {
        const resolution = dependencyState(ref)
        incoming.push({from: 'ext:' + (ref.ref || ref.nodeId), to, source: 'github', p, external: true, resolution, resolved: resolution === 'resolved', title: ref.title || null, url: safeUrl(ref.url), state: ref.state || null, stateReason: ref.stateReason || null, updatedAt: ref.updatedAt || null, checkedAt: now})
      }
    }
    if (item.hiddenBlockers > 0) incoming.push({from: 'ext:oculta/' + slug(item.nodeId), to, source: 'github', p, external: true, resolution: 'unknown', resolved: false, title: item.hiddenBlockers + ' bloqueador(es) sem acesso', checkedAt: now})
  }
  // A hora de conferência só avança quando a dependência muda: consulta igual não regrava (REM-014).
  const key = d => d.from + '|' + d.to + '|' + d.source + '|' + d.p
  const previous = new Map(s.dependencies.filter(d => d.source === 'github' && d.p === p).map(d => [key(d), d]))
  for (const d of incoming) if (d.checkedAt) d.checkedAt = unchangedSince(previous.get(key(d)), d)
  // Um item consultado por inteiro tem a lista autoritativa; itens ausentes só são limpos em consulta conclusiva.
  s.dependencies = s.dependencies.filter(d => !(d.source === 'github' && d.p === p && (conclusive || replace.has(d.to))))
  for (const d of incoming) {
    // Dependências de origens diferentes coexistem, mesmo ligando os mesmos itens.
    const i = s.dependencies.findIndex(x => x.from === d.from && x.to === d.to && x.source === d.source && x.p === d.p)
    if (i < 0) s.dependencies.push(d)
    else s.dependencies[i] = d
  }
}

function reconcileMilestones(s, snap, p, visible, ids, byId, conclusive, now) {
  const marks = () => s.milestones.filter(m => m.p === p)
  // A Issue consultada informa o marco atual: sai de todos e entra no que a origem indica.
  // Sem marco na resposta, só um item consultado por inteiro perde a associação.
  const seen = new Set(visible.filter(i => i.milestone || (i.relationsComplete ?? snap.complete === true)).map(i => ids.get(i.nodeId)))
  for (const m of marks()) m.members = (m.members || []).filter(id => !seen.has(id))
  for (const item of visible) {
    if (!item.milestone) continue
    const id = p + '-ms-' + slug(item.milestone.id)
    let m = s.milestones.find(x => x.id === id)
    if (!m) s.milestones.push(m = {id, p, approval: 'not_required', node: null, members: []})
    const data = item.milestone
    const before = structuredClone(m)
    Object.assign(m, {title: data.title, description: data.description || '', due: data.dueOn || null, url: safeUrl(data.url), externalId: data.id, externalState: data.state ? data.state.toLowerCase() : null, closedAt: data.closedAt || null, externalProgress: data.progressPercentage ?? null, availability: 'available', checkedAt: now})
    m.checkedAt = unchangedSince(before, m)
    if (!m.members.includes(ids.get(item.nodeId))) m.members.push(ids.get(item.nodeId))
  }
  for (const m of marks()) {
    if (conclusive) m.members = m.members.filter(id => byId.get(id)?.sync.state !== 'removed')
    // Sem membros não prova exclusão: o marco pode existir no repositório sem itens no Project.
    if (!m.members.length) m.availability = conclusive ? 'unlinked' : 'unknown'
  }
}

const FAILURES = {auth: ['credential', 'Credencial expirada ou revogada'], permission: ['forbidden', 'Sem autorização'], not_found: ['not_found', 'Não encontrado'], rate_limit: ['temporary', 'Erro temporário'], timeout: ['temporary', 'Erro temporário'], unavailable: ['temporary', 'Erro temporário']}

// Falha de acesso nunca é tratada como exclusão.
export function markSyncFailure(s, p, error) {
  const connection = s.connections.find(c => c.p === p)
  if (!connection) return
  const at = new Date().toISOString()
  const [failure, status] = FAILURES[error.code] || ['error', 'Erro']
  const repeated = connection.failure === failure
  for (const n of s.nodes) {
    if (n.p !== p || !n.sync || ['removed', 'archived'].includes(n.sync.state) || (n.sync.state === 'stale' && n.sync.reason === failure)) continue
    n.sync = {state: 'stale', reason: failure, lastSeen: n.sync.state === 'current' ? lastObservation(n, connection) : n.sync.lastSeen || null}
  }
  Object.assign(connection, {status, failure, lastAttempt: at, errors: [String(error.message)]})
  // A atualização automática não deve encher o histórico com a mesma falha.
  if (!repeated) logEvent(s, {p, node: p, title: 'Falha de sincronização · ' + status, by: 'Atlas Connect', source: 'GitHub', nature: 'sync'})
}

export function previewImport(s, snap, mapping = DEFAULT_MAPPING) {
  const copy = structuredClone(s), result = applyImport(copy, snap, mapping)
  const nodes = copy.nodes.filter(n => n.p === result.projectId)
  return {...result, nodes: nodes.length, roots: nodes.filter(n => n.parent === result.projectId).length,
    statuses: [...new Set(snap.items.map(i => statusOf(i, withDefaults(mapping))).filter(Boolean))],
    repositories: [...new Set(snap.items.map(i => i.repository).filter(Boolean))],
    available: suggestMapping(snap).available,
    hierarchyOutside: nodes.filter(n => n.parentOutside || n.childrenOutside).length,
    drafts: snap.items.filter(i => i.type === 'DRAFT_ISSUE').length,
    pullRequestItems: snap.items.filter(i => i.type === 'PULL_REQUEST').length,
    errors: snap.errors || [],
    issues: validate(copy, copy.projects.map(p => p.id)).filter(i => String(i.id).startsWith(result.projectId))}
}
