// Rotas /api/hermes/*: identidade, estado central, conflitos, migração e exportação.
import {createAuth, SESSION_ABSOLUTE_MS} from '../auth/auth.mjs'
import {authorizeChange, canExport, canManage, canWrite} from '../auth/permissions.mjs'
import {createAgentCredentials} from '../auth/agent-credentials.mjs'
import {createAgents} from '../auth/agents.mjs'
import {openRepository} from '../persistence/repository.mjs'
import {confirmClosed} from '../lifecycle.mjs'
import {previewMigration, applyMigration, readImport} from '../persistence/migration.mjs'
import {createSyncService} from './sync.mjs'
import {createHub} from '../bridge/hub.mjs'
import {VERSION} from '../../dist/domain/store.mjs'
import {presenceLimitMs} from '../../dist/domain/ops.mjs'
import {seed} from '../../dist/model.mjs'
import path from 'node:path'

const SMALL = 8192, STATE = 8 * 1024 * 1024, FILE = 24 * 1024 * 1024
const COOKIE = 'hermes_session'
const fail = (status, code, message) => Object.assign(Error(message), {status, code})
const RESULT_STATUS = {applied: 200, duplicate: 200, discarded: 200, conflict: 409, stale: 409, invalid: 422}

export const sessionToken = req => new RegExp('(?:^|;\\s*)' + COOKIE + '=([\\w-]+)').exec(req.headers.cookie || '')?.[1]
const cookie = (token, age) => COOKIE + '=' + token + '; HttpOnly; SameSite=Strict; Path=/api; Max-Age=' + age

export function createHermes(config, {provider, now = Date.now}) {
  // AC-13 (B2-S02): limite de presença do operador, validado antes de abrir o banco e entregue à interface pelo status.
  const presenceLimit = presenceLimitMs(config.presenceMinutes ?? process.env.ATLAS_PRESENCE_MINUTES)
  const repo = openRepository(path.join(config.dataDir, 'hermes.db'), {now})
  // B2R-01: uma falha depois de abrir o banco (por exemplo, a ponte consulta tabelas ao ser criada) fecha o banco antes de
  // subir o erro, para que quem detém a trava só a libere com o SQLite fechado. Se nem o fechamento puder ser confirmado,
  // o erro sai marcado com storageStillOpen e a trava deve ser mantida. (Combinado: inclui os serviços de agentes do PR-A.)
  let auth, sync, bridge, credentials, agents
  try {
    auth = createAuth(repo, {now, setupCode: config.setupCode, scryptCost: config.scryptCost})
    sync = createSyncService({repo, provider, config, now})
    bridge = createHub(repo, {now})
    credentials = createAgentCredentials(repo, {now})
    agents = createAgents(repo, {now})
  } catch (error) {
    try { repo.close(); confirmClosed(repo.db) } catch (cleanup) { error.storageStillOpen = true; error.message += ' (e o banco não pôde ser fechado: ' + cleanup.message + ')' }
    throw error
  }

  const identify = req => auth.authenticate(sessionToken(req))
  // A identidade e o nome vêm da conta autenticada; o servidor os usa como autoria dos atos (R-03).
  const principal = user => ({userId: user.id, kind: user.kind, isOwner: user.isOwner, name: user.displayName || user.username})
  // B2 (C6): o contexto lê registros na mesma conexão (dentro da transação de applyChanges) e a relação de supervisão.
  const authorizer = user => authorizeChange(principal(user), project => auth.roleOf(user, project), {now, lookup: agents.context.lookup, supervises: agents.context.supervises})
  const role = (user, project) => {
    const found = auth.roleOf(user, project)
    if (!found) throw fail(404, 'not_found', 'Projeto inexistente.')
    return found
  }
  const ownerOnly = user => { if (!user.isOwner) throw fail(403, 'forbidden', 'Ação reservada ao proprietário.') }
  const requireManage = (user, project) => { if (!canManage(role(user, project))) throw fail(403, 'forbidden', 'Ação reservada à administração do projeto.') }

  // As horas de sincronização não são versionadas (REM-014): a leitura as completa a partir de sync_state.
  function stateFor(user) {
    const roles = auth.rolesOf(user), loaded = repo.loadState(Object.keys(roles))
    for (const connection of loaded.state.connections || []) {
      const t = sync.times(connection.p)
      for (const [name, value] of Object.entries(t)) if (value) connection[name] = value
    }
    return {...loaded, roles, user}
  }

  // Devolve [status, corpo, cabeçalhos]. Rotas públicas vêm antes da exigência de sessão.
  async function handle(route, req, url, body, signal, extensions) {
    const method = req.method
    if (route === 'status' && method === 'GET') {
      const session = identify(req)
      return [200, {persistence: true, setupRequired: auth.needsSetup(), authenticated: !!session, user: session?.user || null, githubMode: config.mode, presenceLimitMs: presenceLimit}]
    }
    const open = async (token, user) => [200, {ok: true, user}, {'Set-Cookie': cookie(token, SESSION_ABSOLUTE_MS / 1000)}]
    if (route === 'setup' && method === 'POST') {
      const input = await body(SMALL)
      const user = await auth.createOwner(input)
      return open(auth.startSession(user.id, req.headers['user-agent']), user)
    }
    if (route === 'login' && method === 'POST') {
      const input = await body(SMALL)
      const result = await auth.login({...input, label: req.headers['user-agent']})
      return open(result.token, result.user)
    }

    const session = identify(req)
    if (!session) throw fail(401, 'unauthenticated', 'Entre para continuar.')
    const user = session.user, [head, id, action] = route.split('/')
    const project = url.searchParams.get('project') || ''

    if (route === 'logout' && method === 'POST') { auth.revokeToken(sessionToken(req)); return [200, {ok: true}, {'Set-Cookie': cookie('', 0)}] }
    if (route === 'sessions' && method === 'GET') return [200, {sessions: auth.sessions(user.id, session.sessionId)}]
    if (route === 'sessions/revoke-others' && method === 'POST') { auth.revokeAll(user.id, session.sessionId); return [200, {ok: true}] }
    if (head === 'sessions' && id && method === 'DELETE') { auth.revoke(user.id, id); return [200, {ok: true}] }
    if (route === 'password' && method === 'POST') {
      const input = await body(SMALL)
      await auth.changePassword(user.id, input.current, input.next, session.sessionId)
      return [200, {ok: true}]
    }

    if (route === 'users' && method === 'GET') { ownerOnly(user); return [200, {users: auth.users()}] }
    if (route === 'users' && method === 'POST') { ownerOnly(user); return [200, {user: await auth.createUser(await body(SMALL))}] }
    if (head === 'users' && action === 'disable' && method === 'POST') { ownerOnly(user); auth.disable(id); return [200, {ok: true}] }
    // B2 (C3): credenciais de agente, só do proprietário por cookie. O segredo só sai na resposta da emissão.
    if (head === 'users' && id && action === 'credentials' && method === 'GET') { ownerOnly(user); return [200, {credentials: credentials.list({ownerId: user.id, agentId: id})}] }
    if (head === 'users' && id && action === 'credentials' && method === 'POST') {
      ownerOnly(user)
      const input = await body(SMALL)
      return [200, credentials.issue({ownerId: user.id, agentId: id, label: input.label, days: input.days})]
    }
    if (head === 'credentials' && id && action === 'renew' && method === 'POST') {
      ownerOnly(user)
      const input = await body(SMALL)
      return [200, {credential: credentials.renew({ownerId: user.id, id, days: input.days})}]
    }
    if (head === 'credentials' && id && action === 'revoke' && method === 'POST') { ownerOnly(user); return [200, {credential: credentials.revoke({ownerId: user.id, id})}] }
    if (route === 'members' && method === 'GET') {
      requireManage(user, project)
      const associated = new Map(agents.associations(project).map(item => [item.agentId, item]))
      return [200, {members: auth.members(project).map(m => associated.has(m.id) ? {...m, profile: associated.get(m.id).profile, supervisorId: associated.get(m.id).supervisorId} : m)}]
    }
    if (route === 'members' && method === 'POST') {
      const input = await body(SMALL)
      requireManage(user, String(input.project || ''))
      // B2 (C4): perfil e supervisor só para associação de agente, na mesma transação do papel.
      repo.transaction(() => {
        auth.setRole(input.project, input.userId, input.role ?? null)
        if ((input.role ?? null) === null) agents.detach(input.project, input.userId)
        else if ('profile' in input || 'supervisorId' in input) {
          if (input.role !== 'agent') throw fail(400, 'invalid_role', 'Perfil e supervisor valem só para a associação de agente.')
          agents.setAgentAssociation({project: input.project, agentId: input.userId, profile: input.profile, supervisorId: input.supervisorId})
        }
      })
      return [200, {ok: true}]
    }

    if (route === 'state' && method === 'GET') return [200, stateFor(user)]
    if (route === 'revision' && method === 'GET') return [200, {revision: repo.revision(), epoch: repo.epoch()}]
    if (route === 'changes' && method === 'POST') {
      const input = await body(STATE)
      // A origem é definida pelo servidor: o que o cliente disser é ignorado.
      const result = repo.applyChanges({opId: input.opId, epoch: input.epoch, ops: input.ops, userId: user.id, origin: 'ui', authorize: authorizer(user)})
      return [RESULT_STATUS[result.status], result.status === 'invalid' ? {error: {code: 'invalid_change', message: result.message}, ...result} : result]
    }
    if (route === 'history' && method === 'GET') {
      role(user, project)
      return [200, {history: repo.history({project, collection: url.searchParams.get('collection'), key: url.searchParams.get('key')})}]
    }
    // Um conflito só aparece e só é resolvido por quem escreve em todos os projetos do envio.
    const reachable = conflict => conflict && [conflict.project, ...(conflict.request?.ops || []).map(op => op.project)].every(p => canWrite(auth.roleOf(user, p)))
    if (route === 'conflicts' && method === 'GET') return [200, {conflicts: repo.listConflicts().filter(c => reachable(repo.conflictRequest(c.id)))}]
    if (head === 'conflicts' && id && method === 'POST') {
      const input = await body(SMALL)
      const conflict = repo.conflictRequest(id)
      if (!reachable(conflict)) throw fail(404, 'not_found', 'Conflito inexistente.')
      // REM-009: reaplicar refaz o envio de outra pessoa com a autoridade de quem resolve. Na detecção, a
      // autorização não viu os campos em conflito; só o autor reaplica, sob o próprio papel. Descartar é livre.
      if (input.choice === 'reapply' && conflict.userId !== user.id) throw fail(403, 'forbidden', 'Só quem enviou a alteração pode reaplicá-la. Você pode descartar o conflito.')
      const result = repo.resolveConflict(id, input.choice, {userId: user.id, authorize: authorizer(user)})
      return [RESULT_STATUS[result.status], result]
    }

    if (route === 'export' && method === 'GET') {
      const allowed = Object.entries(auth.rolesOf(user)).filter(([, r]) => canExport(r)).map(([p]) => p)
      if (!allowed.length && !user.isOwner) throw fail(403, 'forbidden', 'Sua conta não pode exportar.')
      const {state} = repo.loadState(allowed)
      auth.audit(user.id, 'export', allowed.length + ' projeto(s)')
      return [200, {format: 'atlas-backup', version: VERSION, exportedAt: new Date(now()).toISOString(), state}]
    }
    if (head === 'migration' && method === 'POST') {
      ownerOnly(user)
      const input = await body(FILE)
      if (id === 'preview') return [200, previewMigration(repo, input.content)]
      if (id === 'apply') return [200, applyMigration(repo, input.content, {hash: input.hash, replace: Array.isArray(input.replace) ? input.replace.map(String) : [], userId: user.id})]
    }
    if (route === 'quarantine' && method === 'GET') { ownerOnly(user); return [200, {items: repo.quarantine()}] }
    if (route === 'replace' && method === 'POST') {
      ownerOnly(user)
      const input = await body(FILE)
      const {state, quarantined} = input.demo === true ? {state: seed(), quarantined: 0} : readImport(input.content)
      const result = repo.replaceState(state, {userId: user.id, origin: input.demo === true ? 'seed' : 'restore'})
      auth.audit(user.id, 'replace_state', input.demo === true ? 'demonstração' : 'backup')
      return [200, {epoch: result.epoch, quarantined, backedUp: !!result.backup}]
    }
    if (route === 'bridge' && method === 'GET') { ownerOnly(user); return [200, {devices: bridge.devices(), activity: bridge.activity()}] }
    if (route === 'bridge/pairing' && method === 'POST') { ownerOnly(user); auth.audit(user.id, 'bridge_pairing'); return [200, bridge.pairing(user.id)] }
    if (head === 'bridge' && id === 'devices' && action && method === 'DELETE') { ownerOnly(user); bridge.revoke(action, user.id); auth.audit(user.id, 'bridge_revoke', action); return [200, {ok: true}] }
    if (route === 'backup' && method === 'POST') {
      ownerOnly(user)
      const file = repo.backup('manual')
      auth.audit(user.id, 'backup')
      return [200, {file: path.basename(file)}]
    }

    if (route === 'sync' && method === 'POST') {
      const input = await body(SMALL)
      const connection = sync.connectionFor(input)
      // Importar um Project novo expõe o que o token alcança: fica com o proprietário.
      if (!connection) { if (input.project) role(user, input.project); ownerOnly(user) }
      else if (!canWrite(role(user, connection.p))) throw fail(403, 'forbidden', 'Seu papel neste projeto é somente leitura.')
      await extensions.guardSync?.(input, connection)
      return [200, await sync.sync({project: input.project, externalProjectId: input.externalProjectId, mapping: connection && !user.isOwner ? undefined : input.mapping}, {userId: user.id, signal})]
    }
    if (route === 'sync' && method === 'GET') return [200, {sync: sync.status(Object.keys(auth.rolesOf(user)))}]
    if (route === 'ci' && method === 'POST') {
      const input = await body(SMALL)
      if (!canWrite(role(user, String(input.project || '')))) throw fail(403, 'forbidden', 'Seu papel neste projeto é somente leitura.')
      return [200, await sync.importCi(input, {userId: user.id, signal})]
    }

    const extended = await extensions.route?.({route, head, id, action, method, user, body, url, signal, role, requireManage, ownerOnly, fail})
    if (extended) return extended
    throw fail(404, 'not_found', 'Rota inexistente.')
  }

  // authorizer é o mesmo verificador da rota de alterações; exposto para o teste de contrato C6 (revisão interna A-02).
  return {repo, auth, credentials, agents, sync, bridge, handle, identify, role, authorizer, close() { bridge.close(); repo.close() }}
}
