// B2R-01a (terceira reauditoria): uma abertura SQLite que FALHA não prova ausência de handle nativo. No Node 22.13.0,
// sqlite3_open_v2 atribui o handle mesmo quando falha e o node:sqlite não o libera (src/node_sqlite.cc, DatabaseSync::Open);
// a partir do Node 24 o próprio Open() o fecha. Contrato (server/persistence/closing.mjs): a trava só é liberada em
// not-opened (nenhuma tentativa de abertura nativa) ou closed (fechamento confirmado). Estes testes usam o node:sqlite REAL:
// os observadores só registram as chamadas e sondam o handle com o close() original; a única falha sintética é a de
// fechamento, necessária para exercitar o caminho "não confirmado".
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync, readFileSync, rmSync, existsSync, mkdirSync, writeFileSync} from 'node:fs'
import {createServer} from 'node:net'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {openRepository} from '../server/persistence/repository.mjs'
import {releasable, STORAGE} from '../server/persistence/closing.mjs'
import {acquireInstanceLock, LOCK_NAME} from '../server/instance-lock.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const OBSERVE = pathToFileURL(fileURLToPath(new URL('./helpers/v05-b2-rem4-abertura.mjs', import.meta.url))).href
const notOpen = error => error?.code === 'ERR_INVALID_STATE' && error.message === 'database is not open'
const scratch = (t, name = 'dados') => {
  const folder = mkdtempSync(path.join(tmpdir(), 'hermes-b2r01a-'))
  t.after(() => rmSync(folder, {recursive: true, force: true, maxRetries: 10, retryDelay: 100}))
  return path.join(folder, name)
}
// Um diretório no lugar do arquivo do banco: sqlite3_open_v2 falha com "unable to open database file" nas três versões.
const blockedDatabase = t => { const data = scratch(t); mkdirSync(path.join(data, 'hermes.db'), {recursive: true}); return data }

// Observador em processo: registra cada conexão que passa por open(); opcionalmente faz close() falhar (sintético).
// probe(db) chama o close() ORIGINAL: true = havia handle aberto (e ele é fechado agora); false = "database is not open".
function observe(t, {closeFails = false} = {}) {
  const {open, close} = DatabaseSync.prototype
  const seen = []
  DatabaseSync.prototype.open = function (...args) { seen.push(this); return open.apply(this, args) }
  if (closeFails) DatabaseSync.prototype.close = function () { throw Error('falha sintética de fechamento') }
  const restore = () => { DatabaseSync.prototype.open = open; DatabaseSync.prototype.close = close }
  const probe = db => { try { close.call(db); return true } catch (error) { if (notOpen(error)) return false; throw error } }
  t.after(() => { restore(); for (const db of seen) try { close.call(db) } catch {} })
  return {seen, restore, probe}
}
const failureOf = fn => { try { fn() } catch (error) { return error } assert.fail('era esperada uma falha') }

// Caracterização do runtime, independente do produto: o handle fica retido depois de uma abertura que falha?
function runtimeRetainsHandle(t) {
  const dir = scratch(t, 'pasta')
  mkdirSync(dir)
  const db = new DatabaseSync(dir, {open: false})
  assert.throws(() => db.open(), {code: 'ERR_SQLITE_ERROR', message: 'unable to open database file'})
  try { db.close(); return true } catch (error) { assert.ok(notOpen(error), error.message); return false }
}

test('B2R-01a · runtime: caracterização nativa do handle após abertura que falha', t => {
  const retains = runtimeRetainsHandle(t)
  t.diagnostic(JSON.stringify({node: process.version, handleRetidoAposFalha: retains}))
  // Fonte: v22.13.0 não fecha o handle em Open(); v24.23.0 e v26.14.0 fecham (OnScopeLeave). Registrado, não exigido:
  // o contrato do produto abaixo é o mesmo em qualquer caso.
  if (process.version === 'v22.13.0') assert.equal(retains, true, 'o cenário da reauditoria deve se reproduzir no Node mínimo')
})

test('B2R-01a · abertura bem-sucedida: open() explícito, estado open, fechamento confirmado', t => {
  const obs = observe(t)
  const repo = openRepository(path.join(scratch(t), 'hermes.db'))
  assert.equal(obs.seen.length, 1, 'a abertura passa por DatabaseSync#open (construtor com {open: false})')
  assert.equal(repo.storage(), STORAGE.OPEN)
  assert.equal(repo.close(), STORAGE.CLOSED)
  assert.equal(obs.probe(obs.seen[0]), false, 'depois do fechamento confirmado não há handle nativo')
})

test('B2R-01a · falha sem alocação: nenhuma tentativa nativa de abertura → not-opened', t => {
  const obs = observe(t)
  const blocker = scratch(t, 'arquivo-comum')
  writeFileSync(blocker, 'não é pasta')
  const error = failureOf(() => openRepository(path.join(blocker, 'sub', 'hermes.db')))
  assert.equal(error.storage, STORAGE.NOT_OPENED)
  assert.equal(obs.seen.length, 0, 'not-opened só vale quando open() nunca foi chamado')
  assert.ok(releasable(error.storage))
})

test('B2R-01a · falha após alocação parcial: a abertura que falha é seguida de fechamento confirmado (estado closed, sem handle)', t => {
  const obs = observe(t)
  const data = blockedDatabase(t)
  const error = failureOf(() => openRepository(path.join(data, 'hermes.db')))
  assert.equal(error.code, 'ERR_SQLITE_ERROR'); assert.equal(error.message, 'unable to open database file', 'diagnóstico primário preservado')
  assert.equal(error.storage, STORAGE.CLOSED, 'falha de abertura não é ausência de recurso: o estado vem do fechamento confirmado')
  assert.equal(error.closeError, undefined)
  assert.equal(obs.seen.length, 1, 'a abertura foi tentada exatamente uma vez, por um objeto que o repositório mantém')
  assert.equal(obs.probe(obs.seen[0]), false, 'nenhum handle nativo permanece (sonda pelo close() original)')
  assert.throws(() => obs.seen[0].open(), {code: 'ERR_SQLITE_ERROR'}, 'uma nova abertura não encontra "database is already open"')
})

test('B2R-01a · encerramento não confirmado após abertura que falha: close-failed, trava não liberável, dois diagnósticos', t => {
  const obs = observe(t, {closeFails: true})
  const error = failureOf(() => openRepository(path.join(blockedDatabase(t), 'hermes.db')))
  obs.restore()
  assert.equal(error.message, 'unable to open database file', 'o erro de abertura continua sendo o primário')
  assert.equal(error.storage, STORAGE.CLOSE_FAILED)
  assert.equal(releasable(error.storage), false)
  assert.match(error.closeError?.message || '', /falha sintética de fechamento/, 'a falha de fechamento é anexada, não descartada')
  assert.equal(obs.seen.length, 1)
})

test('B2R-01a · contenção: sem confirmação a trava permanece efetiva contra aquisição concorrente e recuperação com o dono vivo', t => {
  const data = blockedDatabase(t)
  const lock = acquireInstanceLock(data, {kind: 'server'})
  t.after(() => { try { lock.release() } catch {} })
  const obs = observe(t, {closeFails: true})
  const error = failureOf(() => openRepository(path.join(data, 'hermes.db')))
  obs.restore()
  assert.equal(releasable(error.storage), false)
  assert.throws(() => acquireInstanceLock(data, {kind: 'server'}), {code: 'LOCK_HELD'})
  assert.throws(() => acquireInstanceLock(data, {kind: 'cli', recover: true}), {code: 'LOCK_HELD'}, 'recuperação recusada enquanto o dono vive')
  assert.ok(existsSync(path.join(data, LOCK_NAME)))
})

test('B2R-01a · falhas consecutivas de abertura: cada tentativa termina com fechamento confirmado e nenhum handle acumula', t => {
  const obs = observe(t)
  const file = path.join(blockedDatabase(t), 'hermes.db')
  for (let i = 0; i < 25; i++) {
    const error = failureOf(() => openRepository(file))
    assert.equal(error.storage, STORAGE.CLOSED, 'tentativa ' + i)
  }
  assert.equal(obs.seen.length, 25)
  assert.deepEqual(obs.seen.map(obs.probe), Array(25).fill(false))
  rmSync(file, {recursive: true})
  const repo = openRepository(file)
  assert.equal(repo.storage(), STORAGE.OPEN, 'removida a obstrução, a abertura volta a funcionar')
  assert.equal(repo.close(), STORAGE.CLOSED)
})

// ---- Servidor real (server/index.mjs) ----
async function run(t, {data, port = 0, faults = {}, args = []}) {
  const trace = path.join(path.dirname(data), 'trace-' + Math.random().toString(36).slice(2) + '.txt')
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(ATLAS_|HERMES_|B2R_|NODE_OPTIONS$)/.test(key)))
  const child = spawn(process.execPath, ['--import', OBSERVE, 'server/index.mjs', ...args], {cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'],
    env: {...env, ATLAS_DATA_DIR: data, ATLAS_PORT: String(port), ATLAS_HOST: '127.0.0.1', ATLAS_PERSISTENCE: 'on', ATLAS_GITHUB_MODE: 'demo', B2R_TRACE: trace, ...faults}})
  const closed = once(child, 'close')
  t.after(async () => { if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL'); await closed })
  let stderr = ''
  child.stderr.setEncoding('utf8').on('data', text => { stderr += text })
  child.stdout.resume()
  const [status] = await closed
  const events = existsSync(trace) ? readFileSync(trace, 'utf8').trim().split('\n').filter(Boolean) : []
  return {status, stderr, events, lock: existsSync(path.join(data, LOCK_NAME))}
}
const busyPort = async t => { const reserved = createServer(); reserved.listen(0, '127.0.0.1'); await once(reserved, 'listening'); t.after(() => new Promise(resolve => reserved.close(resolve))); return reserved.address().port }
const CONFIRMED = ['sqlite-fechado', 'sqlite-ja-fechado']
// Ordem exigida na abertura que falha: tentativa, falha, confirmação do fechamento, sonda sem handle, liberação.
function assertOpenFailureReleasedSafely(r) {
  assert.equal(r.status, 1, r.stderr)
  assert.match(r.stderr, /Não foi possível abrir o Hermes: unable to open database file/)
  assert.equal(r.events.length, 5, JSON.stringify(r.events))
  assert.deepEqual(r.events.slice(0, 2), ['sqlite-open', 'sqlite-open-falhou'])
  assert.ok(CONFIRMED.includes(r.events[2]), JSON.stringify(r.events))
  assert.deepEqual(r.events.slice(3), ['handles-abertos-na-liberacao=0', 'trava-liberada'])
  assert.equal(r.lock, false)
}

test('B2R-01a · servidor: abertura que falha confirma o fechamento antes de liberar a trava (sem handle na liberação)', {timeout: 20000}, async t => {
  const r = await run(t, {data: blockedDatabase(t)})
  assertOpenFailureReleasedSafely(r)
  t.diagnostic(JSON.stringify({node: process.version, confirmacao: r.events[2]}))
})

test('B2R-01a · servidor: fechamento não confirmado mantém a trava, preserva os dois diagnósticos e sai com 1; recuperação segura depois', {timeout: 40000}, async t => {
  const data = blockedDatabase(t)
  const bad = await run(t, {data, faults: {B2R_CLOSE_FAIL: '1'}})
  assert.equal(bad.status, 1)
  assert.match(bad.stderr, /Não foi possível abrir o Hermes: unable to open database file/)
  assert.match(bad.stderr, /Falha secundária ao fechar o SQLite: falha injetada de fechamento/)
  assert.match(bad.stderr, /Fechamento do SQLite não confirmado \(estado: close-failed\); a trava da instância foi mantida\..*--recuperar-trava/)
  assert.deepEqual(bad.events, ['sqlite-open', 'sqlite-open-falhou', 'sqlite-close-falhou'])
  assert.equal(bad.lock, true)
  // Tentativa concorrente/posterior sem confirmação explícita: recusada, trava intacta.
  const refused = await run(t, {data})
  assert.equal(refused.status, 1); assert.match(refused.stderr, /trava obsoleta/); assert.deepEqual(refused.events, []); assert.equal(refused.lock, true)
  // Recuperação: obstrução removida, --recuperar-trava com o processo anterior encerrado; o servidor abre o banco, e a falha de
  // escuta (porta ocupada) passa pelo encerramento controlado, que fecha antes de liberar.
  rmSync(path.join(data, 'hermes.db'), {recursive: true})
  const recovered = await run(t, {data, port: await busyPort(t), args: ['--recuperar-trava']})
  assert.equal(recovered.status, 1); assert.match(recovered.stderr, /EADDRINUSE/)
  // Os dois primeiros eventos são a remoção da trava obsoleta pela recuperação confirmada, antes de qualquer abertura.
  assert.deepEqual(recovered.events, ['handles-abertos-na-liberacao=0', 'trava-liberada', 'sqlite-open', 'sqlite-open-ok', 'sqlite-fechado', 'handles-abertos-na-liberacao=0', 'trava-liberada'])
  assert.equal(recovered.lock, false)
})

test('B2R-01a · servidor: falhas consecutivas de abertura liberam a trava a cada vez, sem trava obsoleta nem handle', {timeout: 40000}, async t => {
  const data = blockedDatabase(t)
  for (let i = 0; i < 3; i++) assertOpenFailureReleasedSafely(await run(t, {data}))
})
