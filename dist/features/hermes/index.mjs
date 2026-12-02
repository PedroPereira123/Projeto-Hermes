// Modo central: detecção, entrada, primeiro uso e a área "Infraestrutura".
import {app, head, toast} from '../../ui/core.mjs'
import {KEY, LEGACY_KEY} from '../../domain/store.mjs'
import {createRemoteStore} from './store.mjs'
import {hermesView, setupView, loginView, onboardingView, PHASES} from './view.mjs'

const REVISION_MS = 5000

async function call(route, {method, body, base = '/api/hermes/'} = {}) {
  const response = await fetch(base + route, {method: method || (body ? 'POST' : 'GET'), headers: {'X-Atlas-Request': '1', ...(body ? {'Content-Type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(120000)})
  return {status: response.status, json: await response.json().catch(() => null)}
}
export async function hz(route, options) {
  const {status, json} = await call(route, options)
  if (status !== 200 || !json) throw Object.assign(Error(json?.error?.message || json?.message || 'O servidor do Hermes não respondeu.'), {status, code: json?.error?.code})
  return json
}

// O estado do navegador é a origem da migração: é lido, nunca alterado.
const browserState = () => { try { return localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY) } catch { return null } }

const local = {error: null, preview: null, content: null}
let status = null, repaint = () => {}, area = {}

async function preview(content) {
  local.content = content
  local.preview = await hz('migration/preview', {body: {content}})
}
async function applyPreview(form) {
  const result = await hz('migration/apply', {body: {content: local.content, hash: local.preview.hash, replace: new FormData(form).getAll('replace')}})
  local.preview = local.content = null
  return result.status === 'already_imported' ? 'Este conteúdo já tinha sido importado. Nada foi duplicado.'
    : 'Migração aplicada: ' + result.imported.length + ' projeto(s) importado(s), ' + result.kept.length + ' mantido(s), ' + result.quarantined + ' registro(s) em quarentena.'
}

// Telas anteriores ao estado: configuração, entrada e primeiro uso.
function gate(render) {
  const paint = () => {
    document.documentElement.dataset.theme = app.pref.light ? 'light' : 'dark'
    document.title = 'Entrada · Project Hermes'
    document.querySelector('#app').innerHTML = render()
  }
  repaint = paint
  paint()
}

function bind() {
  const run = async work => {
    local.error = null
    try { await work() } catch (error) { local.error = error.message }
    repaint()
  }
  document.addEventListener('submit', event => {
    const form = event.target, name = form.dataset?.hzForm
    if (!name) return
    event.preventDefault()
    event.stopImmediatePropagation()
    const values = Object.fromEntries(new FormData(form))
    run(async () => {
      if (name === 'setup' || name === 'login') { await hz(name, {body: values}); location.reload(); return }
      if (name === 'password') { await hz('password', {body: values}); local.notice = 'Senha trocada. As outras sessões foram encerradas.' }
      if (name === 'user') { await hz('users', {body: values}); local.notice = 'Conta criada.' }
      if (name === 'member') await hz('members', {body: {project: app.p, userId: values.userId, role: values.role}})
      if (name === 'migration-apply') {
        const message = await applyPreview(form)
        if (!app.remote?.ready) { location.reload(); return }
        local.migrationResult = message
        await app.remote.load()
      }
      await area.load?.()
    })
  }, true)
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-hz]')
    if (!button) return
    event.preventDefault()
    event.stopImmediatePropagation()
    const value = button.dataset.val
    run(async () => {
      const actions = {
        logout: async () => { await app.remote?.idle?.(); await hz('logout', {body: {}}); location.reload() },
        'load-demo': async () => { await hz('replace', {body: {demo: true}}); location.reload() },
        'migration-browser': () => preview(browserState()),
        'revoke-session': () => hz('sessions/' + encodeURIComponent(value), {method: 'DELETE'}),
        'revoke-others': () => hz('sessions/revoke-others', {body: {}}),
        'remove-member': () => hz('members', {body: {project: app.p, userId: value, role: null}}),
        'disable-user': () => hz('users/' + encodeURIComponent(value) + '/disable', {body: {}}),
        'conflict-discard': () => resolve(value, 'discard'),
        'conflict-reapply': () => resolve(value, 'reapply'),
        'pair-device': async () => { local.pairing = await hz('bridge/pairing', {body: {}}) },
        'revoke-device': () => hz('bridge/devices/' + encodeURIComponent(value), {method: 'DELETE'}),
        'server-backup': async () => { local.backupFile = (await hz('backup', {body: {}})).file }
      }
      if (!actions[button.dataset.hz]) return
      await actions[button.dataset.hz]()
      await area.load?.()
    })
  }, true)
  document.addEventListener('change', event => {
    if (event.target.dataset?.hzChange !== 'migration-file' || !event.target.files[0]) return
    const file = event.target.files[0]
    event.target.value = ''
    run(async () => { await preview(await file.text()) })
  })
}

async function resolve(id, choice) {
  const {status: code, json} = await call('conflicts/' + encodeURIComponent(id), {body: {choice}})
  await app.remote.refresh()
  if (code !== 200) throw Error(json?.error?.message || (json?.status === 'conflict' ? 'O registro mudou de novo: há um novo conflito.' : 'Não foi possível aplicar.'))
  local.notice = choice === 'discard' ? 'Conflito encerrado: vale a versão do servidor.' : 'Sua alteração foi reaplicada.'
}

function updateChip() {
  const chip = document.querySelector('#hz-state')
  if (!chip || !app.remote) return
  const {phase} = app.remote.status()
  chip.textContent = PHASES[phase] || phase
  chip.dataset.phase = phase
}

// Devolve "local" (modo do navegador), "gate" (aguardando entrada) ou "central".
export async function bootHermes({onData}) {
  try {
    const response = await fetch('/api/hermes/status', {headers: {'X-Atlas-Request': '1'}})
    status = response.ok ? await response.json() : null
  } catch { status = null }
  if (!status?.persistence) return 'local'
  app.gate = true
  bind()
  if (status.setupRequired || !status.authenticated) {
    gate(() => (status.setupRequired ? setupView : loginView)(local))
    return 'gate'
  }
  let ready = false
  const store = createRemoteStore({
    request: (route, options) => call(route, options),
    getState: () => app.s,
    setState: state => { app.s = state; if (ready) onData() },
    notify: event => {
      updateChip()
      if (event.message) toast(event.message)
      if (event.type === 'signed-out') location.reload()
    }
  })
  await store.load()
  if (!app.s.projects.length) {
    gate(() => onboardingView({...local, user: status.user, hasBrowserState: !!browserState()}))
    return 'gate'
  }
  ready = true
  store.ready = true
  app.gate = false
  app.remote = store
  app.user = status.user
  // AC-13 (B2-S02): limite de presença configurado no servidor (ATLAS_PRESENCE_MINUTES); sem ele, o padrão do domínio.
  app.presenceLimitMs = status.presenceLimitMs
  window.addEventListener('online', () => { store.retry(); store.refresh().catch(() => {}) })
  window.addEventListener('beforeunload', event => { if (store.status().pending) { event.preventDefault(); event.returnValue = '' } })
  setInterval(() => { if (document.visibilityState === 'visible' && !document.querySelector('#dialog').open && !document.activeElement?.matches?.('input, textarea, select')) store.refresh().catch(() => {}).finally(updateChip) }, REVISION_MS)
  return 'central'
}

export const statusChip = href => app.remote ? '<a class="hz-chip" id="hz-state" href="' + href + '" data-phase="' + app.remote.status().phase + '" aria-live="polite">' + (PHASES[app.remote.status().phase] || '') + '</a>' : ''

export const hermesPage = () => app.remote ? head('PROJECT HERMES', 'Infraestrutura', 'Conta, conectividade, conflitos, dispositivos, fontes e recuperação.') + '<div id="atlas-hermes" class="hz"><p role="status">Consultando o servidor…</p></div>'
  : head('PROJECT HERMES', 'Infraestrutura', 'Disponível quando o servidor roda com persistência central (npm start). Agora o estado está só neste navegador.')

export function mountHermes() {
  const root = document.getElementById('atlas-hermes')
  if (!root) { area = {}; return }
  const project = app.p
  const paint = () => {
    if (!root.isConnected || !area.data) return
    const open = [...root.querySelectorAll('details')].map(d => d.open)
    root.innerHTML = hermesView({...area.data, ...local, connection: app.remote.status(), hasBrowserState: !!browserState()})
    root.querySelectorAll('details').forEach((d, i) => { if (open[i]) d.open = true })
  }
  repaint = paint
  area.load = async () => {
    const user = app.user, role = app.remote.roles()[project]
    const optional = async work => { try { return await work() } catch { return null } }
    const manage = ['owner', 'admin'].includes(role)
    const [sessions, sync, conflicts, users, members, bridge, quarantine, sources] = await Promise.all([
      hz('sessions'), hz('sync'), hz('conflicts'),
      user.isOwner ? hz('users') : null, manage ? optional(() => hz('members?project=' + encodeURIComponent(project))) : null,
      user.isOwner ? hz('bridge') : null, user.isOwner ? hz('quarantine') : null,
      optional(() => hz('sources?project=' + encodeURIComponent(project), {base: '/api/memory/'}))])
    area.data = {user, role, project, githubMode: status.githubMode, origin: location.origin, projectName: id => app.s.projects.find(p => p.id === id)?.name || id,
      sessions: sessions.sessions, sync: sync.sync, conflicts: conflicts.conflicts, users: users?.users, members: members?.members, bridge, quarantine: quarantine?.items, sources: sources?.sources}
    paint()
  }
  area.load().catch(error => { if (root.isConnected) root.textContent = error.message })
}
