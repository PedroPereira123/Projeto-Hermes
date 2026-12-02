// Credenciais de agente (contrato C3, DA-04): várias por conta de agente, uma por máquina ou instalação.
// O segredo ("hag_" + base64url de 32 bytes) só existe no retorno de issue; o banco guarda o SHA-256 dele.
// Só o proprietário da instância emite, renova, revoga e lista. Sem HTTP de agente: verify é usado pelo núcleo (B3).
import {randomBytes, randomUUID, createHash, timingSafeEqual} from 'node:crypto'

const DAY = 86400e3, DEFAULT_DAYS = 30, MIN_DAYS = 1, MAX_DAYS = 90, TOUCH_MS = 60e3, MAX_LABEL = 80
export const TOKEN_PREFIX = 'hag_'
const TOKEN = /^hag_[A-Za-z0-9_-]{43}$/
const fail = (status, code, message) => Object.assign(Error(message), {status, code})
const sha = text => createHash('sha256').update(String(text)).digest('hex')
const iso = time => new Date(time).toISOString()

export function createAgentCredentials(repo, {now = Date.now} = {}) {
  const audit = (userId, event, credentialId) => repo.run('INSERT INTO security_log (at, user_id, event, detail) VALUES (?, ?, ?, ?)', iso(now()), userId, event, credentialId)

  function requireOwner(ownerId) {
    const row = typeof ownerId === 'string' && repo.one('SELECT id FROM users WHERE id = ? AND is_owner = 1 AND disabled_at IS NULL', ownerId)
    if (!row) throw fail(403, 'forbidden', 'Ação reservada ao proprietário.')
  }
  function agentAccount(agentId) {
    const row = typeof agentId === 'string' && repo.one('SELECT id, kind, disabled_at FROM users WHERE id = ?', agentId)
    if (!row) throw fail(404, 'not_found', 'Usuário inexistente.')
    return row
  }
  function activeAgent(agentId) {
    const row = agentAccount(agentId)
    if (row.kind !== 'agent' || row.disabled_at) throw fail(400, 'invalid_agent', 'Só uma conta de agente ativa recebe credencial.')
    return row
  }
  function lifetime(days) {
    if (days === undefined) return DEFAULT_DAYS * DAY
    if (!Number.isInteger(days) || days < MIN_DAYS || days > MAX_DAYS) throw fail(400, 'invalid_days', 'A validade é de ' + MIN_DAYS + ' a ' + MAX_DAYS + ' dias (número inteiro).')
    return days * DAY
  }
  function cleanLabel(label) {
    const text = typeof label === 'string' ? label.trim() : ''
    if (!text || text.length > MAX_LABEL) throw fail(400, 'invalid_label', 'Informe o rótulo da máquina ou instalação (até ' + MAX_LABEL + ' caracteres).')
    return text
  }
  // Estado derivado; uma conta desativada invalida todas as credenciais dela (como em verify).
  const state = (row, disabled) => row.revoked_at || disabled ? 'revoked' : Date.parse(row.expires_at) <= now() ? 'expired' : 'active'
  const publicCredential = (row, disabled = false) => ({id: row.id, label: row.label, createdAt: row.created_at, expiresAt: row.expires_at, revokedAt: row.revoked_at ?? null, lastUsedAt: row.last_used_at ?? null, state: state(row, disabled)})
  const load = id => repo.one('SELECT c.*, u.disabled_at AS agent_disabled FROM agent_credentials c JOIN users u ON u.id = c.agent_id WHERE c.id = ?', id)
  function existing(id) {
    const row = typeof id === 'string' && load(id)
    if (!row) throw fail(404, 'not_found', 'Credencial inexistente.')
    return row
  }

  function issue({ownerId, agentId, label, days} = {}) {
    requireOwner(ownerId)
    activeAgent(agentId)
    const text = cleanLabel(label), span = lifetime(days)
    const token = TOKEN_PREFIX + randomBytes(32).toString('base64url')
    const id = 'crd-' + randomUUID(), time = now()
    repo.transaction(() => {
      repo.run('INSERT INTO agent_credentials (id, agent_id, label, token_hash, created_at, expires_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
        id, agentId, text, sha(token), iso(time), iso(time + span), ownerId)
      audit(ownerId, 'credential_issued', id)
    })
    return {credential: publicCredential(load(id)), token}
  }

  function verify(token) {
    const unknown = () => fail(401, 'unauthenticated', 'Credencial inválida.')
    if (typeof token !== 'string' || !TOKEN.test(token)) throw unknown()
    const digest = sha(token)
    const row = repo.one('SELECT c.*, u.kind, u.disabled_at, u.username, u.display_name, u.is_owner FROM agent_credentials c JOIN users u ON u.id = c.agent_id WHERE c.token_hash = ?', digest)
    // A busca é pelo hash; a conferência final é em tempo constante.
    if (!row || !timingSafeEqual(Buffer.from(row.token_hash, 'hex'), Buffer.from(digest, 'hex'))) throw unknown()
    if (row.revoked_at || row.disabled_at || row.kind !== 'agent') throw fail(401, 'revoked', 'Credencial revogada.')
    const time = now()
    if (Date.parse(row.expires_at) <= time) throw fail(401, 'expired', 'Credencial expirada.')
    if (!row.last_used_at || time - Date.parse(row.last_used_at) >= TOUCH_MS) {
      repo.run('UPDATE agent_credentials SET last_used_at = ? WHERE id = ?', iso(time), row.id)
      row.last_used_at = iso(time)
    }
    return {
      agent: {id: row.agent_id, username: row.username, displayName: row.display_name, kind: row.kind, isOwner: !!row.is_owner, disabled: false},
      credential: publicCredential(row)
    }
  }

  function renew({ownerId, id, days} = {}) {
    requireOwner(ownerId)
    const row = existing(id)
    if (row.revoked_at) throw fail(409, 'revoked', 'Credencial revogada não pode ser renovada.')
    if (row.agent_disabled) throw fail(400, 'invalid_agent', 'Só uma conta de agente ativa recebe credencial.')
    const span = lifetime(days)
    repo.transaction(() => {
      repo.run('UPDATE agent_credentials SET expires_at = ? WHERE id = ?', iso(now() + span), row.id)
      audit(ownerId, 'credential_renewed', row.id)
    })
    const updated = load(row.id)
    return publicCredential(updated, !!updated.agent_disabled)
  }

  // Só a credencial indicada; revogar de novo não muda a data da primeira revogação.
  function revoke({ownerId, id} = {}) {
    requireOwner(ownerId)
    const row = existing(id)
    if (!row.revoked_at) repo.transaction(() => {
      repo.run('UPDATE agent_credentials SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL', iso(now()), row.id)
      audit(ownerId, 'credential_revoked', row.id)
    })
    const updated = load(row.id)
    return publicCredential(updated, !!updated.agent_disabled)
  }

  function list({ownerId, agentId} = {}) {
    requireOwner(ownerId)
    const account = agentAccount(agentId)
    return repo.all('SELECT * FROM agent_credentials WHERE agent_id = ? ORDER BY created_at, rowid', account.id).map(row => publicCredential(row, !!account.disabled_at))
  }

  return {issue, verify, renew, revoke, list}
}
