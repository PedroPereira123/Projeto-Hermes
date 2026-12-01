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
