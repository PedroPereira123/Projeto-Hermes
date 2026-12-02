// B2R/D · B2-INF-06: o desligamento avalia o retorno do checkpoint TRUNCATE (busy) com leitor concorrente real.
import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import {mkdtempSync, rmSync, existsSync, statSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {createApp, readConfig} from '../server/app.mjs'
import {checkpointOnShutdown} from '../server/lifecycle.mjs'

const temp = t => { const d = mkdtempSync(path.join(os.tmpdir(), 'hermes-d-wal-')); t.after(() => rmSync(d, {recursive: true, force: true, maxRetries: 10, retryDelay: 100})); return d }
const fast = {attempts: 3, delayMs: 1, busyTimeoutMs: 1}

// Leitor em conexão separada com transação de leitura aberta: segura o WAL (TRUNCATE devolve busy=1).
function holdReader(file) {
  const reader = new DatabaseSync(file)
  reader.exec('BEGIN')
  reader.prepare('SELECT count(*) FROM sqlite_master').get()
  return reader
}

test('INF-06: leitor concorrente real gera busy; há novas tentativas limitadas, aviso explícito, banco fechado e nada apagado/perdido', t => {
  const dir = temp(t), data = path.join(dir, 'dados')
  const server = createApp(readConfig({ATLAS_DATA_DIR: data}), {shutdown: {...fast, sleep: () => { sleeps++ }}})
  let sleeps = 0
  const db = server.hermes.repo.db
  const file = path.join(data, 'hermes.db')
  db.exec('CREATE TABLE IF NOT EXISTS d_prova(v TEXT)')
  const reader = holdReader(file)
  db.exec("INSERT INTO d_prova VALUES ('confirmado-1')") // gravado depois de o leitor fixar o snapshot
  const messages = []
  t.mock.method(console, 'error', (...a) => messages.push(a.join(' ')))
  server.shutdownStorage()
  assert.equal(sleeps, 2, 'tentativas limitadas (3 tentativas, 2 esperas)')
  assert.ok(messages.some(m => /busy/i.test(m) && /3 tentativas/.test(m) && /nada foi apagado/.test(m)), messages.join('|'))
  assert.ok(existsSync(file + '-wal') && statSync(file + '-wal').size > 0, 'o -wal não foi apagado')
  reader.exec('ROLLBACK'); reader.close()
  const again = new DatabaseSync(file)
  assert.deepEqual(again.prepare('SELECT v FROM d_prova').all().map(r => r.v), ['confirmado-1'], 'dado confirmado preservado')
  again.close()
})

test('INF-06: busy que se resolve numa nova tentativa não gera aviso', t => {
  const dir = temp(t), file = path.join(dir, 'x.db')
  const db = new DatabaseSync(file)
  db.exec('PRAGMA journal_mode = WAL; CREATE TABLE t(v); INSERT INTO t VALUES (1)')
  const reader = holdReader(file)
  db.exec('INSERT INTO t VALUES (2)')
  const warnings = []
  // `DatabaseSync#isOpen` só existe a partir do Node 22.15 (o CI cobre 22.13): o estado do leitor é controlado aqui.
  let readerOpen = true
  const result = checkpointOnShutdown(db, {...fast, sleep: () => { if (readerOpen) { readerOpen = false; reader.exec('ROLLBACK'); reader.close() } }, warn: m => warnings.push(m)})
  assert.equal(result.ok, true)
  assert.equal(result.attempts, 2)
  assert.deepEqual(warnings, [])
  db.close()
})

test('INF-06: sem conflito, uma tentativa e WAL truncado', t => {
  const dir = temp(t), file = path.join(dir, 'y.db')
  const db = new DatabaseSync(file)
  db.exec('PRAGMA journal_mode = WAL; CREATE TABLE t(v); INSERT INTO t VALUES (1)')
  const warnings = []
  const result = checkpointOnShutdown(db, {...fast, warn: m => warnings.push(m)})
  assert.equal(result.ok, true); assert.equal(result.attempts, 1); assert.deepEqual(warnings, [])
  db.close()
  assert.ok(!existsSync(file + '-wal') || statSync(file + '-wal').size === 0)
})
