// Respostas representativas e fictícias das APIs REST e GraphQL.
import {assertResponseShape} from '../helpers/graphql-contract.mjs'
export const response = (body, {status = 200, headers = {}} = {}) => new Response(JSON.stringify(body), {status, headers: {'content-type': 'application/json', ...headers}})

const issue = (n, id, repo, title, extra = {}) => ({__typename: 'Issue', id, databaseId: 1000 + n, number: n, title, url: 'https://github.com/' + repo + '/issues/' + n, state: 'OPEN', stateReason: null, updatedAt: '2026-11-30T10:00:00Z', repository: {id: 'R_' + repo, nameWithOwner: repo}, milestone: null, assignees: {nodes: []}, closedByPullRequestsReferences: {nodes: []}, ...extra})
const item = (id, content, status, type = content?.__typename === 'DraftIssue' ? 'DRAFT_ISSUE' : 'ISSUE') => ({id, type, isArchived: false, updatedAt: '2026-11-30T10:00:00Z', fieldValues: {nodes: status ? [{__typename: 'ProjectV2ItemFieldSingleSelectValue', name: status, field: {name: 'Status'}}] : []}, content})
const page = (nodes, next) => ({pageInfo: {hasNextPage: !!next, endCursor: next || null}, nodes})

const link = (n, id, repo) => ({id, number: n, title: 'Ref', url: 'https://github.com/' + repo + '/issues/' + n, state: 'CLOSED', stateReason: 'COMPLETED', updatedAt: '2026-11-30T10:00:00Z', repository: {id: 'R_' + repo, nameWithOwner: repo}})
const blockers = (nodes, more) => ({totalCount: nodes.length + (more ? 1 : 0), pageInfo: {hasNextPage: !!more}, nodes})
const first = [
  item('PVTI_1', issue(1, 'I_1', 'acme/web', 'Épico', {subIssuesSummary: {total: 1}, milestone: {id: 'M_1', title: 'v1', dueOn: '2026-12-20T00:00:00Z', url: 'https://github.com/acme/web/milestone/1'}, assignees: {nodes: [{login: 'dev-ficticio'}]}}), 'In Progress'),
  item('PVTI_2', issue(2, 'I_2', 'acme/api', 'Subtarefa', {parent: link(1, 'I_1', 'acme/web'), state: 'CLOSED', stateReason: 'COMPLETED', closedByPullRequestsReferences: {nodes: [{id: 'PR_1', url: 'https://github.com/acme/api/pull/9', number: 9, state: 'MERGED', title: 'PR'}]}}), 'Done')]
const second = [item('PVTI_3', issue(3, 'I_3', 'acme/web', 'Dependente', {blockedBy: blockers([link(2, 'I_2', 'acme/api')])}), 'Triagem'), item('PVTI_4', {__typename: 'DraftIssue', id: 'DI_1', title: 'Rascunho'}, null)]
const summary = {id: 'PVT_1', number: 4, title: 'Roadmap Acme', url: 'https://github.com/orgs/acme/projects/4', closed: false, updatedAt: '2026-11-30T10:00:00Z'}

const reply = (...args) => response(...args)

export function fixtureFetch({fail = '', redacted = false} = {}) {
  return async (url, init) => {
    const {pathname} = new URL(url)
    if (fail && pathname.endsWith(fail)) return response({message: 'sem acesso'}, {status: 403})
    if (pathname === '/graphql') {
      const {query, variables} = JSON.parse(init.body)
      // REM-011: a resposta só traz o que a consulta seleciona. O cliente transforma exceções do fetch em
      // "indisponível" e a sincronização tolera falhas parciais; por isso a violação também marca o arquivo como falho.
      const response = (body, options) => {
        try { if (body?.data) assertResponseShape(query, body.data) } catch (error) { console.error('[contrato GraphQL] ' + error.message); process.exitCode = 1; throw error }
        return reply(body, options)
      }
      if (query.includes('items(')) {
        // Com falha simulada, a Issue 3 tem mais bloqueadores que uma página, o que exige REST.
        const paged = fail ? [item('PVTI_3', issue(3, 'I_3', 'acme/web', 'Dependente', {blockedBy: blockers([link(2, 'I_2', 'acme/api')], true)}), 'Triagem'), second[1]] : second
        const last = redacted ? [...paged, item('PVTI_9', null, null, 'REDACTED')] : paged
        return response({data: {node: {...summary, items: variables.cursor ? page(last) : page(first, 'c1')}}})
      }
      if (query.includes('fields(')) return response({data: {node: {fields: page([{id: 'PVTSSF_1', name: 'Status', options: [{id: 'a', name: 'In Progress'}]}])}}})
      if (!query.includes('owner:')) return response({data: {node: summary}})
      return response({data: {owner: {projectsV2: page([summary])}}})
    }
    if (/(sub_issues|blocked_by)$/.test(pathname)) return response([])
    if (pathname === '/user') return response({login: 'usuario-ficticio'}, {headers: {'x-oauth-scopes': 'read:project, repo'}})
    if (pathname === '/user/repos') return response([{node_id: 'R_acme/web', full_name: 'acme/web', private: true}])
    return response({message: 'not found'}, {status: 404})
  }
}
