// Hermes Local Bridge: roda na máquina que tem os repositórios. Só inicia conexões; nunca escuta portas.
import {generateKeyPairSync} from 'node:crypto'
import {mkdir, readFile, writeFile, appendFile, chmod, stat, rename} from 'node:fs/promises'
import path from 'node:path'
import {createMemoryApi} from '../server/memory/api.mjs'
import {OPERATIONS, LIMITS, signRequest, verifyJob} from '../server/bridge/protocol.mjs'

const LOOPBACK = ['127.0.0.1', '[::1]', 'localhost']
const sleep = (ms, signal) => new Promise(resolve => {
  const done = () => { clearTimeout(timer); signal?.removeEventListener('abort', done); resolve() }
  const timer = setTimeout(done, ms)
  signal?.addEventListener('abort', done, {once: true})
})

// Fora do endereço local, só com TLS: o pedido e os documentos trafegam nessa conexão.
export function assertCoreUrl(value) {
  const url = new URL(value)
  if (url.username || url.password) throw Error('A URL do núcleo não leva credenciais.')
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && LOOPBACK.includes(url.hostname))) throw Error('Fora do endereço local, o núcleo precisa usar HTTPS.')
  return url.origin
}

async function post(coreUrl, route, body, headers, signal) {
  const response = await fetch(coreUrl + route, {method: 'POST', redirect: 'error', signal, body, headers: {'content-type': 'application/json', 'x-atlas-request': '1', ...headers}})
  const json = await response.json().catch(() => null)
  return {status: response.status, json}
}

export async function pairBridge({coreUrl, code, name, directory}) {
  const origin = assertCoreUrl(coreUrl)
  const keys = generateKeyPairSync('ed25519', {publicKeyEncoding: {type: 'spki', format: 'pem'}, privateKeyEncoding: {type: 'pkcs8', format: 'pem'}})
  const {status, json} = await post(origin, '/api/bridge/pair', JSON.stringify({code, name, publicKey: keys.publicKey}), {}, AbortSignal.timeout(15000))
  if (status !== 200) throw Error('Falha no pareamento: ' + (json?.error?.message || status))
  const identity = {coreUrl: origin, deviceId: json.deviceId, serverPublicKey: json.serverPublicKey, publicKey: keys.publicKey, privateKey: keys.privateKey}
  await mkdir(directory, {recursive: true})
  const file = path.join(directory, 'identity.json')
  await writeFile(file, JSON.stringify(identity, null, 2), {mode: 0o600})
  // No Windows as permissões vêm da pasta do usuário; o chmod só tem efeito em Unix.
  await chmod(file, 0o600).catch(() => {})
  return {deviceId: identity.deviceId, coreUrl: origin}
}

// Confere o pedido antes de qualquer acesso ao disco. As raízes vêm da configuração local.
export function createExecutor({bindings, deviceId, serverPublicKey, maxResponseBytes = LIMITS.responseBytes, now = Date.now}) {
  const local = new Map([...(bindings || new Map())].map(([id, binding]) => [id, {...binding, initialize: undefined}]))
  const memory = createMemoryApi(local)
  const seen = new Map()
  let recent = []
  const refuse = (status, error) => ({status, error})
  return async function execute(envelope, {signal} = {}) {
    const job = envelope?.job
    if (!job || !verifyJob(job, envelope.signature, serverPublicKey)) return refuse(401, 'Assinatura do núcleo inválida.')
    if (job.deviceId !== deviceId || !(job.expiresAt > now())) return refuse(401, 'Pedido de outro dispositivo ou expirado.')
    for (const [id, expires] of seen) if (expires <= now()) seen.delete(id)
    if (seen.has(job.id)) return refuse(409, 'Pedido repetido.')
    seen.set(job.id, job.expiresAt)
    recent = recent.filter(time => now() - time < 60e3)
    if (recent.length >= LIMITS.jobsPerMinute) return refuse(429, 'Limite de requisições da ponte.')
    recent.push(now())
    const operation = Object.hasOwn(OPERATIONS, job.route) ? OPERATIONS[job.route] : null
    if (!operation) return refuse(403, 'Operação não permitida.')
    const {project, source, ...query} = job.params || {}
    if (Object.entries(query).some(([name, value]) => !operation.params.includes(name) || typeof value !== 'string' || value.length > 1100)) return refuse(400, 'Parâmetro não permitido.')
    const body = job.body || {}
    if (operation.method === 'POST' && (Object.keys(body).some(name => !operation.body.includes(name)) || Buffer.byteLength(JSON.stringify(body)) > LIMITS.requestBytes)) return refuse(400, 'Corpo não permitido.')
    if (!local.has(source)) return refuse(404, 'Fonte não autorizada nesta máquina.')
    try {
      const data = await memory(job.route, operation.method, new URLSearchParams({project: String(project), source, ...query}), async () => structuredClone(body), {signal})
      if (Buffer.byteLength(JSON.stringify(data)) > maxResponseBytes) return refuse(413, 'Resposta acima do limite da ponte. Reduza a seleção.')
      return {status: 200, data}
    } catch (error) {
      // Mensagens com status são as próprias da memória; as demais podem conter caminhos locais.
      return refuse(error.status || 500, error.status ? error.message : 'Falha local ao consultar a fonte.')
    }
  }
}

export async function runBridge({directory, bindings, signal, retryMs = 5000, pollMs = 25000, report = () => {}}) {
  const identity = JSON.parse(await readFile(path.join(directory, 'identity.json'), 'utf8'))
  const coreUrl = assertCoreUrl(identity.coreUrl)
  const execute = createExecutor({bindings, deviceId: identity.deviceId, serverPublicKey: identity.serverPublicKey})
  const sources = [...(bindings || new Map()).values()].map(({source, label, projects, roots, repository, includeUncommitted, trust}) => ({source, label, projects, roots, repository, includeUncommitted, trust: trust || 'local'}))
  const logFile = path.join(directory, 'atividade.log')
  async function record(entry) {
    try {
      if ((await stat(logFile).catch(() => null))?.size > 1024 * 1024) await rename(logFile, logFile + '.anterior')
      await appendFile(logFile, JSON.stringify({at: new Date().toISOString(), ...entry}) + '\n')
    } catch {}
  }
  const send = (route, value, abort) => {
    const body = JSON.stringify(value)
    return post(coreUrl, route, body, signRequest({deviceId: identity.deviceId, privateKey: identity.privateKey, method: 'POST', route, body}), abort)
  }
  const running = new Set()
  let connected = false
  while (!signal?.aborted) {
    try {
      const {status, json} = await send('/api/bridge/poll', {sources, waitMs: pollMs}, signal ? AbortSignal.any([signal, AbortSignal.timeout(pollMs + 15000)]) : AbortSignal.timeout(pollMs + 15000))
      if (status === 401) { await record({event: 'acesso recusado pelo núcleo'}); return 'revoked' }
      if (status !== 200) throw Error('HTTP ' + status)
      if (!connected) { connected = true; report('conectada') }
      if (!json.job) continue
      const work = (async () => {
        const result = await execute(json, {signal})
        await record({route: json.job.route, project: json.job.params?.project, source: json.job.params?.source, status: result.status})
        await send('/api/bridge/result', {jobId: json.job.id, ...result}, AbortSignal.timeout(20000))
      })().catch(() => {}).finally(() => running.delete(work))
      running.add(work)
      if (running.size >= 4) await Promise.race(running)
    } catch {
      if (signal?.aborted) break
      if (connected) { connected = false; report('sem conexão com o núcleo; tentando novamente') }
      await sleep(retryMs, signal)
    }
  }
  await Promise.allSettled(running)
  return 'stopped'
}
