import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdtempSync, readFileSync, readdirSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {DatabaseSync} from 'node:sqlite'
import {openRepository} from '../../../server/persistence/repository.mjs'

function fixture(t) {
  const directory = mkdtempSync(join(tmpdir(), 'hermes-verify-audit-'))
  t.after(() => rmSync(directory, {recursive: true, force: true}))
  const file = join(directory, 'hermes.db')
  openRepository(file).close()
  return {directory, file}
}
function verify(file) {
  return spawnSync(process.execPath, ['server/cli.mjs', 'verify', file], {encoding: 'utf8'})
}
const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex')

test('verify preserva o banco WAL fechado e a listagem original', t => {
  const {directory, file} = fixture(t)
  const contents = sha(file)
  const before = readdirSync(directory).sort()
  const outcome = verify(file)
  assert.equal(outcome.status, 0, outcome.stderr)
  assert.equal(sha(file), contents)
  assert.deepEqual(readdirSync(directory).sort(), before)
})

test('verify apresenta diagnóstico legível para um esquema incompleto', t => {
  const {file} = fixture(t)
  const db = new DatabaseSync(file)
  try { db.exec('DROP TABLE c_nodes') } finally { db.close() }
  const contents = sha(file)
  const outcome = verify(file)
  assert.equal(outcome.status, 1)
  assert.equal(sha(file), contents)
  // O contrato requer localizar a estrutura ausente e identificar o banco inspecionado.
  assert.match(outcome.stdout, /Banco:/)
  assert.match(outcome.stdout, /c_nodes/)
})
