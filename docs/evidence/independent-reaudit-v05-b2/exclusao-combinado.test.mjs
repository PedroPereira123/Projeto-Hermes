import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdtempSync, readFileSync, rmSync, symlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {createAuth} from '../../../server/auth/auth.mjs'
import {acquireInstanceLock} from '../../../server/instance-lock.mjs'
import {openRepository} from '../../../server/persistence/repository.mjs'

async function prepare(t) {
  const directory = mkdtempSync(join(tmpdir(), 'hermes-b2r-ab-'))
  t.after(() => rmSync(directory, {recursive: true, force: true, maxRetries: 5, retryDelay: 50}))
  const database = join(directory, 'hermes.db')
  const repo = openRepository(database)
  try {
    const auth = createAuth(repo, {setupCode: 'fixture', scryptCost: 1024})
    await auth.createOwner({username: 'owner-fixture', password: 'senha-sintetica-2026', code: 'fixture'})
    await auth.createUser({username: 'agent-fixture', kind: 'agent'})
  } finally { repo.close() }
  const env = {...process.env, ATLAS_DATA_DIR: directory, HERMES_NEW_PASSWORD: 'outra-senha-sintetica-2026'}
  const command = (...args) => spawnSync(process.execPath, ['server/cli.mjs', ...args], {encoding: 'utf8', env})
  const digest = () => createHash('sha256').update(readFileSync(database)).digest('hex')
  return {directory, database, command, digest}
}

test('R1 no combinado: emissão e redefinição recusadas sob a mesma trava, sem tocar no SQLite', async t => {
  const {directory, command, digest} = await prepare(t)
  const before = digest()
  const lock = acquireInstanceLock(directory, {kind: 'cli'})
  try {
    for (const args of [
      ['agent', 'credential', 'issue', 'agent-fixture', 'máquina sintética'],
      ['reset-password', 'owner-fixture']
    ]) {
      const rejected = command(...args)
      assert.equal(rejected.status, 1)
      assert.match(rejected.stderr, /em uso|encerre/i)
      assert.equal(digest(), before)
    }
  } finally { lock.release() }
  assert.equal(command('agent', 'credential', 'list', 'agent-fixture').status, 0)
  assert.equal(command('reset-password', 'owner-fixture').status, 0)
  assert.notEqual(digest(), before)
})

test('E2-05 e E2-06: prioridade do diagnóstico e alias de banco fechado', async t => {
  const {directory, database, command, digest} = await prepare(t)
  const alias = join(directory, 'alias-do-banco.db')
  symlinkSync(database, alias)
  const before = digest()
  const lock = acquireInstanceLock(directory, {kind: 'server'})
  try {
    // A trava é sintética. O banco permanece fechado neste teste.
    const malformed = command('agent', 'opcao-inexistente')
    assert.equal(malformed.status, 1)
    assert.match(malformed.stderr, /em uso|encerre/i)
    assert.equal(command('verify', database).status, 1)
    const aliasResult = command('verify', alias)
    assert.equal(aliasResult.status, 0)
    assert.match(aliasResult.stdout, /sem achados/)
    assert.equal(digest(), before)
  } finally { lock.release() }
})
