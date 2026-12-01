// Fase B: migração verificável de estados e backups da série 0.3 (e 0.1), com dados fictícios.
import test from 'node:test'
import assert from 'node:assert/strict'
import {temporaryRepository, node} from './helpers/v04.mjs'
import {previewMigration, applyMigration} from '../server/persistence/migration.mjs'
import {seed} from '../dist/model.mjs'
import {seed as seedV1} from './fixtures/model-v1.mjs'
import {applyImport} from '../dist/domain/sync.mjs'
import {demoSnapshot} from '../dist/data/github-demo.mjs'

const backup = state => JSON.stringify({format: 'atlas-backup', version: 2, state})
const withExternal = () => { const s = seed(); const {projectId} = applyImport(s, demoSnapshot()); return {s, projectId} }
const admin = {userId: null}

test('a prévia não grava nada e descreve o que entraria', async t => {
  const {repo} = await temporaryRepository(t, {seeded: false})
  const {s, projectId} = withExternal()
  const preview = previewMigration(repo, backup(s))
  assert.equal(preview.ok, true)
  assert.equal(preview.source, 'backup')
  const external = preview.projects.find(p => p.id === projectId)
  assert.equal(external.exists, false)
  assert.equal(external.counts.nodes, s.nodes.filter(n => n.p === projectId).length)
  assert.deepEqual(preview.incompatible, [])
  assert.equal(repo.loadState().state.projects.length, 0)
})

test('migra preservando IDs, relações, histórico e referências externas', async t => {
  const {repo} = await temporaryRepository(t, {seeded: false})
  const {s, projectId} = withExternal()
  const text = backup(s), preview = previewMigration(repo, text)
  const report = applyMigration(repo, text, {...admin, hash: preview.hash})
  assert.equal(report.status, 'applied')
  const {state} = repo.loadState()
  assert.deepEqual(state.nodes.map(n => n.id).sort(), s.nodes.map(n => n.id).sort())
  assert.deepEqual(state.events.map(e => e.id), s.events.map(e => e.id))
  const external = s.dependencies.filter(d => d.external)
  assert.ok(external.length)
  assert.equal(state.dependencies.filter(d => d.external).length, external.length)
  const sample = s.nodes.find(n => n.p === projectId && n.external?.connectionId)
  assert.deepEqual(node(state, sample.id).external, sample.external)
})

test('é idempotente: repetir o mesmo conteúdo não duplica', async t => {
  const {repo} = await temporaryRepository(t, {seeded: false})
  const text = backup(seed()), {hash} = previewMigration(repo, text)
  applyMigration(repo, text, {...admin, hash})
  const count = repo.loadState().state.events.length
  assert.equal(applyMigration(repo, text, {...admin, hash}).status, 'already_imported')
  assert.equal(repo.loadState().state.events.length, count)
})

test('exige o hash da prévia', async t => {
  const {repo} = await temporaryRepository(t, {seeded: false})
  assert.throws(() => applyMigration(repo, backup(seed()), {...admin, hash: 'outro'}), /prévia/)
  assert.equal(repo.loadState().state.projects.length, 0)
})

test('projeto existente é mantido por padrão; substituir é explícito e gera backup', async t => {
  const {repo} = await temporaryRepository(t)
  const changed = seed()
  node(changed, 'atlas-6').title = 'Título vindo do navegador'
  const text = backup(changed), preview = previewMigration(repo, text)
  assert.ok(preview.projects.every(p => p.exists))
  const kept = applyMigration(repo, text, {...admin, hash: preview.hash})
  assert.deepEqual(kept.imported, [])
  assert.notEqual(node(repo.loadState().state, 'atlas-6').title, 'Título vindo do navegador')
  const replaced = applyMigration(repo, text, {...admin, hash: preview.hash, replace: ['atlas']})
  assert.deepEqual(replaced.imported, ['atlas'])
  assert.ok(replaced.backup)
  assert.equal(node(repo.loadState().state, 'atlas-6').title, 'Título vindo do navegador')
})

test('registros incompatíveis vão para a quarentena, com o conteúdo original', async t => {
  const {repo} = await temporaryRepository(t, {seeded: false})
  const damaged = seed()
  damaged.evidence.push({id: 'evd-sem-no', p: 'atlas', node: 'sumiu', type: 'Documento', title: 'Órfã', verification: 'declared'})
  damaged.syncRuns.push({id: 'sync-sem-projeto', p: 'fantasma', at: '2026-11-30T00:00:00Z'})
  const text = backup(damaged), preview = previewMigration(repo, text)
  assert.deepEqual(preview.incompatible.map(x => x.key).sort(), ['evd-sem-no', 'sync-sem-projeto'])
  assert.ok(preview.incompatible.every(x => x.reason))
  applyMigration(repo, text, {...admin, hash: preview.hash})
  assert.ok(!repo.loadState().state.evidence.some(e => e.id === 'evd-sem-no'))
  assert.equal(repo.quarantine().find(q => q.key === 'evd-sem-no').record.title, 'Órfã')
})

test('estado corrompido ou desconhecido é recusado sem alterar o banco', async t => {
  const {repo} = await temporaryRepository(t)
  const before = repo.loadState().revision
  for (const text of ['{quebrado', '{"format":"outro"}', backup({version: 2, nodes: 'x'}), backup({...seed(), version: 99})]) {
    const preview = previewMigration(repo, text)
    assert.equal(preview.ok, false, text.slice(0, 30))
    assert.ok(preview.error)
    assert.throws(() => applyMigration(repo, text, {...admin, hash: preview.hash}))
  }
  const cyclic = seed()
  node(cyclic, 'atlas-1').parent = 'atlas-2'
  assert.equal(previewMigration(repo, backup(cyclic)).ok, false)
  assert.equal(repo.loadState().revision, before)
})

test('migra um estado da v0.1 lido direto do navegador', async t => {
  const {repo} = await temporaryRepository(t, {seeded: false})
  const legacy = seedV1(), text = JSON.stringify(legacy)
  const preview = previewMigration(repo, text)
  assert.equal(preview.ok, true)
  assert.equal(preview.source, 'estado')
  applyMigration(repo, text, {...admin, hash: preview.hash})
  const ids = new Set(repo.loadState().state.nodes.map(n => n.id))
  assert.ok(legacy.nodes.every(n => ids.has(n.id)))
})
