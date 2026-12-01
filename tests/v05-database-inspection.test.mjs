// Verificação não destrutiva de bancos (antigos, restaurados por restoreDatabase, ou em uso): só leitura, nunca corrige.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync, readdirSync} from 'node:fs'
import {writeFile} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {inspectDatabase} from '../server/persistence/inspect.mjs'
import {SCHEMA_VERSION} from '../server/persistence/schema.mjs'
import {temporaryRepository} from './helpers/v04.mjs'

const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex')
const folder = directory => readdirSync(directory).sort()

// Cópia consistente (VACUUM INTO) já fechada, para adulterar por SQL direto como faria um banco antigo.
async function tamperable(t, change) {
  const {repo, directory} = await temporaryRepository(t)
  const file = repo.backup('verificacao')
  repo.close()
  const db = new DatabaseSync(file)
  try { change(db) } finally { db.close() }
  return {file, directory}
}

test('banco íntegro: sem achados, e nada é escrito', async t => {
  const {repo, directory} = await temporaryRepository(t)
  const file = repo.backup('integro')
  repo.close()
  const [before, listing] = [sha(file), folder(path.dirname(file))]
  const report = inspectDatabase(file)
  assert.equal(report.ok, true, JSON.stringify(report.issues))
  assert.equal(report.version, SCHEMA_VERSION)
  assert.ok(report.counts.nodes > 0)
  assert.deepEqual(report.issues, [])
  assert.equal(sha(file), before)
  assert.deepEqual(folder(path.dirname(file)), listing, 'nenhum arquivo auxiliar foi criado')
  assert.ok(directory)
})

test('registro fora do esquema, identidade e projeto incoerentes são relatados sem correção', async t => {
  const {file} = await tamperable(t, db => {
    const node = db.prepare('SELECT project_id, key, body FROM c_nodes LIMIT 1').get()
    const body = JSON.parse(node.body)
    db.prepare('UPDATE c_nodes SET body = ? WHERE project_id = ? AND key = ?').run(JSON.stringify({...body, execution: 'Bogus', campoLegado: 1}), node.project_id, node.key)
    const doc = db.prepare('SELECT project_id, key, body FROM c_docs LIMIT 1').get()
    db.prepare('UPDATE c_docs SET body = ? WHERE project_id = ? AND key = ?').run(JSON.stringify({...JSON.parse(doc.body), id: 'outro-id', p: 'outro-projeto'}), doc.project_id, doc.key)
  })
  const before = sha(file)
  const report = inspectDatabase(file)
  assert.equal(report.ok, false)
  const codes = report.issues.map(issue => issue.code)
  for (const code of ['enum', 'unknown', 'identity', 'project']) assert.ok(codes.includes(code), code + ' em ' + codes.join(','))
  assert.ok(report.issues.every(issue => issue.collection && issue.key), 'cada achado localiza o registro')
  assert.equal(sha(file), before, 'verificar não corrige nem altera o arquivo')
})

test('banco de versão futura, vazio de esquema ou corrompido: relatório fatal, sem exceção e sem escrita', async t => {
  const {directory} = await temporaryRepository(t)
  const future = path.join(directory, 'futuro.db')
  const db = new DatabaseSync(future)
  db.exec('PRAGMA user_version = ' + (SCHEMA_VERSION + 1) + '; CREATE TABLE x (a)')
  db.close()
  const garbage = path.join(directory, 'lixo.db')
  await writeFile(garbage, 'não é um banco')
  for (const [file, pattern] of [[future, /versão mais nova/], [garbage, /não foi possível|corromp|integridade|banco/i], [path.join(directory, 'inexistente.db'), /inexistente|não encontrado/i]]) {
    const before = (() => { try { return sha(file) } catch { return null } })()
    const report = inspectDatabase(file)
    assert.equal(report.ok, false)
    assert.match(report.fatal, pattern)
    assert.equal((() => { try { return sha(file) } catch { return null } })(), before)
  }
})

test('banco de versão anterior do esquema (migrações pendentes) é lido sem migrar', async t => {
  const {directory} = await temporaryRepository(t)
  const {MIGRATIONS} = await import('../server/persistence/schema.mjs')
  const file = path.join(directory, 'antigo.db')
  const old = new DatabaseSync(file)
  for (let v = 0; v < 2; v++) { old.exec(MIGRATIONS[v]); old.exec('PRAGMA user_version = ' + (v + 1)) }
  old.prepare('INSERT INTO projects (id, version, pos, body, updated_at) VALUES (?, 1, 1, ?, ?)').run('p', JSON.stringify({id: 'p', name: 'P'}), 'agora')
  old.close()
  const before = sha(file)
  const report = inspectDatabase(file)
  assert.equal(report.version, 2)
  assert.ok(report.notes.some(note => /migra/i.test(note)), 'avisa que há migrações pendentes')
  assert.equal(sha(file), before)
})

test('CLI: verify relata e sai com 1 se houver achados, 0 se íntegro, e não altera o arquivo', async t => {
  const {spawnSync} = await import('node:child_process')
  const run = (...args) => spawnSync(process.execPath, ['server/cli.mjs', ...args], {encoding: 'utf8', env: {...process.env, ATLAS_DATA_DIR: os.tmpdir()}})
  const {repo} = await temporaryRepository(t)
  const good = repo.backup('cli')
  repo.close()
  const ok = run('verify', good)
  assert.equal(ok.status, 0, ok.stdout + ok.stderr)
  assert.match(ok.stdout, /sem achados/)
  const {file} = await tamperable(t, db => db.exec("UPDATE c_nodes SET body = json_set(body, '$.execution', 'Bogus') WHERE rowid = 1"))
  const before = sha(file)
  const bad = run('verify', file)
  assert.equal(bad.status, 1)
  assert.match(bad.stdout, /\[enum\]/)
  assert.equal(sha(file), before)
})
