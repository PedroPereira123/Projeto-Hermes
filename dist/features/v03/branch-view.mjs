import {esc, options, panel, fields} from '../../ui/core.mjs'
import {renderMarkdown} from '../../ui/markdown.mjs'
import {documentDelta} from '../../domain/branch-memory.mjs'

const tabNames = {overview: 'Visão geral', code: 'Código', memory: 'Memory Diff', decisions: 'Decisões', requirements: 'Requisitos', tests: 'Testes e evidências', commits: 'Commits', handoffs: 'Handoffs e checkpoints'}
const docPath = change => [change.path, change.previousPath].some(file => /\.md$/i.test(file || ''))
const pathTypes = {
  decisions: /(?:^|\/)(?:\d+\s*-\s*)?(?:decisions|decis[oõ]es)(?:\/|$)|(?:^|\/)ADR[-_]/i,
  requirements: /(?:^|\/)(?:\d+\s*-\s*)?(?:requirements|requisitos)(?:\/|$)|(?:^|\/)(?:REQ|PRD)[-_.]/i,
  tests: /(?:^|\/)(?:tests?|e2e|specs?|(?:\d+\s*-\s*)?(?:tests|evidence|audits))(?:\/|$)|\.(?:test|spec)\.|(?:TEST|AUDIT|EVIDENCE)_/i,
  handoffs: /(?:^|\/)(?:\d+\s*-\s*)?(?:handoffs|checkpoints)(?:\/|$)|(?:^|\/)(?:CP[-_]|.*(?:CHECKPOINT|HANDOFF))/i
}
const ctl = (name, value, text) => '<button type="button" class="btn" data-v03="' + name + '" value="' + esc(value) + '">' + esc(text) + '</button>'
const input = (name, label, value, extra = '') => '<label>' + label + '<input name="' + name + '" value="' + esc(value) + '" ' + extra + '></label>'
const pretty = value => value === undefined ? '—' : typeof value === 'string' ? value : JSON.stringify(value, null, 2)
const shortened = sha => sha?.slice(0, 12) || '—'
const pre = value => '<pre class="v03-pre" tabindex="0">' + esc(value) + '</pre>'

function topology(commits) {
  if (!commits?.length) return '<p>Nenhum commit nesta seleção.</p>'
  return '<ol class="v03-graph">' + commits.map(commit => '<li>' + ctl('inspect-commit', commit.commit, shortened(commit.commit)) +
    ' <span>' + esc(commit.subject) + '</span>' + (commit.refs ? ' <small>' + esc(commit.refs) + '</small>' : '') +
    '<div><small>' + esc(commit.date) + ' · ' + (commit.parents.length > 1 ? 'merge · ' : '') + 'Pais </small>' +
    (commit.parents.map(parent => ctl('inspect-commit', parent, shortened(parent))).join(' ') || '—') + '</div></li>').join('') + '</ol>'
}

export function branchView(state) {
  const git = state.git
  if (!git) return ctl('load-git', '', 'Consultar repositório Git')
  const refs = [...new Set(['HEAD', ...git.references.map(x => x.ref), ...git.commits.map(x => x.commit)])]
  const result = state.comparison, tab = state.tab || 'overview'
  const tabs = Object.entries(tabNames).map(([key, label]) => '<button type="button" class="btn" data-v03="tab" value="' + key + '" aria-pressed="' + (key === tab) + '">' + label + '</button>').join(' ')
  const diffForm = '<form class="v03-form" data-v03-form="compare"><datalist id="atlas-ref-options">' + options(refs) + '</datalist>' +
    input('base', 'Base', state.base || git.primary || 'HEAD', 'required maxlength="240" list="atlas-ref-options"') +
    input('target', 'Comparação', state.target || git.current || 'HEAD', 'required maxlength="240" list="atlas-ref-options"') +
    '<label>Modo<select name="mode">' + options([['snapshot', 'Snapshots'], ['contribution', 'Contribuição desde o ancestral comum']], state.mode || 'snapshot') +
    '</select></label><button class="primary">Comparar</button></form><p class="muted">Snapshots comparam os dois estados finais. Contribuição compara o ancestral comum com a revisão de destino.</p>'
  const info = fields([['Branch atual', esc(git.current || 'HEAD destacado')], ['Branch principal conhecida', esc(git.primary || 'Indisponível')], ['HEAD', esc(git.commit)]])
  const treeList = git.worktrees.map(tree => '<li>' + esc(tree.name + ' · ' + (tree.branch || 'HEAD destacado') + ' · ' + shortened(tree.commit)) + (tree.active ? ' · ativo' : '') + '</li>').join('')
  const stats = git.status.map(item => '<li><code>' + esc(item.code) + '</code> ' + esc(item.path) + '</li>').join('')
  const local = git.statusAvailable === false ? '<p role="note">Modo estrito: o estado do worktree não é consultado.</p>' : '<ul>' + (stats || '<li>Sem alterações visíveis.</li>') + '</ul>'
  const fetched = git.provenance?.lastFetch ? 'Última busca nesta cópia: ' + git.provenance.lastFetch + '.' : 'Nenhuma busca registrada nesta cópia.'
  const details = '<details><summary>Worktrees e estado local</summary><ul>' + treeList + '</ul>' + local + '</details>' +
    '<details><summary>Referências Git disponíveis</summary><p>' + esc((git.provenance?.note || 'As referências remotas refletem a última atualização local.') + ' ' + fetched) + '</p><ul>' +
    git.references.map(ref => '<li>' + ctl('pick-ref', ref.ref, ref.ref) + ' <small>' + (ref.scope === 'remote-known' ? 'remota conhecida · ' : 'local · ') + esc(ref.date || shortened(ref.object)) + '</small></li>').join('') + '</ul></details>'
  let content = topology(state.commitDetails || git.commits) + (!state.commitDetails && git.moreCommits ? '<p>' + ctl('more-commits', '', 'Carregar commits anteriores') + '</p>' : '')
  if (result) {
    const changes = result.changes
    const typed = pattern => changes.filter(item => item.documentTypes?.some(type => pattern.test(type))).length
    const metrics = [['À frente', result.ahead], ['Atrás', result.behind], ['Arquivos', changes.length], ['Documentos', changes.filter(docPath).length], ['Decisões tipadas', typed(/decision/)], ['Registros de teste e evidência', typed(/test|evidence|audit/)],
      ['Linhas adicionadas', changes.reduce((sum, item) => sum + (item.added ?? 0), 0)], ['Linhas removidas', changes.reduce((sum, item) => sum + (item.removed ?? 0), 0)]]
    const summary = '<div class="metrics">' + metrics.map(([label, count]) => '<div><small>' + label + '</small><strong>' + count + '</strong></div>').join('') + '</div>'
    if (tab === 'overview') content = summary + (result.classificationsLimited ? '<p>Classificação por frontmatter limitada a 40 alterações do vault.</p>' : '') +
      (result.restricted ? '<p role="note">' + esc(result.restricted) + ' alteração(ões) ocultada(s) pela política de acesso (exclusões, segredos ou caminhos não permitidos).</p>' : '') + fields([['Base resolvida', esc(result.left)], ['Destino resolvido', esc(result.right)],
      ['Ancestrais comuns', esc(result.mergeBases.join(', ') || 'Nenhum')]]) + '<p>' + (result.from ? 'Revisão efetiva de origem ' + esc(result.from) : 'Contribuição indisponível sem um único ancestral comum.') + '</p>' +
      '<p>' + ['A', 'M', 'D', 'R'].map((kind, index) => ['Adicionados', 'Modificados', 'Removidos', 'Renomeados'][index] + ' ' + changes.filter(item => item.change.startsWith(kind)).length).join(' · ') + '</p>'
    else if (tab === 'commits') {
      const exclusive = result.exclusive
      const own = exclusive ? '<h4>Exclusivos do destino (base..destino): ' + exclusive.total + '</h4>' +
        (exclusive.hasMore ? '<p class="muted">Exibindo ' + exclusive.commits.length + ' de ' + exclusive.total + '.</p>' : '') + topology(exclusive.commits) : '<p role="note">Commits exclusivos indisponíveis.</p>'
      content = state.commitDetails ? topology(state.commitDetails) : own + '<details><summary>Histórico recente das duas revisões</summary>' + topology([...new Map([...result.after, ...result.before].map(item => [item.commit, item])).values()]) + '</details>'
    } else if (!result.from) {
      // Sem um único ancestral comum não há o que listar: dizer "sem alterações" seria falso (CLA-AUD-014).
      content = '<p role="alert">Contribuição indisponível: não há um único ancestral comum entre as revisões. Esta aba não pode afirmar que não houve alterações. Compare no modo Snapshots.</p>'
    } else {
      const filter = state.filter || ''
      const selected = changes.filter(item => tab === 'code' ? !docPath(item) : tab === 'memory' ? docPath(item) :
        pathTypes[tab].test(item.path) || pathTypes[tab].test(item.previousPath || '') ||
        item.documentTypes?.some(type => ({decisions: /decision/, requirements: /requirement|prd/, tests: /test|evidence|audit/, handoffs: /handoff|checkpoint/})[tab].test(type)))
        .filter(item => (item.path + ' ' + (item.previousPath || '')).toLowerCase().includes(filter.toLowerCase()))
      content = '<form data-v03-form="filter" class="v03-form">' + input('filter', 'Filtrar por caminho ou extensão', filter) + '<button>Filtrar</button></form>' +
        (tab === 'tests' ? '<p class="muted">Mudanças no código de teste e resultados declarados nos documentos são apresentados como fontes distintas.</p>' : '') +
        (tab === 'decisions' ? '<p class="muted">Mudanças de justificativa e status podem exigir revisão conceitual.</p>' : '') +
        '<ul class="v03-files">' + (selected.map(item => '<li>' + ctl('change', item.path, item.change + ' · ' + (item.previousPath ? item.previousPath + ' → ' : '') + item.path) +
          ' <small>' + esc(item.added == null ? 'binário ou estatística indisponível' : '+' + item.added + ' −' + item.removed) + '</small></li>').join('') || '<li>Sem alterações para este filtro.</li>') + '</ul>' +
        (state.detail ? changeView(state.detail, state.diffPart) : '')
    }
  }
  return panel('Repositório Git', info + details + diffForm + (result ? '<nav aria-label="Dimensões da comparação" class="v03-tabs">' + tabs + '</nav>' : '<h3>Grafo de commits · ligações de ancestralidade</h3>') + content + (result ? '<p>' + ctl('context-target', result.right, 'Montar contexto da revisão candidata') + '</p>' : ''))
}

function changeView(detail, part = 'patch') {
  const delta = documentDelta(detail.before, detail.after)
  const selector = (detail.before || detail.after) ? '<div class="v03-tabs">' +
    [['patch', 'Diff unificado'], ['before', 'Versão base'], ['after', 'Versão candidata']].map(([key, label]) => ctl('diff-part', key, label)).join(' ') + '</div>' : ''
  const note = detail[part]
  const content = part === 'patch' ? (detail.patch === null ? '<p>Diff indisponível para arquivo binário ou acima do limite.</p>' : pre(detail.patch)) :
    note ? '<article class="prose">' + renderMarkdown(note.body, 'v03-diff').html + '</article>' : '<p>Documento ausente nesta revisão.</p>'
  return '<section class="panel v03-diff"><h3>' + esc(detail.change.path) + '</h3>' +
    (delta ? '<p>Documento ' + esc(delta.id || detail.change.path) + '</p>' +
      (delta.metadata.length ? '<h4>Metadados alterados</h4>' + fields(delta.metadata.map(item => [item.key, pre(pretty(item.before) + '\n→\n' + pretty(item.after))])) : '') +
      (delta.sections.length ? '<h4>Seções alteradas</h4><ul>' + delta.sections.map(item => '<li>' + esc(item.key + ' · ' + item.change) + '</li>').join('') + '</ul>' : '') : '') +
    selector + content + '</section>'
}
