// Conjunto de alterações por registro e mesclagem por campo (ADR-V04-003). Sem rede nem DOM.
export const COLLECTIONS = ['projects', 'nodes', 'docs', 'decisions', 'events', 'approvals', 'dependencies', 'evidence', 'integrations', 'milestones', 'agentRuns', 'snapshots', 'links', 'syncRuns', 'connections', 'presets', 'supervision', 'learningLog']
// O histórico só recebe acréscimos; estas listas guardam o mais recente primeiro.
export const APPEND_ONLY = ['events']
export const PREPENDED = ['events']
// Campos que só fazem sentido juntos: uma mudança concorrente em qualquer um deles conflita,
// para que um aceite ou uma decisão não valha para um conteúdo que o autor não viu.
export const COUPLED = {
  nodes: ['title', 'description', 'execution', 'progress', 'review', 'approval', 'requiresReview', 'criteria', 'blocked', 'reviewStale', 'acceptanceHistory'],
  approvals: ['title', 'proposal', 'justification', 'node', 'decision', 'status', 'reason', 'history'],
  decisions: ['title', 'why', 'status', 'reason', 'date', 'approver', 'effective', 'supersededBy'],
  evidence: ['title', 'ref', 'criterion', 'verification', 'verifiedBy', 'verifiedAt']
}

export function keyOf(collection, record) {
  if (collection === 'dependencies') return [record.from, record.to, record.source || 'local'].join('|')
  if (collection === 'integrations') return record.p + '|' + record.source
  return String(record.id)
}
export const recordId = (collection, project, key) => collection + '\n' + project + '\n' + key

// Ordem de chaves não importa na comparação; "undefined" equivale a campo ausente.
export function stable(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'undefined'
  if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']'
  return '{' + Object.keys(value).filter(k => value[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stable(value[k])).join(',') + '}'
}
export const same = (a, b) => stable(a) === stable(b)

export function flatten(state) {
  const result = new Map(), nodes = new Map((state.nodes || []).map(n => [n.id, n]))
  for (const collection of COLLECTIONS) for (const record of state[collection] || []) {
    // Dependências antigas não guardam o projeto: ele vem do item de destino.
    const project = collection === 'projects' ? record.id : record.p ?? nodes.get(record.to)?.p ?? ''
    const base = keyOf(collection, record)
    let key = base
    for (let copy = 2; result.has(recordId(collection, project, key)); copy++) key = base + '#' + copy
    result.set(recordId(collection, project, key), {collection, project, key, record})
  }
  return result
}

export function diffStates(base, next, versions = {}) {
  const before = flatten(base), after = flatten(next), ops = [], prepended = []
  for (const [id, {collection, project, key, record}] of after) {
    const old = before.get(id)
    if (!old) {
      ;(PREPENDED.includes(collection) ? prepended : ops).push({type: 'create', collection, project, key, record: structuredClone(record)})
      continue
    }
    const fields = Object.create(null)
    let changed = false
    for (const name of new Set([...Object.keys(old.record), ...Object.keys(record)])) {
      if (same(old.record[name], record[name])) continue
      fields[name] = {before: structuredClone(old.record[name]), after: structuredClone(record[name])}
      changed = true
    }
    if (changed) ops.push({type: 'update', collection, project, key, base: versions[id] ?? 0, fields: {...fields}})
  }
  for (const [id, {collection, project, key, record}] of before) if (!after.has(id)) ops.push({type: 'delete', collection, project, key, base: versions[id] ?? 0, record: structuredClone(record)})
  // O mais antigo é gravado primeiro, para que a leitura devolva a mesma ordem.
  return [...ops, ...prepended.reverse()]
}

// concurrent: campos que outras gravações mudaram depois da versão lida pelo autor.
export function mergeRecord(collection, current, fields, concurrent = []) {
  const record = structuredClone(current), changed = [], conflicts = [], pending = []
  const group = COUPLED[collection] || []
  for (const [name, {before, after}] of Object.entries(fields)) {
    if (same(current[name], after)) continue
    if (!same(current[name], before)) conflicts.push(name)
    else pending.push([name, after])
  }
  const groupMoved = concurrent.some(name => group.includes(name) && !(name in fields && same(current[name], fields[name].after)))
  for (const [name, after] of pending) {
    if (groupMoved && group.includes(name)) { conflicts.push(name); continue }
    if (after === undefined) delete record[name]
    else record[name] = structuredClone(after)
    changed.push(name)
  }
  return {record, changed, conflicts}
}
