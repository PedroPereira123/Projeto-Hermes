// B2 · T1 (fundação): migração 1 congelada, migrações 5 e 6, bancos reais de versões anteriores, rollback e
// o contrato C0 (nenhuma decisão de autorização do B1 muda). Contratos: vault/04 - Development/V05_B2_CONTRACTS.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp, rm, copyFile, readdir} from 'node:fs/promises'
import {readFileSync} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
import {openRepository, restoreDatabase} from '../server/persistence/repository.mjs'
import {MIGRATIONS, SCHEMA_VERSION, COLLECTIONS_V1, RECORD_COLLECTIONS, table} from '../server/persistence/schema.mjs'
import {inspectDatabase} from '../server/persistence/inspect.mjs'
import {COLLECTIONS} from '../dist/domain/changes.mjs'
import {SCHEMA, STATE_VALUES} from '../dist/domain/schema.mjs'
import {migrate, VERSION} from '../dist/domain/store.mjs'
import {seed} from '../dist/model.mjs'

const fixture = name => new URL('./fixtures/' + name, import.meta.url)
const FIXTURES = ['db-v0.4.0.db', 'db-b1-5bfad90.db']

async function scratch(t) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'hermes-b2-t1-'))
  t.after(() => rm(directory, {recursive: true, force: true}))
  return directory
}
// Esquema comparável: tabelas, colunas (nome, tipo, nulidade, padrão, chave), índices e chaves estrangeiras.
function shape(file) {
  const db = new DatabaseSync(file, {readOnly: true})
  try {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(r => r.name)
    return {
      version: db.prepare('PRAGMA user_version').get().user_version,
      tables: Object.fromEntries(tables.map(name => [name, {
        columns: db.prepare(`PRAGMA table_info("${name}")`).all().map(c => [c.name, c.type, c.notnull, c.dflt_value, c.pk]).sort((a, b) => a[0].localeCompare(b[0])),
        foreign: db.prepare(`PRAGMA foreign_key_list("${name}")`).all().map(f => [f.table, f.from, f.to, f.on_delete]).sort((a, b) => a.join().localeCompare(b.join()))
      }])),
      indexes: db.prepare("SELECT name, tbl_name FROM sqlite_master WHERE type = 'index' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(r => r.name + '@' + r.tbl_name)
    }
  } finally { db.close() }
}
const counts = file => {
  const db = new DatabaseSync(file, {readOnly: true})
  try {
    return Object.fromEntries(['projects', ...COLLECTIONS_V1.map(table), 'users', 'memberships'].map(name => [name, db.prepare(`SELECT count(*) AS n FROM "${name}"`).get().n]))
  } finally { db.close() }
}
const bodies = (file, name) => {
  const db = new DatabaseSync(file, {readOnly: true})
  try { return db.prepare(`SELECT key, version, body FROM "${name}" ORDER BY project_id, key`).all() } finally { db.close() }
}

test('C0: nenhuma decisão de autorização do B1 muda; o B2 só acrescenta casos', () => {
  const before = JSON.parse(readFileSync(fixture('v05-authorization-golden-b1.json'), 'utf8'))
  const after = JSON.parse(readFileSync(fixture('v05-authorization-golden.json'), 'utf8'))
  assert.deepEqual(after.roles, before.roles)
  const now = new Map(after.cases.map(c => [c.id, c]))
  assert.equal(before.cases.length, 1336)
  for (const c of before.cases) assert.deepEqual(now.get(c.id), c, c.id)
  assert.ok(after.cases.length > before.cases.length)
})

test('T1: a migração 1 é gerada da lista congelada, não de COLLECTIONS', () => {
  assert.deepEqual([...COLLECTIONS_V1], ['nodes', 'docs', 'decisions', 'events', 'approvals', 'dependencies', 'evidence', 'integrations', 'milestones', 'agentRuns', 'snapshots', 'links', 'syncRuns', 'connections', 'presets'])
  assert.ok(Object.isFrozen(COLLECTIONS_V1))
  for (const name of COLLECTIONS_V1) assert.match(MIGRATIONS[0], new RegExp('CREATE TABLE ' + table(name) + ' '), name)
  for (const name of RECORD_COLLECTIONS.filter(c => !COLLECTIONS_V1.includes(c))) assert.doesNotMatch(MIGRATIONS[0], new RegExp('CREATE TABLE ' + table(name) + ' '), name)
  // O texto publicado das migrações 1 a 4 é o da main de 5bfad90 (hash do texto, para detectar qualquer edição).
  const digests = MIGRATIONS.slice(0, 4).map(sql => createHash('sha256').update(sql).digest('hex').slice(0, 16))
  assert.deepEqual(digests, PUBLISHED_DIGESTS)
})
// Digests das migrações 1–4 calculados em 5bfad90 (antes do B2).
const PUBLISHED_DIGESTS = JSON.parse(readFileSync(fixture('migrations-1-4.digests.json'), 'utf8'))

test('T1: coleções novas declaradas no domínio, no esquema e no banco (migração 6)', () => {
  assert.equal(SCHEMA_VERSION, 6)
  for (const name of ['supervision', 'learningLog']) {
    assert.ok(COLLECTIONS.includes(name), name)
    assert.ok(SCHEMA[name], name)
    assert.ok(RECORD_COLLECTIONS.includes(name), name)
    assert.match(MIGRATIONS[5], new RegExp('CREATE TABLE ' + table(name) + ' '), name)
  }
  assert.deepEqual(STATE_VALUES.runState, ['started', 'awaiting_approval', 'awaiting_supervision', 'paused', 'interrupted', 'finished'])
})

test('T1: banco novo e banco migrado a partir de versões reais têm o mesmo esquema', async t => {
  const dir = await scratch(t)
  const fresh = path.join(dir, 'novo', 'hermes.db')
  openRepository(fresh).close()
  const expected = shape(fresh)
  assert.equal(expected.version, SCHEMA_VERSION)
  for (const name of FIXTURES) {
    const file = path.join(dir, name, 'hermes.db')
    await copyFileInto(fixture(name), file)
    assert.equal(shape(file).version, 4, name)
    openRepository(file).close()
    assert.deepEqual(shape(file), expected, name)
  }
})

async function copyFileInto(from, to) {
  const {mkdir} = await import('node:fs/promises')
  await mkdir(path.dirname(to), {recursive: true})
  await copyFile(from, to)
}

test('T1: migrar um banco real preserva cada registro, conta, associação e estado de sessão', async t => {
  const dir = await scratch(t)
  for (const name of FIXTURES) {
    const file = path.join(dir, name, 'hermes.db')
    await copyFileInto(fixture(name), file)
    const before = counts(file)
    const runs = bodies(file, table('agentRuns'))
    const nodes = bodies(file, table('nodes'))
    const repo = openRepository(file)
    const state = repo.loadState().state
    repo.close()
    assert.deepEqual(counts(file), before, name)
    assert.deepEqual(bodies(file, table('agentRuns')), runs, name + ': sessões regravadas')
    assert.deepEqual(bodies(file, table('nodes')), nodes, name + ': nós regravados')
    // Estados legados continuam válidos e sem tradução (contrato C1); nenhum histórico é inventado.
    assert.ok(runs.length > 0)
    for (const run of state.agentRuns) assert.ok(['started', 'interrupted', 'finished'].includes(run.state), run.id)
    assert.deepEqual(state.supervision, [])
    assert.deepEqual(state.learningLog, [])
    const db = new DatabaseSync(file, {readOnly: true})
    try {
      const agent = db.prepare("SELECT role, profile, supervisor_id FROM memberships WHERE user_id = 'usr-fixture-agent'").get()
      assert.deepEqual({...agent}, {role: 'agent', profile: null, supervisor_id: null}, name)
      assert.equal(db.prepare('SELECT count(*) AS n FROM agent_credentials').get().n, 0)
    } finally { db.close() }
  }
})

test('T1: a migração guarda cópia anterior; restaurá-la devolve o banco v4 intacto (rollback)', async t => {
  const dir = await scratch(t)
  const file = path.join(dir, 'dados', 'hermes.db')
  await copyFileInto(fixture('db-v0.4.0.db'), file)
  const original = shape(file), before = counts(file)
  openRepository(file).close()
  assert.equal(shape(file).version, SCHEMA_VERSION)
  const backups = (await readdir(path.join(dir, 'dados', 'backups'))).filter(name => name.includes('antes-da-migracao-4'))
  assert.equal(backups.length, 1, 'cópia anterior à migração')
  const copy = path.join(dir, 'dados', 'backups', backups[0])
  assert.deepEqual(shape(copy), original)
  // Restauração pelo caminho validado do B1, para um destino novo: o banco volta à versão 4, com os mesmos dados.
  const target = path.join(dir, 'rollback', 'hermes.db')
  restoreDatabase(copy, target)
  assert.deepEqual(shape(target), original)
  assert.deepEqual(counts(target), before)
})

test('T1: a verificação somente leitura de um banco v4 informa migrações pendentes, sem migrar', async t => {
  const dir = await scratch(t)
  const file = path.join(dir, 'v4', 'hermes.db')
  await copyFileInto(fixture('db-v0.4.0.db'), file)
  const report = inspectDatabase(file)
  assert.equal(report.fatal, null, JSON.stringify(report.fatal))
  assert.equal(report.version, 4)
  assert.ok(report.notes.some(note => /migrações pendentes/.test(note)), report.notes.join('\n'))
  assert.equal(shape(file).version, 4)
})

test('T1: estado do navegador v2 → v3 só acrescenta as coleções novas, sem completar pela semente', () => {
  const v2 = structuredClone(seed())
  v2.version = 2
  delete v2.supervision
  delete v2.learningLog
  v2.docs = v2.docs.slice(1)                         // o usuário removeu um documento da semente
  const v3 = migrate(v2, seed)
  assert.equal(VERSION, 3)
  assert.equal(v3.version, 3)
  assert.deepEqual(v3.supervision, [])
  assert.deepEqual(v3.learningLog, [])
  assert.deepEqual(v3.docs, v2.docs)
  const {supervision, learningLog, version, ...rest} = v3
  const {version: _, ...old} = v2
  assert.deepEqual(rest, old)
})
