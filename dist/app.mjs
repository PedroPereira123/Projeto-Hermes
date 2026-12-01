// Casca da aplicação: rotas, navegação global e tratamento de eventos.
import {app, store, save, savePref, toast, modal, closeModal, download, esc, url, link, button, data, select, options, nodeOf, nodeTitle, projectOf, kids, own, fields, I} from './ui/core.mjs'
import {descendants, ancestors} from './domain/progress.mjs'
import {setExecution, reopen, editableFields, EXECUTION, REVIEW, APPROVAL} from './domain/states.mjs'
import {decideApproval, addEvidence, verifyEvidence, checkpoint, logEvent, uid, createApproval, createDecision, createLink, removeLink, markReviewed, EVIDENCE_TYPES, OPEN_APPROVAL} from './domain/ops.mjs'
import {createAutoSync, syncAll} from './domain/autosync.mjs'
import {openForm} from './ui/panel.mjs'
import {validate} from './domain/validate.mjs'
import {applyImport, previewImport, markSyncFailure, DEFAULT_MAPPING} from './domain/sync.mjs'
import {PROFILES, PRESETS, compile} from './domain/context.mjs'
import {demoSnapshot} from './data/github-demo.mjs'
import {adapters, agents} from './model.mjs'
import {zip} from './ui/zip.mjs'
import {KEY as STATE_KEY} from './domain/store.mjs'
import {roadmap, focus} from './ui/navigation.mjs'
import {docs, docResults, sourceView, decisions, timeline, contextBuilder, buildContext} from './ui/memory.mjs'
import {portfolio, cards, overview, quickSummary, agentsPage, approvals, settings, wizardHtml, projectStatus} from './ui/operations.mjs'

import {featurePage, mountV03, relatedMemoryLink} from './features/v03/index.mjs'
import {bootHermes, hermesPage, mountHermes, statusChip, hz} from './features/hermes/index.mjs'
import {removeLegacyBlock} from './domain/ops.mjs'

const $ = s => document.querySelector(s)
const NAV = [['portfolio', 'Portfólio'], ['overview', 'Visão geral'], ['road', 'Roadmap'], ['docs', 'Documentação'], ['decisions', 'Decisões'], ['time', 'Linha do tempo'], ['context', 'Context Builder', 'layers'], ['memory', 'Atlas Memory', 'docs'], ['branches', 'Branch Intelligence', 'graph'], ['agents', 'Agentes de IA'], ['approval', 'Aprovações'], ['settings', 'Integrações']]
const PAGES = {portfolio, overview, road: roadmap, focus, docs, source: sourceView, decisions, time: timeline, context: contextBuilder, memory: featurePage, branches: featurePage, agents: agentsPage, approval: approvals, settings, hermes: hermesPage}
let mobile = false

function parseRoute() {
  const parts = location.hash.slice(2).split('/').map(x => { try { return decodeURIComponent(x) } catch { return '' } })
  app.project = projectOf(parts[0]) || app.s.projects[0]
  app.p = app.project.id
  app.area = PAGES[parts[1]] ? parts[1] : 'portfolio'
  app.id = parts.slice(2).join('/')
}

// Preferências de navegação sobrevivem à recarga. Só elas são gravadas aqui, não o estado.
function rememberPlace() {
  if (!location.hash) return
  app.pref.lastRoute = location.hash
  if (['road', 'focus'].includes(app.area) && nodeOf(app.id)?.p === app.p) (app.pref.lastNode ??= {})[app.p] = app.id
  if (app.view.mode) app.pref.mode = app.view.mode
  if (app.view.expanded) app.pref.expanded = Object.fromEntries(Object.entries(app.view.expanded).map(([p, set]) => [p, [...set]]))
  app.pref.trail = app.trail.slice(-30)
  savePref()
}
function restorePreferences() {
  app.view.mode = app.pref.mode
  app.view.expanded = Object.fromEntries(Object.entries(app.pref.expanded || {}).map(([p, list]) => [p, new Set(list)]))
  app.trail = Array.isArray(app.pref.trail) ? app.pref.trail : []
}

function render() {
  parseRoute()
  const title = NAV.find(x => x[0] === app.area)?.[1] || (app.area === 'focus' ? 'Modo Focus' : app.area === 'hermes' ? 'Infraestrutura' : 'Fonte simulada')
  document.title = title + ' · Project Atlas'
  document.documentElement.dataset.theme = app.pref.light ? 'light' : 'dark'
  document.body.className = [mobile ? 'mobileNav' : '', app.pref.mini ? 'mini' : '', app.area === 'focus' || (app.area === 'docs' && app.view.reading && app.id) ? 'distraction-free' : ''].join(' ')
  const pending = own('approvals').filter(a => OPEN_APPROVAL.includes(a.status)).length
  const navlink = ([key, text, icon]) => '<a title="' + text + '" class="navlink ' + (app.area === key ? 'active' : '') + '" ' + (app.area === key ? 'aria-current="page" ' : '') + 'href="' + url(key) + '">' + I(icon || key) + '<span>' + text + '</span>' + (key === 'approval' && pending ? '<b>' + pending + '</b>' : '') + '</a>'
  const connected = app.s.connections.some(c => c.mode === 'readonly')
  const operations = [...NAV.slice(9), ...(app.remote ? [['hermes', 'Infraestrutura', 'settings']] : [])]
  const keep = document.activeElement?.id, scroll = $('.graph') ? [$('.graph').scrollLeft, $('.graph').scrollTop] : null
  $('#app').innerHTML = '<button type="button" class="skip" data-act="skip">Pular para o conteúdo</button><aside class="sidebar" aria-label="Navegação principal"><a class="brand" href="' + url('portfolio') + '"><svg viewBox="0 0 38 36" width="34" height="34" aria-hidden="true"><path d="M2 30 18 3l5 9-11 18zm15 0 9-15 10 15z" fill="#80e1be"/></svg><strong>Project <b>Atlas</b></strong></a><div class="sidegroup"><small>WORKSPACE</small>' + navlink(NAV[0]) + '</div><div class="sidegroup"><small>PROJETO · ' + esc(app.project.name) + '</small>' + NAV.slice(1, 9).map(navlink).join('') + '</div><div class="sidegroup"><small>OPERAÇÕES</small>' + operations.map(navlink).join('') + '</div><div class="sidebottom"><div class="sim"><i class="dot ' + (connected ? '' : 'idle') + '"></i> ' + (connected ? 'Com dados importados' : 'Ambiente simulado') + '</div><div class="profile"><b>' + (app.user ? esc(app.user.displayName.slice(0, 2).toUpperCase()) : 'DI') + '</b><span>' + (app.user ? esc(app.user.displayName) + '<small>Conta do Hermes</small>' : 'Diretor<small>Supervisão do workspace</small>') + '</span></div></div></aside>' +
    (mobile ? button('menu', '', 'veil', 'aria-label="Fechar navegação"') : '') + '<main><header>' + button('menu', I('menu'), 'mobilebutton icon', 'aria-label="Menu"') + button('collapse', I('panel', 17), 'desktopbutton icon', 'aria-label="Recolher navegação"') + '<span class="topcrumb">Workspace <i>/</i> <b>' + title + '</b></span><div class="topright">' + statusChip(url('hermes')) + '<a class="btn nextbtn" href="' + url('focus') + '" title="Ir para a próxima ação">◎ <span>Próxima ação</span></a><label class="switcher">' + I('layers', 16) + '<select id="project" aria-label="Selecionar projeto">' + options([...(app.area === 'portfolio' ? [['', 'Todos os projetos']] : []), ...app.s.projects.map(p => [p.id, p.name])], app.area === 'portfolio' ? '' : app.p) + '</select></label>' + button('theme', I('sun', 18), 'icon', 'aria-label="Alternar tema"') + '</div></header><div class="content" id="conteudo" tabindex="-1">' + PAGES[app.area]() + (app.area === 'road' ? relatedMemoryLink(nodeOf(app.id)) : app.area === 'context' ? '<p>' + link('memory', 'Montar contexto de uma revisão Git', '', 'textlink') + '</p>' : '') + '</div></main>'
  mountV03()
  mountHermes()
  if (scroll && $('.graph')) { $('.graph').scrollLeft = scroll[0]; $('.graph').scrollTop = scroll[1] }
  if (keep) document.getElementById(keep)?.focus({preventScroll: true})
  rememberPlace()
}

// Preserva a rolagem e os blocos abertos ao redesenhar a mesma tela.
function refresh() {
  const y = window.scrollY, open = [...document.querySelectorAll('.content details')].map(d => d.open)
  render()
  if (app.area === 'context' || app.area === 'time') document.querySelectorAll('.content details').forEach((d, i) => { if (open[i] !== undefined) d.open = open[i] })
  window.scrollTo(0, y)
}
const commit = message => { save(); refresh(); if (message) toast(message) }

// Modo central: a escrita que vem do GitHub é feita pelo servidor; a tela relê o resultado.
async function serverSync(request) {
  await app.remote.idle()
  try {
    const result = await api('/api/hermes/sync', request)
    if (result?.projectId && result.times) app.view.syncTimes = {...app.view.syncTimes, [result.projectId]: Object.fromEntries(Object.entries(result.times).filter(([, v]) => v))}
    return result
  } finally { await app.remote.refresh() }
}
async function importCi(input) {
  toast('Consultando o CI…')
  try {
    await app.remote.idle()
    const result = await api('/api/hermes/ci', {project: app.p, node: app.id, ...input})
    await app.remote.refresh()
    refresh()
    toast('CI importado como evidência: ' + result.added + ' novos, ' + result.updated + ' atualizados' + (result.complete ? '' : ' (lista parcial)') + '. Não verifica nem aprova.')
  } catch (error) { toast(error.message) }
}

function editForm(id) {
  const n = nodeOf(id), leaf = !kids(id).length
  const can = editableFields(n), source = can.includes('execution')
  const pick = (name, text, map, value) => '<label>' + text + '<select name="' + name + '">' + options(Object.entries(map), value) + '</select></label>'
  modal('Editar ' + n.title, '<form id="editform" ' + data('node', id) + '><label>Peso<input required min="0.1" step="0.1" type="number" name="weight" value="' + esc(n.weight) + '"></label>' + (can.includes('priority') ? '<label>Prioridade (1 é a maior)<select name="priority">' + options([1, 2, 3, 4], n.priority || 3) + '</select></label>' : '<p>Prioridade vem de um campo mapeado do GitHub.</p>') + (can.includes('due') ? '<label>Prazo<input type="date" name="due" value="' + esc(n.due || '') + '"></label>' : '<p>Prazo vem de um campo mapeado do GitHub.</p>') +
    (leaf ? (source ? pick('execution', 'Estado de execução', EXECUTION, n.execution) + '<label>Progresso realizado (%) · vazio = desconhecido<input name="progress" min="0" max="100" type="number" value="' + esc(n.progress ?? '') + '"></label>' : '<p>Execução, progresso e bloqueio vêm do GitHub. Altere na origem e sincronize.</p>') + pick('review', 'Estado de revisão', REVIEW, n.review) + pick('approval', 'Estado de aprovação', APPROVAL, n.approval) + '<label class="inline"><input type="checkbox" name="requiresReview"' + (n.requiresReview ? ' checked' : '') + '> Exige revisão para concluir</label>' + (source ? '<label>Motivo do bloqueio · vazio = sem bloqueio<input name="blocked" value="' + esc(n.blocked?.reason || '') + '"></label>' : '') +
      '<fieldset><legend>Critérios de aceite</legend>' + (n.criteria || []).map(c => '<label class="inline"><input type="checkbox" name="criterion" value="' + esc(c.id) + '"' + (c.met ? ' checked' : '') + '> ' + esc(c.text) + '</label>').join('') + '<label>Novo critério<input name="newCriterion"></label></fieldset>' : '') + '<button class="primary">Salvar alterações</button></form>')
}

function submitEdit(form, values) {
  const n = nodeOf(form.dataset.node), before = JSON.stringify([n.execution, n.review, n.approval, !!n.blocked, n.weight])
  const draft = structuredClone(n)
  draft.weight = Number(values.get('weight')); if (values.has('priority')) draft.priority = Number(values.get('priority'))
  if (values.has('due')) draft.due = values.get('due') || null
  if (values.has('review')) {
    const source = editableFields(n).includes('execution')
    if (source) setExecution(draft, values.get('execution'), values.get('progress') === '' ? null : values.get('progress'))
    draft.review = values.get('review'); draft.approval = values.get('approval'); draft.requiresReview = values.has('requiresReview')
    // Ao sair de "executada", o aceite anterior deixa de valer.
    if (draft.execution !== 'executed' && draft.execution !== 'cancelled') { if (draft.review === 'approved') draft.review = 'not_requested'; if (draft.approval === 'approved') draft.approval = 'awaiting' }
    if (source) { const reason = values.get('blocked').trim(); draft.blocked = reason ? {reason} : null }
    const met = new Set(values.getAll('criterion'))
    draft.criteria = (draft.criteria || []).map(c => ({...c, met: met.has(c.id)}))
    if (values.get('newCriterion').trim()) draft.criteria.push({id: uid('crit'), text: values.get('newCriterion').trim(), met: false})
  }
  const problems = validate({...app.s, nodes: app.s.nodes.map(x => x.id === n.id ? draft : x)}, app.s.projects.map(p => p.id)).filter(i => i.id === n.id)
  if (problems.length) { toast(problems[0].message); return false }
  Object.assign(n, draft)
  if (n.review === 'approved') markReviewed(app.s, n)
  logEvent(app.s, {p: n.p, node: n.id, title: 'Etapa atualizada · ' + n.title, before, after: JSON.stringify([n.execution, n.review, n.approval, !!n.blocked, n.weight])})
  return true
}

function evidenceForm(id) {
  const n = nodeOf(id)
  modal('Declarar evidência', '<p>Uma declaração não é verificação. Depois de conferir a referência, marque como verificada.</p><form id="evidenceform" ' + data('node', id) + '><label>Tipo<select name="type">' + options(EVIDENCE_TYPES) + '</select></label><label>Descrição<input name="title" required></label><label>Referência externa (link, hash ou caminho)<input name="ref"></label><label>Critério relacionado<select name="criterion">' + options([['', 'Nenhum'], ...(n.criteria || []).map(c => [c.id, c.text])]) + '</select></label><button class="primary">Registrar</button></form>')
}

/* Assistente de importação */
let wizard = null
const paint = () => modal('Importar Project do GitHub', wizardHtml(wizard))
async function api(path, body) {
  const res = await fetch(path, {method: body ? 'POST' : 'GET', headers: {'X-Atlas-Request': '1', ...(body ? {'Content-Type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(120000)})
  const json = await res.json().catch(() => null)
  // Sem resposta JSON, o servidor local não está disponível: é falha temporária.
  if (!res.ok || !json) throw Object.assign(Error(json?.error?.message || 'O servidor do Atlas não está disponível. Inicie com “npm start”.'), {code: json?.error?.code || 'unavailable'})
  return json
}
async function guarded(work) {
  const current = wizard
  current.busy = true; current.error = ''; paint()
  try { await work() } catch (e) { current.error = e.message }
  current.busy = false
  if (wizard === current && $('#dialog').open) paint()
}
const updatePreview = () => { wizard.preview = previewImport(app.s, wizard.snapshot, wizard.mapping) }
async function connectReal() {
  wizard.capabilities = await api('/api/integrations/github/capabilities')
  wizard.step = 1
}

const running = new Map()
function resyncProject(p) {
  if (running.has(p)) return running.get(p)
  if (app.remote) {
    const request = serverSync({project: p}).finally(() => running.delete(p))
    running.set(p, request)
    return request
  }
  const work = (async () => {
    const connection = app.s.connections.find(c => c.p === p), epoch = app.s.epoch
    // Restaurar ou importar, aqui ou em outra aba, invalida a resposta pedida ao estado anterior.
    const discarded = () => app.s.epoch !== epoch || !app.s.connections.some(c => c.p === p)
    try {
      if (!connection) return null
      const snapshot = connection.mode === 'demo' ? demoSnapshot() : await api('/api/integrations/github/sync', {projectId: connection.externalProjectId})
      if (discarded()) return null
      const result = applyImport(app.s, snapshot, connection.mapping)
      save()
      return result
    } catch (error) {
      // A falha continua valendo para o agendador, mas não é gravada em um estado que não a pediu.
      if (discarded()) throw error
      markSyncFailure(app.s, p, error)
      save()
      throw error
    } finally { running.delete(p) }
  })()
  running.set(p, work)
  return work
}
async function resync() {
  if (running.has(app.p)) return toast('Já há uma sincronização em andamento.')
  toast('Sincronizando…')
  try {
    const r = await resyncProject(app.p)
    if (!r) return toast('Sincronização descartada: os dados foram substituídos.')
    commit((r.complete ? 'Sincronização concluída: ' : 'Sincronização parcial: ') + r.added + ' novos, ' + r.updated + ' atualizados')
  } catch (error) { commit(error.message) }
}

// Não redesenha com diálogo aberto ou digitação em andamento, para não interromper quem usa.
const repaint = () => { if (!$('#dialog').open && !document.activeElement?.matches?.('input, textarea, select')) refresh() }
const auto = createAutoSync({
  isOnline: () => navigator.onLine !== false,
  onChange: status => { app.view.autoStatus = status },
  run: () => syncAll(app.s.connections.map(c => c.p), p => resyncProject(p).finally(repaint))
})
function configureAutoSync() {
  const pref = app.pref.autoSync || {enabled: false, minutes: 5}
  auto.configure(pref)
}

function simulatedCheck(source) {
  adapters[source].sync(app.s, app.p)
  const read = adapters[source].read(app.s, app.p).length
  const problems = validate(app.s, app.s.projects.map(p => p.id))
  const summary = source + ' simulado: ' + read + ' elementos locais lidos, ' + problems.length + ' problema(s) de integridade, nenhuma alteração e nenhum acesso externo'
  app.s.syncRuns.push({id: uid('sync'), p: app.p, at: new Date().toISOString(), complete: true, added: 0, updated: 0, summary, errors: problems.map(i => i.message)})
  logEvent(app.s, {p: app.p, node: app.p, title: 'Verificação simulada · ' + source, source, nature: 'sync'})
  commit(summary)
}

function contextDownload(kind) {
  const result = buildContext(), base = 'contexto-' + app.p + '-' + app.view.context.profile
  const json = JSON.stringify(result.json, null, 2), manifest = JSON.stringify({project: app.p, generatedAt: new Date().toISOString(), documents: result.manifest, omitted: result.omitted, warnings: result.warnings}, null, 2)
  if (kind === 'md') download(base + '.md', result.markdown, 'text/markdown')
  if (kind === 'json') download(base + '.json', json, 'application/json')
  if (kind === 'manifest') download(base + '-manifesto.json', manifest, 'application/json')
  if (kind === 'zip') download(base + '.zip', zip([{name: 'context.md', text: result.markdown}, {name: 'context.json', text: json}, {name: 'manifest.json', text: manifest}, ...result.json.documents.map(d => ({name: 'documents/' + d.id.replace(/[^\w.-]/g, '_') + '.md', text: d.content}))]), 'application/zip')
}

async function copy(selector) {
  try { await navigator.clipboard.writeText($(selector).textContent); toast('Contexto copiado') } catch {
    const range = document.createRange(); range.selectNodeContents($(selector)); getSelection().removeAllRanges(); getSelection().addRange(range)
    toast('Texto selecionado para cópia')
  }
}

const actions = {
  skip: () => $('#conteudo').focus(),
  panel: () => { app.pref.panelHidden = !app.pref.panelHidden; savePref(); refresh() },
  drawer: () => { const open = document.body.classList.toggle('drawer'); document.querySelector('.drawerbtn')?.setAttribute('aria-expanded', open); document.querySelector(open ? '.drawerclose' : '.drawerbtn')?.focus() },
  'new-form': v => openForm(v, nodeOf(app.id) ? app.id : null),
  'link-remove': v => modal('Remover vínculo', '<p>O vínculo sai da lista. O registro continua no histórico.</p>' + button('link-remove-confirm', 'Remover', 'primary', data('val', v))),
  'link-remove-confirm': v => { removeLink(app.s, v); closeModal(); commit('Vínculo removido') },
  quick: v => quickSummary(v), close: () => closeModal(),
  menu: () => { mobile = !mobile; render() },
  collapse: () => { app.pref.mini = !app.pref.mini; mobile = false; commit() },
  theme: () => { app.pref.light = !app.pref.light; commit() },
  grid: () => { app.pref.list = false; commit() }, list: () => { app.pref.list = true; commit() },
  filters: () => { const f = app.view.portfolio; modal('Filtros do portfólio', '<label>Status<select id="statusFilter">' + options(['Todos', ...new Set(app.s.projects.map(projectStatus))], f.status) + '</select></label><label>Origem<select id="originFilter">' + options([['', 'Todas'], ['demo', 'Fictícios'], ['github-demo', 'Importação simulada'], ['github', 'GitHub conectado']], f.origin) + '</select></label><label>Ordenar por<select id="order">' + options([['original', 'Ordem do portfólio'], 'Nome', 'Progresso', 'Bloqueios', 'Atividade'], f.sort) + '</select></label>' + button('apply', 'Aplicar filtros', 'primary')) },
  apply: () => { Object.assign(app.view.portfolio, {status: $('#statusFilter').value, origin: $('#originFilter').value, sort: $('#order').value}); closeModal(); refresh() },
  mode: v => { app.view.mode = v; refresh() }, tab: v => { app.view.tab = v; refresh() },
  'minimap-compact': () => { app.pref.minimapCompact = !app.pref.minimapCompact; commit() },
  expand: v => { const set = app.view.expanded[app.p]; if (!set.delete(v)) set.add(v); refresh() },
  'expand-all': () => { app.view.expanded[app.p] = new Set(own('nodes').filter(n => kids(n.id).length).map(n => n.id)); refresh() },
  'collapse-all': () => { app.view.expanded[app.p] = new Set(); refresh() },
  zoom: v => { app.view.zoom = Math.max(.25, Math.min(2, (app.view.zoom || 1) + Number(v) * .2)); refresh() },
  fit: () => { const g = $('.graph'); app.view.zoom = Math.max(.25, Math.min(1, (g.clientWidth - 8) / Number(g.dataset.width))); refresh() },
  center: () => { const g = $('.graph'), el = g.querySelector('.mapnode.here') || g.querySelector('.mapnode'); const a = el.getBoundingClientRect(), b = g.getBoundingClientRect(); g.scrollBy({left: a.left - b.left - (b.width - a.width) / 2, top: a.top - b.top - (b.height - a.height) / 2}) },
  scroll: v => document.getElementById(v)?.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}),
  reading: () => { app.view.reading = !app.view.reading; render() },
  edit: (v, b) => editForm(v || (app.area === 'focus' && !app.id ? b.dataset.val : app.id)),
  'evidence-new': () => evidenceForm(app.id),
  verify: v => modal('Confirmar verificação', '<p>Confirme apenas se você conferiu a referência desta evidência.</p>' + button('verify-confirm', 'Conferi a referência', 'primary', data('val', v))),
  'verify-confirm': v => { verifyEvidence(app.s, v); closeModal(); commit('Evidência verificada') },
  reopen: () => { const n = nodeOf(app.id), before = n.execution; reopen(n); logEvent(app.s, {p: n.p, node: n.id, title: 'Atividade reaberta · ' + n.title, before, after: n.execution}); commit('Atividade reaberta. Revisão e aprovação precisam ser refeitas.') },
  review: (v, b) => modal(v + ' solicitação', '<form id="reviewform" ' + data('request', b.dataset.request) + ' ' + data('val', v) + '><label>Justificativa<textarea required name="reason" rows="3"></textarea></label><button class="primary">Confirmar</button></form>'),
  checkpoint: () => { checkpoint(app.s, app.p, 'Checkpoint de ' + new Date().toLocaleString('pt-BR')); commit('Checkpoint registrado') },
  profile: v => { Object.assign(app.view.context, {profile: v, sections: [...PROFILES[v].sections], preset: ''}); refresh() },
  'ctx-copy': () => copy('#md'), 'ctx-download': v => contextDownload(v),
  handoff: (v, b) => { const preset = PRESETS[b.dataset.agent]; const result = compile(app.s, {p: app.p, scope: {type: 'node', ids: [v]}, profile: preset?.profile || 'execution', maxChars: preset?.maxChars || 40000}); modal('Handoff · ' + nodeTitle(v), '<p>' + result.chars + ' caracteres · ≈ ' + result.tokensApprox + ' tokens (aproximado)</p><pre id="handoffmd" class="preview">' + esc(result.markdown) + '</pre>' + button('handoff-copy', 'Copiar Markdown', 'primary') + ' <a class="btn" href="' + url('context', v) + '">Ajustar no Context Builder</a>') },
  'handoff-copy': () => copy('#handoffmd'),
  sync: v => simulatedCheck(v), resync: () => resync(),
  wizard: () => { wizard = {step: 0, mapping: structuredClone(DEFAULT_MAPPING)}; paint() },
  'wizard-demo': () => guarded(async () => { Object.assign(wizard, {demo: true, capabilities: {login: 'demonstração', scopes: null, readProjects: true, excessive: []}, projects: [demoSnapshot().project], step: 2}) }),
  'wizard-check': () => guarded(async () => { wizard.status = app.view.server = await api('/api/integrations/github/status'); if (wizard.status.mode === 'readonly' && wizard.status.authenticated) await connectReal() }),
  'wizard-project': v => guarded(async () => { wizard.snapshot = wizard.demo ? demoSnapshot() : await api('/api/integrations/github/sync', {projectId: v}); wizard.mapping = structuredClone(app.s.connections.find(c => c.externalProjectId === v)?.mapping || DEFAULT_MAPPING); updatePreview(); wizard.step = 3 }),
  'wizard-confirm': () => {
    if (app.remote) return guarded(async () => {
      const r = await serverSync({externalProjectId: wizard.snapshot.project.nodeId, mapping: wizard.mapping})
      wizard = null; closeModal(); location.hash = url('overview', '', r.projectId); toast('Projeto importado no Hermes')
    })
    const r = applyImport(app.s, wizard.snapshot, wizard.mapping); wizard = null; save(); closeModal(); location.hash = url('overview', '', r.projectId); toast('Projeto importado localmente')
  },
  'ci-pr': v => importCi({pullRequest: Number(v)}),
  'ci-commit': v => importCi({commit: v}),
  'legacy-block': v => modal('Remover bloqueio sem origem no GitHub', '<p>A sincronização preserva este bloqueio porque ele não veio do GitHub. A remoção fica registrada no histórico.</p><form id="legacyform" ' + data('node', v) + '><label>Justificativa<textarea required name="reason" rows="3"></textarea></label><button class="primary">Remover bloqueio</button></form>'),
  'download-original': () => download('atlas-estado-original.txt', store.unrecovered() ?? ''),
  backup: () => {
    const name = 'atlas-backup-' + new Date().toISOString().slice(0, 10) + '.json'
    if (!app.remote) return download(name, store.exportBackup(app.s), 'application/json')
    // O servidor limita a exportação aos projetos que a conta pode ler.
    hz('export').then(content => download(name, JSON.stringify(content, null, 2), 'application/json'), error => toast(error.message))
  },
  reset: () => modal('Restaurar demonstração', '<p>Isso substitui todo o estado ' + (app.remote ? 'central do Hermes (uma cópia do banco é feita antes)' : 'deste navegador') + ', inclusive projetos importados e decisões registradas. Exporte um backup antes, se precisar.</p>' + button('reset-confirm', 'Restaurar e descartar o estado atual', 'primary') + ' ' + button('close', 'Cancelar')),
  'reset-confirm': () => { if (app.remote) return hz('replace', {body: {demo: true}}).then(() => { closeModal(); location.hash = '#/atlas/portfolio'; location.reload() }, error => toast(error.message)); app.s = store.reset(); app.view = {}; app.trail = []; for (const k of ['lastNode', 'lastRoute', 'trail', 'expanded', 'tree', 'autoSync']) delete app.pref[k]; savePref(); configureAutoSync(); closeModal(); location.hash = '#/atlas/portfolio'; render(); toast('Demonstração restaurada') }
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]')
  if (!b) return
  if (b.dataset.act === 'minimap') { app.pref.minimapClosed = b.parentElement.open; save(); return }
  e.preventDefault()
  try { actions[b.dataset.act]?.(b.dataset.val, b) } catch (error) { toast(error.message) }
})

document.addEventListener('submit', e => {
  e.preventDefault()
  const form = e.target, values = new FormData(form)
  try {
    if (form.id === 'sessionform') return guarded(async () => { await api('/api/session', {key: values.get('key')}); wizard.status = await api('/api/integrations/github/status'); await connectReal() })
    if (form.id === 'ownerform') return guarded(async () => { wizard.owner = values.get('owner').trim(); wizard.ownerType = values.get('type'); const r = await api('/api/integrations/github/projects?' + new URLSearchParams({...(wizard.owner ? {owner: wizard.owner} : {}), type: wizard.ownerType})); wizard.projects = r.projects; wizard.step = 2 })
    if (form.id === 'editform' && !submitEdit(form, values)) return
    if (form.id === 'legacyform') removeLegacyBlock(app.s, form.dataset.node, values.get('reason'))
    if (form.id === 'reviewform') decideApproval(app.s, form.dataset.request, form.dataset.val, values.get('reason'))
    if (form.id === 'newform') {
      const input = {...Object.fromEntries(values), p: app.p, gate: values.has('gate')}
      ;({approval: createApproval, decision: createDecision, link: createLink})[form.dataset.kind](app.s, input)
    }
    if (form.id === 'evidenceform') { const n = nodeOf(form.dataset.node); addEvidence(app.s, {p: n.p, node: n.id, type: values.get('type'), title: values.get('title'), ref: values.get('ref').trim(), criterion: values.get('criterion') || null, author: 'Diretor'}) }
    closeModal(); commit(app.remote ? 'Alteração enviada ao Hermes' : 'Alteração salva neste navegador')
  } catch (error) { toast(error.message) }
})

document.addEventListener('input', e => {
  if (e.target.id === 'query') { app.view.portfolio.query = e.target.value; $('#cards').innerHTML = cards() }
  if (e.target.id === 'docsearch') { app.view.doc.text = e.target.value; $('#docrows').innerHTML = docResults() }
})

const toggle = (list, value, on) => on ? [...new Set([...list, value])] : list.filter(x => x !== value)
document.addEventListener('change', e => {
  const t = e.target, v = t.value, c = app.view.context, d = t.dataset
  if (t.id === 'project') { if (v) location.hash = url(['portfolio', 'source', 'focus'].includes(app.area) ? 'overview' : app.area, '', v); return }
  for (const [attr, key] of [['doc', 'doc'], ['decision', 'decision'], ['time', 'time'], ['approval', 'approval']]) if (d[attr] !== undefined) { app.view[key][d[attr]] = v; return refresh() }
  if (t.id === 'ctxscope') { c.selected = []; location.hash = url('context', v); return }
  if (t.id === 'ctxlimit') { c.maxChars = Math.max(2000, Math.min(500000, Number(v) || 40000)); return refresh() }
  if (t.id === 'ctxpreset') { c.preset = v; if (PRESETS[v]) Object.assign(c, PRESETS[v], {sections: [...PROFILES[PRESETS[v].profile].sections]}); return refresh() }
  if (d.ctxSection) { c.sections = toggle(c.sections, d.ctxSection, t.checked); return refresh() }
  if (d.ctxDoc) { c.exclude = toggle(c.exclude, d.ctxDoc, !t.checked); return refresh() }
  if (d.ctxExtra) { c.include = toggle(c.include, d.ctxExtra, t.checked); c.exclude = toggle(c.exclude, d.ctxExtra, false); return refresh() }
  if (d.ctxNode) { c.selected = toggle(c.selected, d.ctxNode, t.checked); return refresh() }
  if (d.fieldmap !== undefined) { if (d.fieldmap === 'progressScale') wizard.mapping.progressScale = Number(v); else wizard.mapping.fields[d.fieldmap] = v || null; updatePreview(); return paint() }
  if (t.id === 'autosync-on' || t.id === 'autosync-minutes') {
    app.pref.autoSync = {enabled: $('#autosync-on').checked, minutes: Math.max(1, Math.min(120, Number($('#autosync-minutes').value) || 5))}
    savePref(); configureAutoSync(); return refresh()
  }
  if (d.mapping !== undefined) { if (v) wizard.mapping.statuses[d.mapping] = v; else delete wizard.mapping.statuses[d.mapping]; updatePreview(); return paint() }
  if (t.id === 'importfile' && t.files[0]) {
    t.files[0].text().then(text => {
      const next = store.importBackup(text)
      modal('Importar backup', '<p>' + next.projects.length + ' projeto(s) e ' + next.nodes.length + ' elementos. O estado atual será substituído.</p>' + button('import-confirm', 'Substituir estado', 'primary'))
      actions['import-confirm'] = () => {
        if (app.remote) return hz('replace', {body: {content: text}}).then(() => { closeModal(); location.hash = '#/atlas/portfolio'; location.reload() }, error => toast(error.message))
        store.discardUnrecovered(); app.s = next; app.view = {}; app.trail = []; closeModal(); location.hash = '#/atlas/portfolio'; commit('Backup importado')
      }
    }).catch(error => toast('Backup recusado: ' + error.message))
    t.value = ''
  }
})

// Outra aba gravou o estado: esta aba passa a usá-lo antes da próxima gravação, para não apagá-lo.
// Continua valendo a última gravação; a persistência central fica para a v0.4.
window.addEventListener('storage', event => {
  if (app.remote || app.gate) return
  if (event.key !== STATE_KEY || event.newValue === null || event.storageArea !== window.localStorage) return
  const loaded = store.load()
  if (loaded.status !== 'loaded') return
  app.s = loaded.state
  toast('Os dados foram atualizados em outra aba.')
  repaint()
})

let previous = null
window.addEventListener('hashchange', () => {
  if (app.gate) return
  closeModal(); mobile = false; document.body.classList.remove('drawer'); app.view.tab = undefined; app.view.reading = false
  // Histórico de navegação contextual, usado em "voltar ao último ponto".
  if (previous) app.trail = [...app.trail, previous].slice(-30)
  render(); remember(); window.scrollTo(0, 0)
})
function remember() { previous = ['road', 'focus'].includes(app.area) ? {p: app.p, id: nodeOf(app.id) ? app.id : app.p} : previous }

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && mobile) { mobile = false; render() }
  if (e.key === 'Escape' && document.body.classList.contains('drawer')) actions.drawer()
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('g[data-act]')) { e.preventDefault(); const g = e.target.closest('g[data-act]'); actions[g.dataset.act](g.dataset.val) }
})

// Ramos da árvore abertos são lembrados; o conteúdo só é desenhado quando o ramo abre.
document.addEventListener('toggle', e => {
  const id = e.target.dataset?.tree
  if (!id) return
  const set = new Set(app.pref.tree?.[app.p] || [])
  if (e.target.open) set.add(id); else set.delete(id)
  ;(app.pref.tree ??= {})[app.p] = [...set]
  savePref()
  if (e.target.open && e.target.querySelector(':scope > [data-lazy]')) refresh()
}, true)

// Arrasto do mapa com mouse; no toque, a rolagem nativa cuida do deslocamento.
let drag = null
document.addEventListener('pointerdown', e => { const g = e.target.closest('.graph'); if (g && e.pointerType === 'mouse' && !e.target.closest('a,[data-act]')) { drag = [g, e.clientX, e.clientY, g.scrollLeft, g.scrollTop]; g.setPointerCapture(e.pointerId) } })
document.addEventListener('pointermove', e => { if (drag) { const [g, x, y, left, top] = drag; g.scrollLeft = left + x - e.clientX; g.scrollTop = top + y - e.clientY } })
document.addEventListener('pointerup', () => { drag = null })

const mode = await bootHermes({onData: () => repaint()})
if (mode !== 'gate') {
  restorePreferences()
  if (!location.hash && app.pref.lastRoute) history.replaceState(null, '', app.pref.lastRoute)
  render(); remember()
  configureAutoSync()
  if (mode === 'local') {
    if (app.loadStatus === 'migrated') { save(); toast('Dados da versão anterior migrados. A cópia original foi mantida.') }
    if (app.loadStatus === 'recovered') toast(app.backupSaved ? 'O estado salvo estava corrompido. Uma cópia foi guardada e a demonstração carregada.' : 'O estado salvo está corrompido e não há espaço para copiá-lo. Gravação suspensa: baixe o original em Integrações.')
  }
}
