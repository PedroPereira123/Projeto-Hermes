import {esc, options, panel, fields, safeHref, link} from '../../ui/core.mjs'
import {renderMarkdown} from '../../ui/markdown.mjs'
import {contextProfiles} from '../../domain/branch-memory.mjs'

export const control = (name, value, text) => '<button type="button" class="btn" data-v03="' + name + '" value="' + esc(value) + '">' + esc(text) + '</button>'
const checkbox = (name, value, label, checked = false) => '<label class="inline"><input type="checkbox" name="' + name + '" value="' + esc(value) + '"' + (checked ? ' checked' : '') + '> ' + esc(label) + '</label>'
const sourceNames = {git: 'Revisão Git', worktree: 'Worktree local'}
const states = {tracked: 'Versionado', modified: 'Modificado', untracked: 'Não rastreado', removed: 'Removido', ignored: 'Ignorado', unavailable: 'Indisponível'}
const relationState = {ambiguous: 'ambíguo', missing: 'não encontrado', 'unsupported-attachment': 'anexo não disponível'}
const worktreeStates = {...states, unchanged: 'Sem alteração local', not_consulted: 'Não consultado'}
const ancestor = (file, ext) => file.endsWith(ext) ? file.slice(0, -ext.length) : file
const textLink = (url, title) => safeHref(url) ? '<a class="textlink" target="_blank" rel="noopener noreferrer" href="' + safeHref(url) + '">' + esc(title) + '</a>' : esc(title)

export function sourceView(state) {
  if (state.locked) return panel('Sessão local', '<form data-v03-form="session" class="v03-form"><label>Chave de acesso local<input name="key" type="password" required autocomplete="off"></label><button class="primary">Desbloquear</button></form>')
  if (state.disabled) return panel('Fonte local desabilitada', '<p>Configure ATLAS_MEMORY_BINDINGS no servidor para consultar repositórios locais.</p><p>' +
    link('docs', 'Abrir biblioteca demonstrativa', '', 'textlink') + '</p>')
  if (!state.sources) return '<p role="status">Consultando fontes autorizadas…</p>' + (state.error ? control('load-sources', '', 'Tentar novamente') : '')
  if (!state.sources.length) return panel('Fontes autorizadas', '<p>Nenhum repositório foi autorizado para este projeto.</p>' +
    '<p>' + link('docs', 'Abrir biblioteca demonstrativa', '', 'textlink') + '</p>')
  const source = state.sources.find(item => item.source === state.source) || state.sources[0]
  const choices = state.sources.map(item => [item.source, item.label])
  const rootChoices = source.roots.map(root => checkbox('root', root, root, state.roots?.includes(root) ?? source.roots.length === 1)).join('')
  const initialize = source.initialize ? '<details><summary>Inicializar vault vazio</summary><form data-v03-form="initialize"><p>Pasta autorizada ' +
    esc(source.initialize) + '</p>' + checkbox('confirm', 'yes', 'Criar a estrutura padrão e INDEX.md') + '<button>Inicializar</button></form></details>' : ''
  return panel('Fonte documental', '<form data-v03-form="source" class="v03-form"><label>Repositório<select name="source">' +
    options(choices, source.source) + '</select></label><fieldset><legend>Raízes autorizadas</legend>' + rootChoices +
    '</fieldset><label>Excluir caminhos relativos, separados por vírgula<input name="exclude" maxlength="3000" value="' + esc(state.exclude?.join(', ') || '') + '"></label>' +
    '<div class="row wrap"><button name="intent" value="preview">Prévia</button><button class="primary" name="intent" value="confirm">Associar e indexar</button></div></form>' +
    '<p class="muted">Fonte ' + esc(source.repository || 'local') + ' · ' + (source.includeUncommitted ? 'alterações locais autorizadas' : 'conteúdo versionado') +
    (source.trust === 'strict' ? ' · modo estrito (só objetos Git)' : '') +
    (source.via === 'bridge' ? ' · ponte local · ' + esc(source.device) + ' · ' + (source.connected ? 'conectada' : 'desconectada') : source.via === 'server' ? ' · lida pelo servidor' : '') + '</p>' +
    (state.preview ? '<p>Prévia · ' + state.preview.documents.length + ' documentos</p><ul>' + state.preview.documents.slice(0, 12).map(item => '<li>' + esc(item.path + ' · ' + item.category) + '</li>').join('') + '</ul>' : '') + initialize)
}

function item(note) {
  return '<li>' + control('note', note.path, note.title) + ' <small>' + esc(note.path + ' · ' + (states[note.state] || '—')) + '</small></li>'
}
function physicalTree(notes) {
  const root = {children: new Map(), notes: []}
  for (const note of notes) {
    const path = note.path.split('/')
    path.pop()
    let node = root
    for (const part of path) {
      if (!node.children.has(part)) node.children.set(part, {children: new Map(), notes: []})
      node = node.children.get(part)
    }
    node.notes.push(note)
  }
  const tree = node => '<ul class="v03-tree">' + [...node.children.entries()].map(([name, child]) =>
    '<li><details open><summary>' + esc(name) + '</summary>' + tree(child) + '</details></li>').join('') + node.notes.map(item).join('') + '</ul>'
  return tree(root)
}
function grouped(notes, key) {
  const groups = new Map()
  for (const note of notes) {
    const keys = key === 'tags' ? note.tags.length ? note.tags : ['Sem tags'] : key === 'issues' ?
      note.issues.length ? note.issues.map(i => i.repository ? i.repository + '#' + i.number : i.node_id) : ['Sem vínculo operacional'] : [note.category]
    for (const value of keys) {
      if (!groups.has(value)) groups.set(value, [])
      groups.get(value).push(note)
    }
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b, 'pt-BR')).map(([name, members]) => '<details open><summary>' +
    esc(name) + ' · ' + members.length + '</summary><ul class="v03-tree">' + members.map(item).join('') + '</ul></details>').join('')
}
const linkIssues = (note, nodes) => note.issues.map(issue => {
  const label = issue.repository ? issue.repository + '#' + issue.number : issue.node_id
  const node = nodes.find(n => issue.node_id && n.external?.nodeId === issue.node_id ||
    issue.repository && n.external?.repository?.toLowerCase() === issue.repository.toLowerCase() && n.external?.issueNumber === issue.number)
  return '<li>' + (node ? link('road', esc(label), node.id, 'textlink') :
    issue.repository && /^[\w.-]+\/[\w.-]+$/.test(issue.repository) ? textLink('https://github.com/' + issue.repository + '/issues/' + issue.number, label) : esc(label)) + '</li>'
}).join('')
function renderNote(note, state, nodes) {
  const edges = note.links.map(edge => '<li>' +
    (edge.kind === 'external' ? textLink(edge.target, edge.label) : edge.path ? control('note', edge.path, edge.label) :
      esc(edge.label + ' · ' + (relationState[edge.status] || 'indisponível'))) + '</li>').join('')
  const backs = note.backlinks.map(path => '<li>' + control('note', path, ancestor(path, '.md')) + '</li>').join('')
  const strategic = note.strategic.map(ref => '<li>' + textLink(ref.url, ref.title) + ' <small>referência externa' +
    (ref.relation ? ' · ' + esc(ref.relation) : '') + '</small></li>').join('')
  const metadata = fields([['Caminho', esc(note.path)], ['ID', esc(note.id || '—')], ['Categoria', esc(note.category)],
    ['Tags', esc(note.tags.join(', ') || '—')], ['Origem', esc(sourceNames[note.source] || note.source)], ['Estado', esc(states[note.state] || '—')],
    ['Commit', esc(note.commit || 'Indisponível')], [note.source === 'git' ? 'Data do commit consultado' : 'Modificação no disco', esc(note.modified || '—')],
    ['Estado no worktree', esc(worktreeStates[note.worktreeState] || '—')], ['Hash do conteúdo', esc(note.hash)]])
  const history = state.history?.map(entry => '<li>' + control('historical', entry.commit, entry.commit.slice(0, 12)) + ' ' + esc(entry.subject) + '</li>').join('')
  const recovery = note.type === 'checkpoint' && typeof note.metadata.recoverable_commit === 'string' ?
    '<details open><summary>Recuperação do checkpoint</summary><p>Commit declarado <code>' + esc(note.metadata.recoverable_commit) +
    '</code></p>' + control('checkpoint', note.metadata.recoverable_commit, 'Verificar referências Git') +
    (state.checkpoint?.commit === note.metadata.recoverable_commit ? '<p>' +
      (state.checkpoint.remoteTracking ? 'Contido em referência remota conhecida localmente.' : 'Commit verificado no repositório local.') +
      '</p><ul>' + state.checkpoint.refs.map(ref => '<li>' + esc(ref) + '</li>').join('') + '</ul>' : '') + '</details>' : ''
  return '<div class="v03-note"><article class="panel prose">' + (state.reading ? control('reading', '', 'Voltar ao explorador') : control('reading', '', 'Modo de leitura')) +
    (note.warnings.length ? '<p role="status">' + esc(note.warnings.join(' ')) + '</p>' : '') +
    renderMarkdown(note.body, 'v03-note').html + '</article>' +
    (state.reading ? '' : '<aside class="panel"><h3>Contexto da nota</h3>' + metadata + recovery +
      '<details><summary>Frontmatter</summary><pre class="v03-pre">' + esc(JSON.stringify(note.metadata, null, 2)) + '</pre></details>' +
      '<details open><summary>Relações e backlinks</summary><ul>' + edges + backs + '</ul></details>' +
      '<details open><summary>Issues relacionadas</summary><ul>' + linkIssues(note, nodes) + '</ul></details>' +
      '<details><summary>Referências estratégicas</summary><ul>' + strategic + '</ul></details>' +
      '<details><summary>Histórico documental</summary>' + control('history', '', 'Consultar commits') + (history ? '<ul>' + history + '</ul>' : '') + '</details></aside>') + '</div>'
}

export function memoryView(state, nodes) {
  const git = state.git, ref = state.ref || '', catalog = state.catalog
  const refs = git ? [...new Set(['HEAD', ...git.references.map(x => x.ref), ...git.commits.map(x => x.commit)])] : ['HEAD']
  const controls = '<form class="v03-form" data-v03-form="search"><datalist id="atlas-memory-refs">' + options(refs) +
    '</datalist><label>Referência Git<input name="ref" list="atlas-memory-refs" maxlength="240" placeholder="Worktree ativo" value="' + esc(ref) + '"></label>' +
    '<label>Pesquisar documentos<input type="search" name="query" maxlength="300" value="' + esc(state.query || '') + '"></label>' +
    '<label>Organização<select name="group">' + options([['tree', 'Pastas'], ['category', 'Categorias'], ['issues', 'Etapas e Issues'], ['tags', 'Tags']], state.group || 'tree') +
    '</select></label><label>Ordenação<select name="order">' + options([['path', 'Caminho'], ['recent', 'Recentes'], ['title', 'Título']], state.order || 'path') +
    '</select></label><div class="row wrap"><button class="primary">Pesquisar</button>' + control('reconcile', '', 'Reconciliar índice') + '</div></form>'
  if (!catalog) return panel('Biblioteca local', controls + '<p>Associe uma fonte ou escolha uma revisão para consultar documentos.</p>')
  let notes = catalog.documents
  if (state.issue) notes = notes.filter(note => note.issues.some(issue => (state.issue.nodeId && issue.node_id === state.issue.nodeId) ||
    (state.issue.number && state.issue.repository?.toLowerCase() === issue.repository?.toLowerCase() && issue.number === state.issue.number)))
  const order = state.order
  notes = [...notes].sort((a, b) => order === 'recent' ? (b.modified || '').localeCompare(a.modified || '') : order === 'title' ? a.title.localeCompare(b.title, 'pt-BR') : a.path.localeCompare(b.path, 'pt-BR'))
  const summary = '<p role="status">' + notes.length + ' documentos · ' + (catalog.commit ? 'revisão histórica ' + esc(catalog.commit) : 'worktree ativo') +
    (catalog.parsed !== undefined ? ' · ' + catalog.parsed + ' reindexados' : '') + (catalog.truncated ? ' · índice limitado' : '') + '</p>'
  const tree = notes.length ? state.group && state.group !== 'tree' ? grouped(notes, state.group) : physicalTree(notes) : '<p>Nenhum documento encontrado.</p>'
  const unavailable = catalog.unavailable.length ? '<details><summary>Documentos indisponíveis</summary><ul>' +
    catalog.unavailable.map(item => '<li>' + esc(item.path + ' · ' + (states[item.state] || 'Indisponível')) + '</li>').join('') + '</ul></details>' : ''
  const issue = state.issue ? '<p>Issue ' + esc(state.issue.repository + '#' + state.issue.number) + ' ' + control('clear-issue', '', 'Limpar filtro') + '</p>' : ''
  if (state.reading && state.note) return renderNote(state.note, state, nodes)
  const packages = catalog.commit ? contextForm(notes, state) : '<p class="muted">Selecione uma revisão Git para exportar contexto recuperável.</p>'
  return panel('Biblioteca local', controls + issue + summary + unavailable +
    '<div class="v03-library"><nav aria-label="Documentos do vault">' + tree + '</nav>' +
    (state.note ? renderNote(state.note, state, nodes) : '<p>Selecione uma nota para ler o conteúdo.</p>') + '</div>' + packages)
}

function contextForm(notes, state) {
  const fromComparison = state.comparison?.from && state.comparison.right === state.catalog.commit
  const extras = fromComparison ? checkbox('commits', 'yes', 'Incluir commits candidatos disponíveis') +
    (state.detail?.patch ? checkbox('diff', 'yes', 'Incluir diff de ' + state.detail.change.path) : '') : ''
  return '<details><summary>Exportar contexto da revisão</summary><form class="v03-form" data-v03-form="export"><label>Perfil<select name="profile">' +
    options(Object.entries(contextProfiles), 'handoff') + '</select></label><label>Limite de caracteres<input name="maxChars" type="number" min="1000" max="200000" value="40000" required></label>' +
    '<label>Formato<select name="format">' + options([['md', 'Markdown'], ['json', 'JSON'], ['manifest', 'Manifesto JSON'], ['zip', 'ZIP']], 'md') + '</select></label>' +
    '<fieldset class="v03-export"><legend>Selecione até 20 documentos autorizados para exportação</legend>' +
    notes.map(note => checkbox('document', note.path, note.title + ' · ' + note.path)).join('') +
    '</fieldset>' + extras + checkbox('ack', 'yes', 'Revisei os documentos selecionados para exportação') + '<button class="primary">Exportar</button></form></details>'
}
