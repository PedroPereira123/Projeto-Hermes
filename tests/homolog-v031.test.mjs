// Regressões da homologação v0.3.1. Os dois defeitos foram apontados por testes não commitados
// deixados no worktree do Codex. Marcadores sintéticos; nenhuma credencial real.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {seed} from '../dist/model.mjs'
import {compile} from '../dist/domain/context.mjs'
import {applyImport} from '../dist/domain/sync.mjs'
import {demoSnapshot} from '../dist/data/github-demo.mjs'
import {GitHubClient} from '../server/github/client.mjs'
import {RealGitHubProvider, restrictRepositories} from '../server/github/provider.mjs'
import {richFetch} from './fixtures/github-rich.mjs'

const secret = 'ghp_' + 'A'.repeat(36)

test('HOM-031-001: manifesto e avisos exportados não levam segredo do título de documento', () => {
  const s = seed()
  s.docs[0].title = 'Documento ' + secret
  const result = compile(s, {p: 'atlas', scope: {type: 'project'}, profile: 'full', maxChars: 120000})
  assert.ok(result.manifest.some(d => d.id === s.docs[0].id))
  assert.ok(!JSON.stringify([result.manifest, result.omitted, result.warnings]).includes(secret))
  assert.match(JSON.stringify(result.manifest), /segredo removido/)
  assert.equal(s.docs[0].title, 'Documento ' + secret, 'o estado local não é alterado')
})

test('HOM-031-001: título de Issue omitida por limite também é sanitizado', () => {
  const s = seed(), snapshot = demoSnapshot()
  snapshot.items[0].title = 'Issue ' + secret
  snapshot.items[0].body = 'Descrição extensa. '.repeat(2000)
  const {projectId: p} = applyImport(s, snapshot)
  const result = compile(s, {p, scope: {type: 'project'}, sections: ['issues'], maxChars: 1000})
  assert.ok(result.omitted.some(o => o.title.startsWith('Issue ')))
  assert.ok(!JSON.stringify(result.omitted).includes(secret))
})

test('HOM-031-002: diagnósticos não citam repositório excluído pelo filtro', async () => {
  const provider = new RealGitHubProvider(new GitHubClient({fetch: richFetch({manyBlockers: true, failRest: true}), retries: 0}))
  const snapshot = await provider.syncProject('PVT_1')
  assert.ok(snapshot.errors.some(e => e.includes('acme/web#3')))
  const restricted = restrictRepositories(snapshot, ['acme/api'])
  assert.ok(!JSON.stringify(restricted.errors).includes('acme/web'))
  assert.equal(restricted.complete, false)
  assert.ok(restricted.errors.length, 'a falha precisa continuar visível')
  assert.ok(snapshot.errors.some(e => e.includes('acme/web#3')), 'a origem não é modificada')
})

test('HOM-031-002: sem falha na consulta, o filtro não inventa aviso', async () => {
  const snapshot = await new RealGitHubProvider(new GitHubClient({fetch: richFetch()})).syncProject('PVT_1')
  assert.deepEqual(snapshot.errors, [])
  assert.deepEqual(restrictRepositories(snapshot, ['acme/api']).errors, [])
})
