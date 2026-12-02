import {mkdir, writeFile, readdir, lstat, realpath} from 'node:fs/promises'
import path from 'node:path'
import {createGitProvider} from '../git/local.mjs'
import {createLocalVault} from './local.mjs'
import {parseNote, searchNotes} from './document.mjs'
import {excluded, failure, inside, isMarkdown, safePath} from './paths.mjs'

const id = /^[\w-]{1,100}$/
const validList = list => Array.isArray(list) && list.length <= 32 && list.every(safePath)
const categories = ['00 - Overview', '01 - Requirements', '02 - Architecture', '03 - Decisions', '04 - Development', '05 - Tests', '06 - Audits', '07 - Experiments', '08 - Evidence', '09 - Handoffs', '10 - Checkpoints', '11 - Releases', '12 - External References', 'assets']
const cleanDocument = ({body, content, metadata, ...note}) => note

// `root`: raiz da instância, usada só para perfis de máquina (raízes relativas). ATLAS_MEMORY_BINDINGS continua exigindo absoluto.
export function parseMemoryBindings(raw, {root} = {}) {
  if (!raw) return null
  let value
  try { value = JSON.parse(raw) } catch { throw Error('ATLAS_MEMORY_BINDINGS precisa conter JSON válido.') }
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length > 20) throw Error('ATLAS_MEMORY_BINDINGS deve mapear até 20 identificadores para repositórios.')
  return new Map(Object.entries(value).map(([source, binding]) => {
    if (root && binding && typeof binding.directory === 'string' && binding.directory && !path.isAbsolute(binding.directory)) binding = {...binding, directory: path.resolve(root, binding.directory)}
    if (!id.test(source) || !binding || typeof binding.directory !== 'string' || !path.isAbsolute(binding.directory) ||
      !validList(binding.roots) || !binding.roots.length || !validList(binding.exclude || []) || !Array.isArray(binding.projects) ||
      !binding.projects.length || !binding.projects.every(project => typeof project === 'string' && id.test(project)) ||
      (binding.initialize && !binding.roots.includes(binding.initialize))) throw Error('Vínculo inválido em ATLAS_MEMORY_BINDINGS: ' + source)
    if (binding.repository !== undefined && !/^[\w.-]+\/[\w.-]+$/.test(binding.repository)) throw Error('Identificador de repositório inválido.')
    const trust = binding.trust === undefined ? 'local' : binding.trust
    // Estrito: sem conteúdo não commitado e sem escrita.
    if (!['local', 'strict'].includes(trust) || (trust === 'strict' && binding.includeUncommitted === true)) throw Error('Vínculo inválido em ATLAS_MEMORY_BINDINGS: ' + source + ' (trust).')
    return [source, {source, label: String(binding.label || source).slice(0, 100), directory: binding.directory, roots: [...new Set(binding.roots)], trust,
      projects: binding.projects, exclude: binding.exclude || [], initialize: trust === 'strict' ? undefined : binding.initialize, repository: binding.repository || null, includeUncommitted: binding.includeUncommitted === true}]
  }))
}

export function createMemoryApi(bindings = new Map()) {
  const providers = new Map(), snapshots = new Map()
  async function provider(binding) {
    if (!providers.has(binding.source)) {
      const pending = createGitProvider(binding.directory, {strict: binding.trust === 'strict'}).catch(error => { providers.delete(binding.source); throw error })
      providers.set(binding.source, pending)
    }
    return providers.get(binding.source)
  }
  function selection(binding, roots, exclude) {
    if (!validList(roots) || !roots.length || roots.some(root => !binding.roots.includes(root)) || !validList(exclude)) throw failure('Selecione raízes documentais autorizadas.')
    return {roots: [...new Set(roots)].sort(), exclude: [...new Set([...binding.exclude, ...exclude])].sort()}
  }
  async function vault(binding, selected, git) {
    const key = JSON.stringify([binding.source, selected])
    if (!snapshots.has(key)) {
      const pending = createLocalVault(binding.directory, selected.roots, {...selected, git, includeUncommitted: binding.includeUncommitted, strict: binding.trust === 'strict'})
        .catch(error => { snapshots.delete(key); throw error })
      if (snapshots.size >= 3) snapshots.delete(snapshots.keys().next().value)
      snapshots.set(key, pending)
    }
    return snapshots.get(key)
  }
  async function init(binding) {
    if (!binding.initialize) throw failure('Inicialização não autorizada para esta fonte.', 403)
    const root = await realpath(binding.directory)
    const folder = path.join(root, binding.initialize), parent = path.dirname(folder)
    const actual = await realpath(parent).catch(error => {
      if (error.code === 'ENOENT') throw failure('A pasta-pai de ' + binding.initialize + ' não existe. Crie-a antes de inicializar o vault.', 409)
      throw error
    })
    if (!inside(root, actual) || path.relative(parent, actual)) throw failure('Pasta fora da raiz autorizada.')
    try { await mkdir(folder) } catch (error) { if (error.code !== 'EEXIST') throw error }
    const info = await lstat(folder)
    if (!info.isDirectory() || info.isSymbolicLink() || (await readdir(folder)).length) throw failure('A pasta precisa estar vazia para inicializar.', 409)
    if (path.relative(folder, await realpath(folder))) throw failure('Pasta fora da raiz autorizada.')
    await writeFile(path.join(folder, 'INDEX.md'), '# Índice do vault\n', {flag: 'wx'})
    for (const category of categories) await mkdir(path.join(folder, category))
    return {root: binding.initialize}
  }
  async function documentTypes(result, git, binding, allowedCode) {
    if (!result.from) return
    const inVault = file => isMarkdown(file || '') && allowedCode(file) && binding.roots.some(root => file.startsWith(root + '/'))
    const changes = result.changes.filter(change => inVault(change.path) || inVault(change.previousPath))
    if (!changes.length) return
    result.classificationsLimited = changes.length > 40
    const tree = async commit => new Map((await git.tree(commit, binding.roots)).map(entry => [entry.path, entry]))
    const [before, after] = await Promise.all([tree(result.from), tree(result.right)])
    const pick = (entries, file) => {
      const entry = inVault(file) ? entries.get(file) : null
      return entry && entry.size <= 64 * 1024 ? entry : null
    }
    // Uma leitura em lote por lado da comparação.
    const sample = changes.slice(0, 40).map(change => ({change, left: pick(before, change.previousPath || change.path), right: pick(after, change.path)}))
    const [leftContents, rightContents] = await Promise.all(['left', 'right'].map(side => git.readBlobs(sample.map(item => item[side]).filter(Boolean))))
    const type = (contents, entry) => {
      const content = entry && contents.get(entry.path)?.content
      return content ? parseNote(entry.path, content).type : null
    }
    for (const {change, left, right} of sample) change.documentTypes = [...new Set([type(leftContents, left), type(rightContents, right)].filter(Boolean))]
  }
  const pageNumber = (value, fallback, min, max) => {
    const number = value === undefined || value === null || value === '' ? fallback : Number(value)
    if (!Number.isInteger(number) || number < min || number > max) throw failure('Paginação inválida.')
    return number
  }
  return async function memory(route, method, params, readBody, {signal} = {}) {
    const project = params.get('project'), source = params.get('source')
    if (!id.test(project || '')) throw failure('Projeto inválido.')
    const configured = [...bindings.values()].filter(binding => binding.projects.includes(project))
    if (route === 'sources' && method === 'GET') return {sources: configured.map(({source, label, roots, initialize, repository, includeUncommitted, trust}) =>
      ({source, label, roots, initialize: initialize || null, repository, includeUncommitted, trust: trust || 'local'}))}
    const binding = configured.find(item => item.source === source)
    if (!binding) throw failure('Fonte não autorizada para o projeto.', 404)
    const git = await provider(binding)
    const allowedCode = file => safePath(file) && !excluded(file, binding.exclude)
    if (route === 'git' && method === 'GET') {
      const result = await git.overview()
      result.status = result.status.filter(item => allowedCode(item.path))
      return result
    }
    if (route === 'checkpoint' && method === 'GET') return git.checkpoint(params.get('commit'))
    const paging = () => ({offset: pageNumber(params.get('offset'), 0, 0, 1000000), limit: pageNumber(params.get('limit'), 50, 1, 200)})
    if (route === 'commits' && method === 'GET') {
      const page = paging()
      const commits = await git.history(params.get('ref') || 'HEAD', undefined, page)
      return {commits, ...page, hasMore: commits.length === page.limit}
    }
    if (route === 'initialize' && method === 'POST') return init(binding)
    if (route === 'compare' && method === 'GET') {
      const result = await git.compare(params.get('base'), params.get('target'), params.get('mode') || undefined)
      const visible = result.changes.filter(item => allowedCode(item.path) && (!item.previousPath || allowedCode(item.previousPath)))
      // Itens ocultos pela política continuam contados para que a lista não aparente completude.
      result.restricted = (result.restricted || 0) + result.changes.length - visible.length
      result.changes = visible
      const [before, after, exclusive] = await Promise.all([git.history(result.left), git.history(result.right), git.exclusive(result.left, result.right, {offset: params.get('offset') ?? 0, limit: params.get('limit') ?? 200}), documentTypes(result, git, binding, allowedCode)])
      const lastFetch = await git.lastFetch()
      return {...result, before, after, exclusive,
        provenance: {repository: binding.repository, source: binding.source, trust: binding.trust || 'local', baseRef: params.get('base'), targetRef: params.get('target'), computedAt: new Date().toISOString(), lastFetch}}
    }
    if (route === 'change' && method === 'GET') {
      const result = await git.compare(params.get('base'), params.get('target'), params.get('mode') || undefined)
      const change = result.changes.find(item => item.path === params.get('path'))
      if (!change || !allowedCode(change.path) || (change.previousPath && !allowedCode(change.previousPath))) throw failure('Alteração indisponível.', 404)
      const {path: file, previousPath} = change
      const leftPath = previousPath || file
      const read = async (commit, name) => {
        if (!isMarkdown(name)) return null
        try { return parseNote(name, await git.read(commit, name), {source: 'git', commit}) }
        catch (error) { if ([404, 413, 415].includes(error.status)) return null; throw error }
      }
      const [before, after, patch] = await Promise.all([
        change.change === 'A' ? null : read(result.from, leftPath), change.change === 'D' ? null : read(result.right, file),
        change.added === null ? null : git.patch(result.from, result.right, file, previousPath).catch(error => { if (error.status === 413) return null; throw error })
      ])
      return {change, before, after, patch, from: result.from, to: result.right}
    }
    if (!['catalog', 'document', 'history'].includes(route) || method !== 'POST') throw failure('Rota inexistente.', 404)
    const body = await readBody()
    const selected = selection(binding, body.roots, body.exclude || [])
    const local = await vault(binding, selected, git)
    const revision = body.ref ? await git.resolve(body.ref) : null
    if (route === 'history') {
      if (!local.allowed(body.path) || !isMarkdown(body.path)) throw failure('Documento indisponível.', 404)
      const page = {offset: pageNumber(body.offset, 0, 0, 1000000), limit: pageNumber(body.limit, 50, 1, 200)}
      const commits = await git.history(revision || 'HEAD', body.path, page)
      return {commits, ...page, hasMore: commits.length === page.limit}
    }
    const offset = pageNumber(body.offset, 0, 0, 1000000), size = pageNumber(body.limit, 1000, 1, 1000)
    const snapshot = revision ? await local.revision(revision, {signal}) : await local.refresh({force: body.force === true, signal})
    if (route === 'document') {
      const note = snapshot.documents.find(note => note.path === body.path)
      if (!note) throw failure('Documento indisponível.', 404)
      return {document: note}
    }
    if (body.query !== undefined && (typeof body.query !== 'string' || body.query.length > 300)) throw failure('Pesquisa inválida.')
    const matches = searchNotes(snapshot.documents, body.query)
    return {documents: matches.slice(offset, offset + size).map(cleanDocument), total: matches.length, offset, hasMore: offset + size < matches.length, commit: revision,
      unavailable: snapshot.unavailable, truncated: snapshot.truncated, parsed: snapshot.parsed}
  }
}
