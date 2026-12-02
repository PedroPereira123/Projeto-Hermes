// Migração de estados e backups das versões anteriores (ADR-V04-004). A origem nunca é alterada.
import {createHash} from 'node:crypto'
import {createStore, VERSION} from '../../dist/domain/store.mjs'
import {COLLECTIONS, flatten, recordId} from '../../dist/domain/changes.mjs'
import {validate} from '../../dist/domain/validate.mjs'
import {schemaIssues} from '../../dist/domain/schema.mjs'
import {seed} from '../../dist/model.mjs'
import {REFERENCES, RECORD_COLLECTIONS} from './schema.mjs'

const LIMIT = 20 * 1024 * 1024
const digest = text => createHash('sha256').update(String(text)).digest('hex')
const invalid = message => Object.assign(Error(message), {status: 422, code: 'invalid_backup'})

// Validade estrutural (A-02): enum, campo, aninhado e tipo conforme o esquema declarado. É integridade, não
// permissão: vale para qualquer arquivo importado, inclusive o do proprietário. Um registro inválido recusa o arquivo.
export function assertStructure(state) {
  for (const collection of COLLECTIONS) for (const record of state[collection]) {
    const [issue] = schemaIssues(collection, record)
    if (issue) throw invalid('Registro inválido em ' + collection + (record?.id ? ' "' + record.id + '"' : '') + ': ' + issue.message)
  }
}

// A leitura reaproveita a da interface: migra versões antigas, recusa o que é inseguro ou inconsistente.
function parse(text) {
  if (typeof text !== 'string' || text.length > LIMIT) throw Error('Arquivo ausente ou acima do limite de 20 MB.')
  let data
  try { data = JSON.parse(text) } catch { throw Error('O conteúdo não é um JSON válido.') }
  const isBackup = data?.format === 'atlas-backup'
  if (!isBackup && (data?.format || !Array.isArray(data?.nodes))) throw Error('O conteúdo não é um backup nem um estado do Atlas.')
  let state
  try { state = createStore({getItem: () => null, setItem() {}, removeItem() {}}, seed).importBackup(isBackup ? text : JSON.stringify({format: 'atlas-backup', state: data})) }
  // Forma fora do esperado (por exemplo uma lista onde o modelo espera texto) derruba o leitor com TypeError: vira recusa, nunca erro interno.
  catch (error) { throw error.status ? error : invalid(error.message) }
  for (const collection of COLLECTIONS) state[collection] ??= []
  if (!state.projects.length) throw Error('O estado não contém projetos.')
  assertStructure(state)
  return {state, source: isBackup ? 'backup' : 'estado'}
}

// Separa o que quebraria a integridade referencial. Repete até estabilizar, porque a retirada se propaga.
function partition(state) {
  const items = flatten(state), incompatible = []
  const projects = new Set(state.projects.map(p => p.id))
  const reject = (id, reason) => {
    const item = items.get(id)
    items.delete(id)
    incompatible.push({collection: item.collection, project: item.project, key: item.key, reason, record: item.record})
  }
  for (const [id, item] of items) if (item.collection !== 'projects' && !projects.has(item.project)) reject(id, 'O projeto do registro não existe no arquivo.')
  for (let changed = true; changed;) {
    changed = false
    for (const [id, {collection, project, record}] of items) for (const [target, pick] of Object.values(REFERENCES[collection] || {})) {
      const reference = pick({...record, p: project})
      if (reference && !items.has(recordId(target, project, reference))) {
        reject(id, 'Referência inexistente neste projeto: ' + reference)
        changed = true
        break
      }
    }
  }
  const clean = {version: VERSION}
  for (const collection of COLLECTIONS) clean[collection] = []
  for (const {collection, record} of items.values()) clean[collection].push(record)
  return {clean, incompatible}
}

const only = (state, ids) => {
  const result = {version: VERSION, projects: state.projects.filter(p => ids.has(p.id))}
  const nodes = new Map(state.nodes.map(n => [n.id, n]))
  for (const collection of RECORD_COLLECTIONS) result[collection] = state[collection].filter(record => ids.has(record.p ?? nodes.get(record.to)?.p))
  return result
}

// Estado pronto para substituir o atual (restauração por arquivo).
export function readImport(text) {
  try {
    const {clean, incompatible} = partition(parse(text).state)
    return {state: clean, quarantined: incompatible.length}
  } catch (error) { throw Object.assign(Error('Backup recusado: ' + error.message), {status: 422, code: 'invalid_backup'}) }
}

export function previewMigration(repo, text, {visible} = {}) {
  const hash = digest(text)
  try {
    const {state, source} = parse(text)
    const {clean, incompatible} = partition(state)
    const existing = new Set(repo.projectIds())
    const projects = clean.projects.map(project => {
      const part = only(clean, new Set([project.id]))
      return {id: project.id, name: String(project.name || project.id), origin: project.origin || 'demo', exists: existing.has(project.id), replaceable: !visible || visible.includes(project.id),
        counts: Object.fromEntries(RECORD_COLLECTIONS.map(c => [c, part[c].length]).filter(([, n]) => n))}
    })
    return {ok: true, hash, source, alreadyImported: !!repo.imported(hash), projects, incompatible: incompatible.map(({record, ...x}) => x),
      warnings: validate(clean, clean.projects.map(p => p.id)).slice(0, 100)}
  } catch (error) {
    return {ok: false, hash, error: error.message, projects: [], incompatible: [], warnings: []}
  }
}

export function applyMigration(repo, text, {hash, replace = [], userId = null, onImported} = {}) {
  const actual = digest(text)
  if (hash !== actual) throw Object.assign(Error('Gere a prévia deste mesmo conteúdo antes de aplicar.'), {status: 409})
  const {state} = parse(text)
  if (repo.imported(actual) && !replace.length) return {status: 'already_imported', hash: actual, imported: [], kept: state.projects.map(p => p.id), quarantined: 0, backup: null}
  const {clean, incompatible} = partition(state)
  const existing = new Set(repo.projectIds())
  const replacing = replace.filter(id => existing.has(id) && clean.projects.some(p => p.id === id))
  const imported = clean.projects.map(p => p.id).filter(id => !existing.has(id) || replacing.includes(id))
  const kept = clean.projects.map(p => p.id).filter(id => !imported.includes(id))
  const report = {status: 'applied', hash: actual, imported, kept, quarantined: incompatible.length, backup: null}
  repo.importProjects(only(clean, new Set(imported)), {replace: replacing, userId, record: backup => {
    report.backup = backup
    const first = !repo.imported(actual)
    repo.run('INSERT OR REPLACE INTO imports (hash, at, user_id, report) VALUES (?, ?, ?, ?)', actual, new Date().toISOString(), userId, JSON.stringify(report))
    if (first) for (const item of incompatible) repo.run('INSERT INTO quarantine (import_hash, project_id, collection, key, reason, body) VALUES (?, ?, ?, ?, ?, ?)', actual, item.project || null, item.collection, item.key, item.reason, JSON.stringify(item.record))
    onImported?.(imported)
  }})
  return report
}
