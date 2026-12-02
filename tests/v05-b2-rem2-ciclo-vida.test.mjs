// B2R-01: em todo caminho excepcional de inicialização, o SQLite é fechado (e o fechamento confirmado) ANTES de liberar a
// trava da instância (R1); se a limpeza falhar, a trava é mantida, o diagnóstico original é preservado e o processo sai com 1.
// O teste independente do Codex (docs/evidence/independent-reaudit-v05-b2/ordem-falha-listen.test.mjs) cobre o EADDRINUSE nominal.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync, readFileSync, rmSync, existsSync} from 'node:fs'
import {createServer} from 'node:net'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {openRepository} from '../server/persistence/repository.mjs'
import {gracefulStop, confirmClosed} from '../server/lifecycle.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const OBSERVE = fileURLToPath(new URL('./helpers/v05-b2-rem2-observar.mjs', import.meta.url))

async function run(t, {port, data, closeFail = false}) {
  const folder = path.dirname(data), trace = path.join(folder, 'trace.txt')
  const child = spawn(process.execPath, ['--import', OBSERVE, 'server/index.mjs'], {cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe'],
    env: {...process.env, ATLAS_DATA_DIR: data, ATLAS_PORT: String(port), ATLAS_HOST: '127.0.0.1', ATLAS_PERSISTENCE: 'on', ATLAS_GITHUB_MODE: 'demo',
      B2R_TRACE: trace, B2R_CLOSE_FAIL: closeFail ? '1' : '', ATLAS_RECUPERAR_TRAVA: ''}})
  // A limpeza do filho é registrada antes de qualquer asserção (B2R-02).
  t.after(() => { if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL') })
  let stderr = ''
  child.stderr.setEncoding('utf8').on('data', text => { stderr += text })
  const [status] = await once(child, 'close')
  const events = existsSync(trace) ? readFileSync(trace, 'utf8').trim().split('\n').filter(Boolean) : []
  return {status, stderr, events, lockExists: existsSync(path.join(data, 'hermes.lock'))}
}
const scratch = t => { const folder = mkdtempSync(path.join(tmpdir(), 'hermes-b2r01-')); t.after(() => rmSync(folder, {recursive: true, force: true, maxRetries: 10, retryDelay: 100})); return folder }
const busyPort = async t => { const reserved = createServer(); reserved.listen(0, '127.0.0.1'); await once(reserved, 'listening'); t.after(() => new Promise(resolve => reserved.close(resolve))); return reserved.address().port }

test('B2R-01: falha de escuta com fechamento que não acontece mantém a trava e preserva o diagnóstico original', {timeout: 20000}, async t => {
  const data = path.join(scratch(t), 'dados')
  const result = await run(t, {port: await busyPort(t), data, closeFail: true})
  assert.equal(result.status, 1, result.stderr)
  assert.match(result.stderr, /EADDRINUSE/, 'diagnóstico original preservado')
  assert.match(result.stderr, /trava .*mantida/i, result.stderr)
  assert.ok(!result.events.includes('trava-liberada'), JSON.stringify(result.events))
  assert.equal(result.lockExists, true, 'a exclusão operacional continua')
})

test('B2R-01: falha na inicialização depois de abrir o banco fecha o SQLite antes de liberar a trava', {timeout: 20000}, async t => {
  const data = path.join(scratch(t), 'dados')
  // Banco válido na versão atual, mas sem a tabela que a ponte consulta ao ser criada: createApp falha depois de abrir o banco.
  openRepository(path.join(data, 'hermes.db')).close()
  const db = new DatabaseSync(path.join(data, 'hermes.db')); db.exec('DROP TABLE keys'); db.close()
  const result = await run(t, {port: 0, data})
  assert.equal(result.status, 1, result.stderr)
  assert.match(result.stderr, /Não foi possível abrir o Hermes/, result.stderr)
  const closed = result.events.indexOf('sqlite-fechado'), released = result.events.indexOf('trava-liberada')
  assert.ok(closed >= 0 && released > closed, JSON.stringify(result.events))
  assert.equal(result.lockExists, false)
})

test('B2R-01: falha na inicialização com fechamento que não acontece mantém a trava', {timeout: 20000}, async t => {
  const data = path.join(scratch(t), 'dados')
  openRepository(path.join(data, 'hermes.db')).close()
  const db = new DatabaseSync(path.join(data, 'hermes.db')); db.exec('DROP TABLE keys'); db.close()
  const result = await run(t, {port: 0, data, closeFail: true})
  assert.equal(result.status, 1, result.stderr)
  assert.match(result.stderr, /Não foi possível abrir o Hermes/)
  assert.ok(!result.events.includes('trava-liberada'), JSON.stringify(result.events))
  assert.equal(result.lockExists, true)
})

test('B2R-01: desligamento por sinal não libera a trava se a persistência não fechar', async () => {
  let released = 0
  const server = {close: done => done(), closeAllConnections() {}, shutdownStorage() { throw Error('banco ainda aberto') }}
  await assert.rejects(gracefulStop(server, {release() { released++ }}), /banco ainda aberto/)
  assert.equal(released, 0)
  let order = []
  const ok = {close: done => done(), closeAllConnections() {}, shutdownStorage() { order.push('fechado') }}
  await gracefulStop(ok, {release() { order.push('liberada') }})
  assert.deepEqual(order, ['fechado', 'liberada'])
})

test('B2R-01: confirmClosed distingue banco fechado de banco ainda aberto', () => {
  const db = new DatabaseSync(':memory:')
  assert.throws(() => confirmClosed(db), /continua aberto/)
  db.close()
  assert.doesNotThrow(() => confirmClosed(db))
})
