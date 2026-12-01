// Protocolo da ponte local (ADR-V04-005): assinaturas Ed25519 e lista fechada de operações de leitura.
import {sign, verify, createHash, randomBytes} from 'node:crypto'
import {stable} from '../../dist/domain/changes.mjs'

// Rota da memória → método e parâmetros de consulta aceitos. Não existe operação de escrita nem de comando.
export const OPERATIONS = {
  git: {method: 'GET', params: []},
  commits: {method: 'GET', params: ['ref', 'offset', 'limit']},
  compare: {method: 'GET', params: ['base', 'target', 'mode', 'offset', 'limit']},
  change: {method: 'GET', params: ['base', 'target', 'mode', 'path']},
  checkpoint: {method: 'GET', params: ['commit']},
  catalog: {method: 'POST', params: [], body: ['roots', 'exclude', 'ref', 'query', 'force', 'offset', 'limit']},
  document: {method: 'POST', params: [], body: ['roots', 'exclude', 'ref', 'path']},
  history: {method: 'POST', params: [], body: ['roots', 'exclude', 'ref', 'path', 'offset', 'limit']}
}
export const LIMITS = {requestBytes: 16 * 1024, responseBytes: 4 * 1024 * 1024, pendingPerDevice: 8, jobsPerMinute: 120, jobMs: 30000, clockSkewMs: 60000}

const sha = text => createHash('sha256').update(text).digest('hex')
const requestText = ({deviceId, method, route, time, nonce, body}) => ['hermes-bridge-v1', deviceId, method, route, time, nonce, sha(body)].join('\n')

export function signRequest({deviceId, privateKey, method, route, body, time = Date.now(), nonce = randomBytes(16).toString('base64url')}) {
  const signature = sign(null, Buffer.from(requestText({deviceId, method, route, time, nonce, body})), privateKey).toString('base64url')
  return {'x-hermes-device': deviceId, 'x-hermes-time': String(time), 'x-hermes-nonce': nonce, 'x-hermes-signature': signature}
}
export function verifyRequest({headers, publicKey, method, route, body}) {
  try {
    return verify(null, Buffer.from(requestText({deviceId: headers['x-hermes-device'], method, route, time: headers['x-hermes-time'], nonce: headers['x-hermes-nonce'], body})), publicKey, Buffer.from(headers['x-hermes-signature'] || '', 'base64url'))
  } catch { return false }
}

const jobText = job => Buffer.from('hermes-job-v1\n' + stable(job))
export const signJob = (job, privateKey) => sign(null, jobText(job), privateKey).toString('base64url')
export function verifyJob(job, signature, publicKey) {
  try { return verify(null, jobText(job), publicKey, Buffer.from(signature || '', 'base64url')) } catch { return false }
}
