// B1 · remediação A-02 (auditoria independente): validade estrutural nas ingestões privilegiadas.
// Autorização e integridade são coisas distintas: a autoridade do servidor dispensa a TABELA DE PERMISSÕES
// (ADR-V05-001), mas nenhum dado entra no repositório sem obedecer ao esquema declarado (enums, campos,
// aninhados, tipos), às referências e ao isolamento entre projetos, e uma entrada inválida é recusada por inteiro.
//
// Entradas privilegiadas inventariadas (ver docs/evidence/remediation-v05-b1/A02-inventario.md):
//   I1 restauração por arquivo   readImport → replaceState        (POST /api/hermes/replace)
//   I2 migração/importação       previewMigration/applyMigration → importProjects (POST /api/hermes/migration/*)
//   I3 gravação interna direta   replaceState e importProjects chamados sem passar pelo leitor de arquivo
//   I4 sincronização/CI          applyChanges com SERVER_AUTHORITY (sem verificador de permissões)
import test from 'node:test'
import {mkdtemp, rm} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {seed} from '../dist/model.mjs'
import {COLLECTIONS, keyOf} from '../dist/domain/changes.mjs'
import {schemaIssues} from '../dist/domain/schema.mjs'
import {readImport, previewMigration, applyMigration} from '../server/persistence/migration.mjs'
import {SERVER_AUTHORITY, openRepository, restoreDatabase, SCHEMA_VERSION} from '../server/persistence/repository.mjs'
import {MIGRATIONS} from '../server/persistence/schema.mjs'
import {temporaryRepository} from './helpers/v04.mjs'
import {startHermes} from './helpers/v04-http.mjs'

const clone = value => structuredClone(value)
const backup = state => JSON.stringify({format: 'atlas-backup', version: 2, state})
// JSON.parse cria "__proto__" como chave própria; um literal de objeto não.
const withProtoKey = record => Object.defineProperty(record, '__proto__', {value: {admin: true}, enumerable: true, configurable: true, writable: true})

// Cada fixture altera UM registro de uma coleção. "campo" ajuda a localizar o achado no relatório.
const MALFORMED = [
  // Valores de enum fora do domínio.
  ['nodes', 'enum execution', r => { r.execution = 'Bogus' }],
  ['nodes', 'enum review', r => { r.review = 'Bogus' }],
  ['nodes', 'enum approval', r => { r.approval = 'Bogus' }],
  ['nodes', 'enum requiresReview', r => { r.requiresReview = 'sim' }],
  ['decisions', 'enum status', r => { r.status = 'Bogus' }],
  ['approvals', 'enum status', r => { r.status = 'Bogus' }],
  ['evidence', 'enum verification', r => { r.verification = 'Bogus' }],
  ['events', 'enum nature', r => { r.nature = 'Bogus' }],
  ['milestones', 'enum approval', r => { r.approval = 'Bogus' }],
  ['agentRuns', 'enum state', r => { r.state = 'Bogus' }],
  // Campos de primeiro nível desconhecidos, inclusive nomes perigosos.
  ...COLLECTIONS.filter(c => !['dependencies', 'integrations', 'projects', 'presets'].includes(c)).map(c => [c, 'campo desconhecido', r => { r.campoNovo = 1 }]),
  ['nodes', 'chave __proto__ própria', withProtoKey],
  ['docs', 'chave __proto__ própria', withProtoKey],
  // Campos aninhados desconhecidos.
  ['nodes', 'aninhado criteria[].oculto', r => { r.criteria = [{id: 'c1', text: 't', oculto: true}] }],
  ['nodes', 'aninhado blocked.zzz', r => { r.blocked = {reason: 'r', source: 's', zzz: 1} }],
  ['nodes', 'aninhado external.zzz', r => { r.external = {connectionId: 'c', zzz: 1} }],
  ['approvals', 'aninhado history[].x', r => { r.history = [{at: 'a', by: 'b', from: 'x', to: 'y', x: 1}] }],
  ['docs', 'aninhado revisions[].x', r => { r.revisions = [{version: '1', x: 1}] }],
  // Tipos errados.
  ['docs', 'tipo título lista', r => { r.title = [1] }],
  ['nodes', 'tipo criteria texto', r => { r.criteria = 'texto' }],
  ['nodes', 'tipo blocked escalar', r => { r.blocked = 'x' }],
  ['nodes', 'tipo labels mapa', r => { r.labels = {a: 1} }],
  ['docs', 'tipo nodes escalar', r => { r.nodes = 'n1' }],
  ['events', 'tipo escalar com objeto', r => { r.title = {a: 1} }]
]

// A semente deixa vazias algumas coleções; nelas a fixture parte de um registro mínimo do primeiro projeto.
function sample(collection) {
  const state = seed()
  if (!state[collection].length) state[collection].push({id: 'fx-' + collection, p: state.projects[0].id})
  return {state, record: state[collection][0]}
}
const fixtureState = (collection, mutate) => { const {state, record} = sample(collection); mutate(record); return state }

// Um registro novo derivado do primeiro da coleção, para a gravação interna incremental (I4).
function fixtureCreate(collection, mutate) {
  const state = seed(), source = clone(sample(collection).record)
  source.id = 'novo-' + collection
  mutate(source)
  const project = collection === 'projects' ? source.id : source.p
  return {project, op: {type: 'create', collection, project, key: keyOf(collection, source), record: source}}
}

const snapshot = repo => JSON.stringify({revision: repo.revision(), epoch: repo.epoch(), projects: repo.projectIds(), state: repo.loadState().state, quarantine: repo.quarantine()})

const refused = fn => assert.throws(fn, error => !!error && (error.status === 422 || error.status === 400 || /recusad|inválid|invalid|declarad|estrutura|enum|tipo/i.test(error.message)))

test('controle: a semente íntegra continua aceita em todas as entradas', async t => {
  const {repo} = await temporaryRepository(t, {seeded: false})
  const state = seed()
  assert.equal(readImport(backup(state)).quarantined, 0)
  const preview = previewMigration(repo, backup(state))
  assert.equal(preview.ok, true)
  repo.replaceState(state, {userId: null, origin: 'restore'})
  assert.ok(repo.projectIds().length > 0)
  for (const c of COLLECTIONS) for (const record of state[c]) assert.deepEqual(schemaIssues(c, record), [], c + ' ' + (record.id || ''))
})

for (const [collection, label, mutate] of MALFORMED) {
  const name = collection + ': ' + label

  test('I1 restauração por arquivo recusa por inteiro — ' + name, async t => {
    const state = fixtureState(collection, mutate)
    refused(() => readImport(backup(state)))
    refused(() => readImport(JSON.stringify(state)))
  })

  test('I2 migração (prévia e aplicação) recusa e não grava — ' + name, async t => {
    const {repo} = await temporaryRepository(t, {seeded: false})
    const before = snapshot(repo)
    const text = backup(fixtureState(collection, mutate))
    const preview = previewMigration(repo, text)
    assert.equal(preview.ok, false, 'a prévia precisa recusar')
    refused(() => applyMigration(repo, text, {hash: preview.hash, replace: [], userId: 'u'}))
    assert.equal(snapshot(repo), before)
  })

  test('I3 gravação interna direta é atômica — ' + name, async t => {
    const {repo} = await temporaryRepository(t)
    const before = snapshot(repo)
    const bad = fixtureState(collection, mutate)
    refused(() => repo.replaceState(bad, {userId: null, origin: 'restore'}))
    assert.equal(snapshot(repo), before, 'replaceState deixou rastro')
    const other = await temporaryRepository(t, {seeded: false})
    const emptyBefore = snapshot(other.repo)
    refused(() => other.repo.importProjects(bad, {userId: null}))
    assert.equal(snapshot(other.repo), emptyBefore, 'importProjects deixou rastro')
  })

  if (!['nodes', 'docs', 'decisions', 'events', 'approvals', 'evidence', 'agentRuns', 'milestones'].includes(collection)) continue
  test('I4 sincronização com autoridade do servidor recusa e mantém a revisão — ' + name, async t => {
    const {repo} = await temporaryRepository(t)
    const before = snapshot(repo)
    const {op} = fixtureCreate(collection, mutate)
    const result = repo.applyChanges({opId: 'ing-' + Math.random(), epoch: repo.epoch(), ops: [op], userId: null, origin: 'github-sync', authority: SERVER_AUTHORITY})
    assert.equal(result.status, 'invalid', JSON.stringify(result))
    assert.equal(snapshot(repo), before)
  })
}

test('I4 atualização com autoridade do servidor também respeita enum e campos declarados', async t => {
  const {repo} = await temporaryRepository(t)
  const [project] = repo.projectIds()
  const node = repo.loadState().state.nodes.find(n => n.p === project)
  const versions = repo.loadState().versions
  const base = versions['nodes|' + project + '|' + node.id] ?? 1
  const before = snapshot(repo)
  for (const fields of [{execution: {before: node.execution, after: 'Bogus'}}, {campoNovo: {before: undefined, after: 1}}]) {
    const result = repo.applyChanges({opId: 'upd-' + Math.random(), epoch: repo.epoch(), ops: [{type: 'update', collection: 'nodes', project, key: node.id, base, fields}], authority: SERVER_AUTHORITY})
    assert.equal(result.status, 'invalid', JSON.stringify(fields))
  }
  assert.equal(snapshot(repo), before)
})

test('isolamento: registro de outro projeto, referência pendente e projeto ausente do arquivo', async t => {
  const {repo} = await temporaryRepository(t)
  const [project] = repo.projectIds()
  const before = snapshot(repo)
  // Gravação incremental: o registro precisa pertencer ao projeto da operação, mesmo com autoridade do servidor.
  const result = repo.applyChanges({opId: 'iso-1', epoch: repo.epoch(), authority: SERVER_AUTHORITY,
    ops: [{type: 'create', collection: 'docs', project, key: 'doc-x', record: {id: 'doc-x', p: 'outro-projeto', title: 'X'}}]})
  assert.equal(result.status, 'invalid')
  // Arquivo: registro cujo projeto não existe e referência a nó inexistente vão para a quarentena, nunca ao estado.
  const state = seed()
  state.docs.push({id: 'doc-orfao', p: 'projeto-que-nao-existe', title: 'Órfão'})
  state.evidence[0].node = 'no-inexistente'
  const read = readImport(backup(state))
  assert.ok(read.quarantined >= 2)
  assert.ok(!read.state.docs.some(d => d.id === 'doc-orfao'))
  assert.ok(!read.state.evidence.some(e => e.id === state.evidence[0].id))
  // Pai de outro projeto: recusa do arquivo.
  const cross = seed()
  const [a, b] = [cross.nodes.find(n => n.p === cross.projects[0].id), cross.nodes.find(n => n.p === cross.projects[1]?.id)]
  if (b) { b.parent = a.id; refused(() => readImport(backup(cross))) }
  assert.equal(snapshot(repo), before)
})

test('HTTP: POST /replace e /migration/apply com arquivo malformado recusam com 4xx e preservam o estado', async t => {
  const hermes = await startHermes(t)
  const before = await hermes.owner('/api/hermes/state')
  assert.equal(before.status, 200)
  const bad = backup(fixtureState('nodes', r => { r.execution = 'Bogus' }))
  const replaced = await hermes.owner('/api/hermes/replace', {body: {content: bad}})
  assert.ok(replaced.status >= 400 && replaced.status < 500, 'replace: ' + replaced.status + ' ' + replaced.text)
  const preview = await hermes.owner('/api/hermes/migration/preview', {body: {content: bad}})
  assert.equal(preview.json?.ok, false)
  const applied = await hermes.owner('/api/hermes/migration/apply', {body: {content: bad, hash: preview.json.hash}})
  assert.ok(applied.status >= 400 && applied.status < 500, 'apply: ' + applied.status + ' ' + applied.text)
  const after = await hermes.owner('/api/hermes/state')
  assert.deepEqual(after.json.state, before.json.state)
})

// I5 · restauração do arquivo de banco (CLI, servidor parado) e I6 · migrações de esquema do banco.
// Estas duas entradas não reinterpretam registros: I5 só aceita um arquivo íntegro e de versão conhecida, e as
// migrações de esquema são só DDL. Os corpos de registro já foram validados na gravação (I1–I4).
test('I5 arquivo de banco corrompido ou de esquema mais novo é recusado e o banco atual fica intacto', async t => {
  const {repo, file, directory} = await temporaryRepository(t)
  const before = snapshot(repo)
  repo.close()
  const garbage = path.join(directory, 'lixo.db')
  const { writeFile } = await import('node:fs/promises')
  await writeFile(garbage, 'não é um banco')
  assert.throws(() => restoreDatabase(garbage, file))
  const future = path.join(directory, 'futuro.db')
  const db = new DatabaseSync(future)
  db.exec('PRAGMA user_version = ' + (SCHEMA_VERSION + 1) + '; CREATE TABLE x (a)')
  db.close()
  assert.throws(() => restoreDatabase(future, file), /versão mais nova|esquema/)
  // Fecha o banco reaberto antes de o helper remover a pasta: os ganchos t.after rodam na ordem de registro e o
  // Windows recusa (EBUSY) remover um arquivo SQLite ainda aberto.
  const reopened = openRepository(file)
  try { assert.equal(snapshot(reopened), before) } finally { reopened.close() }
})

test('I6 migrações de esquema do banco não reescrevem registros', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'hermes-mig-'))
  let repo = null
  // Um único gancho, com a ordem certa: fechar o banco e só então remover a pasta (Windows: EBUSY).
  t.after(async () => { repo?.close(); await rm(directory, {recursive: true, force: true}) })
  const file = path.join(directory, 'antigo.db')
  const old = new DatabaseSync(file)
  old.exec('PRAGMA foreign_keys = ON')
  for (let v = 0; v < 3; v++) { old.exec(MIGRATIONS[v]); old.exec('PRAGMA user_version = ' + (v + 1)) }
  const body = JSON.stringify({id: 'p-antigo', name: 'Projeto antigo', campoLegado: 1})
  old.prepare('INSERT INTO projects (id, version, pos, body, updated_at) VALUES (?, 1, 1, ?, ?)').run('p-antigo', body, 'agora')
  old.close()
  repo = openRepository(file)
  assert.equal(repo.one('PRAGMA user_version').user_version, SCHEMA_VERSION)
  assert.equal(repo.one('SELECT body FROM projects WHERE id = ?', 'p-antigo').body, body)
  // O registro legado existe, mas qualquer nova gravação dele passa pelo esquema declarado.
  const state = repo.loadState().state
  assert.equal(state.projects[0].campoLegado, 1)
  assert.equal(repo.applyChanges({opId: 'leg-1', epoch: repo.epoch(), authority: SERVER_AUTHORITY,
    ops: [{type: 'create', collection: 'projects', project: 'p2', key: 'p2', record: {id: 'p2', name: 'Novo', campoLegado: 1}}]}).status, 'invalid')
})
