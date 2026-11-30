// Cliente GitHub somente leitura sobre o fetch nativo. Roda apenas no servidor.
export const API = 'https://api.github.com'
export const API_VERSION = '2026-03-10'

export class GitHubError extends Error {
  constructor(code, message, status = 0, retryAfter = null) {
    super(message)
    this.name = 'GitHubError'; this.code = code; this.status = status; this.retryAfter = retryAfter
  }
}

// Mensagens próprias: o corpo da resposta nunca é repassado, para não vazar dados.
const MESSAGES = {auth: 'Credencial inválida, expirada ou revogada.', permission: 'Acesso insuficiente para este recurso.', not_found: 'Referência não encontrada ou fora do escopo autorizado.', rate_limit: 'Limite de requisições do GitHub atingido.', unavailable: 'GitHub temporariamente indisponível.', timeout: 'A consulta excedeu o tempo limite.', cancelled: 'Consulta cancelada.', invalid_path: 'Endereço fora da API do GitHub.', read_only: 'Escrita desabilitada nesta versão.', bad_response: 'Resposta inesperada do GitHub.'}
const fail = (code, status, retryAfter) => new GitHubError(code, MESSAGES[code], status, retryAfter)

export class GitHubClient {
  #token
  constructor({token, fetch = globalThis.fetch, sleep = ms => new Promise(r => setTimeout(r, ms)), timeout = 15000, retries = 2, cacheTtl = 30000} = {}) {
    this.#token = token
    Object.assign(this, {fetch, sleep, timeout, retries, cacheTtl, cache: new Map(), errors: []})
  }

  async #send(url, {method = 'GET', body, signal}) {
    for (let attempt = 0; ; attempt++) {
      if (signal?.aborted) throw fail('cancelled')
      const limit = AbortSignal.timeout(this.timeout)
      let res, error
      try {
        res = await this.fetch(url, {method, body, redirect: 'error', signal: signal ? AbortSignal.any([signal, limit]) : limit,
          headers: {Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': API_VERSION, 'User-Agent': 'atlas-readonly', ...(this.#token ? {Authorization: 'Bearer ' + this.#token} : {}), ...(body ? {'Content-Type': 'application/json'} : {})}})
      } catch {
        error = fail(signal?.aborted ? 'cancelled' : limit.aborted ? 'timeout' : 'unavailable')
      }
      if (res) {
        if (res.ok) return res
        const wait = Number(res.headers.get('retry-after')) || null
        const limited = res.status === 429 || (res.status === 403 && (wait || res.headers.get('x-ratelimit-remaining') === '0'))
        const code = limited ? 'rate_limit' : res.status === 401 ? 'auth' : res.status === 403 ? 'permission' : [404, 410].includes(res.status) ? 'not_found' : res.status >= 500 ? 'unavailable' : 'bad_response'
        error = fail(code, res.status, wait)
      }
      // Limite de requisição só é repetido quando o próprio GitHub pede uma espera curta.
      const retryable = ['unavailable', 'timeout'].includes(error.code) || (error.code === 'rate_limit' && error.retryAfter && error.retryAfter <= 5)
      if (!retryable || attempt >= this.retries) {
        this.#record(error, url)
        throw error
      }
      await this.sleep(error.retryAfter ? error.retryAfter * 1000 : 500 * 2 ** attempt)
    }
  }

  #record(error, url) {
    this.errors.push({at: new Date().toISOString(), code: error.code, status: error.status, path: new URL(url).pathname})
    if (this.errors.length > 50) this.errors.shift()
  }

  async #json(res) {
    try { return await res.json() } catch { throw fail('bad_response', res.status) }
  }

  async rest(path, {signal, fresh = false} = {}) {
    if (!path.startsWith('/') || path.startsWith('//')) throw fail('invalid_path')
    const hit = this.cache.get(path)
    if (!fresh && hit && Date.now() - hit.at < this.cacheTtl) return hit.value
    const res = await this.#send(API + path, {signal})
    const value = {data: await this.#json(res), headers: res.headers}
    this.cache.set(path, {at: Date.now(), value})
    return value
  }

  async paginate(path, {signal, maxPages = 50, fresh} = {}) {
    const items = []
    let next = path + (path.includes('?') ? '&' : '?') + 'per_page=100'
    for (let page = 0; next; page++) {
      if (page >= maxPages) return {items, complete: false}
      const {data, headers} = await this.rest(next, {signal, fresh})
      if (!Array.isArray(data)) throw fail('bad_response')
      items.push(...data)
      const link = /<([^>]+)>;\s*rel="next"/.exec(headers.get('link') || '')?.[1]
      if (link && !link.startsWith(API + '/')) return {items, complete: false}
      next = link ? link.slice(API.length) : null
    }
    return {items, complete: true}
  }

  async graphql(query, variables = {}, {signal} = {}) {
    if (/\bmutation\b/i.test(query)) throw fail('read_only')
    // GraphQL usa POST também para leitura.
    const res = await this.#send(API + '/graphql', {method: 'POST', body: JSON.stringify({query, variables}), signal})
    const body = await this.#json(res)
    const errors = body.errors || []
    // Limite primário do GraphQL chega com status 200.
    if (errors.some(e => e.type === 'RATE_LIMITED') || (errors.length && res.headers.get('x-ratelimit-remaining') === '0')) throw fail('rate_limit', res.status)
    if (!body.data) throw fail(errors.some(e => e.type === 'INSUFFICIENT_SCOPES' || e.type === 'FORBIDDEN') ? 'permission' : errors.some(e => e.type === 'NOT_FOUND') ? 'not_found' : 'bad_response', res.status)
    return {data: body.data, errors: errors.map(e => String(e.type || 'GRAPHQL_ERROR')), partial: errors.length > 0}
  }
}
