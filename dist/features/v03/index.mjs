import {app, esc, head, link, download} from '../../ui/core.mjs'
import {zip} from '../../ui/zip.mjs'
import {branchPackage} from '../../domain/branch-memory.mjs'
import {memoryRequest} from './client.mjs'
import {control, sourceView, memoryView} from './memory-view.mjs'
import {branchView} from './branch-view.mjs'

const states = new Map()
const names = {memory: 'Atlas Memory', branches: 'Branch Intelligence'}
const prefKey = 'atlas-v03-source:'
export const featurePage = () => head(app.project.name, names[app.area]) + '<div id="atlas-v03" class="v03"></div>'

function getState(project) {
  if (!states.has(project)) {
    let binding
    try { binding = JSON.parse(localStorage.getItem(prefKey + project)) } catch {}
    states.set(project, {binding})
  }
  return states.get(project)
}

export function relatedMemoryLink(node) {
  const external = node?.external
  if (!external || !(external.nodeId || external.repository && external.issueNumber)) return ''
  return '<p>' + link('memory', 'Consultar documentos da Issue no Atlas Memory', 'issue:' + node.id, 'textlink') + '</p>'
}

export function mountV03() {
  const root = document.getElementById('atlas-v03')
  if (!root) return
  const project = app.p, area = app.area, state = getState(project)
  const issue = app.id.startsWith('issue:') ? app.s.nodes.find(node => node.p === project && node.id === app.id.slice(6))?.external : null
  state.issue = issue ? {nodeId: issue.nodeId, repository: issue.repository, number: issue.issueNumber} : null
  const source = () => state.sources?.find(item => item.source === state.source) || state.sources?.[0]
  const associated = () => state.binding?.source && state.binding.source === source()?.source
  const req = (route, options = {}) => memoryRequest(route, {project, source: source()?.source, ...options})
  const withVault = (route, body) => {
    if (!associated()) throw Error('Associe a fonte documental primeiro.')
    return req(route, {body: {roots: state.binding.roots, exclude: state.binding.exclude, ref: state.catalog?.commit || state.ref || null, ...body}})
  }
  function render(focus) {
    if (!root.isConnected) return
    const action = focus?.dataset?.v03
    const value = focus?.value
    const form = focus?.closest('form')?.dataset.v03Form
    root.innerHTML = (state.error ? '<p role="alert">' + esc(state.error) + '</p>' : '') +
      (state.notice ? '<p role="status">' + esc(state.notice) + '</p>' : '') +
      (state.busy ? '<p role="status">Consultando fonte…</p>' : '') + sourceView(state) +
      (state.locked || !source() ? '' : area === 'branches' ? branchView(state) :
        associated() ? memoryView(state, app.s.nodes.filter(node => node.p === project)) : '')
    if (action) [...root.querySelectorAll('[data-v03]')].find(element => element.dataset.v03 === action && element.value === value)?.focus()
    else if (form) [...root.querySelectorAll('[data-v03-form]')].find(element => element.dataset.v03Form === form)?.querySelector('input, select, button')?.focus()
  }
  async function run(fn, focus) {
    if (state.busy) return
    state.busy = true
    state.error = state.notice = null
    const busy = document.createElement('p')
    busy.setAttribute('role', 'status')
    busy.textContent = 'Consultando fonte…'
    root.prepend(busy)
    try { await fn() } catch (error) {
      if (error.status === 401) state.locked = true
      else if (error.code === 'memory_disabled' || (error.status === 404 && !state.sources)) state.disabled = true
      else state.error = error.message
    } finally {
      state.busy = false
      if (root.isConnected) render(focus)
      else state.changed?.()
    }
  }
  state.changed = () => { if (root.isConnected) render() }
  async function loadSources() {
    state.sources = (await req('sources')).sources
    if (state.sources.some(item => item.source === state.binding?.source)) {
      state.source = state.binding.source
      state.roots = state.binding.roots
      state.exclude = state.binding.exclude
    }
    if (area === 'branches' && source()) await loadGit()
    if (area === 'memory' && associated()) await loadCatalog()
  }
  async function loadGit() {
    state.git = await req('git')
    state.git.moreCommits = state.git.commits.length === 50
  }
  async function loadCatalog(force = false) {
    state.catalog = await withVault('catalog', {ref: state.ref || null, query: state.query || '', force})
    if (state.note && (state.note.commit !== state.catalog.commit || force)) state.note = null
    state.history = null
  }
  async function openNote(file) {
    state.note = (await withVault('document', {path: file})).document
    state.history = null
  }
  function saveBinding() {
    try { localStorage.setItem(prefKey + project, JSON.stringify(state.binding)) } catch {}
  }
  const buttons = {
    'load-sources': loadSources, 'load-git': loadGit,
    'more-commits': async () => {
      const page = await req('commits', {params: {ref: state.git.commit, offset: String(state.git.commits.length), limit: '50'}})
      state.git.commits = [...state.git.commits, ...page.commits]
      state.git.moreCommits = page.hasMore
    },
    reconcile: () => loadCatalog(true), note: openNote,
    reading: () => { state.reading = !state.reading },
    'clear-issue': () => { state.issue = null; location.hash = linkHash(project, 'memory') },
    history: async () => { state.history = (await withVault('history', {path: state.note.path})).commits },
    checkpoint: async commit => { state.checkpoint = await req('checkpoint', {params: {commit}}) },
    historical: async ref => { const file = state.note.path; state.ref = ref; state.note = null; await loadCatalog(); await openNote(file) },
    tab: tab => { state.tab = tab; state.detail = null; state.filter = ''; state.commitDetails = null },
    'pick-ref': target => { state.target = target },
    'inspect-commit': async ref => {
      state.commitDetails = (await req('commits', {params: {ref}})).commits
      if (state.comparison) state.tab = 'commits'
    },
    change: async path => {
      const comparison = state.comparison
      state.detail = await req('change', {params: {base: comparison.left, target: comparison.right, mode: comparison.mode, path}})
      state.diffPart = 'patch'
    },
    'context-target': ref => {
      state.ref = ref
      state.query = ''
      state.catalog = state.note = null
      location.hash = linkHash(project, 'memory')
    },
    'diff-part': part => { state.diffPart = part }
  }
  const forms = {
    session: async values => {
      await req('session', {body: {key: values.get('key')}})
      state.locked = false
      await loadSources()
    },
    source: async (values, submitter) => {
      const src = source()
      const roots = values.getAll('root'), exclude = values.get('exclude').split(',').map(x => x.trim()).filter(Boolean)
      if (!roots.length) throw Error('Selecione ao menos uma raiz documental.')
      state.roots = roots
      state.exclude = exclude
      const preview = await req('catalog', {body: {roots, exclude}})
      if (submitter?.value === 'preview') { state.preview = preview; return }
      state.binding = {source: src.source, roots, exclude}
      saveBinding()
      state.catalog = preview
      state.preview = null
      state.ref = state.query = ''
      state.note = null
      state.notice = 'Fonte associada ao projeto.'
      if (!state.git) await loadGit()
    },
    initialize: async values => {
      if (!values.has('confirm')) throw Error('Confirme a criação da estrutura do vault.')
      const result = await req('initialize', {body: {}})
      state.notice = 'Vault inicializado em ' + result.root + '.'
    },
    search: async values => {
      state.ref = values.get('ref').trim()
      state.query = values.get('query').trim()
      state.group = values.get('group')
      state.order = values.get('order')
      await loadCatalog()
    },
    compare: async values => {
      state.base = values.get('base').trim()
      state.target = values.get('target').trim()
      state.mode = values.get('mode')
      state.comparison = await req('compare', {params: {base: state.base, target: state.target, mode: state.mode}})
      state.detail = state.commitDetails = null
      state.tab = 'overview'
    },
    filter: values => { state.filter = values.get('filter').trim() },
    export: async values => {
      if (!values.has('ack')) throw Error('Confirme a revisão do conteúdo selecionado.')
      const paths = values.getAll('document')
      if (paths.length > 20) throw Error('Escolha até 20 documentos.')
      const documents = []
      const commit = state.catalog.commit
      const limit = Number(values.get('maxChars'))
      let loaded = 0
      for (const path of paths) {
        const result = await withVault('document', {path, ref: commit})
        documents.push(result.document)
        loaded += result.document.content.length
        if (loaded > 2 * 1024 * 1024) throw Error('A seleção excede 2 MB. Reduza a quantidade de documentos.')
      }
      const result = branchPackage({project, repository: source().repository, ref: state.ref, commit,
        profile: values.get('profile'), documents, comparison: state.comparison, includeCommits: values.has('commits'),
        selectedDiff: values.has('diff') ? state.detail : null, maxChars: limit})
      const base = 'atlas-contexto-' + commit.slice(0, 12)
      const json = JSON.stringify(result.json, null, 2), manifest = JSON.stringify(result.manifest, null, 2)
      switch (values.get('format')) {
        case 'md': download(base + '.md', result.markdown, 'text/markdown'); break
        case 'json': download(base + '.json', json, 'application/json'); break
        case 'manifest': download(base + '-manifesto.json', manifest, 'application/json'); break
        case 'zip': download(base + '.zip', zip([{name: 'context.md', text: result.markdown}, {name: 'context.json', text: json}, {name: 'manifest.json', text: manifest}]), 'application/zip'); break
      }
      state.notice = 'Contexto exportado · ' + result.manifest.documents.length + ' incluídos · ' + result.manifest.omitted.length + ' omitidos · ' +
        result.manifest.redactions + ' ocultação(ões) de padrões de segredo, sem garantia de que não reste nenhum.'
    }
  }
  root.addEventListener('click', event => {
    const action = event.target.closest('[data-v03]')
    if (!action || !Object.hasOwn(buttons, action.dataset.v03)) return
    event.stopPropagation()
    void run(() => buttons[action.dataset.v03](action.value), action)
  })
  root.addEventListener('submit', event => {
    const form = event.target
    const handle = forms[form.dataset.v03Form]
    if (typeof handle !== 'function') return
    event.preventDefault()
    event.stopPropagation()
    const values = new FormData(form)
    void run(() => handle(values, event.submitter), form.querySelector('input, select, button'))
  })
  root.addEventListener('change', event => {
    if (state.busy) return
    if (!event.target.matches('[data-v03-form="source"] select[name="source"]')) return
    state.source = event.target.value
    state.roots = associated() ? state.binding.roots : undefined
    state.exclude = associated() ? state.binding.exclude : []
    state.preview = state.git = state.comparison = state.detail = state.note = state.catalog = null
    render(event.target)
    if (area === 'branches') void run(loadGit)
    if (area === 'memory' && associated()) void run(loadCatalog)
  })
  render()
  if (!state.sources && !state.locked && !state.disabled) void run(loadSources)
  else if (area === 'branches' && source() && !state.git && !state.locked) void run(loadGit)
  else if (area === 'memory' && associated() && !state.catalog && !state.locked) void run(async () => {
    await loadCatalog()
    if (!state.git) await loadGit()
  })
}

const linkHash = (project, name) => '#/' + encodeURIComponent(project) + '/' + name;
