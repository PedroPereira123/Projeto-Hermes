import assert from 'node:assert/strict'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import {createApp, readConfig} from '../../../server/app.mjs'
import {closeStorageThenRelease, gracefulStop} from '../../../server/lifecycle.mjs'
import {closeDatabase, releasable, STORAGE} from '../../../server/persistence/closing.mjs'
import {openRepository} from '../../../server/persistence/repository.mjs'

test('somente dois estados explícitos autorizam liberar a trava', () => {
  for (const state of [...Object.values(STORAGE), undefined, null, 'unknown']) {
    const expected = state === STORAGE.NOT_OPENED || state === STORAGE.CLOSED
    let releases = 0
    const run = () => closeStorageThenRelease({shutdownStorage: () => state}, {release: () => releases++})
    assert.equal(releasable(state), expected)
    if (expected) run()
    else assert.throws(run, /não confirmado/)
    assert.equal(releases, Number(expected))
  }
})

test('conexão real comprova fechamento e condição de já fechado', t => {
  const db = new DatabaseSync(':memory:')
  const reportsIsOpen = 'isOpen' in db
  t.after(() => closeDatabase(db))
  t.diagnostic(JSON.stringify({node: process.version, reportsIsOpen}))
  if (reportsIsOpen) assert.equal(db.isOpen, true)
  assert.deepEqual(closeDatabase(db), {state: STORAGE.CLOSED})
  if (reportsIsOpen) assert.equal(db.isOpen, false)
  assert.throws(() => db.close(), {code: 'ERR_INVALID_STATE', message: 'database is not open'})
  assert.deepEqual(closeDatabase(db), {state: STORAGE.CLOSED})
})

test('caracterização: estado do handle nativo após erro SQLite ao abrir um diretório', t => {
  const dir = mkdtempSync(join(tmpdir(), 'hermes-reaudit3-open-'))
  const db = new DatabaseSync(dir, {open: false})
  t.after(() => {
    closeDatabase(db)
    rmSync(dir, {recursive: true, force: true})
  })
  assert.throws(() => openRepository(dir), {
    code: 'ERR_SQLITE_ERROR', message: 'unable to open database file', storage: STORAGE.NOT_OPENED
  })
  assert.throws(() => db.open(), {code: 'ERR_SQLITE_ERROR', message: 'unable to open database file'})
  let secondOpenError
  assert.throws(() => db.open(), error => { secondOpenError = error; return true })
  const connectionRemained = secondOpenError.code === 'ERR_INVALID_STATE'
  if (connectionRemained) {
    assert.equal(secondOpenError.message, 'database is already open')
    db.close()
  } else {
    assert.equal(secondOpenError.code, 'ERR_SQLITE_ERROR')
    assert.equal(secondOpenError.message, 'unable to open database file')
  }
  assert.throws(() => db.close(), {code: 'ERR_INVALID_STATE', message: 'database is not open'})
  t.diagnostic(JSON.stringify({node: process.version, repositoryState: STORAGE.NOT_OPENED, connectionRemained}))
})

test('caracterização: diagnóstico da ponte se perde apesar do fechamento confirmado do SQLite', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'hermes-reaudit3-'))
  t.after(() => rmSync(dir, {recursive: true, force: true}))
  const app = createApp(readConfig({ATLAS_DATA_DIR: dir}))
  assert.equal(app.hermes.repo.storage(), STORAGE.OPEN)
  let bridgeFailureObserved = false
  const events = []
  app.hermes.bridge.close = () => {
    bridgeFailureObserved = true
    throw Error('falha sintética de encerramento da ponte')
  }
  await gracefulStop(app, {release() { events.push(app.hermes.repo.storage()) }})
  assert.equal(bridgeFailureObserved, true)
  assert.deepEqual(events, [STORAGE.CLOSED])
  t.diagnostic('gracefulStop resolveu sem propagar a falha sintética da ponte')
})
