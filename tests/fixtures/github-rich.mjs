// Respostas fictícias no formato da consulta consolidada (campos confirmados por introspecção do esquema).
import {response} from './github.mjs'

export const ref = (number, id, repo, extra = {}) => ({nodeId: id, id, number, title: 'Ref ' + number, url: 'https://github.com/' + repo + '/issues/' + number, state: 'OPEN', stateReason: null, updatedAt: '2026-11-29T10:00:00Z', repository: {id: 'R_' + repo, nameWithOwner: repo}, ref: repo + '#' + number, ...extra})
const connection = (nodes, extra = {}) => ({totalCount: nodes.length, pageInfo: {hasNextPage: false, endCursor: null}, nodes, ...extra})
const value = (typename, fieldId, name, data) => ({__typename: 'ProjectV2ItemField' + typename + 'Value', field: {id: fieldId, name}, ...data})

function issue(number, id, repo, title, extra = {}) {
  return {__typename: 'Issue', id, databaseId: 1000 + number, number, title, body: '', createdAt: '2026-11-01T10:00:00Z', updatedAt: '2026-11-30T10:00:00Z', url: 'https://github.com/' + repo + '/issues/' + number, state: 'OPEN', stateReason: null, repository: {id: 'R_' + repo, nameWithOwner: repo},
    labels: connection([]), assignees: connection([]), milestone: null, parent: null, subIssuesSummary: {total: 0}, blockedBy: connection([]), closedByPullRequestsReferences: connection([]), timelineItems: connection([]), ...extra}
}
const item = (id, content, values = [], type = content.__typename === 'DraftIssue' ? 'DRAFT_ISSUE' : content.__typename === 'PullRequest' ? 'PULL_REQUEST' : 'ISSUE') => ({id, type, isArchived: false, updatedAt: '2026-11-30T10:00:00Z', fieldValues: connection(values), content})
const status = (name, optionId) => value('SingleSelect', 'F_status', 'Status', {name, optionId})

export function richFetch({calls, hiddenBlocker, manyBlockers, failRest, pullItem} = {}) {
  const sub = ref(2, 'I_2', 'acme/api', {title: 'Subtarefa', state: 'CLOSED', stateReason: 'COMPLETED'})
  const blockers = manyBlockers ? connection([sub], {totalCount: 2, pageInfo: {hasNextPage: true, endCursor: 'b1'}}) : hiddenBlocker ? connection([sub, null]) : connection([sub])
  const first = [
    item('PVTI_1', issue(1, 'I_1', 'acme/web', 'Épico', {body: '## Objetivo\n\nEntregar o painel.\n\n<script>alert(1)</script>', labels: connection([{name: 'prioridade', color: 'ff0000'}]), assignees: connection([{login: 'dev-ficticio'}]), subIssuesSummary: {total: 1},
      milestone: {id: 'M_1', title: 'v1', description: 'Primeiro marco', state: 'OPEN', closedAt: null, dueOn: '2026-12-20T00:00:00Z', url: 'https://github.com/acme/web/milestone/1', progressPercentage: 0}}),
      [status('In Progress', 'opt-a'), value('Number', 'F_pts', 'Pontos', {number: 40}), value('Iteration', 'F_it', 'Sprint', {title: 'Sprint 3', iterationId: 'it3', startDate: '2026-11-25', duration: 14}), value('Text', 'F_note', 'Nota', {text: 'livre'}), value('Date', 'F_date', 'Entrega', {date: '2026-12-24'}), value('SingleSelect', 'F_urg', 'Urgência', {name: 'Alta', optionId: 'u1'})]),
    item('PVTI_2', issue(2, 'I_2', 'acme/api', 'Subtarefa', {state: 'CLOSED', stateReason: 'COMPLETED', parent: ref(1, 'I_1', 'acme/web', {title: 'Épico'}),
      closedByPullRequestsReferences: connection([{id: 'PR_1', number: 9, title: 'PR', url: 'https://github.com/acme/api/pull/9', state: 'MERGED', isDraft: false, mergedAt: '2026-11-28T00:00:00Z'}]),
      timelineItems: connection([{__typename: 'ReferencedEvent', createdAt: '2026-11-27T00:00:00Z', commit: {oid: 'a'.repeat(40), url: 'https://github.com/acme/api/commit/' + 'a'.repeat(40), messageHeadline: 'cita #2'}}, {__typename: 'ClosedEvent', createdAt: '2026-11-28T00:00:00Z', closer: {__typename: 'Commit', oid: 'b'.repeat(40), url: 'https://github.com/acme/api/commit/' + 'b'.repeat(40), messageHeadline: 'fecha #2'}}])}), [status('Done', 'opt-d')])]
  const second = [item('PVTI_3', issue(3, 'I_3', 'acme/web', 'Dependente', {blockedBy: blockers}), [status('Triagem', 'opt-t')]),
    item('PVTI_4', {__typename: 'DraftIssue', id: 'DI_1', title: 'Rascunho', body: 'Ideia ainda crua', createdAt: '2026-11-02T10:00:00Z', updatedAt: '2026-11-30T10:00:00Z', assignees: connection([])}),
    ...(pullItem ? [item('PVTI_5', {__typename: 'PullRequest', id: 'PR_9', number: 20, title: 'PR solto', body: 'corpo', url: 'https://github.com/acme/web/pull/20', state: 'OPEN', isDraft: false, createdAt: '2026-11-03T10:00:00Z', updatedAt: '2026-11-30T10:00:00Z', repository: {id: 'R_acme/web', nameWithOwner: 'acme/web'}})] : [])]

  return async (url, init) => {
    const {pathname} = new URL(url)
    calls?.push(pathname)
    if (pathname === '/graphql') {
      const {variables} = JSON.parse(init.body)
      const items = variables.cursor ? connection(second) : connection(first, {pageInfo: {hasNextPage: true, endCursor: 'c1'}})
      return response({data: {node: {id: 'PVT_1', number: 4, title: 'Roadmap Acme', url: 'https://github.com/orgs/acme/projects/4', closed: false, updatedAt: '2026-11-30T10:00:00Z', items}}})
    }
    if (failRest) return response({message: 'x'}, {status: 403})
    if (pathname === '/repos/acme/web/issues/3/dependencies/blocked_by') return response([2, 7].map(n => ({node_id: n === 2 ? 'I_2' : 'I_7', number: n, title: 'B' + n, state: 'open', state_reason: null, updated_at: '2026-11-29T00:00:00Z', html_url: 'https://github.com/acme/api/issues/' + n, repository_url: 'https://api.github.com/repos/acme/api'})))
    return response({message: 'not found'}, {status: 404})
  }
}
