// As fixtures não interpretam GraphQL: este teste confere a estrutura de cada consulta enviada.
import test from 'node:test'
import assert from 'node:assert/strict'
import {GitHubClient} from '../server/github/client.mjs'
import {RealGitHubProvider} from '../server/github/provider.mjs'
import {response} from './fixtures/github.mjs'
import {assertResponseShape} from './helpers/graphql-contract.mjs'

function balance(query) {
  const stack = [], pairs = {'}': '{', ')': '(', ']': '['}
  for (const char of query.replace(/"(?:[^"\\]|\\.)*"/g, '""')) {
    if ('{(['.includes(char)) stack.push(char)
    else if (pairs[char] && stack.pop() !== pairs[char]) return 'fechamento sem abertura: ' + char
  }
  return stack.length ? 'sem fechar: ' + stack.join('') : 'ok'
}

test('toda consulta enviada ao GitHub é equilibrada e declara as variáveis que usa', async () => {
  const sent = [], violations = []
  const open = {pageInfo: {hasNextPage: true, endCursor: 'x'}, totalCount: 2, nodes: []}
  const issue = {id: 'I', number: 1, title: 't', url: 'https://github.com/a/b/issues/1', state: 'OPEN', repository: {id: 'R', nameWithOwner: 'a/b'}, labels: open, assignees: open, closedByPullRequestsReferences: open, timelineItems: open}
  const done = {pageInfo: {hasNextPage: false}, nodes: []}
  const provider = new RealGitHubProvider(new GitHubClient({token: 'token-ficticio', sleep: async () => {}, fetch: async (url, init) => {
    if (!init?.body) return response({login: 'x'})
    const {query} = JSON.parse(init.body)
    sent.push(query)
    // REM-011: além da estrutura, a resposta simulada só pode conter campos que a consulta seleciona.
    const answer = body => { if (body?.data) try { assertResponseShape(query, body.data) } catch (error) { violations.push(error.message); throw error }; return response(body) }
    const more = /\b(labels|assignees|closedByPullRequestsReferences|timelineItems|fieldValues)\(first: 100/.exec(query)?.[1]
    if (more) return answer({data: {node: {[more]: done}}})
    if (query.includes('items(')) return answer({data: {node: {id: 'P', items: {...done, nodes: [{id: 'IT', type: 'ISSUE', fieldValues: open, content: issue}]}}}})
    if (query.includes('fields(')) return answer({data: {node: {fields: done}}})
    if (query.includes('owner:')) return answer({data: {owner: {projectsV2: done}}})
    return answer({data: {node: {id: 'P'}}})
  }}))
  await provider.syncProject('PVT_1')
  await provider.getProject('PVT_1')
  await provider.getProjectFields('PVT_1')
  for (const ownerType of ['user', 'organization']) await provider.listProjects({owner: 'acme', ownerType})
  assert.deepEqual(violations, [])
  assert.ok(sent.length >= 10, 'consultas observadas: ' + sent.length)
  for (const query of sent) {
    assert.equal(balance(query), 'ok', query.slice(0, 120))
    const [head, ...rest] = query.split('{')
    for (const name of new Set(rest.join('{').match(/\$\w+/g) || [])) assert.ok(head.includes(name + ':'), name + ' não declarada em ' + query.slice(0, 80))
    assert.ok(!/\bmutation\b|undefined|\[object/.test(query))
  }
})

// REM-012: forma observada na API real em 2026-12-01 (homologação somente leitura; valores fictícios).
// Diferenças em relação às fixtures: toda lista traz totalCount e pageInfo; lista vazia vem com endCursor null;
// items e fieldValues trazem endCursor mesmo sem próxima página; fieldValues inclui nós só com __typename
// (tipos de campo sem fragmento na consulta, como repositório ou rótulos).
test('REM-012: resposta com a forma real do GitHub é normalizada sem continuações nem truncamento falso', async () => {
  const empty = {totalCount: 0, pageInfo: {hasNextPage: false, endCursor: null}, nodes: []}
  const fieldValues = {totalCount: 3, pageInfo: {hasNextPage: false, endCursor: 'Mw'}, nodes: [
    {__typename: 'ProjectV2ItemFieldRepositoryValue'},
    {__typename: 'ProjectV2ItemFieldTextValue', text: 'Título', field: {id: 'F1', name: 'Title'}},
    {__typename: 'ProjectV2ItemFieldSingleSelectValue', name: 'Todo', optionId: 'o1', field: {id: 'F2', name: 'Status'}}]}
  const issue = {id: 'PVTI_1', type: 'ISSUE', isArchived: false, updatedAt: '2026-12-01T00:00:00Z', fieldValues, content: {__typename: 'Issue', id: 'I_1', databaseId: 1, number: 1, title: 't', body: '', url: 'https://github.com/dono/repo/issues/1',
    state: 'OPEN', stateReason: null, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z', repository: {id: 'R_1', nameWithOwner: 'dono/repo'}, labels: empty, assignees: empty,
    milestone: {id: 'M_1', title: 'm', description: '', state: 'OPEN', closedAt: null, dueOn: null, url: 'https://github.com/dono/repo/milestone/1', progressPercentage: 0},
    parent: null, subIssuesSummary: {total: 0}, blockedBy: empty, closedByPullRequestsReferences: empty, timelineItems: empty}}
  const draft = {id: 'PVTI_2', type: 'DRAFT_ISSUE', isArchived: false, updatedAt: '2026-12-01T00:00:00Z', fieldValues, content: {__typename: 'DraftIssue', id: 'DI_1', title: 'r', body: '', createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z', assignees: empty}}
  const sent = [], violations = []
  const provider = new RealGitHubProvider(new GitHubClient({token: 'token-ficticio', sleep: async () => {}, fetch: async (url, init) => {
    const {query} = JSON.parse(init.body)
    sent.push(query)
    const data = {node: {id: 'PVT_R', number: 1, title: 'p', url: 'https://github.com/users/dono/projects/1', closed: false, updatedAt: '2026-12-01T00:00:00Z', items: {pageInfo: {hasNextPage: false, endCursor: 'Mg'}, nodes: [issue, draft]}}}
    try { assertResponseShape(query, data) } catch (error) { violations.push(error.message) }
    return response({data})
  }}))
  const snapshot = await provider.syncProject('PVT_R')
  assert.deepEqual(violations, [])
  assert.equal(sent.length, 1, 'nenhuma continuação quando nada está truncado')
  assert.equal(snapshot.complete, true)
  assert.deepEqual(snapshot.items.map(i => [i.type, i.truncated, i.relationsComplete]), [['ISSUE', [], true], ['DRAFT_ISSUE', [], true]])
  assert.deepEqual(snapshot.items[0].fields.map(f => f.name).sort(), ['Status', 'Title'])
})
