import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {createAuth} from '../../../server/auth/auth.mjs'
import {createAgentCredentials} from '../../../server/auth/agent-credentials.mjs'
import {acquireInstanceLock} from '../../../server/instance-lock.mjs'
import {openRepository} from '../../../server/persistence/repository.mjs'
import {seed} from '../../../dist/model.mjs'

test('combinação: backup cifrado e restauração preservam metadados de agente no caminho sob trava', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'hermes-b2-ab-audit-'))
  t.after(() => rmSync(directory, {recursive: true, force: true, maxRetries: 5, retryDelay: 50}))
  const file = join(directory, 'hermes.db')
  const snapshot = join(directory, 'sintetico.enc')
  const env = {...process.env, ATLAS_DATA_DIR: directory, HERMES_BACKUP_PASSPHRASE: 'frase-sintetica-auditoria-b2'}
  const command = (...args) => spawnSync(process.execPath, ['server/cli.mjs', ...args], {encoding: 'utf8', env})
  const repo = openRepository(file)
  let credential
  try {
    repo.replaceState(seed())
    const auth = createAuth(repo, {scryptCost: 1024, setupCode: 'sintetico'})
    const owner = await auth.createOwner({username: 'audit-owner', password: 'Audit-ficticia-2026', code: 'sintetico'})
    const user = await auth.createUser({username: 'audit-agent', kind: 'agent'})
    ;({credential} = createAgentCredentials(repo).issue({ownerId: owner.id, agentId: user.id, label: 'fixture-auditoria'}))
  } finally { repo.close() }
  assert.equal(command('backup-cifrado', snapshot).status, 0, 'backup cifrado deve ter sucesso')
  assert.equal(command('verify-cifrado', snapshot).status, 0, 'a cópia cifrada deve passar pela inspeção')
  const plain = command('backup')
  assert.equal(plain.status, 0, 'backup comum deve ter sucesso')
  const backupPath = plain.stdout.trim().replace(/^Cópia verificada em /, '')
  assert.notEqual(backupPath, plain.stdout.trim())
  const lock = acquireInstanceLock(directory)
  try {
    const refused = command('restore-cifrado', snapshot)
    assert.equal(refused.status, 1)
    assert.match(refused.stderr, /em uso|servidor/i)
  } finally { lock.release() }
  const restored = command('restore-cifrado', snapshot)
  assert.equal(restored.status, 0, 'a restauração sem trava concorrente deve ter sucesso')
  assert.match(restored.stdout, /reverter revogações/i)
  const restoredPlain = command('restore', backupPath)
  assert.equal(restoredPlain.status, 0, 'restore comum deve ter sucesso')
  assert.match(restoredPlain.stdout, /reverter revogações/i)
  const list = command('agent', 'credential', 'list', 'audit-agent')
  assert.equal(list.status, 0)
  assert.ok(list.stdout.includes(credential.id))
  assert.ok(list.stdout.includes('fixture-auditoria'))
  assert.doesNotMatch(list.stdout, /hag_/)
})
