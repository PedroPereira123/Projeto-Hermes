// Atlas Memory e Atlas Context: biblioteca, leitura, decisões, linha do tempo e Context Builder.
import {app, esc, url, link, button, data, tag, panel, head, empty, row, fields, bullets, select, options, date, dateTime, nodeOf, nodeTitle, nodeLink, own, metric, pct, agentName, agents, docRows, decisionRows, safeHref} from './core.mjs'
import {categories} from '../model.mjs'
import {searchDocs, lineage, impact} from '../domain/memory.mjs'
import {compile, SECTIONS, PROFILES, PRESETS} from '../domain/context.mjs'
import {NATURE} from '../domain/ops.mjs'
import {descendants} from '../domain/progress.mjs'
import {renderMarkdown} from './markdown.mjs'
import {minimap, crumbs} from './navigation.mjs'
import {contextLayout, lastNode} from './panel.mjs'

const unique = list => [...new Set(list)].sort()
const nodeOptions = () => own('nodes').map(n => [n.id, n.title])

export function docResults() {
  const f = app.view.doc || {}, list = searchDocs(app.s, app.p, f)
  const group = f.group || 'none'
  if (group === 'none') return '<p><small>' + list.length + ' documento(s)</small></p>' + docRows(list)
  const key = {category: d => d.category, source: d => d.source, author: d => agentName(d.author), version: d => 'v' + d.version, status: d => d.status, project: () => app.project.name, phase: d => nodeTitle(phaseOf(d.nodes[0])), module: d => nodeTitle(d.nodes[0]), decision: d => own('decisions').find(x => x.doc === d.id)?.title || 'Sem decisão vinculada'}[group]
  const groups = {}
  for (const d of list) (groups[key(d)] ??= []).push(d)
  return Object.entries(groups).map(([k, v]) => '<h3>' + esc(k) + ' (' + v.length + ')</h3>' + docRows(v)).join('') || empty('Nenhum documento corresponde aos filtros.')
}
function phaseOf(id) {
  let n = nodeOf(id)
  while (n && n.parent !== app.p) n = nodeOf(n.parent)
  return n?.id || app.p
}

function library() {
  const f = app.view.doc ??= {}, docs = own('docs'), pick = (key, text, entries) => '<label>' + text + ' <select data-doc="' + key + '">' + options(entries, f[key]) + '</select></label>'
  return head(app.project.name, 'Documentação', 'A memória do projeto: o que se faz, por quê, o que já foi feito, o que se aprendeu e como continuar.') +
    '<label class="search wide">Buscar <input id="docsearch" placeholder="Título, categoria ou conteúdo" value="' + esc(f.text || '') + '"></label>' +
    '<details class="filters" ' + (Object.keys(f).some(k => k !== 'text' && f[k]) ? 'open' : '') + '><summary>Filtros, organização e ordenação</summary><div class="toolbar">' +
    pick('category', 'Categoria', [['', 'Todas'], ...categories]) + pick('source', 'Fonte', [['', 'Todas'], ...unique(docs.map(d => d.source))]) + pick('status', 'Status', [['', 'Todos'], ...unique(docs.map(d => d.status))]) +
    pick('author', 'Autor', [['', 'Todos'], ...unique(docs.map(d => d.author)).map(a => [a, agentName(a)])]) + pick('version', 'Versão', [['', 'Todas'], ...unique(docs.map(d => d.version))]) + pick('node', 'Fase ou módulo', [['', 'Todos'], ...nodeOptions()]) + pick('decision', 'Decisão', [['', 'Todas'], ...own('decisions').map(d => [d.id, d.title])]) +
    pick('group', 'Organizar', [['none', 'Lista'], ['project', 'Por projeto'], ['phase', 'Por fase'], ['module', 'Por módulo'], ['category', 'Por categoria'], ['author', 'Por autor'], ['source', 'Por fonte'], ['version', 'Por versão'], ['status', 'Por status'], ['decision', 'Por decisão']]) + pick('sort', 'Ordenar', [['updated', 'Mais recentes'], ['title', 'Título'], ['category', 'Categoria']]) +
    '</div></details><div class="panel" id="docrows">' + (docs.length ? docResults() : empty('Este projeto ainda não tem documentos. A integração documental real está prevista para a v0.3.')) + '</div>'
}

export function docs() {
  const d = own('docs').find(x => x.id === app.id)
  if (!d) return library()
  const {html, toc} = renderMarkdown(d.content || '', 'doc')
  const decisions = own('decisions').filter(q => q.doc === d.id)
  const related = own('docs').filter(x => x.id !== d.id && ((d.refs || []).includes(x.id) || (x.refs || []).includes(d.id)))
  const external = safeHref(d.ref?.url)
  const meta = fields([['Identificador', esc(d.id)], ['Categoria', esc(d.category)], ['Origem', esc(d.source + (d.origin === 'demo' ? ' (simulado)' : ''))], ['Versão', esc('v' + d.version)], ['Status', tag(d.status)], ['Autor', esc(agentName(d.author))], ['Criado', date(d.created)], ['Atualizado', date(d.updated)]])
  const revisions = d.revisions?.length ? '<ul>' + d.revisions.map(r => '<li>v' + esc(r.version) + ' · ' + date(r.date) + ' · ' + esc(r.note) + '</li>').join('') + '</ul>' : empty('A fonte não fornece histórico de revisões.')
  const reading = app.view.reading
  const context = d.nodes.find(n => nodeOf(n))
  const main = link('docs', '← Biblioteca', '', 'textlink') + head(d.category, d.title) +
    '<div class="toolbar">' + button('reading', reading ? 'Sair da leitura' : 'Modo de leitura') + (external ? '<a class="btn" href="' + (d.ref.url.startsWith('#') ? url('source', d.id) + '">Abrir fonte simulada' : external + '" target="_blank" rel="noopener noreferrer">Abrir no Notion ↗') + '</a>' : '') + link('context', 'Compilar contexto', 'doc:' + d.id, 'btn') + '</div>' +
    (toc.length ? '<nav class="panel toc" aria-label="Sumário"><b>Sumário</b>' + toc.map(t => button('scroll', esc(t.text), 'tocitem level' + t.level, data('val', t.id))).join('') + '</nav>' : '') +
    '<article class="panel prose">' + (html || empty('Conteúdo indisponível.')) + '</article>' +
    (reading ? '' : panel('Ficha documental', meta) + panel('Histórico de revisões', revisions) + panel('Etapas relacionadas', d.nodes.map(n => '<p>' + nodeLink(n) + '</p>').join('')) + panel('Decisões relacionadas', decisionRows(decisions)) + panel('Documentos relacionados', docRows(related)))
  return reading ? '<div class="reading">' + main + '</div>' : contextLayout(main, context, context ? minimap(context, app.pref.minimapCompact) : '')
}

export function sourceView() {
  const d = own('docs').find(x => x.id === app.id)
  if (!d) return library()
  return head(d.source + ' simulado', d.title, 'Prévia local. Nenhuma página externa foi consultada.') + panel('Markdown da fonte simulada', '<pre>' + esc(d.content || '') + '</pre>' + link('docs', 'Voltar ao documento', d.id, 'btn'))
}

export function decisions() {
  const d = own('decisions').find(x => x.id === app.id)
  if (d) return decisionDetail(d)
  const f = app.view.decision ??= {}
  const list = own('decisions').filter(x => (!f.status || x.status === f.status) && (!f.category || x.category === f.category) && (!f.date || x.date === f.date))
  return head(app.project.name, 'Registro de decisões', 'Decisões anteriores são preservadas. Uma nova decisão não apaga a que substituiu.') + button('new-form', 'Registrar decisão', 'btn', 'data-val="decision"') +
    '<div class="toolbar"><label>Status <select data-decision="status">' + options([['', 'Todos'], ...unique(own('decisions').map(x => x.status))], f.status) + '</select></label><label>Categoria <select data-decision="category">' + options([['', 'Todas'], ...unique(own('decisions').map(x => x.category))], f.category) + '</select></label><label>Data <input type="date" data-decision="date" value="' + esc(f.date || '') + '"></label></div>' + panel('Decisões', decisionRows(list))
}

function decisionDetail(d) {
  const chain = lineage(app.s, d.id), hit = impact(app.s, d.id)
  const name = id => { const x = own('decisions').find(y => y.id === id); return x ? link('decisions', esc(x.title), x.id, 'textlink') + ' ' + tag(x.status) : esc(id) }
  const text = v => v ? esc(v) : '<span class="muted">Não registrado</span>'
  const context = d.nodes.find(n => nodeOf(n))
  return contextLayout(link('decisions', '← Registro de decisões', '', 'textlink') + head(d.id.toUpperCase(), d.title) +
    panel('Registro', tag(d.status) + fields([['Contexto', text(d.context)], ['Problema', text(d.problem)], ['Alternativas consideradas', bullets(d.alternatives)], ['Alternativas rejeitadas', bullets(d.rejected)], ['Decisão adotada', d.status === 'Aprovada' || d.status === 'Substituída' ? esc(d.title) : 'Aguardando deliberação'], ['Justificativa', text(d.reason || d.why)], ['Consequências', text(d.consequence)], ['Riscos assumidos', bullets(d.risks)], ['Autor da proposta', text(d.proposer)], ['Responsável pela aprovação', text(d.approver)], ['Data de vigência', d.effective ? date(d.effective) : text('')], ['Evidências', bullets((d.evidence || []).map(id => app.s.evidence.find(e => e.id === id)?.title || id))]])) +
    panel('Linhagem', chain.length ? '<ul class="lineage">' + chain.map(e => '<li>' + name(e.from) + '<span class="rel">' + esc(e.type) + '</span>' + name(e.to) + '</li>').join('') + '</ul>' : empty('Sem relações com outras decisões.')) +
    panel('Associados a esta decisão', '<p><small>Lista para avaliar impacto. O escopo das atividades não é alterado automaticamente.</small></p><h3>Atividades</h3>' + hit.nodes.map(n => '<p>' + nodeLink(n.id) + '</p>').join('') + '<h3>Requisitos e regras</h3>' + docRows(hit.requirements) + '<h3>Fonte documental</h3>' + docRows(own('docs').filter(x => x.id === d.doc)) + link('context', 'Compilar contexto desta decisão', 'decision:' + d.id, 'btn')), context, context ? minimap(context, app.pref.minimapCompact) : '')
}

export function eventCard(e) {
  const nature = e.nature || (e.ai ? 'ai_suggestion' : 'fact')
  return '<details class="event nature-' + esc(nature) + '"><summary><small>' + date(e.date) + ' · ' + esc(e.by) + ' · ' + esc(e.source) + (e.demo ? ' · demonstrativo' : '') + '</small><b>' + esc(e.title) + '</b><span class="naturetag">' + esc(NATURE[nature] || nature) + '</span></summary>' +
    fields([['Identificador', esc(e.id)], ['Data e hora', dateTime(e.date)], ['Entidade', e.entity ? esc(e.entity) : nodeLink(e.node)], ['Tipo de alteração', esc(NATURE[nature] || nature)], e.before !== undefined ? ['Antes → depois', esc(e.before) + ' → ' + esc(e.after)] : null, e.reason ? ['Justificativa', esc(e.reason)] : null, ['Fonte', e.ref && safeHref(e.ref) ? '<a href="' + safeHref(e.ref) + '">' + esc(e.ref) + '</a>' : esc(e.source)]]) + '<p>' + nodeLink(e.node) + '</p></details>'
}

export function timeline() {
  const f = app.view.time ??= {group: 'Dia'}, groups = {}
  const list = own('events').filter(e => (!f.source || e.source === f.source) && (!f.nature || e.nature === f.nature)).sort((a, b) => b.date.localeCompare(a.date))
  for (const e of list) {
    const day = new Date(e.date)
    if (f.group === 'Semana') day.setUTCDate(day.getUTCDate() - (day.getUTCDay() + 6) % 7)
    const key = f.group === 'Etapa' ? nodeTitle(e.node) : (f.group === 'Semana' ? 'Semana de ' : '') + date(day.toISOString())
    ;(groups[key] ??= []).push(e)
  }
  const snaps = own('snapshots'), chosen = snaps.find(x => x.id === app.id)
  const snapView = chosen ? panel('Checkpoint: ' + esc(chosen.label), '<p>' + dateTime(chosen.date) + ' · ' + (chosen.kind === 'demo' ? 'Demonstrativo' : 'Registrado neste navegador') + '</p>' + fields([['Execução', pct(chosen.metrics.execution) + '% (hoje ' + pct(metric(app.p).execution) + '%)'], ['Conclusão efetiva', pct(chosen.metrics.completion) + '% (hoje ' + pct(metric(app.p).completion) + '%)'], ['Tarefas concluídas', chosen.metrics.done + ' / ' + chosen.metrics.count]]) + '<h3>Diferenças em relação a hoje</h3>' + (bullets(chosen.nodes.filter(n => { const now = nodeOf(n.id); return !now || ['execution', 'review', 'approval', 'progress', 'title', 'parent', 'weight'].some(k => now[k] !== n[k]) || !!now.blocked !== !!n.blocked }).map(n => n.title)))) : ''
  const context = lastNode()
  return contextLayout(head(app.project.name, 'Linha do tempo', 'Registros desde o início da coleta. Nada anterior é reconstruído.') +
    panel('Checkpoints', '<p><small>Um checkpoint guarda o estado no momento em que é criado. O Atlas não calcula como o projeto estava em datas sem registro.</small></p>' + snaps.map(x => row('time', x.label, dateTime(x.date) + ' · ' + (x.kind === 'demo' ? 'demonstrativo' : 'local'), x.id)).join('') + button('checkpoint', 'Registrar checkpoint agora')) + snapView +
    '<div class="toolbar"><label>Agrupar por <select data-time="group">' + options(['Dia', 'Semana', 'Etapa'], f.group) + '</select></label><label>Origem <select data-time="source">' + options([['', 'Todas'], 'Local', 'GitHub', 'Notion'], f.source) + '</select></label><label>Natureza <select data-time="nature">' + options([['', 'Todas'], ...Object.entries(NATURE)], f.nature) + '</select></label></div>' +
    (Object.entries(groups).map(([k, v]) => panel(esc(k), v.map(eventCard).join(''))).join('') || empty('Nenhum evento corresponde aos filtros.')), context, context ? minimap(context, true) : '')
}

// O identificador da rota escolhe o escopo: nó, doc:ID ou decision:ID.
function contextScope() {
  const c = app.view.context
  if (c.selected.length) return {type: 'set', ids: c.selected}
  const [kind, ref] = app.id.includes(':') ? app.id.split(/:(.*)/s) : ['node', app.id]
  if (kind === 'doc' && own('docs').some(d => d.id === ref)) return {type: 'doc', ids: [ref]}
  if (kind === 'decision' && own('decisions').some(d => d.id === ref)) return {type: 'decision', ids: [ref]}
  return nodeOf(ref)?.p === app.p ? {type: 'node', ids: [ref]} : {type: 'project', ids: []}
}

export function buildContext() {
  const c = app.view.context
  return compile(app.s, {p: app.p, scope: contextScope(), profile: c.profile, sections: c.sections, include: c.include, exclude: c.exclude, maxChars: c.maxChars})
}

export function contextBuilder() {
  if (app.view.context?.p !== app.p) app.view.context = {p: app.p, profile: 'execution', sections: [...PROFILES.execution.sections], include: [], exclude: [], selected: [], maxChars: 40000}
  const c = app.view.context
  if (!own('nodes').length) return head('Atlas Context', 'Context Builder') + empty('Projeto sem elementos.')
  const scope = contextScope(), result = buildContext()
  const scopeValue = scope.type === 'node' ? scope.ids[0] : scope.type === 'doc' || scope.type === 'decision' ? scope.type + ':' + scope.ids[0] : ''
  const check = (attr, value, text, on) => '<label class="inline"><input type="checkbox" ' + attr + '="' + esc(value) + '"' + (on ? ' checked' : '') + '> ' + esc(text) + '</label>'
  const included = new Set(result.manifest.map(m => m.id))
  const listed = new Set(result.candidates.map(x => x.id))
  const others = own('docs').filter(d => !listed.has(d.id))
  const context = scope.type === 'project' ? null : [scope.ids[0], app.s.docs.find(d => d.id === scope.ids[0])?.nodes[0], app.s.decisions.find(d => d.id === scope.ids[0])?.nodes[0]].find(n => nodeOf(n))
  return contextLayout(head('Atlas Context', 'Context Builder', 'Compila conteúdo documental por relações e seleção. Não usa modelo de IA.') +
    '<div class="builder"><div>' + panel('1. Escopo e perfil', '<label>Escopo <select id="ctxscope">' + options([['', 'Projeto inteiro'], ...nodeOptions(), ...own('docs').map(d => ['doc:' + d.id, 'Documento · ' + d.title]), ...own('decisions').map(d => ['decision:' + d.id, 'Decisão · ' + d.title])], scopeValue) + '</select></label>' +
      '<details ' + (c.selected.length ? 'open' : '') + '><summary>Conjunto de elementos (' + c.selected.length + ' marcados)</summary><div class="checks">' + own('nodes').map(n => check('data-ctx-node', n.id, n.title, c.selected.includes(n.id))).join('') + '</div></details>' +
      '<div class="toolbar">' + Object.entries(PROFILES).map(([k, v]) => button('profile', v.label, k === c.profile ? 'btn on' : 'btn', data('val', k))).join('') + '</div>' +
      '<label>Preset por tipo de agente <select id="ctxpreset">' + options([['', 'Nenhum'], ...Object.keys(PRESETS)], c.preset) + '</select></label><label>Limite de caracteres <input id="ctxlimit" type="number" min="2000" max="500000" step="1000" value="' + c.maxChars + '"></label>') +
    panel('2. Conteúdo', '<div class="checks">' + Object.entries(SECTIONS).map(([k, v]) => check('data-ctx-section', k, v, c.sections.includes(k))).join('') + '</div>') +
    panel('3. Documentos', '<p><small>Em ordem de relevância. Desmarque para excluir.</small></p><div class="checks">' + result.candidates.map(x => check('data-ctx-doc', x.id, x.title + ' · ' + x.relation + (included.has(x.id) ? ' · no pacote' : ''), !c.exclude.includes(x.id))).join('') + '</div><details><summary>Incluir outros documentos (' + others.length + ')</summary><div class="checks">' + others.map(d => check('data-ctx-extra', d.id, d.title, false)).join('') + '</div></details>') +
    '</div><div>' + panel('4. Prévia', '<div class="metrics"><div><small>Caracteres</small><strong>' + result.chars.toLocaleString('pt-BR') + '</strong></div><div><small>Tokens (aproximado)</small><strong>≈ ' + result.tokensApprox.toLocaleString('pt-BR') + '</strong></div><div><small>Documentos</small><strong>' + result.manifest.length + '</strong></div><div><small>Omitidos</small><strong>' + result.omitted.length + '</strong></div></div>' +
      (result.omitted.length ? '<details><summary>Conteúdo omitido</summary>' + bullets(result.omitted.map(o => o.title + ' · ' + o.reason)) + '</details>' : '') + (result.warnings.length ? '<details><summary>Avisos (' + result.warnings.length + ')</summary>' + bullets(result.warnings) + '</details>' : '') +
      '<div class="toolbar">' + button('ctx-copy', 'Copiar Markdown', 'primary') + [['md', 'Baixar Markdown'], ['json', 'JSON estruturado'], ['manifest', 'Manifesto'], ['zip', 'Pacote ZIP']].map(([k, v]) => button('ctx-download', v, 'btn', data('val', k))).join('') + '</div><pre id="md" class="preview">' + esc(result.markdown) + '</pre>') + '</div></div>', context, context ? minimap(context, true) : '')
}
