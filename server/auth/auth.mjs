// Contas locais, sessões revogáveis e limite de tentativas (ADR-V04-002).
import {randomBytes, randomUUID, scrypt, timingSafeEqual, createHash} from 'node:crypto'
import {promisify} from 'node:util'

const derive = promisify(scrypt)
export const SESSION_ABSOLUTE_MS = 12 * 3600e3, SESSION_IDLE_MS = 2 * 3600e3
const MAX_SESSIONS = 20, MIN_PASSWORD = 12
export const ROLES = ['owner', 'admin', 'collaborator', 'observer', 'agent']
const fail = (status, code, message) => Object.assign(Error(message), {status, code})
const sha = text => createHash('sha256').update(String(text)).digest('hex')
const equal = (a, b) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)))

export function createAuth(repo, {now = Date.now, setupCode, scryptCost = 32768} = {}) {
  const code = setupCode || randomBytes(12).toString('base64url')
  const failures = new Map()

  async function hash(password, salt = randomBytes(16), N = scryptCost) {
    const key = await derive(password.normalize('NFKC'), salt, 32, {N, r: 8, p: 1, maxmem: 256 * 8 * N})
    return ['scrypt', N, 8, 1, salt.toString('base64'), key.toString('base64')].join('$')
  }
  async function verify(password, stored) {
    const [, N, , , salt, key] = stored.split('$')
    const candidate = (await hash(password, Buffer.from(salt, 'base64'), Number(N))).split('$')[5]
    return equal(candidate, key)
  }
  // Calculado uma vez, para que um nome inexistente demore tanto quanto uma senha errada.
  let decoy

  const audit = (userId, event, detail = '') => repo.run('INSERT INTO security_log (at, user_id, event, detail) VALUES (?, ?, ?, ?)', new Date(now()).toISOString(), userId, event, String(detail).slice(0, 200))

  const recent = (key, window) => {
    const list = (failures.get(key) || []).filter(time => now() - time < window)
    if (list.length) failures.set(key, list); else failures.delete(key)
    return list
  }
  function throttle(username) {
    if (recent('*', 60e3).length >= 30 || (username && recent('u:' + username, 300e3).length >= 5)) throw fail(429, 'too_many_attempts', 'Muitas tentativas. Aguarde alguns minutos.')
  }
  function failed(username) {
    for (const key of ['*', ...(username ? ['u:' + username] : [])]) failures.set(key, [...(failures.get(key) || []), now()].slice(-100))
  }

  const publicUser = row => row && {id: row.id, username: row.username, displayName: row.display_name, kind: row.kind, isOwner: !!row.is_owner, disabled: !!row.disabled_at}
  const userById = id => publicUser(repo.one('SELECT * FROM users WHERE id = ?', id))
  const needsSetup = () => !repo.one('SELECT 1 AS x FROM users WHERE is_owner = 1')

  function checkPassword(password) {
    if (typeof password !== 'string' || password.length < MIN_PASSWORD || password.length > 200) throw fail(400, 'weak_password', 'A senha precisa ter de ' + MIN_PASSWORD + ' a 200 caracteres.')
  }
  async function insertUser({username, password, displayName, kind = 'human', isOwner = false}) {
    if (typeof username !== 'string' || !/^[a-z0-9._-]{3,40}$/i.test(username)) throw fail(400, 'invalid_username', 'Nome de usuário: 3 a 40 letras, números, ponto, hífen ou sublinhado.')
    if (!['human', 'agent'].includes(kind)) throw fail(400, 'invalid_kind', 'Tipo de conta inválido.')
    let stored = null
    if (kind === 'human') { checkPassword(password); stored = await hash(password) }
    const id = 'usr-' + randomUUID()
    try {
      repo.run('INSERT INTO users (id, username, display_name, kind, password_hash, is_owner, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        id, username, String(displayName || username).slice(0, 80), kind, stored, isOwner ? 1 : 0, new Date(now()).toISOString())
    } catch (error) {
      if (/UNIQUE/i.test(error.message)) throw fail(409, 'user_exists', 'Já existe um usuário com este nome.')
      throw error
    }
    return userById(id)
  }

  let settingUp = false
  async function createOwner(input) {
    if (!needsSetup() || settingUp) throw fail(409, 'already_configured', 'O Hermes já tem proprietário.')
    throttle()
    if (!equal(input.code || '', code)) { failed(); throw fail(401, 'invalid_code', 'Código de configuração incorreto. Consulte o terminal do servidor.') }
    settingUp = true
    try {
      const user = await insertUser({...input, kind: 'human', isOwner: true})
      audit(user.id, 'setup')
      return user
    } finally { settingUp = false }
  }

  function startSession(userId, label) {
    const token = randomBytes(32).toString('base64url'), time = now()
    repo.run('INSERT INTO sessions (token_hash, id, user_id, label, created_at, last_seen, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      sha(token), 'ses-' + randomUUID(), userId, String(label || 'Navegador').slice(0, 120), time, time, time + SESSION_ABSOLUTE_MS)
    repo.run('DELETE FROM sessions WHERE revoked_at IS NOT NULL OR expires_at <= ?', time)
    repo.run('DELETE FROM sessions WHERE user_id = ? AND token_hash NOT IN (SELECT token_hash FROM sessions WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT ?)', userId, userId, MAX_SESSIONS)
    return token
  }

  async function login({username, password, label}) {
    const name = String(username || '').toLowerCase().slice(0, 60)
    throttle(name)
    const row = repo.one('SELECT * FROM users WHERE username = ?', name)
    const usable = row?.password_hash && !row.disabled_at && row.kind === 'human'
    decoy ??= await hash(randomBytes(24).toString('hex'))
    const correct = await verify(String(password || '').slice(0, 200), usable ? row.password_hash : decoy)
    // A verificação é lenta e assíncrona: o limite é conferido de novo para tentativas simultâneas.
    throttle(name)
    if (!usable || !correct) { failed(name); audit(row?.id || null, 'login_failed', name); throw fail(401, 'invalid_credentials', 'Usuário ou senha incorretos.') }
    failures.delete('u:' + name)
    audit(row.id, 'login')
    return {token: startSession(row.id, label), user: publicUser(row)}
  }

  function authenticate(token) {
    if (!token) return null
    const time = now()
    const row = repo.one('SELECT s.id AS session_id, s.token_hash, s.last_seen, s.expires_at, s.revoked_at, u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?', sha(token))
    if (!row || row.revoked_at || row.disabled_at || row.expires_at <= time || time - row.last_seen >= SESSION_IDLE_MS) return null
    if (time - row.last_seen >= 60e3) repo.run('UPDATE sessions SET last_seen = ? WHERE token_hash = ?', time, row.token_hash)
    return {user: publicUser(row), sessionId: row.session_id}
  }

  const revokeToken = token => { if (token) repo.run('UPDATE sessions SET revoked_at = ? WHERE token_hash = ?', now(), sha(token)) }
  const revokeAll = (userId, except = '') => repo.run('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND id <> ? AND revoked_at IS NULL', now(), userId, except)
  function revoke(userId, sessionId) {
    const result = repo.run('UPDATE sessions SET revoked_at = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL', now(), sessionId, userId)
    if (!result.changes) throw fail(404, 'not_found', 'Sessão inexistente.')
    audit(userId, 'session_revoked', sessionId)
  }
  const sessions = (userId, current) => repo.all('SELECT id, label, created_at, last_seen, expires_at FROM sessions WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ? AND last_seen > ? ORDER BY last_seen DESC', userId, now(), now() - SESSION_IDLE_MS)
    .map(row => ({id: row.id, label: row.label, createdAt: new Date(row.created_at).toISOString(), lastSeen: new Date(row.last_seen).toISOString(), expiresAt: new Date(row.expires_at).toISOString(), current: row.id === current}))

  async function changePassword(userId, current, next, keepSession) {
    const row = repo.one('SELECT username, password_hash FROM users WHERE id = ?', userId)
    throttle(row.username.toLowerCase())
    if (!await verify(String(current || '').slice(0, 200), row.password_hash)) { failed(row.username.toLowerCase()); throw fail(401, 'invalid_credentials', 'Senha atual incorreta.') }
    checkPassword(next)
    repo.run('UPDATE users SET password_hash = ? WHERE id = ?', await hash(next), userId)
    revokeAll(userId, keepSession)
    audit(userId, 'password_changed')
  }
  // Conta desativada só é redefinida (e reativada) com confirmação explícita: {reativar: true} (R-11).
  async function resetPassword(username, password, {reativar = false} = {}) {
    const row = repo.one('SELECT id, kind, disabled_at FROM users WHERE username = ?', username)
    if (!row || row.kind !== 'human') throw fail(404, 'not_found', 'Usuário inexistente.')
    const refuse = () => fail(409, 'account_disabled', 'A conta está desativada. Redefinir a senha também a reativaria: confirme com a opção explícita de reativação (--reativar). Nada foi alterado.')
    if (row.disabled_at && reativar !== true) throw refuse() // recusa antecipada; a decisão efetiva é refeita abaixo
    checkPassword(password)
    const stored = await hash(password)
    // B2-A01: o hash é assíncrono e o estado pode mudar nesse intervalo. A decisão é tomada de novo, na mesma
    // transação da escrita e sobre o estado então lido; a escrita só ocorre se esse estado ainda vale.
    repo.transaction(() => {
      const current = repo.one('SELECT id, kind, disabled_at FROM users WHERE id = ?', row.id)
      if (!current || current.kind !== 'human') throw fail(404, 'not_found', 'Usuário inexistente.')
      const reactivate = !!current.disabled_at
      if (reactivate && reativar !== true) throw refuse()
      const result = repo.run('UPDATE users SET password_hash = ?, disabled_at = NULL WHERE id = ? AND disabled_at IS ?', stored, row.id, current.disabled_at)
      if (result.changes !== 1) throw refuse()
      revokeAll(row.id)
      audit(row.id, 'password_reset', 'comando local')
      if (reactivate) audit(row.id, 'user_reactivated', 'comando local: reset-password --reativar')
    })
  }

  function disable(userId) {
    const user = userById(userId)
    if (!user) throw fail(404, 'not_found', 'Usuário inexistente.')
    if (user.isOwner) throw fail(400, 'owner', 'O proprietário não pode ser desativado.')
    repo.run('UPDATE users SET disabled_at = ? WHERE id = ?', new Date(now()).toISOString(), userId)
    revokeAll(userId)
    audit(userId, 'user_disabled')
  }

  // O proprietário da instância tem o papel de proprietário em todos os projetos.
  const roleOf = (user, project) => user.isOwner ? (repo.one('SELECT 1 AS x FROM projects WHERE id = ?', project) ? 'owner' : null)
    : repo.one('SELECT m.role FROM memberships m JOIN projects p ON p.id = m.project_id WHERE m.project_id = ? AND m.user_id = ?', project, user.id)?.role || null
  const rolesOf = user => Object.fromEntries(repo.projectIds().map(id => [id, roleOf(user, id)]).filter(([, role]) => role))

  function setRole(project, userId, role) {
    const user = userById(userId)
    if (!user || user.isOwner) throw fail(400, 'invalid_member', 'Escolha um usuário que não seja o proprietário da instância.')
    if (role === null) repo.run('DELETE FROM memberships WHERE project_id = ? AND user_id = ?', project, userId)
    else {
      if (!ROLES.includes(role) || role === 'owner') throw fail(400, 'invalid_role', 'Papel inválido.')
      if ((user.kind === 'agent') !== (role === 'agent')) throw fail(400, 'invalid_role', 'O papel de agente vale só para identidades de agente, e vice-versa.')
      repo.run('INSERT INTO memberships (project_id, user_id, role) VALUES (?, ?, ?) ON CONFLICT (project_id, user_id) DO UPDATE SET role = excluded.role', project, userId, role)
    }
    audit(userId, 'role', project + ' ' + (role || 'removido'))
  }
  const members = project => repo.all('SELECT u.*, m.role FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.project_id = ? ORDER BY u.username', project).map(row => ({...publicUser(row), role: row.role}))
  const users = () => repo.all('SELECT * FROM users ORDER BY username').map(publicUser)

  return {setupCode: code, needsSetup, createOwner, createUser: input => insertUser({...input, isOwner: false}), login, startSession, authenticate, revokeToken, revoke, revokeAll, sessions, changePassword, resetPassword, disable, roleOf, rolesOf, setRole, members, users, userById, audit}
}
