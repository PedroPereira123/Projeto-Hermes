import {EXECUTION, REVIEW, APPROVAL, normalizeNode} from './states.mjs'
import {supervisionIssues} from './supervision.mjs'
import {agentRef} from './ops.mjs'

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

// AgentRun e Learning Log (B2, contratos C1 e C5). A retomada é uma sessão nova com predecessor: existe, é do mesmo
// projeto, não é a própria sessão, é da mesma conta quando o dono é agente e está pausada, interrompida ou encerrada.
// Dono agente = a sessão foi criada por uma conta de agente (o servidor grava agent = ownerAccount, C2).
const RESUMABLE = ['paused', 'interrupted', 'finished']
const agentOwned = run => agentRef(run.agent).kind === 'identity' && run.agent === run.ownerAccount
function runIssues(s, add) {
  const runs = s.agentRuns || [], here = new Map(runs.map(r => [r.p + '\u0000' + r.id, r])), anywhere = new Set(runs.map(r => r.id))
  for (const run of runs) {
    if (run.predecessor === undefined || run.predecessor === null || run.predecessor === '') continue
    const prev = here.get(run.p + '\u0000' + run.predecessor)
    if (run.predecessor === run.id) add('invalid-predecessor', run.id, 'A sessão não pode ser predecessora de si mesma')
    else if (!prev) add(anywhere.has(run.predecessor) ? 'invalid-predecessor' : 'missing-ref', run.id, anywhere.has(run.predecessor) ? 'Sessão predecessora de outro projeto' : 'Sessão predecessora inexistente: ' + run.predecessor)
    else if (agentOwned(run) && prev.ownerAccount !== run.ownerAccount) add('invalid-predecessor', run.id, 'Sessão predecessora de outra conta de agente')
    else if (!RESUMABLE.includes(prev.state)) add('invalid-predecessor', run.id, 'Sessão predecessora ainda aberta: precisa estar pausada, interrompida ou encerrada')
  }
  for (const entry of s.learningLog || []) {
    if (!entry.run) { add('missing-ref', entry.id, 'Learning Log sem sessão'); continue }
    if (here.has(entry.p + '\u0000' + entry.run)) continue
    add(anywhere.has(entry.run) ? 'invalid-learning-run' : 'missing-ref', entry.id, anywhere.has(entry.run) ? 'Learning Log cita sessão de outro projeto' : 'Learning Log cita sessão inexistente: ' + entry.run)
  }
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
  runIssues(s, add)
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
