// Estado compartilhado da interface e pequenos componentes.
import {seed, agents} from '../model.mjs'
import {createStore} from '../domain/store.mjs'
import {progressOf, childIndex, progressText} from '../domain/progress.mjs'
import {statusLabel} from '../domain/states.mjs'
import {agentRef} from '../domain/ops.mjs'
import {icon as I} from '../icons.mjs'
import {esc} from './markdown.mjs'
export {esc, I, agents}

const memory = new Map()
let storage
try { storage = window.localStorage; storage.getItem('atlas-ui') } catch { storage = {getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v), removeItem: k => memory.delete(k)} }

export const store = createStore(storage, seed)
const loaded = store.load()
let savedPref = {}
try { savedPref = JSON.parse(storage.getItem('atlas-ui')) || {} } catch {}

// Horas da conexão com o GitHub. No modo central, uma consulta sem mudança não grava nada; a sessão que
// a pediu guarda as horas recebidas em app.view.syncTimes (REM-014).
export const connectionTimes = p => ({...app.s.connections?.find(c => c.p === p), ...app.view?.syncTimes?.[p]})
export const app = {s: loaded.state, loadStatus: loaded.status, backupSaved: loaded.backupSaved, pref: savedPref, p: null, project: null, area: 'portfolio', id: '', view: {}, trail: []}

export function savePref() {
  try { storage.setItem('atlas-ui', JSON.stringify(app.pref)) } catch {}
}

export function save() {
  // No modo central o servidor é a gravação. O estado do navegador fica intacto, como origem da migração.
  if (app.remote) { savePref(); app.remote.save(); return }
  try {
    store.save(app.s)
    savePref()
  } catch (error) {
    if (error.code !== 'unrecovered') return toast('Não foi possível salvar: armazenamento local cheio ou indisponível. Exporte um backup.')
    savePref()
    toast('Gravação suspensa para preservar o estado original. Baixe-o em Integrações → Dados deste navegador.')
  }
}

let toastTimer
export function toast(text) {
  const el = document.querySelector('#toast')
  el.textContent = text; el.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('show'), 3500)
}

export function modal(title, body) {
  const d = document.querySelector('#dialog')
  d.setAttribute('aria-labelledby', 'dialogtitle')
  d.innerHTML = '<div class="row"><h2 id="dialogtitle">' + esc(title) + '</h2>' + button('close', I('close'), 'icon', 'aria-label="Fechar"') + '</div>' + body
  if (!d.open) d.showModal()
}
export const closeModal = () => { const d = document.querySelector('#dialog'); if (d.open) d.close() }

export function download(name, content, type = 'text/plain') {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([content], {type}))
  a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const url = (area, id = '', pid = app.p) => '#/' + encodeURIComponent(pid) + '/' + area + (id ? '/' + encodeURIComponent(id) : '')
export const link = (area, html, id = '', cls = '', pid) => '<a class="' + cls + '" href="' + url(area, id, pid) + '">' + html + '</a>'
export const safeHref = u => /^(https:\/\/|#\/)/.test(u || '') ? esc(u) : null
export const button = (act, html, cls = 'btn', extra = '') => '<button type="button" class="' + cls + '" data-act="' + act + '" ' + extra + '>' + html + '</button>'
export const data = (name, value) => 'data-' + name + '="' + esc(value) + '"'

export const options = (entries, selected) => entries.map(e => { const [v, label] = Array.isArray(e) ? e : [e, e]; return '<option value="' + esc(v) + '"' + (String(v) === String(selected ?? '') ? ' selected' : '') + '>' + esc(label) + '</option>' }).join('')
export const select = (key, label, entries, selected) => '<label>' + esc(label) + ' <select data-view="' + key + '">' + options(entries, selected) + '</select></label>'

const TONE = {'Aguardando dependências': 'orange', 'Preliminar · rascunho do GitHub': 'neutral', Bloqueada: 'orange', Rejeitada: 'orange', 'Correções necessárias': 'orange', 'Revisão solicitada': 'orange', 'Aguardando revisão': 'purple', 'Aguardando aprovação': 'purple', 'Em revisão': 'purple', 'Não iniciada': 'neutral', Cancelada: 'neutral', Simulada: 'neutral', 'Modo demonstração': 'neutral', 'Não configurado': 'neutral', Desconectado: 'neutral', 'Sincronização parcial': 'orange', Erro: 'orange', 'Acesso insuficiente': 'orange', 'Credencial expirada ou revogada': 'orange', Proposta: 'neutral', Substituída: 'neutral', 'Em análise': 'purple', 'Aguardando supervisão': 'purple', Pausada: 'neutral', Interrompida: 'orange', Encerrada: 'neutral'}
export const tag = text => '<span class="tag ' + (TONE[text] || '') + '"><i></i>' + esc(text) + '</span>'

export const panel = (title, body, cls = '') => '<section class="panel ' + cls + '"><h2>' + title + '</h2>' + body + '</section>'
export const head = (label, title, desc = '') => '<div class="pagehead"><small class="eyebrow">' + esc(label) + '</small><h1>' + esc(title) + '</h1>' + (desc ? '<p>' + esc(desc) + '</p>' : '') + '</div>'
export const empty = text => '<p class="empty">' + esc(text) + '</p>'
export const row = (area, title, meta, id, pid) => link(area, '<span>' + esc(title) + '<small>' + esc(meta) + '</small></span>' + I('chev', 16), id, 'item', pid)
export const fields = pairs => '<dl class="fields">' + pairs.filter(Boolean).map(([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + v + '</dd></div>').join('') + '</dl>'
export const bullets = xs => xs?.length ? '<ul>' + xs.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '—'

export const date = t => t ? new Date(t.length === 10 ? t + 'T12:00:00' : t).toLocaleDateString('pt-BR', {day: '2-digit', month: 'short'}) : '—'
export const dateTime = t => t ? new Date(t).toLocaleString('pt-BR') : '—'

export const projectOf = id => app.s.projects.find(p => p.id === id)
export const nodeOf = id => app.s.nodes.find(n => n.id === id)
export const own = key => (app.s[key] || []).filter(x => x.p === app.p)
export const nodeTitle = id => nodeOf(id)?.title || projectOf(id)?.name || String(id).replace(/^ext:/, 'Externa: ')
export const nodeLink = id => nodeOf(id) ? link('road', esc(nodeTitle(id)), id, 'textlink', nodeOf(id).p) : id === app.p ? link('road', esc(app.project.name), '', 'textlink') : '<span>' + esc(nodeTitle(id)) + '</span>'
export const kids = id => app.s.nodes.filter(n => n.parent === id)
export const metric = id => progressOf(app.s, id)
export const pct = n => Math.round(n)
export const leafIds = () => { const index = childIndex(app.s.nodes); return app.s.nodes.filter(n => !index.has(n.id)) }
// Grupos não têm estado próprio de execução: o rótulo vem dos filhos.
export const label = n => {
  if (!kids(n.id).length || n.blocked || n.execution === 'cancelled') return statusLabel(n)
  const m = metric(n.id)
  return m.complete ? 'Concluída' : m.state === 'empty' ? 'Sem tarefas' : m.state === 'cancelled' ? 'Cancelada' : m.execution >= 100 ? 'Aguardando aceite' : m.execution > 0 ? 'Em andamento' : 'Não iniciada'
}
// Agente nos dois formatos do contrato C2: número = catálogo demonstrativo (sem conta); "usr-…" = identidade.
// O nome de uma identidade vem só do que o estado registra (autoria carimbada pelo servidor); sem ele, rótulo neutro.
function identityName(id) {
  if (app.user?.id === id && app.user.displayName) return app.user.displayName
  for (const e of app.s.events || []) if (e.account === id && typeof e.by === 'string' && e.by) return e.by
  for (const l of app.s.links || []) if (l.account === id && typeof l.createdBy === 'string' && l.createdBy) return l.createdBy
  return null
}
export function agentName(value) {
  const ref = agentRef(value)
  if (ref.kind === 'demo') return agents[ref.index] ? agents[ref.index][0] + ' (demonstrativo)' : 'Agente demonstrativo desconhecido'
  if (ref.kind === 'identity') return identityName(ref.id) || 'Agente sem nome registrado (' + ref.id.slice(4, 12) + ')'
  return 'Sem agente'
}
// Agentes exibíveis: identidades e entradas existentes do catálogo.
export const isShownAgent = value => { const ref = agentRef(value); return ref.kind === 'identity' || (ref.kind === 'demo' && !!agents[ref.index]) }

const AVATAR = ['#7ce0b2', '#afaff5', '#eab281', '#8cd4e8', '#eaa5c3']
export const team = list => '<span class="team">' + list.filter(isShownAgent).map(i => {
  const ref = agentRef(i), name = agentName(i), role = ref.kind === 'demo' ? agents[ref.index][1] : 'Identidade de agente'
  return '<i title="' + esc(name + ' · ' + role) + '" style="--avatar:' + (ref.kind === 'demo' ? AVATAR[ref.index % AVATAR.length] : '#9fb4c8') + '">' + esc(name.charAt(0)) + '</i>'
}).join('') + '</span>'

export const docRows = list => list.map(d => row('docs', d.title, d.category + ' · ' + d.source + (d.origin === 'demo' ? ' simulado' : '') + ' · v' + d.version, d.id, d.p)).join('') || empty('Nenhum documento associado.')
export const decisionRows = list => list.map(d => row('decisions', d.title, d.status + ' · ' + d.category, d.id, d.p)).join('') || empty('Nenhuma decisão associada.')

// Cada segmento é um filho imediato; a largura preenchida é a execução derivada.
export function segments(id, {path = new Set(), running = new Set(), here = '', waiting = new Set()} = {}) {
  return '<div class="segments">' + kids(id).map(n => {
    const m = metric(n.id), text = n.title + ' · ' + progressText(m) + ' · ' + label(n) + (running.has(n.id) ? ' · execução de agente registrada' : '') + (waiting.has(n.id) ? ' · aguardando decisão' : '')
    const cls = [m.blocked ? 'blocked' : '', m.state === 'cancelled' ? 'cancelled' : '', m.complete ? 'done' : '', path.has(n.id) ? 'onpath' : '', n.id === here ? 'here' : '', running.has(n.id) ? 'running' : '', waiting.has(n.id) ? 'waiting' : ''].join(' ')
    return '<a aria-label="' + esc(text) + '" title="' + esc(text) + '"' + (path.has(n.id) ? ' aria-current="location"' : '') + ' href="' + url('road', n.id, n.p) + '" class="' + cls + '"><i style="width:' + pct(m.execution) + '%"></i></a>'
  }).join('') + '</div>'
}
