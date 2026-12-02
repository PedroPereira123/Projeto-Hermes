// Persistência versionada. Qualquer objeto com getItem/setItem/removeItem serve de backend.
import {normalizeNode} from './states.mjs'
import {validate} from './validate.mjs'

export const VERSION = 3, KEY = 'atlas-v2', LEGACY_KEY = 'atlas-v1', CORRUPT_KEY = 'atlas-corrupt-backup'
const COLLECTIONS = ['nodes', 'docs', 'decisions', 'events', 'approvals', 'dependencies', 'evidence', 'integrations']
const EXTRA = ['projects', 'milestones', 'agentRuns', 'snapshots', 'links', 'syncRuns', 'connections', 'presets', 'supervision', 'learningLog']

const isShape = s => !!s && typeof s === 'object' && COLLECTIONS.every(k => Array.isArray(s[k])) &&
  s.nodes.every(n => n && typeof n.id === 'string' && typeof n.p === 'string' && typeof n.parent === 'string' && typeof n.title === 'string')

// v1 → v3. Edições do usuário prevalecem; a semente só completa o que não existia.
export function migrate(input, seed) {
  if (!isShape(input)) throw Error('Estrutura de estado irreconhecível')
  if (input.version === VERSION) return input
  if (input.version > VERSION) throw Error('Estado criado por uma versão mais nova')
  // v2 → v3 (B2): só acrescenta as coleções novas, vazias. Nada é regravado nem completado pela semente.
  if (input.version === 2) {
    const s = structuredClone(input)
    for (const k of EXTRA) s[k] ??= []
    s.version = VERSION
    return s
  }
  const base = seed ? seed() : null, s = structuredClone(input)
  s.version = VERSION
  s.nodes = s.nodes.map(raw => {
    const {status, ...n} = normalizeNode(raw)
    return n
  })
  s.evidence = s.evidence.map((e, i) => ({id: e.id || 'evd-v1-' + i, type: 'Documento', origin: 'Local', author: 'Diretor', date: null, ref: '', criterion: null, verification: 'declared', ...e}))
  s.events = s.events.map((e, i) => ({id: e.id || 'ev-v1-' + i, nature: e.ai ? 'ai_suggestion' : 'fact', ...e}))
  for (const k of EXTRA) s[k] ??= []
  if (base) {
    for (const k of ['docs', 'decisions']) s[k] = [...s[k].map(x => ({...base[k].find(b => b.id === x.id), ...x})), ...base[k].filter(b => !s[k].some(x => x.id === b.id))]
    for (const k of ['projects', 'milestones', 'agentRuns', 'links']) if (!s[k].length) s[k] = base[k]
  }
  return s
}

// Identificadores vão para atributos e rotas, então só aceitam caracteres inertes.
const SAFE_ID = /^(?:ext:[\w.:#\/?-]{1,200}|[\w.:#\/-]{1,200})$/
const REFERENCES = ['id', 'p', 'parent', 'node', 'doc', 'decision', 'from', 'to', 'target', 'replaces', 'supersededBy']
// Só os identificadores do próprio modelo são checados. Metadados externos (campos, histórico,
// labels) têm chaves e valores livres e são sempre escapados na exibição.
export function assertRecord(record) {
  if (!record || typeof record !== 'object') return
  for (const key of REFERENCES) {
    const v = record[key]
    // Dependências externas guardam "ext:dono/repo#1".
    if (typeof v === 'string' && v && !SAFE_ID.test(v)) throw Error('Identificador inseguro em ' + key)
  }
  for (const key of ['nodes', 'members', 'evidenceIds', 'docs', 'refs']) for (const v of Array.isArray(record[key]) ? record[key] : []) {
    if (typeof v !== 'string') assertRecord(v)
    else if (!SAFE_ID.test(v)) throw Error('Identificador inseguro em ' + key)
  }
  for (const key of ['criteria', 'relations']) for (const v of Array.isArray(record[key]) ? record[key] : []) assertRecord(v)
}
export function assertSafe(state) {
  for (const key of [...COLLECTIONS, ...EXTRA]) for (const record of Array.isArray(state[key]) ? state[key] : []) assertRecord(record)
}

// Identidade do estado: muda quando ele é substituído por inteiro (restauração ou importação).
// Respostas pedidas a um estado anterior são descartadas. Ausente em estados nunca substituídos.
const replacing = state => ({...state, epoch: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)})

export function createStore(storage, seed) {
  const parse = text => {
    const state = migrate(JSON.parse(text), seed)
    assertSafe(state)
    const fatal = validate(state, state.projects.map(p => p.id)).filter(i => ['duplicate-id', 'hierarchy-cycle', 'cross-project'].includes(i.code))
    if (state.projects.length && fatal.length) throw Error('Estado inconsistente: ' + fatal[0].message)
    return state
  }
  // Estado ilegível cuja cópia não coube: gravar por cima apagaria o único original.
  let held = null
  return {
    unrecovered: () => held,
    discardUnrecovered() { held = null },
    load() {
      const current = storage.getItem(KEY), legacy = current === null ? storage.getItem(LEGACY_KEY) : null
      const text = current ?? legacy
      if (text === null) { held = null; return {state: seed(), status: 'new'} }
      try {
        const state = parse(text)
        held = null
        return {state, status: legacy ? 'migrated' : 'loaded'}
      } catch (error) {
        try { storage.setItem(CORRUPT_KEY, text); held = null } catch { held = text }
        return {state: seed(), status: 'recovered', backupSaved: held === null, error: error.message}
      }
    },
    save(state) {
      if (held !== null) throw Object.assign(Error('Gravação suspensa para preservar o estado original'), {code: 'unrecovered'})
      storage.setItem(KEY, JSON.stringify(state))
    },
    reset() { held = null; const state = replacing(seed()); this.save(state); return state },
    exportBackup(state) { return JSON.stringify({format: 'atlas-backup', version: VERSION, exportedAt: new Date().toISOString(), state}, null, 2) },
    importBackup(text) {
      const data = JSON.parse(text)
      if (data?.format !== 'atlas-backup') throw Error('Arquivo não é um backup do Atlas')
      return replacing(parse(JSON.stringify(data.state)))
    }
  }
}
