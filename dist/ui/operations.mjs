// Portfólio, visão geral, agentes, aprovações e central de integrações.
import {store, app, esc, url, link, button, data, tag, panel, head, empty, row, fields, bullets, options, date, dateTime, modal, team, nodeOf, nodeTitle, nodeLink, own, kids, metric, pct, label, agentName, agents, isShownAgent, segments, docRows, decisionRows, projectOf, I, connectionTimes} from './core.mjs'
import {art, terrain} from '../art.mjs'
import {OPEN_APPROVAL, agentState, agentRef, runLabel, runPresence, PRESENCE, PRESENCE_LIMIT_MS} from '../domain/ops.mjs'
import {nextActions} from '../domain/actions.mjs'
import {descendants} from '../domain/progress.mjs'
import {TARGETS, DEFAULT_MAPPING} from '../domain/sync.mjs'
import {actionsPanel, progressPanel, minimap} from './navigation.mjs'
import {contextLayout, lastNode} from './panel.mjs'
import {progressText} from '../domain/progress.mjs'
import {FIELD_TARGETS} from '../domain/sync.mjs'
import {eventCard} from './memory.mjs'

export const ORIGIN = {demo: 'Fictício', 'github-demo': 'Importação simulada', github: 'GitHub conectado', local: 'Local'}
const openApprovals = pid => app.s.approvals.filter(a => a.p === pid && OPEN_APPROVAL.includes(a.status))

export function projectStatus(project) {
  const m = metric(project.id)
  if (m.blocked) return 'Bloqueado'
  if (openApprovals(project.id).some(a => a.kind === 'Aprovação de entrega')) return 'Em revisão'
  if (m.complete) return 'Concluído'
  return m.state === 'empty' ? 'Sem tarefas' : m.state === 'cancelled' ? 'Cancelado' : 'Em andamento'
}
const lastEvent = pid => app.s.events.filter(e => e.p === pid).reduce((a, e) => !a || e.date > a.date ? e : a, null)
const phaseName = pid => { let n = nextActions(app.s, pid).recommended[0]?.node; while (n && n.parent !== pid) n = nodeOf(n.parent); return n?.title || 'Resumo' }
const ART = ['atlas', 'orion', 'alexandria', 'horizon']
const color = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#9fb4c8'

function card(project) {
  const i = ART.indexOf(project.id), m = metric(project.id), last = lastEvent(project.id)
  return '<article class="project" style="--accent:' + color(project.color) + '"><div class="visual v' + Math.max(i, 0) + '"><span class="code">' + esc(ORIGIN[project.origin] || project.origin) + '</span><span class="target">+</span><a aria-label="Abrir ' + esc(project.name) + '" href="' + url('overview', '', project.id) + '">' + (i >= 0 ? art(i) : terrain()) + '</a></div><div class="cardbody"><div class="row"><small class="eyebrow">' + esc(project.type) + '</small>' + tag(projectStatus(project)) + '</div><h3><a href="' + url('overview', '', project.id) + '">' + esc(project.name) + '</a></h3><p>' + esc(project.description) + '</p><div class="row progresslabel"><span>Execução · efetiva ' + pct(m.completion) + '%</span><b>' + progressText(m) + '</b></div>' + segments(project.id) +
    '<p class="cardmeta">' + m.blocked + ' bloqueio(s) · ' + openApprovals(project.id).length + ' aprovação(ões) · atividade ' + date(last?.date) + '</p><div class="cardfoot">' + button('quick', I('layers', 15) + ' ' + esc(phaseName(project.id)) + I('down', 12), 'phase', data('val', project.id) + ' aria-label="Resumo de ' + esc(project.name) + '"') + team(project.team || []) + '</div></div></article>'
}

export function cards() {
  const f = app.view.portfolio ??= {query: '', status: 'Todos', origin: '', sort: 'original'}
  const list = app.s.projects.filter(p => (p.name + ' ' + p.type).toLowerCase().includes(f.query.toLowerCase()) && (f.status === 'Todos' || projectStatus(p) === f.status) && (!f.origin || p.origin === f.origin))
  const by = {Nome: (a, b) => a.name.localeCompare(b.name), Progresso: (a, b) => metric(b.id).execution - metric(a.id).execution, Bloqueios: (a, b) => metric(b.id).blocked - metric(a.id).blocked, Atividade: (a, b) => (lastEvent(b.id)?.date || '').localeCompare(lastEvent(a.id)?.date || '')}[f.sort]
  if (by) list.sort(by)
  return list.map(card).join('') || empty('Nenhum projeto corresponde à busca.')
}

export function portfolio() {
  const f = app.view.portfolio ??= {query: '', status: 'Todos', origin: '', sort: 'original'}
  const stats = [['folder', 'Projetos', app.s.projects.length, 'mint'], ['pulse', 'Em andamento', app.s.projects.filter(p => projectStatus(p) === 'Em andamento').length, 'blue'], ['approval', 'Aprovações pendentes', app.s.approvals.filter(a => OPEN_APPROVAL.includes(a.status)).length, 'purple'], ['block', 'Bloqueios', app.s.nodes.filter(n => n.blocked).length, 'orange']]
  return '<div class="hero"><div class="contours">' + terrain() + '</div><div class="heroText"><div class="eyebrow"><i class="dot"></i> VISÃO GLOBAL</div><h1>Portfólio de projetos</h1><p>Onde cada projeto está, o que trava o avanço e o que espera a sua decisão.</p></div><span class="heroMark">ATLAS / SYS.02</span></div><section class="stats">' + stats.map(([ic, t, v, c]) => '<div><span class="statIcon ' + c + '">' + I(ic, 19) + '</span><div><small>' + t + '</small><strong>' + String(v).padStart(2, '0') + '</strong></div></div>').join('') + '</section><section><div class="sectionhead"><h2>Projetos <em>' + app.s.projects.length + '</em></h2><div class="controls"><label class="search">' + I('search', 15) + '<input id="query" aria-label="Buscar projeto" placeholder="Buscar projeto..." value="' + esc(f.query) + '"></label>' + button('filters', I('filter', 16) + ' Filtros' + (f.status !== 'Todos' || f.origin || f.sort !== 'original' ? ' •' : '')) + '<div class="toggle">' + button('grid', I('grid', 16), app.pref.list ? '' : 'selected', 'aria-label="Grade"') + button('list', I('list', 16), app.pref.list ? 'selected' : '', 'aria-label="Lista"') + '</div></div></div><div id="cards" class="cards ' + (app.pref.list ? 'listview' : '') + '">' + cards() + '</div></section>'
}

export function overview() {
  const project = app.project
  return head(project.type + ' · ' + (ORIGIN[project.origin] || ''), project.name, project.description) + minimap(app.p, true) + panel('Estado do projeto', progressPanel(app.p) + segments(app.p) + link('road', 'Explorar roadmap →', '', 'btn')) +
    '<div class="columns">' + panel('Próximas ações', actionsPanel(app.p)) +
    panel('Supervisão', row('approval', 'Solicitações', openApprovals(app.p).length + ' aguardando decisão') + own('nodes').filter(n => n.blocked).map(n => row('road', n.title, 'Bloqueada: ' + n.blocked.reason, n.id)).join('')) +
    panel('Evidências recentes', own('evidence').slice(-3).reverse().map(e => row('road', e.title, e.type + ' · ' + ({declared: 'declarada', imported: 'importada', verified: 'verificada'})[e.verification], e.node)).join('') || empty('Sem evidências.')) +
    panel('Documentos recentes', docRows(own('docs').slice().sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, 3))) +
    panel('Atividade registrada', own('events').slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4).map(eventCard).join('') || empty('Sem eventos.')) +
    panel('Fontes', row('settings', 'GitHub e Notion', app.s.connections.find(c => c.p === app.p)?.status || 'Simulação local')) + '</div>'
}

export function quickSummary(pid) {
  const project = projectOf(pid), m = metric(pid), next = nextActions(app.s, pid).recommended[0], last = lastEvent(pid)
  modal(project.name, tag(projectStatus(project)) + fields([['Fase atual', esc(phaseName(pid))], ['Próxima ação', esc(next?.node.title || 'Nenhuma executável')], ['Tarefas', m.done + ' / ' + m.count + ' concluídas'], ['Execução', pct(m.execution) + '%'], ['Bloqueios', m.blocked], ['Última atividade', last ? esc(last.title) + ' · ' + date(last.date) : '—'], ['Origem', esc(ORIGIN[project.origin] || project.origin)]]) + '<a class="btn" href="' + url('overview', '', pid) + '">Abrir projeto →</a>')
}

export function agentsPage() {
  const ids = [...new Set([...(app.project.team || []), ...own('agentRuns').map(r => r.agent)])].filter(isShownAgent)
  const now = Date.now()
  // Presença derivada do último sinal recebido pelo servidor; sem sinal, desconhecida, e a sessão continua no estado registrado.
  const presence = r => {
    const value = runPresence(r, now, app.presenceLimitMs || PRESENCE_LIMIT_MS)
    if (value === 'closed') return ''
    if (value === 'active') return ' · Presença: ' + PRESENCE.active
    return ' · Presença: ' + PRESENCE.unknown + ' (' + (r.lastSignal ? 'sem sinal desde ' + esc(dateTime(r.lastSignal)) : 'nenhum sinal registrado') + '; a sessão não foi encerrada)'
  }
  const runView = r => '<details class="run"><summary>' + esc(r.objective || 'Sessão sem objetivo') + ' · ' + esc(runLabel(r.state)) + presence(r) + (r.demo ? ' <small>(demonstrativo)</small>' : '') + '</summary>' + fields([['ID', esc(r.id)], ['Atividade', nodeLink(r.node)], ['Início', esc(dateTime(r.start))], ['Fim', esc(dateTime(r.end))],
    ['Sessão anterior (retomada)', r.predecessor ? esc(r.predecessor) : '—'], ['Último sinal recebido', r.lastSignal ? esc(dateTime(r.lastSignal)) : 'Nenhum registrado'], r.declaredAt ? ['Data declarada pelo agente', esc(r.declaredAt)] : null,
    ['Contexto utilizado', (r.context || []).map(id => link('docs', esc(id), id, 'textlink')).join(', ') || '—'], ['Ações', bullets(r.actions)], ['Artefatos', bullets(r.artifacts)], ['Erros', bullets(r.errors)], ['Evidências', bullets(r.evidence)], ['Handoff', r.handoff ? link('docs', 'Abrir', r.handoff, 'textlink') : '—']]) + '</details>'
  return head(app.project.name, 'Agentes de IA', 'Estados derivados de registros. A presença vem do último sinal recebido; sem sinal recente, ela é desconhecida e a sessão não é encerrada.') +
    '<div class="columns">' + ids.map(i => {
      const ref = agentRef(i), a = ref.kind === 'demo' ? agents[ref.index] : null
      const state = agentState(app.s, i, app.p), tasks = own('nodes').filter(n => n.agent === i && !kids(n.id).length), runs = own('agentRuns').filter(r => r.agent === i)
      const about = a ? '<p>' + esc(a[1] + ' · ' + a[2]) + ' · catálogo demonstrativo, sem conta</p>' : '<p>Identidade de agente (conta do Hermes) · <small>' + esc(i) + '</small></p>'
      const overlap = state.overlap ? '<p class="empty" role="note">' + state.runs.length + ' sessões abertas ao mesmo tempo neste projeto: confira se há sobreposição de trabalho.</p>' : ''
      return panel(team([i]) + ' ' + esc(agentName(i)), tag(state.label) + (state.demo ? ' <small>com base em registro demonstrativo</small>' : '') + about + overlap + '<details><summary>Atividades atribuídas (' + tasks.length + ')</summary>' + tasks.map(n => row('road', n.title, label(n), n.id)).join('') + '</details><h3>Sessões (AgentRun)</h3>' + (runs.map(runView).join('') || empty('Nenhuma sessão registrada.')) + (tasks.length ? button('handoff', 'Preparar handoff →', 'btn', data('val', tasks.find(n => n.id === state.run?.node)?.id || tasks[0].id) + ' ' + data('agent', a ? a[1] : '')) : ''))
    }).join('') + '</div>' + (ids.length ? '' : empty('Nenhum agente atribuído a este projeto.'))
}

export function approvals() {
  const f = app.view.approval ??= {group: 'Projeto', all: ''}
  const list = app.s.approvals.filter(a => f.all || a.p === app.p)
  const pending = list.filter(a => OPEN_APPROVAL.includes(a.status)), decided = list.filter(a => !OPEN_APPROVAL.includes(a.status))
  const affected = a => app.s.dependencies.filter(d => d.from === a.node).map(d => d.to)
  const age = a => Math.max(0, Math.floor((Date.now() - new Date(a.created || Date.now())) / 864e5))
  const key = {Projeto: a => projectOf(a.p)?.name, Prioridade: a => 'Prioridade ' + (a.priority || 'não definida'), Tipo: a => a.kind, Impacto: a => a.impact || 'Não informado', Antiguidade: a => age(a) > 7 ? 'Há mais de 7 dias' : 'Últimos 7 dias', 'Dependências afetadas': a => affected(a).length ? affected(a).length + ' dependência(s) afetada(s)' : 'Sem dependências afetadas'}[f.group]
  const item = a => {
    const docs = app.s.docs.filter(d => (a.docs || []).includes(d.id)), evidence = app.s.evidence.filter(e => e.node === a.node)
    return '<section class="panel approval" id="' + esc(a.id) + '"><div class="row wrap"><h2>' + esc(a.title) + '</h2>' + tag(a.status) + '</div><p>' + esc(a.kind) + ' · prioridade ' + esc(a.priority || '—') + ' · ' + esc(projectOf(a.p)?.name) + ' · aberta há ' + age(a) + ' dia(s)</p><details ' + (app.id === a.id || OPEN_APPROVAL.includes(a.status) ? 'open' : '') + '><summary>Informações para decidir</summary>' +
      fields([['Contexto', esc(nodeOf(a.node)?.description || '—')], ['Proposta', esc(a.proposal || a.title)], ['Justificativa', esc(a.justification || '—')], ['Alternativas', bullets(a.alternatives)], ['Consequências', esc(a.consequences || '—')], ['Entidades afetadas', [a.node, ...affected(a)].map(nodeLink).join(', ')], ['Evidências', bullets(evidence.map(e => e.title + ' (' + e.verification + ')'))]]) + docRows(docs) + decisionRows(app.s.decisions.filter(d => d.id === a.decision)) + '</details>' +
      (a.history?.length ? '<h3>Histórico</h3>' + bullets(a.history.map(h => dateTime(h.at) + ' · ' + h.by + ' · ' + h.from + ' → ' + h.to + ' · ' + h.reason)) : '') +
      (OPEN_APPROVAL.includes(a.status) ? '<div class="toolbar">' + ['Aprovar', 'Solicitar revisão', 'Rejeitar'].map(t => button('review', t, 'btn', data('val', t) + ' ' + data('request', a.id))).join('') + '</div>' : '') + '</section>'
  }
  const groups = {}
  for (const a of pending.sort((a, b) => age(b) - age(a))) (groups[key(a)] ??= []).push(a)
  const focused = list.find(a => a.id === app.id)
  const context = focused && focused.p === app.p ? focused.node : lastNode()
  return contextLayout(head(f.all ? 'Todos os projetos' : app.project.name, 'Central de aprovações', 'Decisões ficam registradas no Atlas. Nenhuma altera GitHub ou Notion.') + button('new-form', 'Nova solicitação', 'btn', 'data-val="approval"') +
    '<div class="toolbar"><label>Agrupar por <select data-approval="group">' + options(['Projeto', 'Prioridade', 'Tipo', 'Impacto', 'Antiguidade', 'Dependências afetadas'], f.group) + '</select></label><label>Escopo <select data-approval="all">' + options([['', 'Projeto atual'], ['1', 'Todos os projetos']], f.all) + '</select></label></div>' +
    (Object.entries(groups).map(([k, v]) => '<h2 class="grouptitle">' + esc(k) + ' (' + v.length + ')</h2>' + v.map(item).join('')).join('') || empty('Nenhuma solicitação aguardando decisão.')) + (decided.length ? '<h2 class="grouptitle">Decididas</h2>' + decided.map(item).join('') : ''), context, context ? minimap(context, true) : '')
}

const DOCS = ['README', 'ARCHITECTURE', 'DATA_MODEL', 'SECURITY', 'GITHUB_INTEGRATION', 'NOTION_INTEGRATION', 'INTEGRATION_PLAN', 'PROJECT_MANAGEMENT', 'DESIGN_SYSTEM', 'TEST_REPORT', 'IMPLEMENTATION_REPORT', 'ROADMAP', 'CHANGELOG', 'AGENTS']

const AUTO = {off: 'Desligada', waiting: 'Ligada, aguardando o próximo intervalo', running: 'Consultando agora', offline: 'Suspensa: sem conexão', backoff: 'Falhou; intervalo ampliado', stopped: 'Parada por falta de credencial ou acesso'}
function autoSyncPanel() {
  const auto = app.pref.autoSync || {enabled: false, minutes: 5}
  return '<p class="muted">Funciona só enquanto esta página está aberta e o servidor local está rodando. Não há webhooks nem processo em segundo plano. A sincronização manual continua disponível.</p>' +
    '<label class="inline"><input type="checkbox" id="autosync-on"' + (auto.enabled ? ' checked' : '') + '> Atualizar automaticamente os projetos importados</label> <label>Intervalo em minutos (mínimo 1) <input type="number" id="autosync-minutes" min="1" max="120" value="' + esc(auto.minutes) + '"></label>' +
    '<p role="status">Situação: ' + esc(AUTO[app.view.autoStatus || 'off']) + '</p>'
}

export function settings() {
  const server = app.view.server, connection = app.s.connections.find(c => c.p === app.p), demo = app.project.origin === 'demo'
  const runs = own('syncRuns').slice(-5).reverse(), times = connectionTimes(app.p)
  const github = connection ? fields([['Modo de operação', connection.mode === 'demo' ? 'Demonstração' : 'Conectado · somente leitura'], ['Estado', tag(connection.status)], ['Escopo autorizado', esc(connection.scope || 'Importação simulada')], ['Última tentativa', dateTime(times.lastAttempt)], ['Última sincronização completa', dateTime(times.lastSuccess)], ['Última leitura recebida', dateTime(times.lastObservedAt)], ['Itens consultados', esc(connection.counts?.items ?? '—')], ['Fora do escopo (ocultos)', esc(connection.counts?.redacted ?? 0)], ['Dados desatualizados', own('nodes').filter(n => n.sync && n.sync.state !== 'current').length], ['Hierarquia parcial', esc(connection.counts?.hierarchyOutside ?? 0)], ['Dependências', esc(connection.counts?.dependencies ?? 0)], ['Project na origem', connection.projectClosed ? 'Encerrado' : 'Aberto'], ['Repositórios autorizados', 'A lista de proprietários não isola repositórios. Use ATLAS_GITHUB_ALLOWED_REPOS no servidor.'], ['Erros', bullets(connection.errors)], ['Permissões', 'Somente leitura. Escrita desabilitada.']]) + button('resync', 'Sincronizar agora')
    : fields([['Modo de operação', 'Demonstração'], ['Estado', tag('Simulada')], ['Escopo autorizado', 'Nenhum acesso externo'], ['Última simulação', dateTime(own('integrations').find(i => i.source === 'GitHub')?.time)], ['Permissões', 'Nenhuma']]) + (demo ? button('sync', 'Verificar dados simulados', 'btn', 'data-val="GitHub"') : '')
  const notion = fields([['Modo de operação', 'Demonstração (integração real prevista para a v0.3)'], ['Estado', tag(demo ? 'Simulada' : 'Não configurado')], ['Documentos no escopo', own('docs').length], ['Última simulação', dateTime(own('integrations').find(i => i.source === 'Notion')?.time)], ['Limitações', 'Nenhuma página do Notion é consultada.']]) + (demo ? button('sync', 'Verificar dados simulados', 'btn', 'data-val="Notion"') : '')
  return head(app.project.name, 'Central de integrações', 'Indicadores verdes aparecem somente para conexões reais.') +
    panel('Conectar e importar um Project do GitHub', '<p>O assistente só lê. Nada é criado, alterado ou excluído no GitHub.</p><p>' + (server ? 'Servidor local: modo ' + esc(server.mode) : 'Servidor do Atlas ainda não verificado.') + '</p>' + button('wizard', 'Abrir assistente', 'primary')) +
    '<div class="columns">' + panel('GitHub', github) + panel('Notion', notion) + '</div>' +
    panel('Atualização automática', autoSyncPanel()) +
    panel('Execuções de sincronização', runs.map(r => '<p>' + dateTime(r.at) + ' · ' + (r.complete ? 'completa' : 'parcial') + ' · ' + esc(r.summary || r.added + ' novos, ' + r.updated + ' atualizados') + '</p>' + (r.errors?.length ? bullets(r.errors) : '')).join('') || empty('Nenhuma execução neste navegador.')) +
    panel('Projetos conectados', app.s.connections.map(c => row('settings', projectOf(c.p)?.name || c.p, c.status, '', c.p)).join('') || empty('Nenhum projeto importado.')) +
    panel(app.remote ? 'Dados centrais do Hermes' : 'Dados deste navegador', (app.remote || store.unrecovered() === null ? '' : '<p role="alert">Gravação suspensa: o estado salvo está ilegível e não coube em uma cópia. Baixe o original antes de restaurar a demonstração ou importar um backup.</p><p>' + button('download-original', 'Baixar estado original') + '</p>') + '<p>' + (app.remote ? 'O estado fica no banco do Hermes. A exportação traz só os projetos que a sua conta pode ler; restaurar e importar substituem tudo e são reservados ao proprietário. Para migrar sem substituir, use Infraestrutura.' : 'O estado demonstrativo fica só neste perfil.') + ' Backups contêm tudo o que foi importado: guarde-os com cuidado se houver dados privados.</p><div class="toolbar">' + button('backup', 'Exportar backup') + '<label class="btn">Importar backup<input type="file" id="importfile" accept="application/json" hidden></label>' + button('reset', 'Restaurar demonstração') + '</div>') +
    panel('Documentação', DOCS.map(d => '<a class="item" href="./manual/' + d + '.md" download>' + d + '.md ↓</a>').join(''))
}

function fieldMapping(w, v) {
  const rows = Object.entries(FIELD_TARGETS).map(([target, info]) => {
    const names = info.types.flatMap(type => v.available[type] || [])
    return '<label>' + esc(info.label) + '<select data-fieldmap="' + target + '">' + options([['', 'Não mapear'], ...names], w.mapping.fields?.[target] || '') + '</select></label>'
  }).join('')
  return '<h3>Mapeamento de campos (opcional)</h3><p class="muted">Nenhum campo é interpretado sem a sua escolha. Os não mapeados são mantidos como metadados. Valores mapeados passam a ser editados só no GitHub.</p>' + rows +
    '<label>Escala do percentual<select data-fieldmap="progressScale">' + options([['100', '0 a 100'], ['1', '0 a 1']], String(w.mapping.progressScale || 100)) + '</select></label>'
}

export function wizardHtml(w) {
  const steps = ['Conexão', 'Proprietário', 'Project', 'Prévia e mapeamento']
  const header = '<p><small>' + steps.map((t, i) => i === w.step ? '<b>' + (i + 1) + '. ' + t + '</b>' : (i + 1) + '. ' + t).join(' · ') + '</small></p>' + (w.error ? '<p class="errorbox">' + esc(w.error) + '</p>' : '') + (w.busy ? '<p role="status">Consultando…</p>' : '')
  if (w.step === 0) return header + '<p>Escolha a origem. A demonstração usa dados fictícios e funciona sem credenciais.</p>' + button('wizard-demo', 'Usar demonstração', 'primary') + ' ' + button('wizard-check', 'Testar servidor local') +
    (w.status ? '<p>Servidor: modo <b>' + esc(w.status.mode) + '</b>.' + (w.status.mode !== 'readonly' ? ' Para dados reais, configure o modo readonly (veja GITHUB_INTEGRATION.md).' : '') + '</p>' : '') +
    (w.status?.mode === 'readonly' && !w.status.authenticated ? '<form id="sessionform"><label>Chave de acesso local do Atlas (impressa no terminal do servidor; não é o token do GitHub)<input type="password" name="key" required autocomplete="off"></label><button class="btn">Entrar</button></form>' : '')
  const permissions = w.capabilities ? fields([['Conta', esc(w.capabilities.login)], ['Leitura de Projects', w.capabilities.readProjects === null ? 'Não informada pelo tipo de token' : w.capabilities.readProjects ? 'Disponível' : 'Escopo ausente'], ['Escopos', esc(w.capabilities.scopes?.join(', ') || 'Não informados')], ['Excesso de permissão', w.capabilities.excessive?.length ? esc(w.capabilities.excessive.join(', ')) + ' (reduza o token)' : 'Nenhum detectado'], ['Escrita', 'Desabilitada']]) : ''
  if (w.step === 1) return header + permissions + '<form id="ownerform"><label>Proprietário (login)<input name="owner" value="' + esc(w.owner || '') + '" placeholder="vazio = a conta do token"></label><label>Tipo<select name="type">' + options([['user', 'Usuário'], ['organization', 'Organização']], w.ownerType) + '</select></label><button class="primary">Listar Projects</button></form>'
  if (w.step === 2) return header + (w.projects?.map(p => button('wizard-project', esc(p.title) + ' <small>#' + esc(p.number) + '</small>', 'item', data('val', p.nodeId))).join('') || empty('Nenhum Project acessível para este proprietário.'))
  const v = w.preview
  if (!v) return header
  const statuses = v.statuses.map(s => '<label>Status “' + esc(s) + '”<select data-mapping="' + esc(s.toLowerCase()) + '">' + options([['', 'Sem correspondência (progresso desconhecido)'], ...Object.entries(TARGETS)], w.mapping.statuses[s.toLowerCase()] || '') + '</select></label>').join('')
  return header + fields([['Project', esc(w.snapshot.project.title)], ['Elementos', v.nodes], ['Raízes da hierarquia', v.roots], ['Repositórios', esc(v.repositories.join(', ') || '—')], ['Rascunhos', v.drafts], ['Pull Requests no Project', v.pullRequestItems], ['Itens com hierarquia parcial', v.hierarchyOutside], ['Itens ocultos', v.redacted], ['Consulta', v.complete ? 'Completa' : 'Parcial: ausências não serão tratadas como remoção'], ['Hierarquia e integridade', v.issues.length ? bullets(v.issues.map(i => i.message)) : 'Sem problemas']]) + (v.errors.length ? bullets(v.errors) : '') +
    '<h3>Mapeamento de estados</h3><p><small>Issue fechada não significa revisada nem aprovada. O fechamento prevalece sobre o campo de status.</small></p>' + (statuses || empty('Nenhum campo "' + DEFAULT_MAPPING.statusField + '" nos itens.')) + fieldMapping(w, v) + button('wizard-confirm', 'Confirmar importação local', 'primary')
}
