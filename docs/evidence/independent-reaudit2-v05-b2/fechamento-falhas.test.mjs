import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import test from 'node:test'

const observer = fileURLToPath(new URL('./falhas-sqlite-observador.mjs', import.meta.url))

async function run(t, scenario) {
  const folder = mkdtempSync(join(tmpdir(), 'hermes-reaudit2-sqlite-'))
  const data = join(folder, 'data'), trace = join(folder, 'trace')
  const db = join(data, 'hermes.db')
  const port = scenario === 'listen-invalid-port' ? '-1' : '0'
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
    !/^(ATLAS_|HERMES_|GITHUB_|GH_TOKEN$|NODE_OPTIONS$)/i.test(key)))
  if (scenario === 'open-denied') mkdirSync(db, {recursive: true})
  const child = spawn(process.execPath, ['--import', observer, 'server/index.mjs'], {
    env: {...env, ATLAS_DATA_DIR: data, ATLAS_PORT: port, ATLAS_HOST: '127.0.0.1',
      ATLAS_PERSISTENCE: 'on', ATLAS_GITHUB_MODE: 'demo', AUDIT_TRACE: trace, AUDIT_SCENARIO: scenario},
    stdio: ['ignore', 'pipe', 'pipe']
  })
  const exited = once(child, 'close')
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
    await exited
    rmSync(folder, {recursive: true, force: true, maxRetries: 5, retryDelay: 50})
  })
  let stderr = '', stdout = '', signaled = false
  child.stderr.setEncoding('utf8').on('data', part => { stderr += part })
  child.stdout.setEncoding('utf8').on('data', part => {
    stdout += part
    if (scenario.startsWith('signal-') && !signaled && /^Dados em .+\n/m.test(stdout)) {
      signaled = true
      child.kill('SIGTERM')
    }
  })
  const [status] = await exited
  const events = existsSync(trace) ? readFileSync(trace, 'utf8').trim().split('\n') : []
  return {status, stderr, events, lock: existsSync(join(data, 'hermes.lock')), dbIsDirectory: statSync(db, {throwIfNoEntry: false})?.isDirectory()}
}

test('falha sem conexão SQLite aberta conserva o diagnóstico e libera a trava', {timeout: 15000}, async t => {
  const result = await run(t, 'open-denied')
  assert.equal(result.status, 1, JSON.stringify(result))
  assert.match(result.stderr, /unable to open database file/i)
  assert.deepEqual(result.events, ['trava-liberada'])
  assert.equal(result.lock, false)
  assert.equal(result.dbIsDirectory, true)
})

test('falha síncrona de escuta encerra SQLite antes de liberar a trava', {timeout: 15000}, async t => {
  const result = await run(t, 'listen-invalid-port')
  assert.equal(result.status, 1)
  assert.match(result.stderr, /ERR_SOCKET_BAD_PORT|bad port|>= 0/i)
  assert.deepEqual(result.events, ['sqlite-fechado', 'trava-liberada'], JSON.stringify(result))
  assert.equal(result.lock, false)
})

test('falha na inicialização preserva erro original se o fechamento tem sucesso', {timeout: 15000}, async t => {
  const result = await run(t, 'init-close-ok')
  assert.equal(result.status, 1)
  assert.match(result.stderr, /falha sintética da inicialização SQLite/)
  assert.deepEqual(result.events, ['sqlite-aberto', 'sqlite-fechado', 'trava-liberada'])
  assert.equal(result.lock, false)
})

test('falha na inicialização preserva erro original e retém trava se fechar também falhar', {timeout: 15000}, async t => {
  const result = await run(t, 'init-close-falha')
  assert.equal(result.status, 1)
  assert.match(result.stderr, /falha sintética da inicialização SQLite/, JSON.stringify(result))
  assert.match(result.stderr, /falha sintética de fechamento SQLite/)
  assert.equal(result.lock, true, JSON.stringify(result))
  assert.ok(!result.events.includes('trava-liberada'))
})

test('SIGTERM normal fecha SQLite antes de soltar a trava', {timeout: 15000, skip: process.platform === 'win32'}, async t => {
  const result = await run(t, 'signal-ok')
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(result.events, ['sqlite-fechado', 'trava-liberada'])
  assert.equal(result.lock, false)
})

test('SIGTERM mantém a trava quando fechamento e sonda falham por motivos distintos', {timeout: 15000, skip: process.platform === 'win32'}, async t => {
  const result = await run(t, 'signal-probe-falha')
  assert.equal(result.status, 1, JSON.stringify(result))
  assert.equal(result.lock, true, JSON.stringify(result))
  assert.ok(!result.events.includes('trava-liberada'))
})
