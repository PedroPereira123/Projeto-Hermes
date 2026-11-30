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

export function parseMemoryBindings(raw) {
  if (!raw) return null
  let value
  try { value = JSON.parse(raw) } catch { throw Error('ATLAS_MEMORY_BINDINGS precisa conter JSON válido.') }
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length > 20) throw Error('ATLAS_MEMORY_BINDINGS deve mapear até 20 identificadores para repositórios.')
  return new Map(Object.entries(value).map(([source, binding]) => {
    if (!id.test(source) || !binding || typeof binding.directory !== 'string' || !path.isAbsolute(binding.directory) ||
      !validList(binding.roots) || !binding.roots.length || !validList(binding.exclude || []) || !Array.isArray(binding.projects) ||
      !binding.projects.length || !binding.projects.every(project => typeof project === 'string' && id.test(project)) ||
      (binding.initialize && !binding.roots.includes(binding.initialize))) throw Error('Vínculo inválido em ATLAS_MEMORY_BINDINGS: ' + source)
    if (binding.repository !== undefined && !/^[\w.-]+\/[\w.-]+$/.test(binding.repository)) throw Error('Identificador de repositório inválido.')
    return [source, {source, label: String(binding.label || source).slice(0, 100), directory: binding.directory, roots: [...new Set(binding.roots)],
      projects: binding.projects, exclude: binding.exclude || [], initialize: binding.initialize, repository: binding.repository || null, includeUncommitted: binding.includeUncommitted === true}]
  }))
}

export function createMemoryApi(bindings = new Map()) {
  const providers = new Map(), snapshots = new Map()
  async function provider(binding) {
    if (!providers.has(binding.source)) {
      const pending = createGitProvider(binding.directory).catch(error => { providers.delete(binding.source); throw error })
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
      const pending = createLocalVault(binding.directory, selected.roots, {...selected, git, includeUncommitted: binding.includeUncommitted})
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
    const actual = await realpath(parent)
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
    async function type(entries, file) {
      if (!inVault(file)) return null
      const entry = entries.get(file)
      if (!entry || entry.size > 64 * 1024) return null
      const content = await git.readBlob(entry).catch(() => null)
      return content ? parseNote(file, content).type : null
    }
    for (const change of changes.slice(0, 40)) {
      const values = await Promise.all([type(before, change.previousPath || change.path), type(after, change.path)])
      change.documentTypes = [...new Set(values.filter(Boolean))]
    }
  }
  return async function memory(route, method, params, readBody) {
    const project = params.get('project'), source = params.get('source')
    if (!id.test(project || '')) throw failure('Projeto inválido.')
    const configured = [...bindings.values()].filter(binding => binding.projects.includes(project))
    if (route === 'sources' && method === 'GET') return {sources: configured.map(({source, label, roots, initialize, repository, includeUncommitted}) =>
      ({source, label, roots, initialize: initialize || null, repository, includeUncommitted}))}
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
    if (route === 'commits' && method === 'GET') return {commits: await git.history(params.get('ref') || 'HEAD')}
    if (route === 'initialize' && method === 'POST') return init(binding)
    if (route === 'compare' && method === 'GET') {
      const result = await git.compare(params.get('base'), params.get('target'), params.get('mode') || undefined)
      const visible = result.changes.filter(item => allowedCode(item.path) && (!item.previousPath || allowedCode(item.previousPath)))
      // Itens ocultos pela política continuam contados para que a lista não aparente completude.
      result.restricted = (result.restricted || 0) + result.changes.length - visible.length
      result.changes = visible
      const [before, after] = await Promise.all([git.history(result.left), git.history(result.right), documentTypes(result, git, binding, allowedCode)])
      return {...result, before, after}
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
      return {commits: await git.history(revision || 'HEAD', body.path)}
    }
    const snapshot = revision ? await local.revision(revision) : await local.refresh({force: body.force === true})
    if (route === 'document') {
      const note = snapshot.documents.find(note => note.path === body.path)
      if (!note) throw failure('Documento indisponível.', 404)
      return {document: note}
    }
    if (body.query !== undefined && (typeof body.query !== 'string' || body.query.length > 300)) throw failure('Pesquisa inválida.')
    return {documents: searchNotes(snapshot.documents, body.query).map(cleanDocument), commit: revision,
      unavailable: snapshot.unavailable, truncated: snapshot.truncated, parsed: snapshot.parsed}
  }
}
