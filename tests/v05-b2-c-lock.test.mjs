// B2/C · C8: trava de instância escritora, exclusão servidor × CLI e desligamento seguro (AC-21, AC-21, AC-22, AC-24).
import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import {spawn, spawnSync} from 'node:child_process'
import {mkdtemp, mkdir, writeFile, readFile, rm, access, readdir} from 'node:fs/promises'
import {existsSync, readFileSync, statSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {acquireInstanceLock, readInstanceLock, pidAlive} from '../server/instance-lock.mjs'
import {openRepository} from '../server/persistence/repository.mjs'
import {startServer, runCli, ROOT} from './helpers/v05-b2-c.mjs'

// Windows (CI 46875198043): os hooks t.after rodam na ordem de registro; a pasta era apagada ANTES de encerrar o servidor,
// o unlink falhava com EBUSY, o hook seguinte (kill) não rodava e o processo ficava vivo até o tempo do job esgotar.
// Agora a limpeza da pasta encerra antes os servidores do teste e aguarda a saída; a remoção tenta de novo enquanto o SO libera.
const servers = new WeakMap()
const own = (t, server) => servers.set(t, [...(servers.get(t) || []), server])
const temp = async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'hermes-c-lock-'))
  t.after(async () => {
    for (const server of servers.get(t) || []) { server.child.kill('SIGKILL'); await server.exit }
    await rm(dir, {recursive: true, force: true, maxRetries: 10, retryDelay: 200})
  })
  return dir
}
const lockFile = dir => path.join(dir, 'hermes.lock')
const deadPid = () => { const r = spawnSync(process.execPath, ['-e', '']); return r.pid }
const child = (dir, hold) => {
  const proc = spawn(process.execPath, [path.join(ROOT, 'tests', 'helpers', 'lock-child.mjs'), dir, String(hold)], {stdio: ['ignore', 'pipe', 'inherit']})
  let out = ''
  proc.stdout.on('data', d => { out += d })
  const done = new Promise(resolve => proc.once('exit', () => resolve(out)))
  return {proc, done}
}

test('AC-21: a trava é criada com host, PID, início e tipo, e removida ao liberar', async t => {
  const dir = await temp(t)
  const lock = acquireInstanceLock(dir, {kind: 'server', now: () => Date.parse('2026-12-02T10:00:00Z')})
  const content = JSON.parse(readFileSync(lockFile(dir), 'utf8'))
  assert.deepEqual(Object.keys(content).sort(), ['host', 'kind', 'pid', 'startedAt'])
  assert.equal(content.host, os.hostname())
  assert.equal(content.pid, process.pid)
  assert.equal(content.kind, 'server')
  assert.equal(content.startedAt, '2026-12-02T10:00:00.000Z')
  assert.deepEqual(readInstanceLock(dir), content)
  lock.release()
  assert.equal(existsSync(lockFile(dir)), false)
  lock.release() // idempotente
})

test('AC-21: segunda instância escritora é recusada com host, PID e início', async t => {
  const dir = await temp(t)
  const lock = acquireInstanceLock(dir, {kind: 'server'})
  t.after(() => lock.release())
  assert.throws(() => acquireInstanceLock(dir, {kind: 'server'}), error => {
    assert.equal(error.code, 'LOCK_HELD')
    assert.match(error.message, new RegExp(os.hostname().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    assert.match(error.message, new RegExp(String(process.pid)))
    assert.match(error.message, /\d{4}-\d{2}-\d{2}T/)
    return true
  })
  assert.ok(readInstanceLock(dir), 'a trava original permanece')
})

test('AC-21: dois processos reais disputando a trava: exatamente um vence', async t => {
  const dir = await temp(t)
  const a = child(dir, 1500), b = child(dir, 1500)
  const [outA, outB] = await Promise.all([a.done, b.done])
  const results = [outA, outB]
  assert.equal(results.filter(r => r.includes('ACQUIRED')).length, 1, results.join('|'))
  assert.equal(results.filter(r => r.includes('REFUSED LOCK_HELD')).length, 1, results.join('|'))
  assert.equal(existsSync(lockFile(dir)), false, 'o vencedor libera ao terminar')
  // depois de liberada, outro processo adquire
  const c = child(dir, 50)
  assert.match(await c.done, /ACQUIRED/)
})

test('AC-21: trava obsoleta (mesmo host, PID inexistente) exige confirmação explícita para ser recuperada', async t => {
  const dir = await temp(t), pid = deadPid()
  assert.equal(pidAlive(pid), false)
  const stale = {host: os.hostname(), pid, startedAt: '2026-01-01T00:00:00.000Z', kind: 'server'}
  await writeFile(lockFile(dir), JSON.stringify(stale))
  assert.throws(() => acquireInstanceLock(dir, {kind: 'server'}), error => error.code === 'LOCK_STALE' && /--recuperar-trava/.test(error.message))
  assert.deepEqual(readInstanceLock(dir), stale, 'sem confirmação a trava não é tocada')
  const lock = acquireInstanceLock(dir, {kind: 'server', recover: true})
  assert.equal(readInstanceLock(dir).pid, process.pid)
  lock.release()
})

test('AC-21: PID vivo no mesmo host nunca é recuperado, mesmo com confirmação', async t => {
  const dir = await temp(t)
  await writeFile(lockFile(dir), JSON.stringify({host: os.hostname(), pid: process.pid, startedAt: '2026-01-01T00:00:00.000Z', kind: 'server'}))
  assert.throws(() => acquireInstanceLock(dir, {kind: 'server', recover: true}), error => error.code === 'LOCK_HELD')
})

test('AC-21: trava de outro host é recusada, inclusive com confirmação; conteúdo inválido também', async t => {
  const dir = await temp(t)
  const other = {host: 'outra-maquina-xyz', pid: deadPid(), startedAt: '2026-01-01T00:00:00.000Z', kind: 'server'}
  await writeFile(lockFile(dir), JSON.stringify(other))
  for (const recover of [false, true]) assert.throws(() => acquireInstanceLock(dir, {kind: 'server', recover}), error => error.code === 'LOCK_OTHER_HOST' && /outra-maquina-xyz/.test(error.message))
  assert.deepEqual(readInstanceLock(dir), other)
  await writeFile(lockFile(dir), 'lixo')
  for (const recover of [false, true]) assert.throws(() => acquireInstanceLock(dir, {kind: 'server', recover}), error => error.code === 'LOCK_INVALID')
  assert.equal(readFileSync(lockFile(dir), 'utf8'), 'lixo')
})

test('AC-21: liberar não apaga a trava de outro dono', async t => {
  const dir = await temp(t)
  const lock = acquireInstanceLock(dir, {kind: 'cli'})
  await writeFile(lockFile(dir), JSON.stringify({host: os.hostname(), pid: 1, startedAt: '2026-01-01T00:00:00.000Z', kind: 'server'}))
  lock.release()
  assert.equal(readInstanceLock(dir).pid, 1)
})

const seedDatabase = async dir => { await mkdir(dir, {recursive: true}); const repo = openRepository(path.join(dir, 'hermes.db')); repo.close() }

test('AC-22: com servidor real ativo, backup, verify, restore e backup cifrado do CLI recusam; verify de outra cópia segue livre', async t => {
  const dir = await temp(t), data = path.join(dir, 'dados'), env = {ATLAS_DATA_DIR: data, HERMES_BACKUP_PASSPHRASE: 'frase-de-teste-longa'}
  await seedDatabase(data)
  const copy = path.join(dir, 'copia.db')
  const seeded = openRepository(path.join(dir, 'origem.db')); const made = seeded.backup('x'); seeded.close()
  await writeFile(copy, readFileSync(made))
  const server = await startServer(env)
  own(t, server)
  const held = readInstanceLock(data)
  assert.equal(held.kind, 'server')
  assert.equal(held.pid, server.child.pid)
  for (const args of [['backup'], ['verify'], ['restore', copy], ['backup-cifrado', path.join(dir, 'x.enc')], ['restore-cifrado', path.join(dir, 'x.enc')]]) {
    const result = runCli(args, env)
    assert.equal(result.status, 1, args.join(' ') + ': ' + result.all)
    assert.match(result.all, /servidor/i, args.join(' '))
    assert.match(result.all, new RegExp(String(server.child.pid)), args.join(' '))
  }
  assert.equal((await readdir(data)).includes('backups'), false, 'nenhum backup foi criado')
  const free = runCli(['verify', copy], env)
  assert.equal(free.status, 0, free.all)
  assert.equal(readInstanceLock(data).pid, server.child.pid, 'a trava do servidor segue intacta')
})

test('AC-22: sem servidor, o CLI funciona e libera a trava; trava de CLI ativa impede o servidor de subir', async t => {
  const dir = await temp(t), data = path.join(dir, 'dados'), env = {ATLAS_DATA_DIR: data}
  await seedDatabase(data)
  const backup = runCli(['backup'], env)
  assert.equal(backup.status, 0, backup.all)
  assert.equal(existsSync(lockFile(data)), false)
  assert.equal(runCli(['verify'], env).status, 0)
  // CLI "em andamento": trava de CLI com PID vivo
  await writeFile(lockFile(data), JSON.stringify({host: os.hostname(), pid: process.pid, startedAt: new Date().toISOString(), kind: 'cli'}))
  const refused = await startServer(env, {expectStart: false})
  const exit = await refused.exit
  assert.equal(exit.code, 1)
  assert.match(refused.output(), /CLI/)
  assert.match(refused.output(), new RegExp(String(process.pid)))
  assert.equal(readInstanceLock(data).kind, 'cli')
  const cliRefused = runCli(['backup'], env)
  assert.equal(cliRefused.status, 1)
  assert.match(cliRefused.all, /CLI|opera/i)
})

test('AC-22: trava obsoleta de servidor: CLI e servidor pedem --recuperar-trava; com ele, seguem', async t => {
  const dir = await temp(t), data = path.join(dir, 'dados'), env = {ATLAS_DATA_DIR: data}
  await seedDatabase(data)
  await writeFile(lockFile(data), JSON.stringify({host: os.hostname(), pid: deadPid(), startedAt: '2026-01-01T00:00:00.000Z', kind: 'server'}))
  const refused = runCli(['backup'], env)
  assert.equal(refused.status, 1)
  assert.match(refused.all, /--recuperar-trava/)
  const ok = runCli(['backup', '--recuperar-trava'], env)
  assert.equal(ok.status, 0, ok.all)
  assert.equal(existsSync(lockFile(data)), false)
  await writeFile(lockFile(data), JSON.stringify({host: os.hostname(), pid: deadPid(), startedAt: '2026-01-01T00:00:00.000Z', kind: 'server'}))
  const server = await startServer(env, {args: ['--recuperar-trava']})
  own(t, server)
  assert.equal(readInstanceLock(data).pid, server.child.pid)
})

const signalOk = process.platform !== 'win32'
const skipWin = signalOk ? false : 'no Windows, SIGTERM/SIGINT enviados a um subprocesso o encerram à força (sem manipulador); o encerramento é testado pela função de desligamento'

const SETUP_READY = /^Primeiro acesso\. Código de configuração desta execução: \S+$/m
for (const signal of ['SIGTERM', 'SIGINT']) test('AC-24: ' + signal + ' desliga com segurança: banco sem -wal e com conteúdo, sem trava, saída 0', {skip: skipWin}, async t => {
  const dir = await temp(t), data = path.join(dir, 'dados')
  // B2R-02: espera a linha específica que o teste usa (o código de configuração) e registra a limpeza antes das asserções.
  const server = await startServer({ATLAS_DATA_DIR: data}, {ready: SETUP_READY, track: proc => own(t, proc)})
  assert.ok(existsSync(lockFile(data)))
  // Grava algo antes do sinal: o proprietário é criado pela rota de configuração (A-09).
  const setupCode = /Código de configuração desta execução: (\S+)/.exec(server.output())?.[1]
  assert.ok(setupCode, server.output())
  const setup = await fetch('http://127.0.0.1:' + server.port + '/api/hermes/setup', {method: 'POST', headers: {'content-type': 'application/json', 'x-atlas-request': '1'}, body: JSON.stringify({code: setupCode, username: 'dono-teste', password: 'senha-do-dono-12345'})})
  assert.equal(setup.status, 200)
  server.child.kill(signal)
  const {code} = await server.exit
  assert.equal(code, 0, server.output())
  assert.equal(existsSync(lockFile(data)), false, 'a trava foi removida')
  const wal = path.join(data, 'hermes.db-wal')
  assert.ok(!existsSync(wal) || statSync(wal).size === 0, 'sem -wal com conteúdo')
  const db = new DatabaseSync(path.join(data, 'hermes.db'), {readOnly: true})
  assert.equal(db.prepare('SELECT count(*) AS n FROM workspace').get().n, 1)
  assert.equal(db.prepare("SELECT count(*) AS n FROM users WHERE username = 'dono-teste'").get().n, 1, 'o dado gravado antes do sinal está no banco principal')
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
  db.close()
  assert.match(server.output(), /encerrad/i)
})

test('AC-24: gracefulStop (multiplataforma) para de aceitar, faz checkpoint TRUNCATE, fecha o banco e remove a trava', async t => {
  const {createApp, readConfig} = await import('../server/app.mjs')
  const {gracefulStop} = await import('../server/lifecycle.mjs')
  const dir = await temp(t), data = path.join(dir, 'dados')
  const config = readConfig({ATLAS_DATA_DIR: data, ATLAS_PORT: '0'})
  const lock = acquireInstanceLock(data, {kind: 'server'})
  const server = createApp(config)
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const {port} = server.address()
  const calls = []
  const db = server.hermes.repo.db, exec = db.exec.bind(db)
  db.exec = sql => { calls.push(sql); return exec(sql) }
  await gracefulStop(server, lock)
  assert.ok(calls.some(sql => /wal_checkpoint\(TRUNCATE\)/i.test(sql)), calls.join(';'))
  assert.equal(existsSync(lockFile(data)), false)
  const wal = path.join(data, 'hermes.db-wal')
  assert.ok(!existsSync(wal) || statSync(wal).size === 0)
  await assert.rejects(fetch('http://127.0.0.1:' + port + '/api/hermes/status'), 'não aceita mais conexões')
  await gracefulStop(server, lock) // idempotente
})
