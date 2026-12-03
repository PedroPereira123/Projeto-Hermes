import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import test from 'node:test'
import {fileURLToPath} from 'node:url'
import {acquireInstanceLock} from '../../../server/instance-lock.mjs'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const observer = new URL('./observar-abertura.mjs', import.meta.url).href
const traceOf = file => existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n') : []

function runServer(t, data, trace, {resume, recover = false} = {}) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) =>
    !/^(ATLAS_|HERMES_|GITHUB_|GH_TOKEN$|AUDIT_|NODE_OPTIONS$)/i.test(name)))
  const child = spawn(process.execPath, ['--import', observer, 'server/index.mjs', ...(recover ? ['--recuperar-trava'] : [])], {
    cwd: root, stdio: ['ignore', 'ignore', 'pipe'],
    env: {...env, ATLAS_DATA_DIR: data, ATLAS_PERSISTENCE: 'on', ATLAS_GITHUB_MODE: 'demo',
      ATLAS_HOST: '127.0.0.1', ATLAS_PORT: '-1', AUDIT_TRACE: trace, ...(resume ? {AUDIT_RESUME: resume} : {})}
  })
  const exited = once(child, 'close')
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
    await exited
  })
  let stderr = ''
  child.stderr.setEncoding('utf8').on('data', text => { stderr += text })
  return {child, exited, stderr: () => stderr}
}

test('abertura recusada confirma a conexão real antes de remover a trava', {timeout: 20000}, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'hermes-reaudit4-'))
  t.after(() => rmSync(dir, {recursive: true, force: true, maxRetries: 5, retryDelay: 100}))
  const trace = join(dir, 'trace')
  mkdirSync(join(dir, 'hermes.db'))
  const server = runServer(t, dir, trace)
  assert.deepEqual(await server.exited, [1, null])
  assert.match(server.stderr(), /Não foi possível abrir o Hermes: unable to open database file/)
  const events = traceOf(trace)
  assert.equal(events.length, 3, JSON.stringify(events))
  assert.equal(events[0], 'abertura-falhou')
  assert.ok(['fechado', 'já-fechado'].includes(events[1]))
  assert.equal(events[2], 'remoção:confirmado')
  assert.equal(existsSync(join(dir, 'hermes.lock')), false)
  t.diagnostic(process.version + ': ' + events.join(' → '))
})

test('close-failed recusa recuperação com o dono vivo e permite recuperação após saída', {timeout: 25000}, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'hermes-reaudit4-'))
  t.after(() => rmSync(dir, {recursive: true, force: true, maxRetries: 5, retryDelay: 100}))
  const database = join(dir, 'hermes.db'), lock = join(dir, 'hermes.lock')
  const trace = join(dir, 'trace'), resume = join(dir, 'resume')
  mkdirSync(database)
  const server = runServer(t, dir, trace, {resume})
  const deadline = Date.now() + 9000
  while (!traceOf(trace).includes('fechamento-injetado') && server.child.exitCode === null && Date.now() < deadline) await delay(15)
  assert.deepEqual(traceOf(trace), ['abertura-falhou', 'fechamento-injetado'])
  assert.equal(JSON.parse(readFileSync(lock, 'utf8')).pid, server.child.pid)
  assert.throws(() => acquireInstanceLock(dir, {kind: 'cli'}), {code: 'LOCK_HELD'})
  assert.throws(() => acquireInstanceLock(dir, {kind: 'cli', recover: true}), {code: 'LOCK_HELD'})
  writeFileSync(resume, '')
  assert.deepEqual(await server.exited, [1, null])
  const error = server.stderr()
  assert.match(error, /Não foi possível abrir o Hermes: unable to open database file/)
  assert.match(error, /Falha secundária ao fechar o SQLite: fechamento sintético recusado/)
  assert.match(error, /estado: close-failed.*--recuperar-trava/)
  assert.deepEqual(traceOf(trace), ['abertura-falhou', 'fechamento-injetado'])
  assert.equal(JSON.parse(readFileSync(lock, 'utf8')).pid, server.child.pid)
  assert.throws(() => acquireInstanceLock(dir, {kind: 'cli'}), {code: 'LOCK_STALE'})
  rmSync(database, {recursive: true})
  const recoveryTrace = join(dir, 'recovery')
  const recovered = runServer(t, dir, recoveryTrace, {recover: true})
  assert.deepEqual(await recovered.exited, [1, null])
  assert.match(recovered.stderr(), /Não foi possível escutar/)
  assert.deepEqual(traceOf(recoveryTrace), ['remoção:sem-abertura', 'abertura-ok', 'fechado', 'remoção:confirmado'])
  assert.equal(existsSync(lock), false)
  t.diagnostic('dono vivo: LOCK_HELD; dono encerrado: LOCK_STALE; recuperação explícita aprovada')
})
