import {ancestors, descendants} from './progress.mjs'

// Cada documento aparece uma única vez, na relação mais próxima.
export function contextualDocs(s, p, id) {
  const docs = s.docs.filter(d => d.p === p), seen = new Set()
  const take = test => docs.filter(d => !seen.has(d.id) && test(d)).map(d => (seen.add(d.id), d))
  const up = new Set(ancestors(s, id).map(n => n.id).filter(x => x !== id)), down = new Set(descendants(s, id).map(n => n.id))
  const direct = take(d => d.nodes.includes(id))
  const inherited = take(d => d.nodes.some(n => up.has(n)))
  const children = take(d => d.nodes.some(n => down.has(n)))
  const refIds = new Set(direct.flatMap(d => d.refs || []))
  return {direct, inherited, children, references: take(d => refIds.has(d.id))}
}

export function searchDocs(s, p, {text = '', category = '', source = '', status = '', author = '', version = '', node = '', decision = '', sort = 'updated'} = {}) {
  const q = text.trim().toLowerCase()
  const scope = node ? new Set([node, ...descendants(s, node).map(n => n.id)]) : null
  const chosen = decision ? s.decisions.find(d => d.id === decision) : null
  return s.docs.filter(d => d.p === p &&
    (!q || (d.title + ' ' + d.category + ' ' + (d.content || '')).toLowerCase().includes(q)) &&
    (!category || d.category === category) && (!source || d.source === source) && (!status || d.status === status) &&
    (!version || d.version === version) && (author === '' || String(d.author) === String(author)) &&
    (!scope || d.nodes.some(n => scope.has(n))) && (!chosen || chosen.doc === d.id))
    .sort((a, b) => sort === 'title' ? a.title.localeCompare(b.title) : sort === 'category' ? a.category.localeCompare(b.category) : b.updated.localeCompare(a.updated))
}

export const RELATIONS = ['Substitui', 'Foi substituída por', 'Complementa', 'Contradiz', 'Depende de', 'Deriva de']

// Arestas de linhagem alcançáveis a partir de uma decisão, nas duas direções.
export function lineage(s, id) {
  const start = s.decisions.find(d => d.id === id)
  if (!start) return []
  const all = []
  for (const d of s.decisions.filter(d => d.p === start.p)) {
    if (d.replaces) all.push({from: d.id, type: 'Substitui', to: d.replaces})
    if (d.supersededBy) all.push({from: d.id, type: 'Foi substituída por', to: d.supersededBy})
    for (const r of d.relations || []) all.push({from: d.id, type: r.type, to: r.target})
  }
  const reached = new Set([id])
  for (let grew = true; grew;) {
    grew = false
    for (const e of all) for (const [a, b] of [[e.from, e.to], [e.to, e.from]]) if (reached.has(a) && !reached.has(b)) { reached.add(b); grew = true }
  }
  return all.filter(e => reached.has(e.from))
}

// Somente leitura: indica o que está associado, sem alterar escopo algum.
export function impact(s, id) {
  const d = s.decisions.find(x => x.id === id)
  if (!d) return {nodes: [], docs: [], requirements: []}
  const ids = new Set(d.nodes)
  const docs = s.docs.filter(x => x.p === d.p && (x.id === d.doc || x.nodes.some(n => ids.has(n))))
  return {nodes: s.nodes.filter(n => ids.has(n.id)), docs, requirements: docs.filter(x => ['Requisitos', 'PRD', 'Regras de negócio'].includes(x.category))}
}
