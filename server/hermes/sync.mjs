// Sincronização feita no servidor: uma por Project, com histórico persistente e sem recriar estado substituído.
import {randomUUID} from 'node:crypto'
import {applyImport, markSyncFailure, DEFAULT_MAPPING} from '../../dist/domain/sync.mjs'
import {importCiResults} from '../../dist/domain/ops.mjs'
import {diffStates} from '../../dist/domain/changes.mjs'
import {demoSnapshot} from '../../dist/data/github-demo.mjs'
import {restrictRepositories} from '../github/provider.mjs'

const fail = (status, code, message) => Object.assign(Error(message), {status, code})

export function createSyncService({repo, provider, config, now = Date.now}) {
  const running = new Map()
  const at = () => new Date(now()).toISOString()
  const connectionFor = ({project, externalProjectId}) => repo.all('SELECT body FROM c_connections').map(row => JSON.parse(row.body))
    .find(c => project ? c.p === project : c.externalProjectId === externalProjectId) || null

  function note(project, patch) {
    repo.run('INSERT OR IGNORE INTO sync_state (project_id, status) VALUES (?, ?)', project, 'never')
    const keys = Object.keys(patch)
    repo.run('UPDATE sync_state SET ' + keys.map(key => key + ' = ?').join(', ') + ' WHERE project_id = ?', ...keys.map(key => patch[key]), project)
  }

  // Aplica uma mutação do domínio ao estado atual, em uma transação, com autoridade de sincronização.
  function commit(projects, epoch, userId, mutate) {
    const loaded = repo.loadState(projects)
    if (loaded.epoch !== epoch) throw fail(409, 'stale_state', 'Sincronização descartada: os dados foram substituídos durante a consulta.')
    const next = structuredClone(loaded.state), result = mutate(next)
    const applied = repo.applyChanges({opId: 'sync-' + randomUUID(), epoch, ops: diffStates(loaded.state, next, loaded.versions), userId, origin: 'github-sync'})
    if (applied.status !== 'applied') throw fail(409, 'sync_rejected', applied.message || 'A sincronização conflitou com o estado atual.')
    return {...result, revision: applied.revision}
  }

  async function execute({connection, externalProjectId, mapping, userId, signal}) {
    const epoch = repo.epoch(), project = connection?.p
    if (project) note(project, {status: 'running', last_attempt: at(), requested_by: userId})
    try {
      const demo = connection ? connection.mode === 'demo' : externalProjectId === demoSnapshot().project.nodeId
      if (!demo && config.mode !== 'readonly') throw fail(409, 'github_disabled', 'A leitura real do GitHub não está ativa neste servidor.')
      const snapshot = demo ? demoSnapshot() : restrictRepositories(await provider.syncProject(externalProjectId, {signal}), config.allowedRepos)
      if (signal?.aborted) throw fail(499, 'cancelled', 'Consulta cancelada.')
      const result = commit(project ? [project] : [], epoch, userId, state => applyImport(state, snapshot, mapping))
      note(result.projectId, {status: result.complete ? 'success' : 'partial', last_attempt: at(), ...(result.complete ? {last_success: at()} : {}), failure_code: null, requested_by: userId})
      return result
    } catch (error) {
      if (project && error.code !== 'stale_state') {
        const cancelled = error.code === 'cancelled'
        note(project, {status: cancelled ? 'cancelled' : 'failed', last_failure: at(), failure_code: String(error.code || 'error')})
        // Cancelar não prova nada sobre a origem: os itens não são marcados como desatualizados.
        if (!cancelled) { try { commit([project], epoch, userId, state => { markSyncFailure(state, project, error); return {} }) } catch {} }
      }
      throw error
    }
  }

  // Pedidos simultâneos para o mesmo Project compartilham a mesma consulta.
  async function sync(request, {userId, signal} = {}) {
    const connection = connectionFor(request)
    if (request.project && !connection) throw fail(404, 'not_connected', 'Projeto sem conexão com o GitHub.')
    const externalProjectId = connection?.externalProjectId || request.externalProjectId
    if (!/^[A-Za-z0-9_=-]{1,100}$/.test(externalProjectId || '')) throw fail(400, 'invalid_id', 'Identificador inválido.')
    let entry = running.get(externalProjectId)
    if (!entry) {
      const abort = new AbortController()
      entry = {abort, waiting: 0}
      entry.promise = execute({connection, externalProjectId, mapping: request.mapping || connection?.mapping || DEFAULT_MAPPING, userId, signal: abort.signal})
        .finally(() => running.delete(externalProjectId))
      running.set(externalProjectId, entry)
    }
    entry.waiting++
    // A consulta só é cancelada quando ninguém mais a espera.
    const leave = () => { if (--entry.waiting === 0) entry.abort.abort() }
    signal?.addEventListener('abort', leave, {once: true})
    try { return await entry.promise } finally { signal?.removeEventListener('abort', leave) }
  }

  // Só consulta o que já está vinculado ao item: a conta não escolhe repositórios nem commits.
  async function importCi({project, node: nodeId, commit: sha, pullRequest}, {userId, signal} = {}) {
    const epoch = repo.epoch()
    const found = typeof nodeId === 'string' ? repo.record('nodes', project, nodeId)?.record : null
    const connection = connectionFor({project})
    const link = pullRequest !== undefined ? found?.pullRequests?.find(x => x.number === pullRequest) : /^[0-9a-f]{40}$/.test(sha || '') ? found?.commits?.find(x => x.oid === sha) : null
    const repository = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/(?:pull|commit)\//.exec(link?.url || '')?.[1]
    if (!found?.external?.connectionId || !connection || !repository) throw fail(404, 'not_linked', 'Este commit ou Pull Request não está vinculado ao item.')
    if (connection.mode === 'demo' || config.mode !== 'readonly') throw fail(409, 'github_disabled', 'Importar resultados de CI exige a leitura real do GitHub.')
    if (config.allowedRepos.length && !config.allowedRepos.includes(repository.toLowerCase())) throw fail(403, 'permission', 'Repositório fora de ATLAS_GITHUB_ALLOWED_REPOS.')
    const head = pullRequest !== undefined ? await provider.getPullRequestHead(repository, pullRequest, {signal}) : sha
    const {runs, complete} = await provider.getCheckRuns(repository, head, {signal})
    const result = commit([project], epoch, userId, state => importCiResults(state, nodeId, {repository, sha: head, pullRequest: pullRequest ?? null, runs}))
    return {...result, complete, sha: head}
  }

  const status = projects => repo.all('SELECT * FROM sync_state').filter(row => projects.includes(row.project_id)).map(row => ({project: row.project_id, status: row.status, lastAttempt: row.last_attempt, lastSuccess: row.last_success, lastFailure: row.last_failure, failureCode: row.failure_code}))
  // Uma execução interrompida por queda do servidor não pode ficar "em andamento" para sempre.
  repo.run("UPDATE sync_state SET status = 'interrupted' WHERE status = 'running'")

  return {sync, importCi, status, connectionFor}
}
