// Lado do núcleo: pareamento, dispositivos, fila de pedidos e registro de atividade.
import {generateKeyPairSync, randomBytes, randomUUID, createPublicKey, createHash} from 'node:crypto'
import {OPERATIONS, LIMITS, signJob, verifyRequest} from './protocol.mjs'

const PAIRING_MS = 10 * 60e3, CONNECTED_MS = 40e3
const fail = (status, code, message) => Object.assign(Error(message), {status, code})
const sha = text => createHash('sha256').update(String(text)).digest('hex')
const idPattern = /^[\w-]{1,100}$/

// Só estes metadados das fontes saem da máquina do usuário; diretórios nunca.
function cleanSources(list) {
  if (!Array.isArray(list) || list.length > 20) throw fail(400, 'invalid_sources', 'Lista de fontes inválida.')
  return list.map(item => {
    if (!item || !idPattern.test(item.source || '') || !Array.isArray(item.projects) || !item.projects.every(p => idPattern.test(p)) || !Array.isArray(item.roots) || item.roots.length > 32 || !item.roots.every(r => typeof r === 'string' && r.length < 1024)) throw fail(400, 'invalid_sources', 'Fonte inválida.')
    return {source: item.source, label: String(item.label || item.source).slice(0, 100), projects: item.projects.slice(0, 50), roots: item.roots, repository: typeof item.repository === 'string' ? item.repository.slice(0, 200) : null, includeUncommitted: item.includeUncommitted === true, trust: item.trust === 'strict' ? 'strict' : 'local'}
  })
}

export function createHub(repo, {now = Date.now, jobMs = LIMITS.jobMs} = {}) {
  let keys = repo.one("SELECT public_key, private_key FROM keys WHERE name = 'core'")
  if (!keys) {
    const pair = generateKeyPairSync('ed25519', {publicKeyEncoding: {type: 'spki', format: 'pem'}, privateKeyEncoding: {type: 'pkcs8', format: 'pem'}})
    repo.run("INSERT INTO keys (name, public_key, private_key) VALUES ('core', ?, ?)", pair.publicKey, pair.privateKey)
    keys = {public_key: pair.publicKey, private_key: pair.privateKey}
  }
  const codes = new Map(), nonces = new Map(), channels = new Map()
  let pairingFailures = [], stopped = false

  const channel = id => {
    if (!channels.has(id)) channels.set(id, {queue: [], pending: new Map(), waiter: null, sent: []})
    return channels.get(id)
  }
  const activity = (deviceId, {userId = null, route, project = null, source = null, outcome, bytes = 0}) => {
    repo.run('INSERT INTO bridge_activity (at, device_id, user_id, route, project_id, source, outcome, bytes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', new Date(now()).toISOString(), deviceId, userId, route, project, source, outcome, bytes)
    repo.run('DELETE FROM bridge_activity WHERE seq <= (SELECT max(seq) FROM bridge_activity) - 2000')
  }

  function pairing(userId) {
    for (const [key, entry] of codes) if (entry.expires <= now()) codes.delete(key)
    const code = randomBytes(15).toString('base64url')
    codes.set(sha(code), {userId, expires: now() + PAIRING_MS})
    while (codes.size > 5) codes.delete(codes.keys().next().value)
    return {code, expiresAt: new Date(now() + PAIRING_MS).toISOString()}
  }

  function pair({code, name, publicKey}) {
    pairingFailures = pairingFailures.filter(time => now() - time < 60e3)
    if (pairingFailures.length >= 10) throw fail(429, 'too_many_attempts', 'Aguarde um minuto.')
    const key = sha(code), entry = codes.get(key)
    if (!entry || entry.expires <= now()) { pairingFailures.push(now()); throw fail(401, 'invalid_code', 'Código de pareamento inválido ou expirado.') }
    try { if (createPublicKey(publicKey).asymmetricKeyType !== 'ed25519') throw Error() } catch { throw fail(400, 'invalid_key', 'Chave pública inválida.') }
    codes.delete(key)
    const id = 'dev-' + randomUUID()
    repo.run('INSERT INTO devices (id, name, public_key, owner_id, created_at) VALUES (?, ?, ?, ?, ?)', id, String(name || 'Dispositivo').slice(0, 80), publicKey, entry.userId, new Date(now()).toISOString())
    activity(id, {userId: entry.userId, route: 'pair', outcome: 'ok'})
    return {deviceId: id, serverPublicKey: keys.public_key}
  }

  function authenticate(req, route, raw) {
    const id = String(req.headers['x-hermes-device'] || '')
    const device = repo.one('SELECT * FROM devices WHERE id = ? AND revoked_at IS NULL', id)
    const time = Number(req.headers['x-hermes-time']), nonce = String(req.headers['x-hermes-nonce'] || '')
    if (!device || !Number.isFinite(time) || Math.abs(now() - time) > LIMITS.clockSkewMs || nonce.length < 16 || nonce.length > 64 ||
      !verifyRequest({headers: req.headers, publicKey: device.public_key, method: req.method, route, body: raw})) throw fail(401, 'invalid_device', 'Dispositivo não autorizado.')
    for (const [key, expires] of nonces) { if (expires > now()) break; nonces.delete(key) }
    if (nonces.has(id + nonce)) throw fail(401, 'replayed', 'Requisição repetida.')
    nonces.set(id + nonce, now() + 2 * LIMITS.clockSkewMs)
    return device
  }

  const touch = id => repo.run('UPDATE devices SET last_seen = ? WHERE id = ?', new Date(now()).toISOString(), id)

  // Consulta longa: responde assim que houver um pedido, ou vazio ao fim do prazo.
  function poll(device, input, {signal, waitMs = 25000}) {
    repo.run('UPDATE devices SET sources = ? WHERE id = ?', JSON.stringify(cleanSources(input.sources)), device.id)
    touch(device.id)
    const state = channel(device.id)
    state.waiter?.(null)
    const next = () => {
      const job = state.queue.shift()
      return job ? {job, signature: signJob(job, keys.private_key)} : null
    }
    const ready = next()
    if (ready) return Promise.resolve(ready)
    return new Promise(resolve => {
      const done = value => {
        if (state.waiter !== done) return
        state.waiter = null
        clearTimeout(timer)
        signal?.removeEventListener('abort', leave)
        resolve(value === 'job' ? next() : value)
      }
      const leave = () => done(null)
      const timer = setTimeout(leave, Math.min(25000, Math.max(50, waitMs)))
      state.waiter = done
      signal?.addEventListener('abort', leave, {once: true})
    })
  }

  const publicDevice = row => ({id: row.id, name: row.name, createdAt: row.created_at, lastSeen: row.last_seen, revokedAt: row.revoked_at, connected: !row.revoked_at && !!row.last_seen && now() - Date.parse(row.last_seen) < CONNECTED_MS, sources: JSON.parse(row.sources)})
  const devices = () => repo.all('SELECT * FROM devices ORDER BY created_at').map(publicDevice)

  function sourcesFor(project) {
    const found = new Map()
    // O dispositivo conectado tem preferência quando dois anunciam a mesma fonte.
    for (const device of devices().filter(d => !d.revokedAt).sort((a, b) => Number(b.connected) - Number(a.connected))) {
      for (const source of device.sources) if (source.projects.includes(project) && !found.has(source.source)) found.set(source.source, {...source, initialize: null, via: 'bridge', device: device.name, deviceId: device.id, connected: device.connected, lastSeen: device.lastSeen})
    }
    return [...found.values()]
  }

  function dispatch({deviceId, route, method, project, source, params, body, userId, signal}) {
    const operation = OPERATIONS[route]
    if (!operation || operation.method !== method) throw fail(403, 'bridge_read_only', 'A ponte local aceita somente consultas de leitura.')
    const device = devices().find(d => d.id === deviceId && !d.revokedAt)
    if (!device) throw fail(404, 'not_found', 'Fonte indisponível.')
    if (!device.connected) throw fail(503, 'bridge_offline', 'A ponte local está desconectada.')
    const state = channel(deviceId)
    state.sent = state.sent.filter(time => now() - time < 60e3)
    if (state.pending.size >= LIMITS.pendingPerDevice || state.sent.length >= LIMITS.jobsPerMinute) throw fail(429, 'bridge_busy', 'A ponte local está no limite de requisições.')
    if (body && Buffer.byteLength(JSON.stringify(body)) > LIMITS.requestBytes) throw fail(413, 'too_large', 'Pedido acima do limite.')
    state.sent.push(now())
    const allowed = Object.fromEntries(operation.params.filter(name => params.has(name)).map(name => [name, params.get(name)]))
    const job = {id: 'job-' + randomUUID(), deviceId, expiresAt: now() + jobMs, route, params: {project, source, ...allowed}, body: body ?? null}
    return new Promise((resolve, reject) => {
      const finish = (outcome, bytes = 0) => {
        clearTimeout(timer)
        signal?.removeEventListener('abort', cancel)
        state.pending.delete(job.id)
        state.queue = state.queue.filter(item => item.id !== job.id)
        activity(deviceId, {userId, route, project, source, outcome, bytes})
      }
      const timer = setTimeout(() => { finish('timeout'); reject(fail(504, 'bridge_timeout', 'A ponte local não respondeu a tempo.')) }, jobMs)
      const cancel = () => { finish('cancelled'); reject(fail(499, 'cancelled', 'Consulta cancelada.')) }
      signal?.addEventListener('abort', cancel, {once: true})
      state.pending.set(job.id, {
        settle(result, bytes) {
          finish(result.status === 200 ? 'ok' : 'error ' + result.status, bytes)
          if (result.status === 200) resolve(result.data)
          else reject(fail(result.status, 'bridge_error', String(result.error || 'Consulta recusada pela ponte.').slice(0, 300)))
        },
        abort(error) { finish(error.code); reject(error) }
      })
      state.queue.push(job)
      state.waiter?.('job')
    })
  }

  function result(device, input, bytes) {
    touch(device.id)
    const pending = channel(device.id).pending.get(input.jobId)
    if (!pending) throw fail(404, 'not_found', 'Pedido inexistente ou encerrado.')
    const status = Number.isInteger(input.status) && input.status >= 200 && input.status < 600 ? input.status : 502
    pending.settle({status, data: input.data, error: input.error}, bytes)
    return {ok: true}
  }

  function release(id, error) {
    const state = channels.get(id)
    if (!state) return
    for (const pending of [...state.pending.values()]) pending.abort(error)
    state.waiter?.(null)
    channels.delete(id)
  }
  function revoke(id, userId) {
    const changed = repo.run('UPDATE devices SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL', new Date(now()).toISOString(), id)
    if (!changed.changes) throw fail(404, 'not_found', 'Dispositivo inexistente.')
    release(id, fail(404, 'revoked', 'Acesso do dispositivo revogado.'))
    activity(id, {userId, route: 'revoke', outcome: 'ok'})
  }
  const log = () => repo.all('SELECT at, device_id, user_id, route, project_id, source, outcome, bytes FROM bridge_activity ORDER BY seq DESC LIMIT 100')
    .map(row => ({at: row.at, deviceId: row.device_id, userId: row.user_id, route: row.route, project: row.project_id, source: row.source, outcome: row.outcome, bytes: row.bytes}))

  return {pairing, pair, authenticate, poll, result, dispatch, devices, sourcesFor, revoke, activity: log, closed: () => stopped,
    close() {
      for (const id of [...channels.keys()]) release(id, fail(503, 'shutting_down', 'O Hermes está encerrando.'))
      stopped = true
    }}
}
