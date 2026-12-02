import {EXECUTION, REVIEW, APPROVAL, normalizeNode} from './states.mjs'
import {supervisionIssues} from './supervision.mjs'

export function cyclic(edges) {
  const next = new Map()
  for (const e of edges) (next.get(e.from) || next.set(e.from, []).get(e.from)).push(e.to)
  const seen = new Set(), stack = new Set()
  const dfs = a => {
    if (stack.has(a)) return true
    if (seen.has(a)) return false
    seen.add(a); stack.add(a)
    if ((next.get(a) || []).some(dfs)) return true
    stack.delete(a)
    return false
  }
  return [...next.keys()].some(dfs)
}

// Devolve uma lista de problemas {code, id, message}. Lista vazia significa modelo íntegro.
export function validate(s, projectIds) {
  const issues = [], add = (code, id, message) => issues.push({code, id, message})
  const projects = new Set(projectIds), nodes = new Map()
  for (const key of ['nodes', 'docs', 'decisions', 'approvals', 'evidence', 'events']) {
    const seen = new Set()
    for (const x of s[key] || []) {
      if (x.id === undefined) continue
      if (seen.has(x.id)) add('duplicate-id', x.id, 'ID repetido em ' + key)
      seen.add(x.id)
    }
  }
  const external = new Set()
  for (const n of s.nodes) {
    nodes.set(n.id, n)
    if (!projects.has(n.p)) add('missing-ref', n.id, 'Projeto inexistente: ' + n.p)
    const ref = n.external?.nodeId
    if (ref) {
      const key = n.p + '|' + ref
      if (external.has(key)) add('duplicate-external', n.id, 'Registro externo repetido: ' + ref)
      external.add(key)
    }
  }
  for (const raw of s.nodes) {
    const parent = nodes.get(raw.parent)
    if (!parent && raw.parent !== raw.p) add(projects.has(raw.parent) ? 'cross-project' : 'missing-ref', raw.id, 'Pai inválido: ' + raw.parent)
    if (parent && parent.p !== raw.p) add('cross-project', raw.id, 'Pai pertence a outro projeto')
    if (!(Number.isFinite(raw.weight) && raw.weight > 0)) add('invalid-weight', raw.id, 'Peso deve ser maior que zero')
    const n = normalizeNode(raw)
    if (!EXECUTION[n.execution] || !REVIEW[n.review] || !APPROVAL[n.approval]) add('invalid-state', n.id, 'Estado desconhecido')
    if (n.execution !== 'executed' && n.execution !== 'cancelled' && (n.review === 'approved' || n.approval === 'approved')) add('invalid-state', n.id, 'Aceite sem execução concluída')
    if (n.execution === 'not_started' && n.progress > 0) add('invalid-state', n.id, 'Progresso em atividade não iniciada')
    if (n.progress !== null && !(n.progress >= 0 && n.progress <= 100)) add('invalid-state', n.id, 'Progresso fora de 0–100')
    const path = new Set()
    for (let x = raw; x; x = nodes.get(x.parent)) {
      if (path.has(x.id)) { add('hierarchy-cycle', raw.id, 'Ciclo hierárquico'); break }
      path.add(x.id)
    }
  }
  const internal = (s.dependencies || []).filter(d => !d.external)
  for (const d of internal) {
    const a = nodes.get(d.from), b = nodes.get(d.to)
    if (!a || !b) add('missing-ref', d.from + '>' + d.to, 'Dependência aponta para nó inexistente')
    else if (a.p !== b.p) add('cross-project', d.from + '>' + d.to, 'Dependência entre projetos')
  }
  if (cyclic(internal)) add('dependency-cycle', '', 'Dependência circular')
  const related = (item, ids, label) => {
    for (const id of ids.filter(Boolean)) {
      const n = nodes.get(id)
      if (!n) add('missing-ref', item.id, label + ' cita nó inexistente: ' + id)
      else if (n.p !== item.p) add('cross-project', item.id, label + ' cita nó de outro projeto')
    }
  }
  for (const d of s.docs || []) related(d, d.nodes || [], 'Documento')
  for (const d of s.decisions || []) related(d, d.nodes || [], 'Decisão')
  for (const a of s.approvals || []) {
    related(a, [a.node], 'Aprovação')
    if (a.decision && !(s.decisions || []).some(d => d.id === a.decision && d.p === a.p)) add('missing-ref', a.id, 'Decisão inexistente')
  }
  for (const l of s.links || []) related(l, [l.node], 'Vínculo')
  for (const e of s.evidence || []) {
    related(e, [e.node], 'Evidência')
    if (e.doc && !(s.docs || []).some(d => d.id === e.doc && d.p === e.p)) add('missing-ref', e.id, 'Documento de evidência inexistente')
  }
  issues.push(...supervisionIssues(s))
  return issues
}
