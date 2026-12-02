// Servidor local do Atlas: arquivos estáticos e API própria de leitura do GitHub.
import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {randomBytes, timingSafeEqual, createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import {createMemoryApi, parseMemoryBindings} from './memory/api.mjs'
import {GitHubClient, GitHubError} from './github/client.mjs'
import {RealGitHubProvider, MockGitHubProvider, restrictRepositories} from './github/provider.mjs'
import {createHermes} from './hermes/api.mjs'
import {readFileSync} from 'node:fs'
import {instanceRoot, resolveFromRoot} from './data-dir.mjs'
import {checkpointOnShutdown} from './lifecycle.mjs'
import {STORAGE} from './persistence/closing.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), DIST = path.join(ROOT, 'dist')
const LOOPBACK = ['127.0.0.1', '::1', 'localhost']
const TYPES = {'.html': 'text/html', '.mjs': 'text/javascript', '.css': 'text/css', '.md': 'text/markdown', '.json': 'application/json', '.svg': 'image/svg+xml'}
const DOCS = ['README', 'ARCHITECTURE', 'DESIGN_SYSTEM', 'INTEGRATION_PLAN', 'CHANGELOG', 'AGENTS', 'PROJECT_MANAGEMENT', 'GITHUB_INTEGRATION', 'NOTION_INTEGRATION', 'DATA_MODEL', 'SECURITY', 'TEST_REPORT', 'IMPLEMENTATION_REPORT', 'ROADMAP']
const SESSION_MS = 8 * 3600e3, MAX_SESSIONS = 20

const list = text => (text || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean)

// Perfil de máquina (C8): ATLAS_MACHINE_PROFILE escolhe a entrada de <dataDir>/machines.json ({perfil: {memoryBindings}}).
function machineBindings(env, dataDir) {
  const profile = env.ATLAS_MACHINE_PROFILE
  if (!profile) return null
  if (!/^[\w.-]{1,64}$/.test(profile)) throw Error('ATLAS_MACHINE_PROFILE inválido: use até 64 letras, números, ponto, hífen ou sublinhado (perfil).')
  if (!dataDir) throw Error('ATLAS_MACHINE_PROFILE exige a persistência ligada: o perfil é lido de machines.json na pasta de dados.')
  const file = path.join(dataDir, 'machines.json')
  let machines
  try { machines = JSON.parse(readFileSync(file, 'utf8')) } catch (error) {
    throw Error(error.code === 'ENOENT' ? 'ATLAS_MACHINE_PROFILE definido, mas ' + file + ' não existe (perfil ' + profile + ').' : 'machines.json ilegível ou com JSON inválido em ' + file + '.')
  }
  if (!machines || typeof machines !== 'object' || Array.isArray(machines) || !Object.hasOwn(machines, profile)) throw Error('Perfil de máquina "' + profile + '" não consta em machines.json.')
  const entry = machines[profile]
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw Error('Perfil de máquina "' + profile + '" inválido em machines.json.')
  return entry.memoryBindings === undefined ? null : parseMemoryBindings(JSON.stringify(entry.memoryBindings), {root: instanceRoot(env)})
}

export function readConfig(env = process.env) {
  const mode = env.ATLAS_GITHUB_MODE || 'demo', host = env.ATLAS_HOST || '127.0.0.1'
  if (!['demo', 'readonly'].includes(mode)) throw Error('ATLAS_GITHUB_MODE aceita "demo" ou "readonly". Escrita não está disponível.')
  if (mode === 'readonly') {
    // Sem autenticação de usuários, a integração real só roda em ambiente local protegido.
    if (!LOOPBACK.includes(host)) throw Error('O modo readonly só pode escutar em endereço local (127.0.0.1).')
    if (!env.GITHUB_TOKEN) throw Error('Defina GITHUB_TOKEN no ambiente do servidor para o modo readonly.')
    if (env.ATLAS_ACCESS_KEY && env.ATLAS_ACCESS_KEY.length < 16) throw Error('ATLAS_ACCESS_KEY precisa de ao menos 16 caracteres.')
  }
  // A persistência central é ligada por ATLAS_DATA_DIR (o "npm start" define um padrão).
  const persistence = env.ATLAS_PERSISTENCE || (env.ATLAS_DATA_DIR ? 'on' : 'off')
  if (!['on', 'off'].includes(persistence)) throw Error('ATLAS_PERSISTENCE aceita "on" ou "off".')
  if (persistence === 'on' && !env.ATLAS_DATA_DIR) throw Error('Defina ATLAS_DATA_DIR para ligar a persistência.')
  // Relativo: contra a raiz da instância (ATLAS_INSTANCE_ROOT), não contra o diretório de trabalho.
  const dataDir = persistence === 'on' ? resolveFromRoot(env.ATLAS_DATA_DIR, env) : null
  const memoryBindings = env.ATLAS_MEMORY_BINDINGS ? parseMemoryBindings(env.ATLAS_MEMORY_BINDINGS) : machineBindings(env, dataDir)
  if (memoryBindings && !LOOPBACK.includes(host)) throw Error('A memória só pode escutar em endereço local.')
  if (memoryBindings && env.ATLAS_ACCESS_KEY && env.ATLAS_ACCESS_KEY.length < 16) throw Error('ATLAS_ACCESS_KEY precisa de ao menos 16 caracteres.')
  if (dataDir && !LOOPBACK.includes(host)) throw Error('A persistência só pode escutar em endereço local (ADR-V04-006).')
  const generated = !env.ATLAS_ACCESS_KEY
  return {mode, host, memoryBindings, dataDir, port: Number(env.ATLAS_PORT || 8000), token: env.GITHUB_TOKEN || null, generated,
    accessKey: env.ATLAS_ACCESS_KEY || randomBytes(18).toString('base64url'),
    allowedOwners: list(env.ATLAS_GITHUB_ALLOWED_OWNERS), allowedRepos: list(env.ATLAS_GITHUB_ALLOWED_REPOS)}
}

const digest = x => createHash('sha256').update(String(x)).digest()
const ownerOf = url => /github\.com\/(?:orgs|users)\/([^/]+)\//.exec(url || '')?.[1]?.toLowerCase()
const STATUS = {auth: 502, permission: 403, not_found: 404, rate_limit: 429, timeout: 504, unavailable: 502, invalid_path: 400, write_disabled: 405, read_only: 405, cancelled: 499, bad_response: 502}

export function createApp(config, {fetch, now = Date.now, shutdown = {}} = {}) {
  const sessions = new Map()
  // B2R-01: falha antes da persistência = nenhuma conexão aberta; as falhas de createHermes já vêm anotadas.
  let provider, memory, hermes
  try {
    provider = config.mode === 'readonly' ? new RealGitHubProvider(new GitHubClient({token: config.token, fetch})) : new MockGitHubProvider()
    memory = createMemoryApi(config.memoryBindings || undefined)
    hermes = config.dataDir ? createHermes(config, {provider, now}) : null
  } catch (error) { error.storage ??= STORAGE.NOT_OPENED; throw error }
  const extensions = {
    // Mesma lista de proprietários usada nas rotas de integração.
    async guardSync(input, connection) {
      const external = connection?.externalProjectId || input.externalProjectId
      if (config.mode === 'readonly' && config.allowedOwners.length && connection?.mode !== 'demo' && /^[A-Za-z0-9_=-]{1,100}$/.test(external || '') && !allowOwner(ownerOf((await provider.getProject(external)).url))) denyOwner()
    }
  }
  let attempts = []

  const send = (res, status, body, headers = {}) => {
    res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', ...headers})
    res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body))
  }
  const error = (res, status, code, message) => send(res, status, {error: {code, message}})

  const readRaw = (req, limit) => new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', chunk => { size += chunk.length; if (size <= limit) chunks.push(chunk) })
    req.on('end', () => {
      if (size > limit) return reject(Object.assign(Error('Corpo grande demais'), {status: 413}))
      resolve(Buffer.concat(chunks).toString('utf8'))
    })
    req.on('error', reject)
  })
  const parseJson = text => {
    try {
      const value = JSON.parse(text || '{}')
      if (!value || typeof value !== 'object') throw Error()
      return value
    } catch { throw Object.assign(Error('JSON inválido'), {status: 400}) }
  }
  const readBody = async (req, limit = 8192) => parseJson(await readRaw(req, limit))

  const sessionId = req => /(?:^|;\s*)atlas_session=([\w-]+)/.exec(req.headers.cookie || '')?.[1]
  // Sessões expiradas saem do mapa; acima do limite, as mais antigas são encerradas.
  const prune = () => {
    const time = now()
    for (const [id, expires] of sessions) if (expires <= time) sessions.delete(id)
    while (sessions.size > MAX_SESSIONS) sessions.delete(sessions.keys().next().value)
  }
  const authenticated = req => {
    if (hermes) return !!hermes.identify(req)
    const id = sessionId(req)
    if (!id || !sessions.has(id)) return false
    if (sessions.get(id) > now()) return true
    sessions.delete(id)
    return false
  }
  const allowOwner = owner => !config.allowedOwners.length || config.allowedOwners.includes(String(owner || '').toLowerCase())
  const denyOwner = () => { throw new GitHubError('permission', 'Proprietário fora do escopo autorizado em ATLAS_GITHUB_ALLOWED_OWNERS.') }

  async function api(req, res, url) {
    const port = req.socket.localPort, hosts = LOOPBACK.map(h => (h === '::1' ? '[::1]' : h) + ':' + port)
    if ((config.mode === 'readonly' || config.memoryBindings || hermes || LOOPBACK.includes(config.host)) && !hosts.includes(req.headers.host)) return error(res, 403, 'forbidden_host', 'Host não permitido.')
    const origin = req.headers.origin
    if (origin && origin !== 'http://' + req.headers.host) return error(res, 403, 'forbidden_origin', 'Origem não permitida.')
    // Cabeçalho próprio impede requisições simples disparadas por outros sites.
    if (req.headers['x-atlas-request'] !== '1' || req.headers['sec-fetch-site'] === 'cross-site') return error(res, 403, 'forbidden', 'Requisição não permitida.')
    const route = url.pathname

    if (route === '/api/integrations/github/status' && req.method === 'GET') return send(res, 200, {provider: 'github', mode: config.mode, configured: config.mode === 'readonly', authenticated: authenticated(req), writeEnabled: false})
    if (route === '/api/hermes/status' && !hermes && req.method === 'GET') return send(res, 200, {persistence: false})
    if (hermes && route.startsWith('/api/hermes/')) {
      const abort = new AbortController()
      res.on('close', () => { if (!res.writableEnded) abort.abort() })
      const [status, body, headers] = await hermes.handle(route.slice('/api/hermes/'.length), req, url, limit => readBody(req, limit), abort.signal, extensions)
      return send(res, status, body, headers)
    }
    // Com contas locais, a chave compartilhada deixa de existir.
    if (hermes && route === '/api/session') return error(res, 410, 'replaced', 'Use a entrada por usuário do Hermes.')
    if (route === '/api/session' && req.method === 'POST') {
      const time = now()
      attempts = attempts.filter(t => time - t < 60000)
      if (attempts.length >= 10) return error(res, 429, 'too_many_attempts', 'Aguarde um minuto.')
      const {key} = await readBody(req)
      if (!timingSafeEqual(digest(key), digest(config.accessKey))) { attempts.push(time); return error(res, 401, 'invalid_key', 'Chave de acesso local incorreta.') }
      const id = randomBytes(24).toString('base64url')
      sessions.set(id, time + SESSION_MS)
      prune()
      return send(res, 200, {ok: true}, {'Set-Cookie': 'atlas_session=' + id + '; HttpOnly; SameSite=Strict; Path=/api; Max-Age=' + SESSION_MS / 1000})
    }
    if (route === '/api/session' && req.method === 'DELETE') {
      const id = sessionId(req)
      if (id) sessions.delete(id)
      return send(res, 200, {ok: true}, {'Set-Cookie': 'atlas_session=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0'})
    }
    if (route.startsWith('/api/memory/')) {
      const name = route.slice('/api/memory/'.length)
      if (hermes) {
        if (!authenticated(req)) return error(res, 401, 'unauthenticated', 'Entre para continuar.')
        // Sem associação ao projeto, a memória dele não existe para a conta.
        return hermesMemory(req, res, name, url)
      }
      if (!config.memoryBindings) return error(res, 404, 'memory_disabled', 'Memória local desabilitada.')
      if (!authenticated(req)) return error(res, 401, 'unauthenticated', 'Informe a chave de acesso local.')
      return localMemory(req, res, name, url)
    }
    if (!route.startsWith('/api/integrations/github/')) return error(res, 404, 'not_found', 'Rota inexistente.')
    if (config.mode === 'readonly' && !authenticated(req)) return error(res, 401, 'unauthenticated', hermes ? 'Entre para continuar.' : 'Informe a chave de acesso local.')
    // A descoberta mostra tudo o que o token alcança.
    if (hermes && config.mode === 'readonly' && !hermes.identify(req).user.isOwner) return error(res, 403, 'forbidden', 'A consulta direta ao GitHub é reservada ao proprietário.')

    // Cancela a consulta externa se o navegador desistir.
    const abort = new AbortController()
    res.on('close', () => { if (!res.writableEnded) abort.abort() })
    const options = {signal: abort.signal}
    const rest = route.slice('/api/integrations/github/'.length), validId = id => /^[A-Za-z0-9_=-]{1,100}$/.test(id || '')

    if (req.method === 'GET' && rest === 'capabilities') return send(res, 200, await provider.getCapabilities(options))
    if (req.method === 'GET' && rest === 'repositories') {
      const r = await provider.listRepositories(options)
      return send(res, 200, {...r, repositories: r.repositories.filter(x => allowOwner(x.name.split('/')[0]) && (!config.allowedRepos.length || config.allowedRepos.includes(x.name.toLowerCase())))})
    }
    if (req.method === 'GET' && rest === 'projects') {
      const owner = url.searchParams.get('owner') || undefined, ownerType = url.searchParams.get('type') || 'user'
      if (config.allowedOwners.length && !allowOwner(owner)) denyOwner()
      return send(res, 200, await provider.listProjects({owner, ownerType, ...options}))
    }
    if (req.method === 'GET' && rest.startsWith('projects/')) {
      const id = rest.slice('projects/'.length)
      if (!validId(id)) return error(res, 400, 'invalid_id', 'Identificador inválido.')
      const project = await provider.getProject(id, options)
      if (config.mode === 'readonly' && !allowOwner(ownerOf(project.url))) denyOwner()
      return send(res, 200, {project, fields: (await provider.getProjectFields(id, options)).fields})
    }
    if (req.method === 'POST' && rest === 'sync') {
      const {projectId} = await readBody(req)
      if (!validId(projectId)) return error(res, 400, 'invalid_id', 'Identificador inválido.')
      if (config.mode === 'readonly' && config.allowedOwners.length && !allowOwner(ownerOf((await provider.getProject(projectId, options)).url))) denyOwner()
      return send(res, 200, restrictRepositories(await provider.syncProject(projectId, options), config.allowedRepos))
    }
    return error(res, 404, 'not_found', 'Rota inexistente.')
  }

  async function files(req, res, pathname) {
    if (!['GET', 'HEAD'].includes(req.method)) return error(res, 405, 'method', 'Método não permitido.')
    let name
    try { name = decodeURIComponent(pathname) } catch { return error(res, 404, 'not_found', 'Arquivo inexistente.') }
    if (name === '/') name = '/index.html'
    const doc = /^\/manual\/([A-Z_]+)\.md$/.exec(name)?.[1]
    const file = doc && DOCS.includes(doc) ? path.join(ROOT, doc + '.md') : path.join(DIST, name)
    const hidden = /[\0\\]/.test(name) || name.split('/').some(part => part.startsWith('.'))
    if (hidden || (!doc && !file.startsWith(DIST + path.sep)) || !TYPES[path.extname(file)]) return error(res, 404, 'not_found', 'Arquivo inexistente.')
    try {
      const body = await readFile(file)
      send(res, 200, req.method === 'HEAD' ? '' : body, {'Content-Type': TYPES[path.extname(file)] + '; charset=utf-8', 'Cache-Control': 'no-cache',
        'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"})
    } catch { error(res, 404, 'not_found', 'Arquivo inexistente.') }
  }

  // Rotas do dispositivo: sem sessão de navegador; autenticadas por código de pareamento ou assinatura.
  async function bridgeRoutes(req, res, route) {
    if (!hermes) return error(res, 404, 'not_found', 'Rota inexistente.')
    const hosts = LOOPBACK.map(h => (h === '::1' ? '[::1]' : h) + ':' + req.socket.localPort)
    if (!hosts.includes(req.headers.host) || req.headers.origin || req.headers['x-atlas-request'] !== '1' || req.method !== 'POST') return error(res, 403, 'forbidden', 'Requisição não permitida.')
    if (route === '/api/bridge/pair') return send(res, 200, hermes.bridge.pair(await readBody(req)))
    if (!['/api/bridge/poll', '/api/bridge/result'].includes(route)) return error(res, 404, 'not_found', 'Rota inexistente.')
    if (!req.headers['x-hermes-signature']) return error(res, 401, 'invalid_device', 'Dispositivo não autorizado.')
    const raw = await readRaw(req, route === '/api/bridge/result' ? 5 * 1024 * 1024 : 64 * 1024)
    const device = hermes.bridge.authenticate(req, route, raw)
    const input = parseJson(raw)
    if (route === '/api/bridge/result') return send(res, 200, hermes.bridge.result(device, input, Buffer.byteLength(raw)))
    const abort = new AbortController()
    res.on('close', () => { if (!res.writableEnded) abort.abort() })
    const next = await hermes.bridge.poll(device, input, {signal: abort.signal, waitMs: Number(input.waitMs) || undefined})
    // Encerrando, o banco já pode estar fechado.
    if (hermes.bridge.closed()) return error(res, 503, 'shutting_down', 'O Hermes está encerrando.')
    // Revogado durante a espera: a resposta já nega o acesso.
    if (!hermes.bridge.devices().some(d => d.id === device.id && !d.revokedAt)) return error(res, 401, 'revoked', 'Acesso do dispositivo revogado.')
    return send(res, 200, next || {job: null})
  }

  // Memória com contas: fontes deste servidor e fontes anunciadas por pontes locais.
  async function hermesMemory(req, res, name, url) {
    const {user} = hermes.identify(req), project = url.searchParams.get('project') || '', source = url.searchParams.get('source')
    const role = hermes.role(user, project)
    const local = [...(config.memoryBindings?.values() || [])].filter(binding => binding.projects.includes(project))
    const bridged = hermes.bridge.sourcesFor(project).filter(item => !local.some(binding => binding.source === item.source))
    const abort = new AbortController()
    res.on('close', () => { if (!res.writableEnded) abort.abort() })
    if (name === 'sources' && req.method === 'GET') {
      const here = config.memoryBindings ? (await memory(name, 'GET', url.searchParams)).sources.map(item => ({...item, via: 'server', connected: true})) : []
      return send(res, 200, {sources: [...here, ...bridged.map(({deviceId, projects, ...item}) => item)]})
    }
    const remote = bridged.find(item => item.source === source)
    if (remote) {
      const body = req.method === 'POST' ? await readBody(req) : null
      return send(res, 200, await hermes.bridge.dispatch({deviceId: remote.deviceId, route: name, method: req.method, project, source, params: url.searchParams, body, userId: user.id, signal: abort.signal}))
    }
    if (!config.memoryBindings && !bridged.length) return error(res, 404, 'memory_disabled', 'Memória local desabilitada.')
    if (name === 'initialize' && !['owner', 'admin'].includes(role)) return error(res, 403, 'forbidden', 'Inicializar o vault exige administração do projeto.')
    return send(res, 200, await memory(name, req.method, url.searchParams, () => readBody(req), {signal: abort.signal}))
  }

  // Sem contas: o cancelamento do navegador também interrompe a consulta local.
  async function localMemory(req, res, name, url) {
    const abort = new AbortController()
    res.on('close', () => { if (!res.writableEnded) abort.abort() })
    return send(res, 200, await memory(name, req.method, url.searchParams, () => readBody(req), {signal: abort.signal}))
  }

  const server = http.createServer(async (req, res) => {
    try {
      // O caminho bruto é usado nos arquivos para que "/../" não seja normalizado antes da checagem.
      const raw = req.url.split('?')[0]
      if (raw.startsWith('/api/bridge/')) await bridgeRoutes(req, res, raw)
      else if (raw.startsWith('/api/')) await api(req, res, new URL(req.url, 'http://local'))
      else await files(req, res, raw)
    } catch (e) {
      if (res.headersSent) return res.end()
      if (e instanceof GitHubError) return error(res, STATUS[e.code] || 502, e.code, e.message)
      if (e.status) return error(res, e.status, typeof e.code === 'string' ? e.code : 'bad_request', e.message)
      console.error('Erro interno:', e.name)
      error(res, 500, 'internal', 'Erro interno.')
    }
  })
  server.hermes = hermes
  // Desligamento seguro: checkpoint TRUNCATE do WAL antes de fechar o banco (idempotente).
  let stored = false
  // B2R-01 (contrato único): fecha a persistência e devolve o estado; lança se o fechamento não foi confirmado (o erro
  // leva `storage`). Idempotente: chamadas seguintes devolvem o mesmo estado (ou relançam a mesma falha).
  let storageFailure = null
  server.shutdownStorage = () => {
    if (!hermes) return STORAGE.NOT_OPENED
    if (!stored) {
      stored = true
      try { checkpointOnShutdown(hermes.repo.db, shutdown) } catch {}
      try { hermes.close() } catch {}
      if (hermes.repo.storage() === STORAGE.OPEN) hermes.repo.close()
      const state = hermes.repo.storage()
      if (state !== STORAGE.CLOSED) {
        const cause = hermes.repo.closeError()
        storageFailure = Object.assign(Error('fechamento do SQLite não confirmado' + (cause ? ': ' + cause.message : '')), {storage: state, cause})
      }
    }
    if (storageFailure) throw storageFailure
    return STORAGE.CLOSED
  }
  server.on('close', () => { try { server.shutdownStorage() } catch {} })
  return server
}
