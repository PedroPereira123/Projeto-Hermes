import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join, resolve} from 'node:path'
import test from 'node:test'
import {acquireInstanceLock} from '../../../../server/instance-lock.mjs'
import {encryptFile, restoreEncrypted} from '../../../../server/persistence/backup-crypto.mjs'
import {openRepository} from '../../../../server/persistence/repository.mjs'

const projectRoot = new URL('../../../../', import.meta.url)
const syntheticPhrase = 'teste sintético local de backup B2'
function folder(t) {
  const dir = mkdtempSync(join(tmpdir(), 'hermes-b2-audit-'))
  t.after(() => rmSync(dir, {recursive: true, force: true, maxRetries: 5, retryDelay: 100}))
  return dir
}
function backupAt(dir) {
  const repo = openRepository(join(dir, 'hermes.db'))
  try { return repo.backup('auditoria-b2') } finally { repo.close() }
}

test('verify padrão respeita a trava escritora e a conserva byte a byte', t => {
  const dir = folder(t)
  backupAt(dir)
  const lock = acquireInstanceLock(dir)
  try {
    const before = readFileSync(lock.path)
    const res = spawnSync(process.execPath, ['server/cli.mjs', 'verify'], {
      cwd: projectRoot, env: {...process.env, ATLAS_DATA_DIR: dir}, encoding: 'utf8'
    })
    assert.equal(res.status, 1, res.stdout + res.stderr)
    assert.match(res.stderr, /em uso/)
    assert.deepEqual(readFileSync(lock.path), before)
  } finally { lock.release() }
})

test('backup cifrado recusa destino existente e preserva artefato anterior', t => {
  const dir = folder(t)
  const backup = backupAt(dir)
  const output = join(dir, 'backup.enc')
  const previous = Buffer.from('artefato sintético preexistente')
  writeFileSync(output, previous)
  assert.throws(() => encryptFile(backup, output, syntheticPhrase), /já existe/)
  assert.deepEqual(readFileSync(output), previous)
  assert.deepEqual(readdirSync(dir).sort(), ['backup.enc', 'backups', 'hermes.db'])
})

test('restauração cifrada válida entrega SQLite íntegro e guarda o original', t => {
  const source = folder(t)
  const target = folder(t)
  const backup = backupAt(source)
  const output = join(source, 'backup.enc')
  const targetDb = join(target, 'hermes.db')
  backupAt(target)
  const original = readFileSync(targetDb)
  encryptFile(backup, output, syntheticPhrase)
  const result = restoreEncrypted(output, syntheticPhrase, targetDb)
  assert.equal(result.report.ok, true)
  assert.deepEqual(readFileSync(result.previous), original)
  assert.deepEqual(readFileSync(resolve(targetDb)), readFileSync(backup))
  const repo = openRepository(targetDb)
  try {
    assert.equal(repo.one('PRAGMA integrity_check').integrity_check, 'ok')
  } finally { repo.close() }
  assert.ok(!readdirSync(target).some(name => name.startsWith('.restauracao-')))
})
