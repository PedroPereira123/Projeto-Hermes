// Esquema declarado do estado (v0.5, ADR-V05-001): toda coleção, campo, campo aninhado e valor de estado.
// É a fonte da completude da autorização: campo ausente daqui não pode ser classificado e é negado.
// Sem DOM nem rede. Os valores de estado vêm dos mesmos dicionários usados pelo domínio.
import {EXECUTION, REVIEW, APPROVAL} from './states.mjs'
import {NATURE, VERIFICATION} from './ops.mjs'

const v = {type: 'value'}                         // escalar (texto, número, booleano ou nulo)
const map = {type: 'map'}                         // mapa aberto, chaves livres (só gravado pelo servidor)
const mapOrText = {type: 'map', scalar: true}     // item que é texto (mensagem de falha) ou mapa
const mapOrList = {type: 'map', list: true}       // mapa aberto legado ou lista de mapas (campos do GitHub: ver fieldList em sync.mjs)
const obj = shape => ({type: 'object', shape})    // objeto com chaves declaradas
const arr = items => ({type: 'array', items})     // lista; itens escalares ou objetos declarados
const en = values => ({type: 'enum', values})     // valor de estado; transições são autorizadas uma a uma
const scalars = arr(v)

const criterion = obj({id: v, text: v, met: v, required: v})
const blocked = obj({reason: v, source: v})
const snapshotNode = obj({id: v, p: v, parent: v, title: v, weight: v, execution: v, review: v, approval: v, blocked, progress: v, requiresReview: v, criteria: arr(criterion)})

export const STATE_VALUES = {
  execution: Object.keys(EXECUTION),
  review: Object.keys(REVIEW),
  approval: Object.keys(APPROVAL),
  approvalStatus: ['Aguardando aprovação', 'Revisão solicitada', 'Aprovada', 'Rejeitada'],
  decisionStatus: ['Proposta', 'Em análise', 'Aprovada', 'Rejeitada', 'Substituída'],
  verification: Object.keys(VERIFICATION),
  nature: Object.keys(NATURE),
  // B2 (contrato C1): chaves legadas preservadas; três estados novos. Rótulos em ops.mjs (RUN_STATES).
  runState: ['started', 'awaiting_approval', 'awaiting_supervision', 'paused', 'interrupted', 'finished'],
  supervisionKind: ['guidance', 'intervention', 'curation', 'technical_validation'],
  curation: ['candidate'],
  flag: [true, false]
}

export const SCHEMA = {
  projects: {id: v, name: v, type: v, description: v, color: v, code: v, team: scalars, origin: v, url: v, closed: v},
  nodes: {
    id: v, p: v, parent: v, title: v, description: v, descriptionTruncated: v, kind: v, weight: v, priority: v, due: v, estimate: v, agent: v,
    execution: en(STATE_VALUES.execution), progress: v, review: en(STATE_VALUES.review), approval: en(STATE_VALUES.approval), requiresReview: en(STATE_VALUES.flag),
    blocked, criteria: arr(criterion), reviewStale: obj({at: v, reason: v, invalidated: v}),
    acceptanceHistory: arr(obj({at: v, reason: v, review: v, approval: v, execution: v})),
    external: obj({connectionId: v, createdAt: v, fingerprint: v, githubProjectId: v, issueId: v, issueNumber: v, mappedExecution: v, milestoneId: v, nodeId: v,
      ownedFields: scalars, parentIssueId: v, projectId: v, projectItemId: v, repository: v, repositoryId: v, state: v, stateReason: v, status: v, subIssuesTotal: v,
      type: v, updatedAt: v, url: v, previousIdentities: arr(map)}),
    fields: mapOrList, labels: arr(obj({name: v, color: v})), assignees: scalars, pullRequests: arr(map), commits: arr(map),
    sync: obj({state: v, reason: v, lastSeen: v}), preliminary: v, parentOutside: v, childrenOutside: v
  },
  docs: {id: v, p: v, title: v, category: v, cat: v, source: v, version: v, status: v, author: v, available: v, stale: v, content: v, created: v, updated: v, origin: v, summary: v,
    ref: obj({notionPageId: v, url: v}), refs: scalars, nodes: scalars, revisions: arr(obj({version: v, date: v, note: v}))},
  decisions: {id: v, p: v, title: v, status: en(STATE_VALUES.decisionStatus), category: v, node: v, nodes: scalars, doc: v, date: v, context: v, problem: v,
    alternatives: scalars, rejected: scalars, why: v, consequence: v, risks: scalars, proposer: v, approver: v, effective: v, evidence: scalars, replaces: v,
    relations: arr(obj({type: v, target: v})), supersededBy: v, reason: v, account: v, approverAccount: v},
  events: {id: v, p: v, node: v, title: v, date: v, by: v, source: v, nature: en(STATE_VALUES.nature), ai: v, demo: v, entity: v, before: v, after: v, reason: v, account: v},
  approvals: {id: v, p: v, node: v, kind: v, title: v, decision: v, status: en(STATE_VALUES.approvalStatus), reason: v, gate: v, priority: v, impact: v, created: v,
    proposal: v, justification: v, alternatives: scalars, consequences: v, evidenceIds: scalars, docs: scalars,
    history: arr(obj({at: v, by: v, from: v, to: v, reason: v, account: v})), account: v},
  dependencies: {from: v, to: v, p: v, source: v, external: v, resolution: v, resolved: v, title: v, url: v, state: v, stateReason: v, updatedAt: v, checkedAt: v},
  evidence: {id: v, p: v, node: v, criterion: v, doc: v, type: v, title: v, ref: v, origin: v, author: v, date: v, verification: en(STATE_VALUES.verification),
    verifiedBy: v, verifiedAt: v, externalState: v, linked: v, ci: v, commit: v, repository: v, pullRequest: v, account: v, verifiedAccount: v},
  integrations: {p: v, source: v, time: v},
  milestones: {id: v, p: v, node: v, title: v, approval: en(STATE_VALUES.approval), members: scalars, availability: v, checkedAt: v, closedAt: v, description: v, due: v,
    externalId: v, externalProgress: v, externalState: v, url: v},
  agentRuns: {id: v, p: v, agent: v, node: v, start: v, end: v, state: en(STATE_VALUES.runState), objective: v, context: scalars, actions: scalars, artifacts: scalars,
    errors: scalars, evidence: scalars, handoff: v, demo: v, ownerAccount: v, predecessor: v, lastSignal: v, declaredAt: v},
  snapshots: {id: v, p: v, label: v, date: v, kind: v, metrics: obj({execution: v, completion: v, done: v, count: v, blocked: v}), nodes: arr(snapshotNode)},
  links: {id: v, p: v, node: v, githubRef: v, notionRef: v, notionContent: v, doc: v, decision: v, evidence: v, url: v, note: v, createdAt: v, createdBy: v, removedAt: v, demo: v, account: v},
  syncRuns: {id: v, p: v, at: v, complete: v, added: v, updated: v, redacted: v, errors: scalars, changes: scalars, changed: v, summary: v},
  connections: {id: v, p: v, provider: v, mode: v, status: v, externalProjectId: v, scope: v, mapping: map, available: map,
    counts: obj({dependencies: v, hierarchyOutside: v, items: v, outOfScope: v, redacted: v}), errors: arr(mapOrText), failure: v, lastAttempt: v, lastObservedAt: v, lastSuccess: v, projectClosed: v},
  // Nenhum fluxo grava "presets": a coleção existe vazia e fica negada até ser declarada.
  presets: {id: v, p: v},
  // B2 (contratos C4 e C5): registros do supervisor e Learning Log preliminar.
  supervision: {id: v, p: v, targetAgent: v, targetRun: v, kind: en(STATE_VALUES.supervisionKind), reason: v, scope: v, result: v, at: v, account: v},
  learningLog: {id: v, p: v, run: v, problem: v, context: v, attempt: v, result: v, solution: v, refs: scalars, curation: en(STATE_VALUES.curation), at: v, account: v}
}

export const fieldSpec = (collection, field) => SCHEMA[collection]?.[field] || null

// Campos de estado e seus valores possíveis.
export function stateFields(collection) {
  return Object.entries(SCHEMA[collection] || {}).filter(([, spec]) => spec.type === 'enum').map(([field, spec]) => [field, spec.values])
}

// Caminhos aninhados declarados ("criteria[].text", "external.nodeId"); mapas abertos terminam no próprio campo.
export function declaredPaths(collection) {
  const out = new Set()
  const walk = (spec, path) => {
    out.add(path)
    if (spec.type === 'object') for (const [k, s] of Object.entries(spec.shape)) walk(s, path + '.' + k)
    if (spec.type === 'array' && spec.items.type !== 'value') walk(spec.items, path + '[]')
  }
  for (const [field, spec] of Object.entries(SCHEMA[collection] || {})) walk(spec, field)
  return out
}

// Caminhos que um valor concreto usa, para conferir contra o esquema. Mapas abertos não são percorridos.
export function valuePaths(collection, record) {
  const out = new Set()
  const walk = (spec, value, path) => {
    out.add(path)
    if (!spec || value === null || typeof value !== 'object') return
    if (spec.type === 'map') return
    if (Array.isArray(value)) { for (const item of value) if (item && typeof item === 'object') walk(spec.type === 'array' ? spec.items : null, item, path + '[]'); return }
    for (const [k, x] of Object.entries(value)) walk(spec.type === 'object' ? spec.shape[k] : null, x, path + '.' + k)
  }
  for (const [field, value] of Object.entries(record || {})) walk(fieldSpec(collection, field), value, field)
  return out
}

// Caminhos não declarados de um valor gravado pelo cliente (vazio = conforme o esquema).
export function undeclaredPaths(collection, record) {
  const declared = declaredPaths(collection)
  return [...valuePaths(collection, record)].filter(path => !declared.has(path))
}

// Validade estrutural de um registro inteiro contra o esquema declarado: campo desconhecido (inclusive
// "__proto__" como chave própria), caminho aninhado não declarado, valor de enum fora do domínio e tipo
// incompatível com a forma declarada. NÃO decide permissão: é a integridade que toda entrada de dados,
// inclusive as da autoridade do servidor (sincronização, importação, restauração), precisa cumprir.
// Valores ausentes (undefined/null) são aceitos; a obrigatoriedade é regra do domínio (validate), não do esquema.
const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const scalar = value => ['string', 'number', 'boolean'].includes(typeof value)
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key)

export function schemaIssues(collection, record) {
  const issues = []
  const add = (path, code, message) => issues.push({path, code, message: message + ' (' + collection + '.' + path + ')'})
  if (!SCHEMA[collection]) return [{path: '', code: 'collection', message: 'Coleção desconhecida (' + collection + ').'}]
  if (!plain(record)) return [{path: '', code: 'type', message: 'O registro precisa ser um objeto (' + collection + ').'}]
  const walk = (spec, value, path) => {
    if (value === undefined || value === null) return
    if (spec.type === 'value') { if (!scalar(value)) add(path, 'type', 'Esperado um valor simples'); return }
    if (spec.type === 'enum') { if (!spec.values.includes(value)) add(path, 'enum', 'Valor fora do domínio'); return }
    if (spec.type === 'map') {
      const fits = plain(value) || (spec.scalar && scalar(value)) || (spec.list && Array.isArray(value) && value.every(plain))
      if (!fits) add(path, 'type', spec.list ? 'Esperado um mapa ou uma lista de mapas' : 'Esperado um mapa')
      return
    }
    if (spec.type === 'object') {
      if (!plain(value)) { add(path, 'type', 'Esperado um objeto'); return }
      for (const [key, inner] of Object.entries(value)) {
        if (!own(spec.shape, key)) add(path + '.' + key, 'unknown', 'Campo não declarado')
        else walk(spec.shape[key], inner, path + '.' + key)
      }
      return
    }
    if (spec.type === 'array') {
      if (!Array.isArray(value)) { add(path, 'type', 'Esperada uma lista'); return }
      value.forEach(item => { if (item === undefined || item === null) add(path + '[]', 'type', 'Item ausente'); else walk(spec.items, item, path + '[]') })
    }
  }
  for (const [field, value] of Object.entries(record)) {
    if (!own(SCHEMA[collection], field)) add(field, 'unknown', 'Campo não declarado')
    else walk(SCHEMA[collection][field], value, field)
  }
  return issues
}

export const describeIssues = issues => issues[0]?.message || ''
