import {test} from 'node:test'
import assert from 'node:assert/strict'
import {seed} from '../dist/model.mjs'
import {compile} from '../dist/domain/context.mjs'
import {applyImport} from '../dist/domain/sync.mjs'
import {demoSnapshot} from '../dist/data/github-demo.mjs'
import {createStore, KEY, CORRUPT_KEY} from '../dist/domain/store.mjs'
import {GitHubClient} from '../server/github/client.mjs'
import {RealGitHubProvider, restrictRepositories} from '../server/github/provider.mjs'
import {richFetch} from './fixtures/github-rich.mjs'

// Marcador sintético, nunca uma credencial real.
const secret = 'ghp_' + 'A'.repeat(36)
const exportedMetadata = result => JSON.stringify({documents: result.manifest, omitted: result.omitted, warnings: result.warnings})

test('COD-AUD-001: manifesto exportável remove segredo do título de documento', () => {
  const s = seed()
  s.docs[0].title = 'Documento ' + secret
  const result = compile(s, {p: 'atlas', scope: {type: 'project'}, profile: 'full', maxChars: 120000})
  assert.ok(result.manifest.some(d => d.id === s.docs[0].id))
  assert.equal(exportedMetadata(result).includes(secret), false)
  assert.match(exportedMetadata(result), /segredo removido/)
  assert.equal(s.docs[0].title, 'Documento ' + secret)
})

test('COD-AUD-001: título de Issue omitida é sanitizado no manifesto e ZIP', () => {
  const s = seed(), snapshot = demoSnapshot()
  snapshot.items[0].title = 'Issue ' + secret
  snapshot.items[0].body = 'Descrição extensa. '.repeat(2000)
  const {projectId: p} = applyImport(s, snapshot)
  const result = compile(s, {p, scope: {type: 'project'}, sections: ['issues'], maxChars: 1000})
  assert.ok(result.omitted.some(o => o.title.startsWith('Issue ')))
  assert.equal(exportedMetadata(result).includes(secret), false)
  assert.match(exportedMetadata(result), /segredo removido/)
})

test('COD-AUD-002: diagnóstico não revela repositório filtrado', async () => {
  const provider = new RealGitHubProvider(new GitHubClient({fetch: richFetch({manyBlockers: true, failRest: true}), retries: 0}))
  const snapshot = await provider.syncProject('PVT_1')
  assert.ok(snapshot.errors.some(e => e.includes('acme/web#3')))
  const restricted = restrictRepositories(snapshot, ['acme/api'])
  assert.equal(JSON.stringify(restricted.errors).includes('acme/web'), false)
  assert.equal(restricted.complete, false)
  assert.ok(restricted.errors.length, 'a falha precisa continuar visível')
  assert.ok(snapshot.errors.some(e => e.includes('acme/web#3')), 'não modificar a origem')
})

test('COD-AUD-003: falha de quota no backup não impede recuperação nem altera o original', () => {
  const original = '{invalid', values = new Map([[KEY, original]]), writes = []
  const store = createStore({getItem: k => values.get(k) ?? null, setItem(k) { writes.push(k); throw new Error('QuotaExceededError') }}, seed)
  const result = store.load()
  assert.equal(result.status, 'recovered')
  assert.ok(result.state.nodes.length)
  assert.match(result.error, /backup.*não.*salv/i)
  assert.equal(result.backupSaved, false)
  assert.equal(values.get(KEY), original)
  assert.deepEqual(writes, [CORRUPT_KEY])
})
