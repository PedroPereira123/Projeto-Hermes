// Atlas Navigation: minimapa, navegação transversal, roadmap, mapas e modo Focus.
import {app, esc, url, link, button, data, tag, panel, head, empty, row, fields, bullets, date, dateTime, nodeOf, nodeTitle, nodeLink, own, kids, metric, pct, label, agentName, segments, docRows, decisionRows, I} from './core.mjs'
import {ancestors, descendants, milestonesApproved, childIndex, progressOf} from '../domain/progress.mjs'
import {EXECUTION, REVIEW, APPROVAL, isComplete, statusLabel} from '../domain/states.mjs'
import {nextActions, GROUPS} from '../domain/actions.mjs'
import {contextualDocs} from '../domain/memory.mjs'
import {VERIFICATION} from '../domain/ops.mjs'

export const MODES = {segments: 'Roadmap segmentado', tree: 'Árvore', deps: 'Dependências', map: 'Mapa geral'}

// Onde agentes têm execução aberta, incluindo os ancestrais. Diferente de onde o usuário está.
function runningIds() {
  const ids = new Set()
  for (const r of own('agentRuns')) if (!r.end && r.state === 'started') for (const n of ancestors(app.s, r.node)) ids.add(n.id)
  return ids
}

export function minimap(current, compact = false) {
  const chain = current === app.p ? [] : ancestors(app.s, current), path = new Set(chain.map(n => n.id)), running = runningIds()
  const levels = [app.p, ...chain.map(n => n.id)].filter(id => kids(id).length)
  const line = id => {
    const m = metric(id), inside = chain.find(n => n.parent === id)
    return '<li><div class="mmhead">' + (id === app.p ? link('road', esc(app.project.name)) : nodeLink(id)) + '<b>' + pct(m.execution) + '%</b></div>' + segments(id, {path, running, here: current}) + (compact ? '' : '<small>' + (inside ? 'Em: ' + esc(inside.title) + ' · ' + esc(label(inside)) : kids(id).length + ' elementos neste nível') + '</small>') + '</li>'
  }
  const agentsAt = own('agentRuns').filter(r => !r.end && r.state === 'started').map(r => '<li>' + esc(agentName(r.agent)) + ' em ' + nodeLink(r.node) + (r.demo ? ' <small>(registro demonstrativo)</small>' : '') + '</li>').join('')
  return '<details class="minimap" ' + (app.pref.minimapClosed ? '' : 'open') + '><summary data-act="minimap">' + I('layers', 15) + ' Minimapa <small>' + esc(current === app.p ? app.project.name : nodeTitle(current)) + '</small></summary>' +
    '<div class="row"><span class="legend"><i class="k here"></i> Você está aqui <i class="k running"></i> Agente executando</span>' + button('minimap-compact', app.pref.minimapCompact ? 'Detalhar' : 'Compactar', 'btn small') + '</div>' +
    '<ol class="levels">' + levels.map(line).join('') + '</ol>' +
    (!compact && !kids(current).length && current !== app.p ? '<p><small>Posição atual: ' + esc(nodeTitle(current)) + ' · ' + esc(label(nodeOf(current))) + '</small></p>' : '') +
    (agentsAt && !compact ? '<ul class="agentsat">' + agentsAt + '</ul>' : '') + '</details>'
}

export function crumbs(current) {
  const chain = current === app.p ? [] : ancestors(app.s, current)
  return '<nav class="crumbtrail" aria-label="Caminho">' + link('road', esc(app.project.name)) + chain.map(n => ' <span>/</span> ' + nodeLink(n.id)).join('') + '</nav>'
}

export function transversal(current) {
  const node = nodeOf(current)
  if (!node) return ''
  const siblings = kids(node.parent), at = siblings.findIndex(n => n.id === current)
  const step = (n, text) => n ? '<a class="btn" href="' + url('road', n.id) + '">' + text + '</a>' : '<span class="btn disabled" aria-disabled="true">' + text + '</span>'
  const before = app.s.dependencies.filter(d => d.to === current), after = app.s.dependencies.filter(d => d.from === current)
  const back = [...app.trail].reverse().find(t => t.p === app.p && t.id !== current)
  return '<div class="transversal"><div class="toolbar">' + step(siblings[at - 1], '← Anterior') + '<a class="btn" href="' + url('road', node.parent === app.p ? '' : node.parent) + '">↑ Pai</a>' + step(siblings[at + 1], 'Próxima →') +
    (back ? '<a class="btn" href="' + url('road', back.id === app.p ? '' : back.id) + '">↺ Voltar a ' + esc(nodeTitle(back.id)) + '</a>' : '') +
    '<a class="btn" href="' + url('focus', current) + '">◎ Focar</a><a class="btn" href="' + url('context', current) + '">Compilar contexto</a></div>' +
    '<p class="siblings"><small>Mesmo nível (a ordem não indica sequência):</small> ' + siblings.map(n => n.id === current ? '<strong>' + esc(n.title) + '</strong>' : nodeLink(n.id)).join(' · ') + '</p>' +
    (before.length ? '<p><small>Depende de:</small> ' + before.map(d => nodeLink(d.from)).join(', ') + '</p>' : '') +
    (after.length ? '<p><small>Libera:</small> ' + after.map(d => nodeLink(d.to)).join(', ') + '</p>' : '') + '</div>'
}

export function progressPanel(id) {
  const m = metric(id)
  const note = m.state === 'empty' ? 'Sem tarefas cadastradas: não é considerado concluído.' : m.state === 'cancelled' ? 'Ramo cancelado: não é considerado concluído.' : m.complete ? 'Conclusão efetiva atingida.' : ''
  return '<div class="metrics">' + [['Execução', pct(m.execution) + '%'], ['Conclusão efetiva', pct(m.completion) + '%'], ['Tarefas concluídas', m.done + ' / ' + m.count], ['Marcos aprovados', id === app.p ? milestonesApproved(app.s, app.p) + ' / ' + own('milestones').length : '—'], ['Bloqueios', m.blocked]].map(([k, v]) => '<div><small>' + k + '</small><strong>' + v + '</strong></div>').join('') + '</div>' +
    (note ? '<p>' + note + '</p>' : '') + (m.unknown ? '<p>' + m.unknown + ' atividade(s) com progresso desconhecido, contadas como 0% sem estimativa.</p>' : '') + (m.invalidWeights ? '<p>' + m.invalidWeights + ' peso(s) inválido(s), tratados como 1.</p>' : '')
}

const actionItem = i => row('road', i.node.title, i.reasons.join(' · '), i.node.id)

export function actionsPanel(scope = app.p, limit = 4) {
  const r = nextActions(app.s, app.p)
  const inside = scope === app.p ? null : new Set([scope, ...descendants(app.s, scope).map(n => n.id)])
  const filter = list => inside ? list.filter(i => inside.has(i.node.id)) : list
  const recommended = filter(r.recommended)
  const rest = Object.entries(GROUPS).map(([k, text]) => { const list = filter(r.groups[k]); return list.length ? '<details><summary>' + text + ' (' + list.length + ')</summary>' + list.map(actionItem).join('') + '</details>' : '' }).join('')
  return (recommended.slice(0, limit).map(actionItem).join('') || empty('Nenhuma atividade executável agora. Veja os grupos abaixo.')) + rest + '<p><small>Ordem por prioridade, prazo e atividades liberadas. Sem durações, o caminho crítico não é calculado.</small></p>'
}

// Índices montados uma vez por desenho; sem eles a árvore custa nós × nós.
function tree(root, open, waits = situations()) {
  const index = childIndex(app.s.nodes), byId = new Map(app.s.nodes.map(n => [n.id, n]))
  const walk = parent => (index.get(parent) || []).map(n => {
    const title = link('road', esc(n.title), n.id, 'textlink')
    if (index.has(n.id)) return '<details data-tree="' + esc(n.id) + '" ' + (open.has(n.id) ? 'open' : '') + '><summary>' + title + ' <small>' + pct(progressOf(app.s, n.id, index, byId).execution) + '%</small></summary>' + (open.has(n.id) ? walk(n.id) : '<div data-lazy></div>') + '</details>'
    return '<div class="leaf">' + title + ' <small>' + esc(itemMeta(n, waits, true)) + '</small></div>'
  }).join('')
  return walk(root)
}

function dependencyView(root) {
  const inside = new Set([root, ...descendants(app.s, root).map(n => n.id)])
  const list = app.s.dependencies.filter(d => (inside.has(d.from) || inside.has(d.to)) && (nodeOf(d.to)?.p === app.p))
  if (!list.length) return panel('Dependências operacionais', empty('Sem dependências registradas neste ramo.'))
  return panel('Dependências operacionais', '<p><small>Relações de “precisa vir antes”. Independem da hierarquia.</small></p><ul class="depflow">' + list.map(d => {
    const from = nodeOf(d.from), ok = d.external ? d.resolved === true : from && (kids(from.id).length ? metric(from.id).complete : isComplete(from))
    return '<li><span class="box">' + nodeLink(d.from) + '</span><span class="arrow ' + (ok ? 'ok' : '') + '">' + (ok ? '→ satisfeita' : '⇢ pendente') + '</span><span class="box">' + nodeLink(d.to) + '</span></li>'
  }).join('') + '</ul>')
}

// Mapa geral com expansão progressiva. Só os ramos abertos são desenhados.
export function mapView(current) {
  const expanded = (app.view.expanded ??= {})[app.p] ??= new Set([...ancestors(app.s, current).map(n => n.id)])
  const pos = new Map(), edges = []
  let line = 0, deepest = 0
  const place = (id, depth) => {
    deepest = Math.max(deepest, depth)
    const open = id === app.p || expanded.has(id), list = open ? kids(id) : []
    const first = line
    for (const k of list) { place(k.id, depth + 1); edges.push([id, k.id]) }
    if (!list.length) line++
    pos.set(id, [16 + depth * 240, 16 + ((first + line - 1) / 2) * 46])
  }
  place(app.p, 0)
  const width = deepest * 240 + 240, height = line * 46 + 24, zoom = app.view.zoom || 1
  const path = new Set(ancestors(app.s, current).map(n => n.id))
  const curve = (a, b, cls) => { if (!pos.has(a) || !pos.has(b)) return ''; const [x, y] = pos.get(a), [u, v] = pos.get(b); const start = cls === 'dep' ? x + 100 : x + 200, end = cls === 'dep' ? u + 100 : u; return '<path class="' + cls + '" d="M' + start + ' ' + (y + 17) + ' C' + (start + 28) + ' ' + (y + 17) + ' ' + (end - 28) + ' ' + (v + 17) + ' ' + end + ' ' + (v + 17) + '"/>' }
  const box = id => {
    const [x, y] = pos.get(id), node = nodeOf(id), title = nodeTitle(id), has = kids(id).length && id !== app.p
    return '<g class="mapnode ' + (id === current ? 'here ' : path.has(id) ? 'onpath ' : '') + (node?.blocked ? 'blocked' : '') + '" data-node="' + esc(id) + '"><a href="' + url('road', id === app.p ? '' : id) + '"><title>' + esc(title + ' · ' + pct(metric(id).execution) + '%' + (node ? ' · ' + label(node) : '')) + '</title><rect x="' + x + '" y="' + y + '" width="' + (has ? 174 : 200) + '" height="34" rx="6"/><text x="' + (x + 9) + '" y="' + (y + 21) + '">' + esc(title.length > 23 ? title.slice(0, 22) + '…' : title) + '</text></a>' +
      (has ? '<g role="button" tabindex="0" aria-label="' + (expanded.has(id) ? 'Recolher ' : 'Expandir ') + esc(title) + '" data-act="expand" ' + data('val', id) + ' class="toggler"><rect x="' + (x + 177) + '" y="' + y + '" width="30" height="34" rx="6"/><text x="' + (x + 187) + '" y="' + (y + 23) + '">' + (expanded.has(id) ? '−' : '+') + '</text></g>' : '') + '</g>'
  }
  return panel('Mapa geral do projeto', '<div class="row wrap"><small>Linha contínua: hierarquia · Tracejada: dependência entre itens visíveis</small><span class="toolbar">' + button('zoom', '−', 'btn', 'data-val="-1" aria-label="Reduzir"') + button('zoom', '+', 'btn', 'data-val="1" aria-label="Ampliar"') + button('fit', 'Ajustar') + button('center', 'Centralizar') + button('expand-all', 'Expandir tudo') + button('collapse-all', 'Recolher') + '</span></div>' +
    '<div class="graph" tabindex="0" data-width="' + width + '"><svg width="' + width * zoom + '" height="' + height * zoom + '" viewBox="0 0 ' + width + ' ' + height + '">' + edges.map(([a, b]) => curve(a, b, 'tree')).join('') + app.s.dependencies.map(d => curve(d.from, d.to, 'dep')).join('') + [...pos.keys()].map(box).join('') + '</svg></div>')
}

const TABS = ['Visão geral', 'Subetapas', 'Documentos', 'Decisões', 'Dependências', 'Histórico', 'Evidências']

export function evidenceList(id) {
  const ids = new Set([id, ...descendants(app.s, id).map(n => n.id)])
  const list = own('evidence').filter(e => id === app.p || ids.has(e.node))
  return list.map(e => '<div class="evidence"><b>' + esc(e.title) + '</b><small>' + esc(e.id + ' · ' + e.type + ' · ' + e.origin + ' · ' + e.author) + ' · ' + date(e.date) + '</small>' + fields([['Verificação', tag(VERIFICATION[e.verification] || e.verification)], ['Etapa', nodeLink(e.node)], ['Critério', esc(nodeOf(e.node)?.criteria?.find(c => c.id === e.criterion)?.text || 'Não vinculado')], e.ref ? ['Referência', /^https:\/\//.test(e.ref) ? '<a class="textlink" target="_blank" rel="noopener noreferrer" href="' + esc(e.ref) + '">' + esc(e.ref) + '</a>' : esc(e.ref)] : null, e.doc ? ['Documento', link('docs', 'Abrir', e.doc, 'textlink')] : null]) + (e.verification !== 'verified' ? button('verify', 'Marcar como verificada', 'btn small', data('val', e.id)) : '<small>Verificada por ' + esc(e.verifiedBy) + '</small>') + '</div>').join('') || empty('Sem evidências registradas.')
}

// Situação calculada pelo motor de próximas ações. Dependência pendente não é bloqueio.
function situations() {
  const map = new Map()
  for (const list of Object.values(nextActions(app.s, app.p).groups)) for (const i of list) map.set(i.node.id, i)
  return map
}

// Resumo de um item nas listas: estado, espera por dependência, rascunho e status da origem.
function itemMeta(n, map, leaf = !kids(n.id).length) {
  return [leaf ? statusLabel(n) : 'Grupo', map.get(n.id)?.group === 'waiting_deps' ? GROUPS.waiting_deps : '', n.preliminary ? 'Rascunho' : '', n.external?.status ? 'GitHub: ' + n.external.status : ''].filter(Boolean).join(' · ')
}

function githubStatus(node) {
  if (!node.external?.connectionId) return null
  const status = node.external.status, mapping = app.s.connections.find(c => c.id === node.external.connectionId)?.mapping
  return ['Status no GitHub', status ? esc(status) + (mapping?.statuses[status.toLowerCase()] ? '' : ' · sem correspondência no Atlas') : 'Sem valor']
}

function statesBlock(node) {
  const now = situations().get(node.id)
  return fields([now ? ['Situação operacional', tag(GROUPS[now.group]) + ' ' + esc(now.reasons[0])] : null, ['Execução', tag(EXECUTION[node.execution])], ['Revisão', tag(REVIEW[node.review])], ['Aprovação', tag(APPROVAL[node.approval])], ['Bloqueio', node.blocked ? tag('Bloqueada') + ' ' + esc(node.blocked.reason) : 'Sem bloqueio'], ['Conclusão efetiva', isComplete(node) ? 'Sim' : 'Não']])
}
const criteriaBlock = node => node.criteria?.length ? '<ul class="criteria">' + node.criteria.map(c => '<li>' + (c.met ? '☑' : '☐') + ' ' + esc(c.text) + '</li>').join('') + '</ul>' : empty('Nenhum critério de aceite cadastrado.')

// Relações explícitas por identificador entre Issue, página, documento, decisão e evidência.
function sourceLinks(id) {
  const list = own('links').filter(l => l.node === id)
  return '<h3>Vínculos entre fontes (' + list.length + ')</h3>' + (list.map(l => fields([['GitHub', esc(l.githubRef)], ['Notion', esc(l.notionRef)], ['Documento', link('docs', 'Abrir', l.doc, 'textlink')], ['Decisão', link('decisions', 'Abrir', l.decision, 'textlink')], ['Evidência', esc(app.s.evidence.find(e => e.id === l.evidence)?.title || '—')], l.demo ? ['Origem', 'referência fictícia'] : null])).join('') || empty('Sem vínculos entre fontes.'))
}

export function roadmap() {
  const node = nodeOf(app.id)?.p === app.p ? nodeOf(app.id) : null, root = node?.id || app.p
  const mode = app.view.mode || 'segments', tab = app.view.tab || TABS[0], leaf = node && !kids(root).length
  const inside = new Set([root, ...descendants(app.s, root).map(n => n.id)])
  const docs = node ? contextualDocs(app.s, app.p, root) : null
  const waits = situations()
  const detail = {
    'Visão geral': () => '<p>' + esc(node ? node.description || 'Sem descrição.' : app.project.description) + '</p>' + (node?.preliminary ? '<p>' + tag('Preliminar · rascunho do GitHub') + '</p>' : '') + (node && leaf ? statesBlock(node) + '<h3>Critérios de conclusão</h3>' + criteriaBlock(node) : '') + (node ? fields([githubStatus(node), ['Agente responsável', esc(agentName(node.agent))], ['Prioridade', esc(node.priority || 3)], ['Prazo', node.due ? date(node.due) : 'Não definido'], node.external?.url ? ['Origem', '<a class="textlink" target="_blank" rel="noopener noreferrer" href="' + esc(node.external.url) + '">Issue #' + esc(node.external.issueNumber) + '</a>'] : ['Origem', esc(node.external?.issueId || 'Rascunho')], node.sync ? ['Sincronização', esc({current: 'Atual', stale: 'Desatualizado', archived: 'Arquivado na origem', removed: 'Não encontrado na última consulta completa'}[node.sync.state])] : null]) + button('edit', 'Editar etapa') + ' ' + button('evidence-new', 'Declarar evidência') + (node.execution === 'executed' && !node.external?.connectionId ? ' ' + button('reopen', 'Reabrir') : '') : '') + '<h3>Próximas ações</h3>' + actionsPanel(root, 3),
    Subetapas: () => kids(root).map(k => row('road', k.title, pct(metric(k.id).execution) + '% executado · ' + itemMeta(k, waits), k.id)).join('') || empty('Tarefa terminal.'),
    Documentos: () => node ? [['direct', 'Diretamente associados'], ['inherited', 'Herdados das etapas superiores'], ['children', 'Produzidos pelas subetapas'], ['references', 'Referências complementares']].map(([k, t]) => '<h3>' + t + ' (' + docs[k].length + ')</h3>' + docRows(docs[k])).join('') + sourceLinks(root) : '<p>' + link('docs', 'Abrir a biblioteca do projeto', '', 'textlink') + '</p>',
    Decisões: () => decisionRows(own('decisions').filter(d => !node || d.nodes.some(n => inside.has(n)))),
    Dependências: () => dependencyView(root),
    Histórico: () => own('events').filter(e => !node || inside.has(e.node)).slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 25).map(e => '<div class="event"><small>' + dateTime(e.date) + ' · ' + esc(e.by) + '</small><b>' + esc(e.title) + '</b></div>').join('') || empty('Sem eventos registrados.'),
    Evidências: () => evidenceList(root)
  }
  const views = {
    segments: () => panel('Progresso ponderado', progressPanel(root) + segments(root) + kids(root).map(k => row('road', k.title, pct(metric(k.id).execution) + '% executado · ' + itemMeta(k, waits), k.id)).join('')),
    tree: () => panel('Árvore do projeto', tree(app.p, new Set([...ancestors(app.s, root).map(n => n.id), ...(app.pref.tree?.[app.p] || [])]))),
    deps: () => dependencyView(root),
    map: () => mapView(root)
  }
  return '<div class="contextlayout"><div>' + crumbs(root) + head('Roadmap hierárquico', node?.title || 'Roadmap do projeto') + transversal(root) +
    '<div class="toolbar" role="tablist">' + Object.entries(MODES).map(([k, v]) => button('mode', v, k === mode ? 'btn on' : 'btn', data('val', k))).join('') + '</div>' + (views[mode] || views.segments)() +
    '<section class="panel"><div class="tabs">' + TABS.map(t => button('tab', t, t === tab ? 'on' : '', data('val', t))).join('') + '</div>' + detail[tab]() + own('approvals').filter(a => a.node === root).map(a => '<p>Solicitação formal: ' + link('approval', esc(a.title), a.id, 'textlink') + ' ' + tag(a.status) + '</p>').join('') + '</section></div>' +
    '<div class="contextpanel" role="complementary">' + minimap(root, app.pref.minimapCompact) + '</div></div>'
}

export function focus() {
  const node = nodeOf(app.id)?.p === app.p ? nodeOf(app.id) : null
  const target = node || nextActions(app.s, app.p).recommended[0]?.node
  if (!target) return head('Modo Focus', app.project.name) + empty('Não há atividade para focar.') + link('road', 'Voltar ao roadmap', '', 'btn')
  const docs = contextualDocs(app.s, app.p, target.id), leaf = !kids(target.id).length
  const open = [...target.criteria?.filter(c => !c.met).map(c => 'Critério aberto: ' + c.text) || [], target.blocked ? 'Bloqueio: ' + target.blocked.reason : '', ...app.s.dependencies.filter(d => d.to === target.id).map(d => 'Depende de: ' + nodeTitle(d.from))].filter(Boolean)
  return '<div class="focusview"><div class="row wrap">' + crumbs(target.id) + link('road', '✕ Sair do foco', target.id, 'btn') + '</div>' + head('Modo Focus', target.title, target.description) + minimap(target.id, true) +
    panel('Estado', leaf ? statesBlock(target) + button('edit', 'Editar etapa', 'btn', data('val', target.id)) : progressPanel(target.id) + segments(target.id)) +
    (leaf ? panel('Critérios de conclusão', criteriaBlock(target)) : '') + panel('Pendências', bullets(open)) + panel('Próximas ações', actionsPanel(target.id, 3)) +
    panel('Documentos', docRows([...docs.direct, ...docs.inherited].slice(0, 6))) + panel('Decisões', decisionRows(own('decisions').filter(d => d.nodes.includes(target.id)))) + '</div>'
}
