import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import fs, {existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs'
import {syncBuiltinESMExports} from 'node:module'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {inspectDatabase} from '../../../server/persistence/inspect.mjs'
import {openRepository, restoreDatabase} from '../../../server/persistence/repository.mjs'
import {seed} from '../../../dist/model.mjs'

const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex')
const tree = directory => Object.fromEntries(readdirSync(directory, {withFileTypes: true})
  .sort((a, b) => a.name.localeCompare(b.name))
  .map(entry => {
    const file = join(directory, entry.name)
    return [entry.name, entry.isDirectory() ? tree(file) : hash(file)]
  }))
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'hermes-final-sqlite-'))
  t.after(() => rmSync(root, {recursive: true, force: true, maxRetries: 5, retryDelay: 50}))
  for (const directory of ['source', 'target']) mkdirSync(join(root, directory))
  const source = join(root, 'source', 'source.db')
  const destination = join(root, 'target', 'hermes.db')
  const repo = openRepository(source)
  let backup
  try {
    repo.replaceState(seed())
    backup = repo.backup('auditoria')
  } finally { repo.close() }
  openRepository(destination).close()
  return {root, source, backup, destination, target: join(root, 'target')}
}
const cliRestore = (source, directory) => spawnSync(process.execPath, ['server/cli.mjs', 'restore', source], {
  encoding: 'utf8', env: {...process.env, ATLAS_DATA_DIR: directory}
})

for (const suffix of ['-wal', '-journal']) {
  test(`fonte e destino dependentes de ${suffix} são recusados sem efeitos nos arquivos`, t => {
    const {root, source, destination, target} = fixture(t)
    const sourceDir = join(root, 'source')
    writeFileSync(source + suffix, 'auxiliar sintético com conteúdo')
    const before = tree(sourceDir)
    const previous = tree(target)
    assert.equal(inspectDatabase(source).kind, 'dependente-de-wal')
    const refusal = cliRestore(source, target)
    assert.equal(refusal.status, 1)
    assert.match(refusal.stdout, /\[dependente-de-wal\]/)
    assert.deepEqual(tree(sourceDir), before)
    assert.deepEqual(tree(target), previous)

    rmSync(source + suffix)
    writeFileSync(destination + suffix, 'auxiliar sintético com conteúdo')
    const atDestination = tree(target)
    const error = cliRestore(source, target)
    assert.equal(error.status, 1)
    assert.ok((error.stdout + error.stderr).includes('hermes.db' + suffix))
    assert.deepEqual(tree(target), atDestination)
  })
}

test('restauração válida preserva anterior, auxiliares vazios e SHM preexistente', t => {
  const {backup, destination, target} = fixture(t)
  for (const suffix of ['-wal', '-journal']) writeFileSync(destination + suffix, '')
  writeFileSync(destination + '-shm', 'auxiliar sintético')
  const before = tree(target)
  const expected = hash(backup)
  const {previous} = restoreDatabase(backup, destination)
  const after = tree(target)
  assert.equal(hash(previous), before['hermes.db'])
  assert.equal(after['hermes.db'], expected)
  for (const suffix of ['-wal', '-journal', '-shm']) assert.equal(after['hermes.db' + suffix], before['hermes.db' + suffix])
  assert.equal(Object.keys(after).length, Object.keys(before).length + 1)
})

function withFailedRename(action) {
  const rename = fs.renameSync
  fs.renameSync = () => { throw Object.assign(new Error('EBUSY simulado'), {code: 'EBUSY'}) }
  syncBuiltinESMExports()
  try { action() } finally { fs.renameSync = rename; syncBuiltinESMExports() }
}

test('falha de instalação preserva arquivos e auxiliares de um destino existente', t => {
  const {backup, destination, target} = fixture(t)
  writeFileSync(destination + '-shm', 'auxiliar sintético')
  const before = tree(target)
  withFailedRename(() => assert.throws(() => restoreDatabase(backup, destination), {code: 'EBUSY'}))
  assert.deepEqual(tree(target), before)
})

test('falha de instalação em destino inexistente preserva também a ausência do diretório', t => {
  const {root, backup} = fixture(t)
  const absent = join(root, 'ainda-inexistente')
  withFailedRename(() => assert.throws(() => restoreDatabase(backup, join(absent, 'hermes.db')), {code: 'EBUSY'}))
  assert.equal(existsSync(absent), false, existsSync(absent) ? 'restou diretório vazio: ' + readdirSync(absent).join(', ') : '')
})
