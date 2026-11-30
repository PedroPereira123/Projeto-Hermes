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
const reference = i => {
  const repository = String(i.repository_url || '').split('/repos/')[1] || '?'
  return {nodeId: i.node_id, ref: repository + '#' + i.number}
}

const SUMMARY = 'id number title url closed updatedAt'
const Q_PROJECTS = root => `query($login: String!, $cursor: String) { owner: ${root}(login: $login) { projectsV2(first: 50, after: $cursor) { pageInfo { hasNextPage endCursor } nodes { ${SUMMARY} } } } }`
const Q_PROJECT = `query($id: ID!) { node(id: $id) { ... on ProjectV2 { ${SUMMARY} } } }`
const Q_FIELDS = `query($id: ID!, $cursor: String) { node(id: $id) { ... on ProjectV2 { fields(first: 100, after: $cursor) { pageInfo { hasNextPage endCursor } nodes { ... on ProjectV2FieldCommon { id name } ... on ProjectV2SingleSelectField { options { id name } } } } } } }`
const NAMED = 'field { ... on ProjectV2FieldCommon { name } }'
const Q_ITEMS = `query($id: ID!, $cursor: String) { node(id: $id) { ... on ProjectV2 { ${SUMMARY} items(first: 50, after: $cursor) { pageInfo { hasNextPage endCursor } nodes {
  id type isArchived updatedAt
  fieldValues(first: 30) { nodes { __typename ... on ProjectV2ItemFieldTextValue { text ${NAMED} } ... on ProjectV2ItemFieldDateValue { date ${NAMED} } ... on ProjectV2ItemFieldSingleSelectValue { name ${NAMED} } } }
  content { __typename
    ... on DraftIssue { id title }
    ... on PullRequest { id number title url repository { id nameWithOwner } }
    ... on Issue { id databaseId number title url state stateReason updatedAt repository { id nameWithOwner } milestone { id title dueOn url } assignees(first: 20) { nodes { login } } closedByPullRequestsReferences(first: 10, includeClosedPrs: true) { nodes { id number title url state } } } }
} } } } }`

const summary = n => ({nodeId: n.id, number: n.number, title: n.title, url: n.url, closed: n.closed, updatedAt: n.updatedAt})

function normalizeItem(item) {
  const c = item.content
  if (!c || item.type === 'REDACTED') return {itemId: item.id, type: 'REDACTED'}
  const fields = {}
  for (const v of item.fieldValues?.nodes || []) if (v?.field?.name) fields[v.field.name] = v.name ?? v.text ?? v.date
  return {itemId: item.id, type: item.type, archived: !!item.isArchived, updatedAt: c.updatedAt || item.updatedAt, fields, nodeId: c.id, databaseId: c.databaseId ?? null, number: c.number ?? null, title: c.title, url: c.url || null, state: c.state || null, stateReason: c.stateReason || null,
    repository: c.repository?.nameWithOwner || null, repositoryId: c.repository?.id || null, milestone: c.milestone || null, assignees: (c.assignees?.nodes || []).map(a => a.login), pullRequests: c.closedByPullRequestsReferences?.nodes || [], parentNodeId: null, blockedBy: []}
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
    return {complete: r.complete, errors: r.errors, project: summary(r.root.node), items: r.nodes.map(normalizeItem)}
  }

  async getIssues(id, options) {
    return (await this.getProjectItems(id, options)).items.filter(i => i.type === 'ISSUE')
  }

  async #list(path, options, map) {
    const r = await this.client.paginate(path, options)
    return {complete: r.complete, items: r.items.map(map)}
  }

  getSubIssues(repository, number, options) { return this.#list(issuePath(repository, number) + '/sub_issues', options, reference) }
  getDependencies(repository, number, options) { return this.#list(issuePath(repository, number) + '/dependencies/blocked_by', options, reference) }
  getMilestones(repository, options) { return this.#list(repoPath(repository) + '/milestones?state=all', options, m => ({nodeId: m.node_id, title: m.title, dueOn: m.due_on, state: m.state})) }
  getActivityReferences(repository, options) { return this.#list(repoPath(repository) + '/commits', {...options, maxPages: 1}, c => ({sha: c.sha, url: c.html_url})) }
  async getAssignees(repository, number, options) { return (await this.client.rest(issuePath(repository, number), options)).data.assignees?.map(a => a.login) || [] }

  async getRelatedPullRequests(id, options) {
    return (await this.getIssues(id, options)).flatMap(i => i.pullRequests.map(pr => ({...pr, issueNodeId: i.nodeId})))
  }

  // Só é completa se todas as páginas e todas as relações forem consultadas.
  async syncProject(id, {signal} = {}) {
    const base = await this.getProjectItems(id, {signal})
    const errors = [...base.errors]
    let complete = base.complete
    const issues = base.items.filter(i => i.type === 'ISSUE' && i.repository)
    const byNode = new Map(issues.map(i => [i.nodeId, i]))
    for (const issue of issues) {
      for (const [label, read, use] of [
        ['sub-issues', () => this.getSubIssues(issue.repository, issue.number, {signal, fresh: true}), list => { for (const child of list) if (byNode.has(child.nodeId)) byNode.get(child.nodeId).parentNodeId = issue.nodeId }],
        ['dependências', () => this.getDependencies(issue.repository, issue.number, {signal, fresh: true}), list => { issue.blockedBy = list }]]) {
        try {
          const r = await read()
          use(r.items)
          if (!r.complete) complete = false
        } catch (error) {
          // Credencial, limite ou cancelamento encerram a sincronização inteira.
          if (['auth', 'rate_limit', 'cancelled'].includes(error.code)) throw error
          complete = false
          errors.push(label + ' de ' + issue.repository + '#' + issue.number + ': ' + error.code)
        }
      }
    }
    return {source: 'github', origin: 'github', project: base.project, items: base.items, complete, errors, fetchedAt: new Date().toISOString()}
  }
}

export class MockGitHubProvider extends ReadOnlyProvider {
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
