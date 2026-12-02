// B2/C-rev: pontos da revisão técnica do PR-B (A-05, A-08, A-09, A-10).
import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import {spawn} from 'node:child_process'
import {mkdtemp, mkdir, readdir, readFile, rm, writeFile} from 'node:fs/promises'
import {readFileSync} from 'node:fs'
import {openRepository} from '../server/persistence/repository.mjs'
import {encryptFile} from '../server/persistence/backup-crypto.mjs'
import {requireEnvironment} from '../server/environment.mjs'
import {runCli, ROOT} from './helpers/v05-b2-c.mjs'

const temp = async t => { const dir = await mkdtemp(path.join(os.tmpdir(), 'hermes-c-rev-')); t.after(() => rm(dir, {recursive: true, force: true})); return dir }
const PASS = 'frase-da-revisao-1234'

test('A-05: restore e restore-cifrado bem-sucedidos avisam que revogações e desativações podem ser revertidas', async t => {
  const dir = await temp(t), source = path.join(dir, 'origem'), target = path.join(dir, 'destino')
  await mkdir(source)
  const repo = openRepository(path.join(source, 'hermes.db'))
  const copy = repo.backup('r'), sealed = path.join(dir, 'c.enc')
  encryptFile(copy, sealed, PASS)
  repo.close()
  const plain = runCli(['restore', copy], {ATLAS_DATA_DIR: target})
  assert.equal(plain.status, 0, plain.all)
  const cipher = runCli(['restore-cifrado', sealed], {ATLAS_DATA_DIR: path.join(dir, 'outro'), HERMES_BACKUP_PASSPHRASE: PASS})
  assert.equal(cipher.status, 0, cipher.all)
  for (const result of [plain, cipher]) {
    assert.match(result.stdout, /revoga/i)
    assert.match(result.stdout, /desativa/i)
    assert.match(result.stdout, /agent credential list/)
  }
  // recusa não imprime o aviso de sucesso
  await writeFile(path.join(dir, 'ruim.db'), 'nao é sqlite')
  const refused = runCli(['restore', path.join(dir, 'ruim.db')], {ATLAS_DATA_DIR: path.join(dir, 'x')})
  assert.equal(refused.status, 1)
  assert.doesNotMatch(refused.stdout, /agent credential list/)
})

test('A-08: a trava nunca é visível vazia, mesmo sob aquisição e liberação em laço', async t => {
  const dir = await temp(t), file = path.join(dir, 'hermes.lock')
  const code = `import {acquireInstanceLock} from ${JSON.stringify(path.join(ROOT, 'server', 'instance-lock.mjs').replace(/\\/g, '/').replace(/^/, 'file://'))}
for (let i = 0; i < 1500; i++) { try { acquireInstanceLock(process.argv[1], {kind: 'cli'}).release() } catch {} }`
  const child = spawn(process.execPath, ['--input-type=module', '-e', code, dir], {stdio: 'inherit'})
  const done = new Promise(resolve => child.once('exit', resolve))
  let finished = false, reads = 0, empty = 0
  done.then(() => { finished = true })
  while (!finished) {
    try { const text = readFileSync(file, 'utf8'); reads++; if (text === '') empty++; else JSON.parse(text) } catch (error) { if (error.code !== 'ENOENT') empty++ }
    await new Promise(r => setImmediate(r))
  }
  assert.ok(reads > 0, 'a leitura chegou a ver a trava')
  assert.equal(empty, 0, 'nenhuma leitura viu trava vazia ou parcial')
  assert.deepEqual((await readdir(dir)).filter(n => n.startsWith('hermes.lock')), [], 'sem temporários')
})

test('A-09: falha no checkpoint é registrada no stderr, não engolida; o banco ainda é fechado', async t => {
  const {createApp, readConfig} = await import('../server/app.mjs')
  const dir = await temp(t)
  const server = createApp(readConfig({ATLAS_DATA_DIR: path.join(dir, 'dados')}))
  const db = server.hermes.repo.db, exec = db.exec.bind(db)
  db.exec = sql => { if (/wal_checkpoint/i.test(sql)) throw Error('disco cheio simulado'); return exec(sql) }
  const messages = []
  t.mock.method(console, 'error', (...a) => messages.push(a.join(' ')))
  server.shutdownStorage()
  assert.ok(messages.some(m => /checkpoint/i.test(m) && /disco cheio simulado/.test(m)), messages.join('|'))
})

test('A-10: requireEnvironment recusa Node antigo com a mensagem clara e sem carregar nada', () => {
  const lines = []
  let code = null
  requireEnvironment({nodeVersion: '20.11.0', gitAvailable: true, error: m => lines.push(m), warn: () => {}, exit: c => { code = c }})
  assert.equal(code, 1)
  assert.match(lines[0], /Node 20\.11\.0/)
  assert.match(lines[0], /22\.13/)
  code = null
  requireEnvironment({nodeVersion: '22.13.0', gitAvailable: true, error: () => {}, warn: () => {}, exit: c => { code = c }})
  assert.equal(code, null)
})

test('A-10: a CLI verifica o ambiente antes e não importa estaticamente módulos que carregam node:sqlite', () => {
  const source = readFileSync(path.join(ROOT, 'server', 'cli.mjs'), 'utf8')
  assert.match(source, /requireEnvironment\(/)
  const statics = [...source.matchAll(/^import .* from '(\.[^']+)'/gm)].map(m => m[1])
  assert.deepEqual(statics, [], 'imports estáticos relativos: ' + statics.join(', '))
  assert.ok(source.indexOf('requireEnvironment(') < source.indexOf("await import('./persistence/repository.mjs')"))
})
