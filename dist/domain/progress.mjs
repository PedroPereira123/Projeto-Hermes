import {normalizeNode, isComplete, isActive} from './states.mjs'

// Índice por pai, reconstruído a cada chamada para nunca ficar desatualizado.
export function childIndex(nodes) {
  const map = new Map()
  for (const n of nodes) (map.get(n.parent) || map.set(n.parent, []).get(n.parent)).push(n)
  return map
}

const zero = () => ({execution: 0, completion: 0, count: 0, done: 0, blocked: 0, cancelled: 0, unknown: 0, inactive: 0, invalidWeights: 0, state: 'empty', complete: false})

// Agregados sempre derivados da árvore. Nada aqui é persistido.
export function progressOf(s, id, index = childIndex(s.nodes), byId = new Map(s.nodes.map(n => [n.id, n])), path = new Set()) {
  if (path.has(id)) throw Error('Ciclo hierárquico')
  const raw = byId.get(id), node = raw && normalizeNode(raw), kids = index.get(id) || [], out = zero()
  if (node?.execution === 'cancelled') return {...out, cancelled: 1, state: 'cancelled'}
  if (!kids.length) {
    if (!node) return out
    if (!isActive(node)) return {...out, inactive: 1}
    // Em item do GitHub, "não iniciada" sem valor significa Status sem correspondência.
    const known = node.execution === 'executed' || Number.isFinite(node.progress) || (node.execution === 'not_started' && !node.external?.connectionId)
    const execution = node.execution === 'executed' ? 100 : node.execution === 'not_started' || !known ? 0 : Math.max(0, Math.min(100, node.progress))
    const complete = isComplete(node)
    return {...out, execution, completion: complete ? 100 : 0, count: 1, done: +complete, blocked: +!!node.blocked, unknown: +!known, state: 'active', complete}
  }
  path.add(id)
  let total = 0, execution = 0, completion = 0, allComplete = true
  for (const kid of kids) {
    const m = progressOf(s, kid.id, index, byId, path)
    for (const k of ['count', 'done', 'blocked', 'cancelled', 'unknown', 'inactive', 'invalidWeights']) out[k] += m[k]
    const valid = Number.isFinite(kid.weight) && kid.weight > 0
    if (!valid) out.invalidWeights++
    if (!m.count) continue
    const w = valid ? kid.weight : 1
    total += w; execution += m.execution * w; completion += m.completion * w
    if (!m.complete) allComplete = false
  }
  path.delete(id)
  if (node?.blocked) { out.blocked++; allComplete = false }
  out.state = total ? 'active' : out.cancelled ? 'cancelled' : 'empty'
  out.execution = total ? execution / total : 0
  out.completion = total ? completion / total : 0
  out.complete = total > 0 && allComplete
  return out
}

export function ancestors(s, id, byId = new Map(s.nodes.map(n => [n.id, n]))) {
  const out = [], seen = new Set()
  let n = byId.get(id)
  while (n && !seen.has(n.id)) { seen.add(n.id); out.unshift(n); n = byId.get(n.parent) }
  return out
}

export function descendants(s, id, index = childIndex(s.nodes), seen = new Set()) {
  const out = []
  for (const k of index.get(id) || []) if (!seen.has(k.id)) { seen.add(k.id); out.push(k, ...descendants(s, k.id, index, seen)) }
  return out
}

// Ausência de informação não é apresentada como zero confirmado.
export function progressText(m) {
  if (!m.count) return m.state === 'cancelled' ? 'cancelado' : 'sem tarefas'
  if (m.unknown === m.count) return 'desconhecido'
  return Math.round(m.execution) + '%' + (m.unknown ? ' · parcial' : '')
}

export const milestonesApproved = (s, p) => (s.milestones || []).filter(m => m.p === p && m.approval === 'approved').length
