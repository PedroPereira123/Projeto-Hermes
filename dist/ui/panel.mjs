// Blocos da v0.2.1: painel contextual, dados do GitHub, vínculos e formulários locais.
import {app, esc, url, link, button, data, tag, empty, fields, bullets, options, date, dateTime, modal, nodeOf, nodeTitle, nodeLink, own, projectOf, connectionTimes} from './core.mjs'
import {renderMarkdown} from './markdown.mjs'
import {APPROVAL_KINDS} from '../domain/ops.mjs'
import {lastObservation} from '../domain/sync.mjs'
import {RELATIONS} from '../domain/memory.mjs'

// Etapa que dá contexto às telas sem etapa própria: a última consultada neste projeto.
export const lastNode = () => { const id = app.pref.lastNode?.[app.p]; return nodeOf(id)?.p === app.p ? id : null }

// Sem etapa em contexto, a tela não recebe painel nem minimapa.
export function contextLayout(main, nodeId, panelHtml) {
  if (!nodeId) return main
  const hidden = !!app.pref.panelHidden
  return '<div class="contextlayout' + (hidden ? ' panelhidden' : '') + '"><div>' + button('panel', hidden ? 'Mostrar painel de contexto' : 'Recolher painel de contexto', 'btn small paneltoggle', 'aria-expanded="' + !hidden + '"') + main + '</div>' +
    '<div class="contextpanel" id="contextpanel" role="complementary" aria-label="Painel de contexto">' + button('drawer', 'Fechar contexto ✕', 'btn drawerclose') + panelHtml + '</div></div>' +
    button('drawer', '◧ Contexto', 'btn drawerbtn', 'aria-controls="contextpanel" aria-expanded="false"')
}

const external = (href, text) => /^https:\/\//.test(href || '') ? '<a class="textlink" target="_blank" rel="noopener noreferrer" href="' + esc(href) + '">' + esc(text) + '</a>' : esc(text)
const SYNC = {current: 'Atualizado', stale: 'Desatualizado', archived: 'Arquivado na origem', removed: 'Não encontrado na última consulta completa'}
const REASON = {partial: 'consulta parcial', credential: 'credencial expirada ou revogada', forbidden: 'sem autorização', not_found: 'não encontrado', temporary: 'erro temporário', error: 'erro'}
const KIND = {issue: 'Issue', draft: 'Rascunho (Draft Issue)', pull_request: 'Pull Request no Project (referência, fora do progresso)'}

export function warnings(node) {
  const out = []
  if (node.reviewStale) out.push((node.reviewStale.invalidated ? 'Aceite anterior deixou de valer: ' : 'Revisar o aceite: ') + node.reviewStale.reason + ' (' + dateTime(node.reviewStale.at) + '). O registro anterior está no histórico.')
  if (node.parentOutside?.hidden) out.push('O pai desta Issue está em um repositório fora do escopo autorizado. A hierarquia mostrada é parcial.')
  else if (node.parentOutside) out.push('O pai desta Issue está fora deste Project: ' + (node.parentOutside.title || node.parentOutside.ref || 'referência inacessível') + '. A hierarquia mostrada é parcial.')
  if (node.childrenOutside) out.push(node.childrenOutside + ' sub-issue(s) fora deste Project ou sem acesso. A estrutura abaixo é parcial.')
  if (node.sync && node.sync.state !== 'current') out.push('Dados ' + (SYNC[node.sync.state] || node.sync.state).toLowerCase() + (node.sync.reason ? ' (' + REASON[node.sync.reason] + ')' : '') + '.')
  return out.map(text => '<p class="errorbox" role="note">' + esc(text) + '</p>').join('') + (node.parentOutside?.url ? '<p>' + external(node.parentOutside.url, 'Abrir pai externo') + '</p>' : '')
}

// Texto da origem é dado: Markdown escapado, sem HTML nem imagens.
export function description(node) {
  if (!node.external?.connectionId) return ''
  const {html} = renderMarkdown(node.description || '', 'body')
  return '<h3>Descrição na origem</h3>' + (html ? '<div class="prose external">' + html + '</div>' : empty('Sem descrição na origem.')) + (node.descriptionTruncated ? '<p class="muted">Descrição truncada no limite de importação. Abra a origem para o texto completo.</p>' : '')
}

// Resultados de CI são lidos pelo servidor, só para o que o GitHub já vinculou ao item.
function ciControls(node) {
  const connection = app.s.connections.find(c => c.p === node.p)
  if (!app.remote || connection?.mode !== 'readonly') return ''
  const items = [...(node.pullRequests || []).map(p => button('ci-pr', 'Importar CI do PR #' + esc(p.number), 'btn small', data('val', p.number))), ...(node.commits || []).slice(0, 10).map(c => button('ci-commit', 'Importar CI de ' + esc(c.oid.slice(0, 7)), 'btn small', data('val', c.oid)))]
  return items.length ? '<div class="toolbar">' + items.join('') + '</div><p class="muted">Resultado de CI é evidência importada: não equivale a verificação nem a aprovação.</p>' : ''
}
const legacyBlock = node => node.blocked && node.blocked.source !== 'github' ? '<p class="errorbox" role="note">Bloqueio sem origem no GitHub: ' + esc(node.blocked.reason) + '</p><p>' + button('legacy-block', 'Remover bloqueio…', 'btn small', data('val', node.id)) + '</p>' : ''

export function githubDetails(node) {
  if (!node.external?.connectionId) return ''
  const e = node.external, marks = own('milestones').filter(m => m.members?.includes(node.id))
  const fieldRows = (Array.isArray(node.fields) ? node.fields : []).map(f => '<tr><th scope="row">' + esc(f.name) + '</th><td>' + esc(f.value ?? '—') + '</td><td>' + esc({text: 'texto', date: 'data', number: 'número', single_select: 'seleção', iteration: 'iteração'}[f.type] || f.type) + '</td></tr>').join('')
  const links = [...(node.pullRequests || []).map(p => external(p.url, 'PR #' + p.number + ' · ' + p.title) + ' — ' + esc(p.state === 'MERGED' ? 'mesclado · encerra a Issue' : p.state === 'CLOSED' ? 'fechado sem merge · não encerrou a Issue' : 'aberto · encerrará a Issue se for mesclado')),
    ...(node.commits || []).map(c => external(c.url, c.oid.slice(0, 7) + ' · ' + c.message) + ' — ' + (c.relation === 'closes' ? 'encerrou a Issue' : 'citou a Issue'))]
  return '<details class="github" open><summary>Dados do GitHub</summary>' + fields([['Tipo', esc(KIND[node.kind] || 'Issue')], ['Repositório', esc(e.repository || '—')], ['Origem', e.url ? external(e.url, 'Issue #' + e.issueNumber) : 'Sem URL'], ['Estado', esc([e.state, e.stateReason].filter(Boolean).join(' · ') || '—')], ['Criada', dateTime(e.createdAt)], ['Última atualização', dateTime(e.updatedAt)], ['Última observação', dateTime(lastObservation(node, connectionTimes(node.p)))], ['Responsáveis', esc((node.assignees || []).join(', ') || '—')], ['Labels', (node.labels || []).map(l => '<span class="chip">' + esc(l.name) + '</span>').join(' ') || '—'], node.estimate != null ? ['Estimativa', esc(node.estimate)] : null,
    ['Marcos', marks.map(m => (m.url ? external(m.url, m.title) : esc(m.title)) + ' (' + esc(m.externalState === 'closed' ? 'encerrado' : m.externalState === 'open' ? 'aberto' : 'estado não informado') + (m.externalProgress != null ? ', ' + esc(Math.round(m.externalProgress)) + '% na origem' : '') + '; aprovação local: ' + esc(m.approval === 'approved' ? 'aprovada' : 'não registrada') + ')').join('<br>') || 'Nenhum']]) +
    (fieldRows ? '<h3>Campos do Project</h3><div class="tablewrap"><table class="datatable"><thead><tr><th>Campo</th><th>Valor</th><th>Tipo</th></tr></thead><tbody>' + fieldRows + '</tbody></table></div>' : '') +
    '<h3>Pull Requests e commits vinculados</h3>' + (links.length ? '<ul>' + links.map(x => '<li>' + x + '</li>').join('') + '</ul>' : empty('Nenhum vínculo registrado pelo GitHub.')) + ciControls(node) + legacyBlock(node) + '<p class="muted">Merge ou commit não comprova os critérios de aceite. Só vínculos que o GitHub registra são importados.</p></details>'
}

// Relações explícitas por identificador. Registros removidos saem da lista e ficam no histórico.
export function sourceLinks(id) {
  const list = own('links').filter(l => l.node === id && !l.removedAt)
  return '<h3>Vínculos entre fontes (' + list.length + ')</h3>' + (list.map(l => '<div class="evidence">' + fields([l.githubRef ? ['GitHub', esc(l.githubRef)] : null, l.notionRef ? ['Notion', esc(l.notionRef) + (l.notionContent ? ' · conteúdo não recuperado' : '')] : null, l.url ? ['URL', external(l.url, l.url)] : null, l.doc ? ['Documento', link('docs', esc(app.s.docs.find(d => d.id === l.doc)?.title || 'Abrir'), l.doc, 'textlink')] : null, l.decision ? ['Decisão', link('decisions', esc(app.s.decisions.find(d => d.id === l.decision)?.title || 'Abrir'), l.decision, 'textlink')] : null, l.evidence ? ['Evidência', esc(app.s.evidence.find(e => e.id === l.evidence)?.title || '—')] : null, l.note ? ['Nota', esc(l.note)] : null, l.demo ? ['Origem', 'referência fictícia'] : null]) + (l.demo ? '' : button('link-remove', 'Remover vínculo', 'btn small', data('val', l.id))) + '</div>').join('') || empty('Sem vínculos entre fontes.'))
}

const field = (name, text, extra = '') => '<label>' + text + '<input name="' + name + '" ' + extra + '></label>'
const area = (name, text, extra = '') => '<label>' + text + '<textarea name="' + name + '" rows="2" ' + extra + '></textarea></label>'
const choose = (name, text, entries, selected) => '<label>' + text + '<select name="' + name + '">' + options(entries, selected) + '</select></label>'
const nodeChoice = selected => choose('node', 'Etapa', own('nodes').map(n => [n.id, n.title]), selected)
const none = (list, text = 'Nenhum') => [['', text], ...list]

export function openForm(kind, nodeId) {
  if (!own('nodes').length) return
  const node = nodeOf(nodeId)?.p === app.p ? nodeId : lastNode() || own('nodes')[0].id
  const forms = {
    approval: ['Nova solicitação de aprovação', nodeChoice(node) + choose('kind', 'Tipo', APPROVAL_KINDS) + field('title', 'Título', 'required') + area('proposal', 'Proposta') + area('justification', 'Justificativa', 'required') + area('alternatives', 'Alternativas, uma por linha') + area('consequences', 'Consequências') + choose('priority', 'Prioridade', ['Alta', 'Média', 'Baixa'], 'Média') + choose('decision', 'Decisão relacionada', none(own('decisions').map(d => [d.id, d.title]), 'Nenhuma')) + '<label class="inline"><input type="checkbox" name="gate"> A atividade espera esta decisão para avançar</label>'],
    decision: ['Nova decisão', nodeChoice(node) + field('title', 'Título', 'required') + field('category', 'Categoria', 'value="Operação"') + area('context', 'Contexto') + area('problem', 'Problema') + area('alternatives', 'Alternativas, uma por linha') + area('rejected', 'Alternativas rejeitadas, uma por linha') + area('why', 'Justificativa') + area('consequence', 'Consequências') + area('risks', 'Riscos, um por linha') + choose('doc', 'Fonte documental', none(own('docs').map(d => [d.id, d.title]))) + choose('replaces', 'Substitui (somente após aprovação)', none(own('decisions').filter(d => d.status === 'Aprovada').map(d => [d.id, d.title]), 'Nenhuma')) + choose('relationType', 'Outra relação', none(RELATIONS.filter(r => !/ubstitu/.test(r)), 'Nenhuma')) + choose('relationTarget', 'Com a decisão', none(own('decisions').map(d => [d.id, d.title]), 'Nenhuma'))],
    link: ['Novo vínculo', nodeChoice(node) + '<p class="muted">Preencha ao menos um destino. Referências do Notion não trazem o conteúdo da página.</p>' + field('githubRef', 'Issue do GitHub (dono/repositorio#numero)') + field('notionRef', 'Página do Notion (URL ou ID)') + field('url', 'URL externa (https)') + choose('doc', 'Documento', none(own('docs').map(d => [d.id, d.title]))) + choose('decision', 'Decisão', none(own('decisions').map(d => [d.id, d.title]), 'Nenhuma')) + choose('evidence', 'Evidência', none(own('evidence').map(e => [e.id, e.title]), 'Nenhuma')) + field('note', 'Nota')]
  }
  const [title, body] = forms[kind]
  modal(title, '<form id="newform" ' + data('kind', kind) + '><p class="muted">Registro local do Atlas. Nada é enviado a sistemas externos.</p>' + body + '<button class="primary">Registrar</button></form>')
}
