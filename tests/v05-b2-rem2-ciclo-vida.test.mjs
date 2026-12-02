// B2R-01 (contrato único em server/persistence/closing.mjs): matriz do ciclo de vida da persistência no servidor real.
// A trava só é liberada se a persistência não foi aberta ou se o fechamento foi confirmado; em falha ou incerteza ela é
// mantida, o diagnóstico primário é preservado, a falha secundária é registrada e a saída é 1. Os contratos do Codex
// (docs/evidence/independent-reaudit*-v05-b2/) cobrem os mesmos pontos de forma independente e não são editados.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync, readFileSync, rmSync, existsSync, mkdirSync} from 'node:fs'
import {createServer} from 'node:net'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {gracefulStop} from '../server/lifecycle.mjs'
import {closeDatabase, releasable, STORAGE} from '../server/persistence/closing.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
// --import exige URL file: (no Windows, caminho absoluto dá ERR_UNSUPPORTED_ESM_URL_SCHEME).
const OBSERVE = pathToFileURL(fileURLToPath(new URL('./helpers/v05-b2-rem2-observar.mjs', import.meta.url))).href
const READY = /^Dados em .*$/m

async function run(t, {port = 0, data, faults = {}, signal = false}) {
  const trace = path.join(path.dirname(data), 'trace.txt')
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(ATLAS_|HERMES_|B2R_|NODE_OPTIONS$)/.test(key)))
  const child = spawn(process.execPath, ['--import', OBSERVE, 'server/index.mjs'], {cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'],
    env: {...env, ATLAS_DATA_DIR: data, ATLAS_PORT: String(port), ATLAS_HOST: '127.0.0.1', ATLAS_PERSISTENCE: 'on', ATLAS_GITHUB_MODE: 'demo', B2R_TRACE: trace, ...faults}})
  const closed = once(child, 'close')
  // A limpeza do filho é registrada antes de qualquer espera ou asserção (B2R-02).
  t.after(async () => { if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL'); await closed })
  let stderr = '', stdout = '', sent = false
  child.stderr.setEncoding('utf8').on('data', text => { stderr += text })
  child.stdout.setEncoding('utf8').on('data', text => { stdout += text; if (signal && !sent && READY.test(stdout.slice(0, stdout.lastIndexOf('\n') + 1))) { sent = true; child.kill('SIGTERM') } })
  const [status] = await closed
  const events = existsSync(trace) ? readFileSync(trace, 'utf8').trim().split('\n').filter(Boolean) : []
  return {status, stderr, events, lock: existsSync(path.join(data, 'hermes.lock'))}
}
const scratch = t => { const folder = mkdtempSync(path.join(tmpdir(), 'hermes-b2r01-')); t.after(() => rmSync(folder, {recursive: true, force: true, maxRetries: 10, retryDelay: 100})); return path.join(folder, 'dados') }
const busyPort = async t => { const reserved = createServer(); reserved.listen(0, '127.0.0.1'); await once(reserved, 'listening'); t.after(() => new Promise(resolve => reserved.close(resolve))); return reserved.address().port }
const released = r => r.events.includes('trava-liberada')
const closedBeforeRelease = r => r.events.indexOf('sqlite-fechado') >= 0 && r.events.indexOf('sqlite-fechado') < r.events.indexOf('trava-liberada')

const SIGNALS = process.platform !== 'win32'   // no Windows, SIGTERM de fora encerra o processo à força (C8)

// B2R-01a (reauditoria 3): a abertura que falha NÃO é "sem conexão SQLite". No Node 22.13.0 o handle fica retido e o
// fechamento explícito o libera ('sqlite-fechado' antes da liberação); no 24+ o próprio node:sqlite já o liberou e close()
// devolve "database is not open" (não registrado por este observador). A prova nativa detalhada está em
// tests/v05-b2-rem4-abertura-sqlite.test.mjs.
test('matriz · abertura que falha: fechamento confirmado antes de liberar a trava; diagnóstico preservado', {timeout: 20000}, async t => {
  const data = scratch(t); mkdirSync(path.join(data, 'hermes.db'), {recursive: true})   // o "banco" é uma pasta: open() falha
  const r = await run(t, {data})
  assert.equal(r.status, 1); assert.match(r.stderr, /unable to open database file/i)
  assert.deepEqual(r.events.filter(event => event !== 'sqlite-fechado'), ['trava-liberada'], JSON.stringify(r.events))
  assert.equal(r.events.at(-1), 'trava-liberada'); assert.equal(r.lock, false)
})

test('matriz · durante a abertura: erro original preservado; fechamento confirmado libera a trava', {timeout: 20000}, async t => {
  const r = await run(t, {data: scratch(t), faults: {B2R_INIT_FAIL: '1'}})
  assert.equal(r.status, 1); assert.match(r.stderr, /falha injetada na inicialização/)
  assert.deepEqual(r.events, ['sqlite-aberto', 'sqlite-fechado', 'trava-liberada']); assert.equal(r.lock, false)
})

test('matriz · durante a abertura com falha de fechamento: erros primário e secundário, trava mantida, saída 1', {timeout: 20000}, async t => {
  const r = await run(t, {data: scratch(t), faults: {B2R_INIT_FAIL: '1', B2R_CLOSE_FAIL: '1'}})
  assert.equal(r.status, 1); assert.match(r.stderr, /falha injetada na inicialização/); assert.match(r.stderr, /falha injetada de fechamento/)
  assert.ok(!released(r), JSON.stringify(r.events)); assert.equal(r.lock, true)
})

test('matriz · depois da abertura: fecha (confirmado) antes de liberar; com falha de fechamento mantém a trava', {timeout: 30000}, async t => {
  const ok = await run(t, {data: scratch(t), faults: {B2R_HUB_FAIL: '1'}})
  assert.equal(ok.status, 1); assert.match(ok.stderr, /falha injetada depois de abrir/)
  assert.ok(closedBeforeRelease(ok), JSON.stringify(ok.events)); assert.equal(ok.lock, false)
  const bad = await run(t, {data: scratch(t), faults: {B2R_HUB_FAIL: '1', B2R_CLOSE_FAIL: '1'}})
  assert.equal(bad.status, 1); assert.match(bad.stderr, /falha injetada depois de abrir/); assert.match(bad.stderr, /falha injetada de fechamento/)
  assert.ok(!released(bad), JSON.stringify(bad.events)); assert.equal(bad.lock, true)
})

test('matriz · escuta assíncrona (EADDRINUSE) e síncrona (porta inválida): fecha antes de liberar; com falha de fechamento mantém', {timeout: 40000}, async t => {
  const port = await busyPort(t)
  const busy = await run(t, {port, data: scratch(t)})
  assert.equal(busy.status, 1); assert.match(busy.stderr, /EADDRINUSE/); assert.ok(closedBeforeRelease(busy), JSON.stringify(busy.events))
  const bad = await run(t, {port, data: scratch(t), faults: {B2R_CLOSE_FAIL: '1'}})
  assert.equal(bad.status, 1); assert.match(bad.stderr, /EADDRINUSE/); assert.match(bad.stderr, /falha injetada de fechamento/)
  assert.ok(!released(bad)); assert.equal(bad.lock, true)
  const sync = await run(t, {port: -1, data: scratch(t)})
  assert.equal(sync.status, 1); assert.match(sync.stderr, /ERR_SOCKET_BAD_PORT|>= 0/); assert.ok(closedBeforeRelease(sync), JSON.stringify(sync.events)); assert.equal(sync.lock, false)
})

test('matriz · encerramento normal por sinal fecha antes de liberar; falha de fechamento mantém a trava e sai com 1', {timeout: 30000, skip: !SIGNALS && 'sinais externos encerram à força no Windows'}, async t => {
  const ok = await run(t, {data: scratch(t), signal: true})
  assert.equal(ok.status, 0, ok.stderr); assert.ok(closedBeforeRelease(ok), JSON.stringify(ok.events)); assert.equal(ok.lock, false)
  const bad = await run(t, {data: scratch(t), signal: true, faults: {B2R_CLOSE_FAIL: '1'}})
  assert.equal(bad.status, 1, bad.stderr); assert.ok(!released(bad), JSON.stringify(bad.events)); assert.equal(bad.lock, true)
  assert.match(bad.stderr, /falha injetada de fechamento/)
})

test('matriz · desligamento (unidade): sem confirmação não há liberação; com confirmação, fecha e depois libera', async () => {
  let freed = 0
  const failing = {close: done => done(), closeAllConnections() {}, shutdownStorage() { throw Object.assign(Error('fechamento do SQLite não confirmado'), {storage: STORAGE.CLOSE_FAILED}) }}
  await assert.rejects(gracefulStop(failing, {release() { freed++ }}), /não confirmado/)
  assert.equal(freed, 0)
  const order = []
  await gracefulStop({close: done => done(), closeAllConnections() {}, shutdownStorage() { order.push('fechado'); return STORAGE.CLOSED }}, {release() { order.push('liberada') }})
  assert.deepEqual(order, ['fechado', 'liberada'])
})

test('matriz · confirmação inconclusiva: só close() bem-sucedido ou "database is not open" confirmam; isOpen=true reprova', () => {
  const real = new DatabaseSync(':memory:')
  assert.deepEqual(closeDatabase(real), {state: STORAGE.CLOSED})
  assert.deepEqual(closeDatabase(real), {state: STORAGE.CLOSED}, 'fechar de novo devolve "database is not open" (já fechado)')
  assert.equal(closeDatabase({close() { throw Object.assign(Error('falha'), {code: 'ERR_SQLITE_ERROR'}) }}).state, STORAGE.CLOSE_FAILED)
  assert.equal(closeDatabase({close() { throw Object.assign(Error('database is not open'), {code: 'OUTRO'}) }}).state, STORAGE.CLOSE_FAILED, 'código diferente não confirma')
  assert.equal(closeDatabase({close() {}, isOpen: true}).state, STORAGE.CLOSE_FAILED, 'isOpen ainda verdadeiro')
  assert.equal(closeDatabase({close() {}, isOpen: false}).state, STORAGE.CLOSED)
  for (const state of [STORAGE.OPEN, STORAGE.CLOSE_FAILED, undefined, 'desconhecido']) assert.equal(releasable(state), false, String(state))
  for (const state of [STORAGE.NOT_OPENED, STORAGE.CLOSED]) assert.equal(releasable(state), true, state)
})
