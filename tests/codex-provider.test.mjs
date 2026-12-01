import {test} from 'node:test'
import assert from 'node:assert/strict'
import {GitHubClient} from '../server/github/client.mjs'
import {RealGitHubProvider} from '../server/github/provider.mjs'
import {richFetch} from './fixtures/github-rich.mjs'
import {response} from './fixtures/github.mjs'
import {seed} from '../dist/model.mjs'
import {applyImport} from '../dist/domain/sync.mjs'

for (const field of ['labels', 'assignees', 'closedByPullRequestsReferences', 'timelineItems', 'fieldValues']) {
  test('COD-AUD-004: truncamento de ' + field + ' não avança último sucesso', async () => {
    const source = richFetch()
    const provider = new RealGitHubProvider(new GitHubClient({fetch: async (url, init) => {
      const body = await (await source(url, init)).json()
      const item = body.data.node.items.nodes[0]
      const connection = field === 'fieldValues' ? item.fieldValues : item.content[field]
      if (connection) connection.pageInfo.hasNextPage = true
      return response(body)
    }}))
    const snapshot = await provider.syncProject('PVT_1')
    assert.equal(snapshot.complete, false)
    const s = seed(), result = applyImport(s, snapshot)
    assert.equal(result.complete, false)
    assert.equal(s.connections.find(c => c.p === result.projectId).lastSuccess, null)
  })
}

test('COD-AUD-004: bloqueadores paginados com sucesso continuam completos', async () => {
  const provider = new RealGitHubProvider(new GitHubClient({fetch: richFetch({manyBlockers: true})}))
  const snapshot = await provider.syncProject('PVT_1')
  assert.equal(snapshot.complete, true)
  assert.equal(snapshot.items.find(i => i.nodeId === 'I_3').blockedBy.length, 2)
})
