import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import fs, {copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, existsSync, writeFileSync, statSync, utimesSync} from 'node:fs'
import {syncBuiltinESMExports} from 'node:module'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {seed} from '../../../dist/model.mjs'
import {inspectDatabase} from '../../../server/persistence/inspect.mjs'
import {openRepository, SERVER_AUTHORITY} from '../../../server/persistence/repository.mjs'

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'hermes-f01-f02-audit-'))
  t.after(() => rmSync(root, {recursive: true, force: true}))
  for (const dir of ['original', 'imagem', 'destino', 'temporarios']) mkdirSync(join(root, dir))
  return root
}

const tree = dir => Object.fromEntries(readdirSync(dir).sort().map(name =>
  [name, createHash('sha256').update(readFileSync(join(dir, name))).digest('hex')]))

function create(file) {
  const repo = openRepository(file)
  repo.replaceState(seed())
  return repo
}
function restore(file, destination) {
  return spawnSync(process.execPath, ['server/cli.mjs', 'restore', file], {
    env: {...process.env, ATLAS_DATA_DIR: destination}, encoding: 'utf8'
  })
}

test('F-01: restauração aceita deve conservar documento confirmado no WAL que a inspeção viu', t => {
  const root = fixture(t)
  const live = join(root, 'original', 'hermes.db')
  const image = join(root, 'imagem', 'hermes.db')
  const destination = join(root, 'destino')
  const writer = create(live)
  const id = 'auditoria-doc-wal'
  let project, initial
  try {
    writer.db.exec('PRAGMA wal_checkpoint(TRUNCATE); PRAGMA wal_autocheckpoint=0')
    project = writer.projectIds()[0]
    initial = writer.loadState().state.docs.length
    assert.equal(writer.applyChanges({opId: 'auditoria-wal', epoch: writer.epoch(), authority: SERVER_AUTHORITY,
      ops: [{type: 'create', collection: 'docs', project, key: id,
        record: {id, p: project, title: 'Documento confirmado no WAL'}}]}).status, 'applied')
    for (const suffix of ['', '-wal', '-shm']) copyFileSync(live + suffix, image + suffix)
  } finally { writer.close() }
  const inspection = inspectDatabase(image)
  assert.equal(inspection.ok, true, inspection.fatal || JSON.stringify(inspection.issues))
  assert.equal(inspection.counts.docs, initial + 1)

  const before = tree(destination)
  const outcome = restore(image, destination)
  if (outcome.status === 1) {
    assert.match(outcome.stdout, /Restauração recusada/)
    assert.deepEqual(tree(destination), before, 'recusa deve preservar o destino')
    return
  }
  assert.equal(outcome.status, 0, outcome.stdout + outcome.stderr)
  const actual = openRepository(join(destination, 'hermes.db'))
  try {
    assert.equal(actual.record('docs', project, id)?.record.title, 'Documento confirmado no WAL',
      outcome.stdout.trim())
  } finally { actual.close() }
})

test('F-02: raiz temporária indisponível vira diagnóstico de isolamento sem tocar na origem ou no destino', t => {
  const root = fixture(t)
  const source = join(root, 'original')
  const file = join(source, 'hermes.db')
  create(file).close()
  const unavailable = join(root, 'sem-raiz')
  const before = tree(source)
  const destination = join(root, 'destino')
  const refusal = spawnSync(process.execPath, ['server/cli.mjs', 'restore', file], {
    env: {...process.env, ATLAS_DATA_DIR: destination, TMPDIR: unavailable, TEMP: unavailable, TMP: unavailable},
    encoding: 'utf8'
  })
  assert.equal(refusal.status, 1)
  assert.deepEqual(tree(destination), {})
  assert.deepEqual(tree(source), before)
  assert.match(refusal.stdout, /\[isolamento\]/)
})

test('F-01: temporários são removidos após sucesso e recusa por mudança detectada', t => {
  const root = fixture(t)
  const source = join(root, 'original')
  const file = join(source, 'hermes.db')
  const temporaryDirectory = join(root, 'temporarios')
  create(file).close()
  const before = tree(source)
  assert.equal(inspectDatabase(file, {temporaryDirectory}).ok, true)
  assert.deepEqual(readdirSync(temporaryDirectory), [])
  let attempts = 0
  const report = inspectDatabase(file, {temporaryDirectory, onCopied() {
    attempts++
    const stamp = new Date(Date.UTC(2025, 0, 1, 0, 0, attempts))
    utimesSync(file, stamp, stamp)
  }})
  assert.equal(report.kind, 'isolamento')
  assert.equal(attempts, 3)
  assert.deepEqual(readdirSync(temporaryDirectory), [])
  assert.deepEqual(tree(source), before)
})

test('F-01: cópia que mistura gerações iguais em tamanho e mtime deve ser recusada', t => {
  const root = fixture(t)
  const file = join(root, 'original', 'hermes.db')
  const repo = create(file)
  const oldTime = new Date('2025-01-01T00:00:00Z')
  const parts = [file, file + '-wal']
  const stamps = () => parts.map(name => {
    const stat = statSync(name, {bigint: true})
    return [stat.size, stat.mtimeNs]
  })
  const realCopy = fs.copyFileSync
  let interleaved = false
  const changeTitleKey = (table, key) => {
    const row = repo.one('SELECT rowid AS id, body FROM ' + table + " WHERE json_type(body,'$.title')='text' LIMIT 1")
    const old = JSON.parse(row.body)
    const {title, ...rest} = old
    const body = JSON.stringify({...rest, [key]: title})
    assert.equal(Buffer.byteLength(body), Buffer.byteLength(row.body))
    repo.run('UPDATE ' + table + ' SET body = ? WHERE rowid = ?', body, row.id)
  }
  try {
    repo.db.exec('PRAGMA wal_checkpoint(TRUNCATE); PRAGMA wal_autocheckpoint=0')
    // Geração A: a mudança em docs está apenas no WAL.
    changeTitleKey('c_docs', 'audit')
    for (const name of parts) utimesSync(name, oldTime, oldTime)
    const before = stamps()
    fs.copyFileSync = (source, target, flags) => {
      realCopy(source, target, flags)
      if (source !== file || interleaved) return
      interleaved = true
      // Entre as duas cópias, um checkpoint leva A ao principal e uma mudança
      // em events entra na geração B do WAL, que ocupa o mesmo espaço.
      repo.db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
      changeTitleKey('c_events', 'audie')
      for (const name of parts) utimesSync(name, oldTime, oldTime)
      assert.deepEqual(stamps(), before)
    }
    syncBuiltinESMExports()
    const report = inspectDatabase(file, {temporaryDirectory: join(root, 'temporarios')})
    assert.equal(interleaved, true)
    // Uma fotografia coerente tem o achado de docs já na geração A.
    // Encontrar só a mudança em events prova a mistura de gerações.
    const paths = report.issues.filter(issue => ['audit', 'audie'].includes(issue.path)).map(issue => issue.path)
    assert.ok(report.kind === 'isolamento' || !(paths.includes('audie') && !paths.includes('audit')),
      JSON.stringify({kind: report.kind, paths}))
  } finally {
    fs.copyFileSync = realCopy
    syncBuiltinESMExports()
    repo.close()
  }
})

test('F-02: fonte inválida não cria diretório de destino inexistente', t => {
  const root = fixture(t)
  const source = join(root, 'original', 'hermes.db')
  writeFileSync(source, 'arquivo sintético inválido')
  const dest = join(root, 'destino-ainda-inexistente')
  const outcome = restore(source, dest)
  assert.equal(outcome.status, 1)
  assert.match(outcome.stdout, /\[corrompido\]/)
  assert.equal(existsSync(dest), false)
})
