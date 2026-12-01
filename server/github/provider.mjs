// Contrato de integração com o GitHub: implementação real (leitura) e simulada.
import {GitHubError} from './client.mjs'
import {demoSnapshot, demoRepositories} from '../../dist/data/github-demo.mjs'

export const OPERATIONS = ['testConnection', 'getCapabilities', 'listRepositories', 'listProjects', 'getProject', 'getProjectFields', 'getProjectItems', 'getIssues', 'getSubIssues', 'getMilestones', 'getDependencies', 'getAssignees', 'getRelatedPullRequests', 'getActivityReferences', 'syncProject']
export const WRITE_OPERATIONS = ['createIssue', 'updateIssue', 'addSubIssue', 'setProjectField', 'closeIssue', 'reopenIssue', 'setAssignee', 'addComment', 'updateDependency']

class ReadOnlyProvider {}
for (const name of WRITE_OPERATIONS) ReadOnlyProvider.prototype[name] = async () => { throw new GitHubError('write_disabled', 'Escrita desabilitada nesta versão.') }

function repoPath(repository) {
  if (!/^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(repository) || repository.endsWith('/..') || repository.endsWith('/.')) throw new GitHubError('invalid_path', 'Repositório inválido.')
  return '/repos/' + repository
}
const issuePath = (repository, number) => {
  if (!Number.isInteger(number) || number < 1) throw new GitHubError('invalid_path', 'Número de Issue inválido.')
  return repoPath(repository) + '/issues/' + number
}
// Referência a uma Issue, vinda do REST ou do GraphQL, sempre no mesmo formato.
const restReference = i => {
  const repository = String(i.repository_url || '').split('/repos/')[1] || '?'
  return {nodeId: i.node_id, ref: repository + '#' + i.number, number: i.number, title: i.title ?? null, url: i.html_url || null, state: i.state ? i.state.toUpperCase() : null, stateReason: i.state_reason ? i.state_reason.toUpperCase() : null, updatedAt: i.updated_at || null, repository}
}
const graphReference = i => {
  if (!i) return null
  const repository = i.repository?.nameWithOwner || '?'
  return {nodeId: i.id, ref: repository + '#' + i.number, number: i.number, title: i.title ?? null, url: i.url || null, state: i.state || null, stateReason: i.stateReason || null, updatedAt: i.updatedAt || null, repository}
}

const SUMMARY = 'id number title url closed updatedAt'
const Q_PROJECTS = root => `query($login: String!, $cursor: String) { owner: ${root}(login: $login) { projectsV2(first: 50, after: $cursor) { pageInfo { hasNextPage endCursor } nodes { ${SUMMARY} } } } }`
const Q_PROJECT = `query($id: ID!) { node(id: $id) { ... on ProjectV2 { ${SUMMARY} } } }`
const Q_FIELDS = `query($id: ID!, $cursor: String) { node(id: $id) { ... on ProjectV2 { fields(first: 100, after: $cursor) { pageInfo { hasNextPage endCursor } nodes { ... on ProjectV2FieldCommon { id name } ... on ProjectV2SingleSelectField { options { id name } } } } } } }`
const FIELD = 'field { ... on ProjectV2FieldCommon { id name } }'
const REF = 'id number title url state stateReason updatedAt repository { id nameWithOwner }'
const PAGE = 'totalCount pageInfo { hasNextPage endCursor }'
const FIELD_VALUES = `__typename
    ... on ProjectV2ItemFieldTextValue { text ${FIELD} } ... on ProjectV2ItemFieldDateValue { date ${FIELD} } ... on ProjectV2ItemFieldNumberValue { number ${FIELD} }
    ... on ProjectV2ItemFieldSingleSelectValue { name optionId ${FIELD} } ... on ProjectV2ItemFieldIterationValue { title iterationId startDate duration ${FIELD} }`
const PR_NODES = 'id number title url state isDraft mergedAt'
const EVENT_NODES = `__typename
        ... on ReferencedEvent { createdAt commit { oid url messageHeadline } }
        ... on ClosedEvent { createdAt closer { __typename ... on Commit { oid url messageHeadline } } }`
// Continuação de uma lista que não coube na consulta principal. "of" indica o dono da lista.
const MORE = {
  labels: {of: 'content', types: ['Issue'], nodes: 'name color'},
  assignees: {of: 'content', types: ['Issue', 'DraftIssue'], nodes: 'login'},
  closedByPullRequestsReferences: {of: 'content', types: ['Issue'], args: ', includeClosedPrs: true', nodes: PR_NODES},
  timelineItems: {of: 'content', types: ['Issue'], args: ', itemTypes: [REFERENCED_EVENT, CLOSED_EVENT]', nodes: EVENT_NODES},
  fieldValues: {of: 'item', types: ['ProjectV2Item'], nodes: FIELD_VALUES}
}
const moreQuery = name => `query($id: ID!, $cursor: String) { node(id: $id) { ${MORE[name].types.map(type => `... on ${type} { ${name}(first: 100, after: $cursor${MORE[name].args || ''}) { pageInfo { hasNextPage endCursor } nodes { ${MORE[name].nodes} } } }`).join(' ')} } }`
// Consultas de continuação expostas só para conferência estrutural e homologação somente leitura.
export const CONTINUATIONS = Object.fromEntries(Object.keys(MORE).map(name => [name, {query: moreQuery(name), of: MORE[name].of, types: MORE[name].types}]))
const MAX_LIST_PAGES = 20, MAX_EXTRA_PAGES = 200
// Uma única consulta traz hierarquia, bloqueios (com estado), marcos, PRs e commits vinculados.
const Q_ITEMS = `query($id: ID!, $cursor: String) { node(id: $id) { ... on ProjectV2 { ${SUMMARY} items(first: 50, after: $cursor) { pageInfo { hasNextPage endCursor } nodes {
  id type isArchived updatedAt
  fieldValues(first: 50) { ${PAGE} nodes { ${FIELD_VALUES} } }
  content { __typename
    ... on DraftIssue { id title body createdAt updatedAt assignees(first: 20) { ${PAGE} nodes { login } } }
    ... on PullRequest { id number title body url state isDraft createdAt updatedAt repository { id nameWithOwner } }
    ... on Issue { id databaseId number title body url state stateReason createdAt updatedAt repository { id nameWithOwner }
      labels(first: 30) { ${PAGE} nodes { name color } }
      assignees(first: 20) { ${PAGE} nodes { login } }
      milestone { id title description state closedAt dueOn url progressPercentage }
      parent { ${REF} }
      subIssuesSummary { total }
      blockedBy(first: 20) { ${PAGE} nodes { ${REF} } }
      closedByPullRequestsReferences(first: 20, includeClosedPrs: true) { ${PAGE} nodes { ${PR_NODES} } }
      timelineItems(first: 30, itemTypes: [REFERENCED_EVENT, CLOSED_EVENT]) { ${PAGE} nodes { ${EVENT_NODES} } } } }
} } } } }`

const summary = n => ({nodeId: n.id, number: n.number, title: n.title, url: n.url, closed: n.closed, updatedAt: n.updatedAt})

const FIELD_TYPES = {ProjectV2ItemFieldTextValue: ['text', 'text'], ProjectV2ItemFieldDateValue: ['date', 'date'], ProjectV2ItemFieldNumberValue: ['number', 'number'], ProjectV2ItemFieldSingleSelectValue: ['single_select', 'name'], ProjectV2ItemFieldIterationValue: ['iteration', 'title']}

const normalizeField = v => {
  const kind = FIELD_TYPES[v?.__typename]
  if (!kind || !v.field?.name) return null
  const out = {fieldId: v.field.id || null, name: v.field.name, type: kind[0], value: v[kind[1]] ?? null}
  for (const key of ['optionId', 'iterationId', 'startDate', 'duration']) if (v[key] !== undefined) out[key] = v[key]
  return out
}

// Commits só entram quando o GitHub registra o vínculo com a Issue.
const normalizeCommits = nodes => {
  const found = new Map()
  for (const event of nodes || []) {
    const commit = event?.__typename === 'ReferencedEvent' ? event.commit : event?.closer?.__typename === 'Commit' ? event.closer : null
    if (!commit?.oid) continue
    const closes = event.__typename === 'ClosedEvent' || found.get(commit.oid)?.relation === 'closes'
    found.set(commit.oid, {oid: commit.oid, url: commit.url, message: commit.messageHeadline || '', relation: closes ? 'closes' : 'references', date: event.createdAt || null})
  }
  return [...found.values()]
}

function normalizeItem(item, clean) {
  const c = item.content
  if (!c || item.type === 'REDACTED') return {itemId: item.id, type: 'REDACTED'}
  const truncated = ['labels', 'assignees', 'blockedBy', 'closedByPullRequestsReferences', 'timelineItems'].filter(k => c[k]?.pageInfo?.hasNextPage)
  if (item.fieldValues?.pageInfo?.hasNextPage) truncated.push('fieldValues')
  const blockers = c.blockedBy?.nodes || []
  // Bloqueadores que existem mas não podem ser lidos continuam contando como desconhecidos.
  const hidden = c.blockedBy?.pageInfo?.hasNextPage ? 0 : Math.max(0, (c.blockedBy?.totalCount ?? blockers.length) - blockers.filter(Boolean).length)
  const parent = graphReference(c.parent)
  return {itemId: item.id, type: item.type, archived: !!item.isArchived, updatedAt: c.updatedAt || item.updatedAt, createdAt: c.createdAt || null, fields: (item.fieldValues?.nodes || []).map(normalizeField).filter(Boolean),
    nodeId: c.id, databaseId: c.databaseId ?? null, number: c.number ?? null, title: c.title, body: c.body ?? '', url: c.url || null, state: c.state || null, stateReason: c.stateReason || null,
    repository: c.repository?.nameWithOwner || null, repositoryId: c.repository?.id || null, milestone: c.milestone || null,
    labels: (c.labels?.nodes || []).filter(Boolean).map(l => ({name: l.name, color: l.color})), assignees: (c.assignees?.nodes || []).filter(Boolean).map(a => a.login),
    pullRequests: (c.closedByPullRequestsReferences?.nodes || []).filter(Boolean), commits: normalizeCommits(c.timelineItems?.nodes),
    parent, parentNodeId: parent?.nodeId || null, subIssuesTotal: c.subIssuesSummary?.total ?? 0,
    blockedBy: blockers.filter(Boolean).map(graphReference), hiddenBlockers: hidden, truncated, relationsComplete: clean}
}

const repositoryOf = url => /github\.com\/([^/]+\/[^/]+)\//.exec(url || '')?.[1] || 'desconhecido'

// Aplica a lista de repositórios autorizados: o que está fora vira item oculto, sem título nem referência.
export function restrictRepositories(snapshot, allowed) {
  if (!allowed?.length) return snapshot
  const ok = name => !name || allowed.includes(String(name).toLowerCase())
  const items = snapshot.items.map(i => {
    if (i.type === 'REDACTED') return i
    if (!ok(i.repository)) return {itemId: i.itemId, type: 'REDACTED', outOfScope: true}
    const blockedBy = (i.blockedBy || []).filter(b => ok(b.repository))
    const parent = i.parent && ok(i.parent.repository) ? i.parent : null
    // PRs e commits de um item autorizado podem estar em outro repositório.
    const linked = list => (list || []).filter(x => ok(repositoryOf(x.url)))
    return {...i, parent, parentNodeId: parent ? i.parentNodeId : null, parentHidden: !!i.parent && !parent, pullRequests: linked(i.pullRequests), commits: linked(i.commits), blockedBy, hiddenBlockers: (i.hiddenBlockers || 0) + (i.blockedBy || []).length - blockedBy.length}
  })
  // Diagnósticos livres podem citar o que o filtro excluiu: a falha continua visível, sem identificadores.
  const errors = snapshot.errors?.length ? ['A consulta contém falhas ou listas incompletas; detalhes omitidos pelo filtro de repositórios.'] : []
  return {...snapshot, items, errors}
}

export class RealGitHubProvider extends ReadOnlyProvider {
  constructor(client) { super(); this.client = client }

  async testConnection(options) {
    const {data, headers} = await this.client.rest('/user', {...options, fresh: true})
    return {ok: true, login: data.login, scopes: headers.get('x-oauth-scopes')}
  }

  // Tokens fine-grained não informam escopos; nesse caso a capacidade é desconhecida.
  async getCapabilities(options) {
    const {scopes, login} = await this.testConnection(options)
    const list = scopes === null ? null : scopes.split(',').map(x => x.trim()).filter(Boolean)
    return {login, scopes: list, readProjects: list ? list.some(x => x === 'read:project' || x === 'project') : null, writeEnabled: false,
      excessive: list ? list.filter(x => ['repo', 'project', 'admin:org', 'delete_repo', 'workflow'].includes(x)) : []}
  }

  async listRepositories(options) {
    const r = await this.client.paginate('/user/repos', options)
    return {complete: r.complete, repositories: r.items.map(x => ({nodeId: x.node_id, name: x.full_name, private: x.private}))}
  }

  async #connection(query, variables, pick, {signal} = {}) {
    const nodes = [], errors = []
    let cursor = null, root = null
    for (let page = 0; page < 100; page++) {
      const r = await this.client.graphql(query, {...variables, cursor}, {signal})
      errors.push(...r.errors)
      const connection = pick(r.data)
      if (!connection) throw new GitHubError('not_found', 'Referência não encontrada ou fora do escopo autorizado.')
      root ??= r.data
      nodes.push(...connection.nodes.filter(Boolean))
      if (!connection.pageInfo.hasNextPage) return {nodes, errors, complete: !errors.length, root}
      cursor = connection.pageInfo.endCursor
    }
    return {nodes, errors, complete: false, root}
  }

  async listProjects({owner, ownerType = 'user', signal} = {}) {
    const login = owner || (await this.testConnection({signal})).login
    if (!/^[A-Za-z0-9-]+$/.test(login)) throw new GitHubError('invalid_path', 'Proprietário inválido.')
    const root = ownerType === 'organization' ? 'organization' : 'user'
    const r = await this.#connection(Q_PROJECTS(root), {login}, d => d.owner?.projectsV2, {signal})
    return {owner: login, ownerType: root, complete: r.complete, projects: r.nodes.map(summary)}
  }

  async getProject(id, options = {}) {
    const {data} = await this.client.graphql(Q_PROJECT, {id}, options)
    if (!data.node?.id) throw new GitHubError('not_found', 'Referência não encontrada ou fora do escopo autorizado.')
    return summary(data.node)
  }

  async getProjectFields(id, options) {
    const r = await this.#connection(Q_FIELDS, {id}, d => d.node?.fields, options)
    return {complete: r.complete, fields: r.nodes}
  }

  async getProjectItems(id, options) {
    const r = await this.#connection(Q_ITEMS, {id}, d => d.node?.items, options)
    const failures = await this.#completeLists(r.nodes, options?.signal)
    return {complete: r.complete, errors: [...r.errors, ...failures], project: summary(r.root.node), items: r.nodes.map(item => normalizeItem(item, !r.errors.length))}
  }

  // Busca o restante das listas cortadas. Uma falha afeta só a lista do item; o que não for
  // completado continua marcado como truncado.
  async #completeLists(items, signal) {
    const failures = []
    let budget = MAX_EXTRA_PAGES
    for (const item of items) {
      for (const [name, list] of Object.entries(MORE)) {
        const owner = list.of === 'item' ? item : item.content
        let connection = owner?.[name]
        if (!connection?.pageInfo?.hasNextPage || !connection.pageInfo.endCursor) continue
        const nodes = [...connection.nodes]
        try {
          for (let page = 0; page < MAX_LIST_PAGES && connection.pageInfo.hasNextPage && budget > 0; page++, budget--) {
            const {data, partial} = await this.client.graphql(moreQuery(name), {id: owner.id, cursor: connection.pageInfo.endCursor}, {signal})
            const next = data.node?.[name]
            if (!next || partial) throw new GitHubError('bad_response', 'Continuação de lista indisponível.')
            nodes.push(...next.nodes)
            connection = next
          }
          owner[name] = {...owner[name], pageInfo: connection.pageInfo, nodes}
        } catch (error) {
          // Credencial, limite ou cancelamento encerram a sincronização inteira.
          if (['auth', 'rate_limit', 'cancelled'].includes(error.code)) throw error
          failures.push('paginação de ' + name + ': ' + error.code)
        }
      }
    }
    return failures
  }

  // Resultados de verificação (GitHub Actions e outros) de um commit. Somente leitura.
  async getCheckRuns(repository, sha, options = {}) {
    if (!/^[0-9a-f]{40}$/.test(sha || '')) throw new GitHubError('invalid_path', 'Commit inválido.')
    const runs = []
    for (let page = 1; page <= 5; page++) {
      const {data} = await this.client.rest(repoPath(repository) + '/commits/' + sha + '/check-runs?per_page=100&page=' + page, {...options, fresh: true})
      if (!Array.isArray(data?.check_runs)) throw new GitHubError('bad_response', 'Resposta inesperada do GitHub.')
      runs.push(...data.check_runs.map(run => ({name: String(run.name || 'verificação'), status: run.status || null, conclusion: run.conclusion || null, url: run.html_url || null, app: run.app?.slug || null, completedAt: run.completed_at || null})))
      if (runs.length >= (data.total_count || 0) || !data.check_runs.length) return {complete: true, runs}
    }
    return {complete: false, runs}
  }

  async getPullRequestHead(repository, number, options = {}) {
    if (!Number.isInteger(number) || number < 1) throw new GitHubError('invalid_path', 'Número de Pull Request inválido.')
    const {data} = await this.client.rest(repoPath(repository) + '/pulls/' + number, {...options, fresh: true})
    if (!/^[0-9a-f]{40}$/.test(data?.head?.sha || '')) throw new GitHubError('bad_response', 'Resposta inesperada do GitHub.')
    return data.head.sha
  }

  async getIssues(id, options) {
    return (await this.getProjectItems(id, options)).items.filter(i => i.type === 'ISSUE')
  }

  async #list(path, options, map) {
    const r = await this.client.paginate(path, options)
    return {complete: r.complete, items: r.items.map(map)}
  }

  getSubIssues(repository, number, options) { return this.#list(issuePath(repository, number) + '/sub_issues', options, restReference) }
  getDependencies(repository, number, options) { return this.#list(issuePath(repository, number) + '/dependencies/blocked_by', options, restReference) }
  getMilestones(repository, options) { return this.#list(repoPath(repository) + '/milestones?state=all', options, m => ({nodeId: m.node_id, title: m.title, dueOn: m.due_on, state: m.state})) }
  getActivityReferences(repository, options) { return this.#list(repoPath(repository) + '/commits', {...options, maxPages: 1}, c => ({sha: c.sha, url: c.html_url})) }
  async getAssignees(repository, number, options) { return (await this.client.rest(issuePath(repository, number), options)).data.assignees?.map(a => a.login) || [] }

  async getRelatedPullRequests(id, options) {
    return (await this.getIssues(id, options)).flatMap(i => i.pullRequests.map(pr => ({...pr, issueNodeId: i.nodeId})))
  }

  // REST só é usado, em série, quando uma Issue tem mais bloqueadores que uma página.
  async syncProject(id, {signal} = {}) {
    const base = await this.getProjectItems(id, {signal})
    const errors = [...base.errors]
    let complete = base.complete
    for (const issue of base.items.filter(i => i.truncated?.includes('blockedBy'))) {
      try {
        const r = await this.getDependencies(issue.repository, issue.number, {signal, fresh: true})
        issue.blockedBy = r.items
        if (!r.complete) { complete = false; issue.relationsComplete = false }
      } catch (error) {
        // Credencial, limite ou cancelamento encerram a sincronização inteira.
        if (['auth', 'rate_limit', 'cancelled'].includes(error.code)) throw error
        complete = false
        issue.relationsComplete = false
        errors.push('dependências de ' + issue.repository + '#' + issue.number + ': ' + error.code)
      }
    }
    for (const item of base.items) {
      const cut = (item.truncated || []).filter(k => k !== 'blockedBy')
      if (cut.length) {
        complete = false
        errors.push('lista incompleta em ' + (item.repository || 'rascunho') + '#' + (item.number ?? '-') + ': ' + cut.join(', '))
      }
    }
    return {source: 'github', origin: 'github', project: base.project, items: base.items, complete, errors, fetchedAt: new Date().toISOString()}
  }
}

export class MockGitHubProvider extends ReadOnlyProvider {
  async getCheckRuns() { return {complete: true, runs: []} }
  async getPullRequestHead() { throw new GitHubError('not_found', 'A demonstração não tem Pull Requests consultáveis.') }
  async testConnection() { return {ok: true, login: 'demo', scopes: null, demo: true} }
  async getCapabilities() { return {login: 'demo', scopes: null, readProjects: true, writeEnabled: false, excessive: [], demo: true} }
  async listRepositories() { return {complete: true, repositories: demoRepositories} }
  async listProjects() { const {project} = demoSnapshot(); return {owner: 'demo', ownerType: 'organization', complete: true, projects: [project]} }
  async getProject(id) { return (await this.syncProject(id)).project }
  async getProjectFields() { return {complete: true, fields: [{id: 'demo-status', name: 'Status', options: ['Todo', 'In Progress', 'Done', 'Triagem'].map(name => ({id: name, name}))}]} }
  async getProjectItems(id) { const s = await this.syncProject(id); return {complete: true, errors: [], project: s.project, items: s.items} }
  async getIssues(id) { return (await this.getProjectItems(id)).items.filter(i => i.type === 'ISSUE') }
  async getSubIssues(repository, number) { const all = demoSnapshot().items, parent = all.find(i => i.repository === repository && i.number === number); return {complete: true, items: all.filter(i => parent && i.parentNodeId === parent.nodeId).map(i => ({nodeId: i.nodeId, ref: i.repository + '#' + i.number}))} }
  async getDependencies(repository, number) { return {complete: true, items: demoSnapshot().items.find(i => i.repository === repository && i.number === number)?.blockedBy || []} }
  async getMilestones() { return {complete: true, items: demoSnapshot().items.map(i => i.milestone).filter(Boolean)} }
  async getAssignees(repository, number) { return demoSnapshot().items.find(i => i.repository === repository && i.number === number)?.assignees || [] }
  async getRelatedPullRequests() { return demoSnapshot().items.flatMap(i => i.pullRequests || []) }
  async getActivityReferences() { return {complete: true, items: []} }
  async syncProject(id) {
    const snapshot = demoSnapshot()
    if (id !== snapshot.project.nodeId) throw new GitHubError('not_found', 'Referência não encontrada ou fora do escopo autorizado.')
    return snapshot
  }
}
