// B2R/C · R1: recuperação de trava obsoleta serializada (B2-INF-03), trava vazia ocupada, liberação que não engole falha.
// Intercalações forçadas de modo determinístico: dentro do processo, por interceptação da remoção e por ganchos (hooks) da
// trava; entre processos reais, por barreira (tests/helpers/v05-b2-c-pausa.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
import {syncBuiltinESMExports} from 'node:module'
import {mkdtemp, writeFile, rm, readdir} from 'node:fs/promises'
import {existsSync, readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {acquireInstanceLock, readInstanceLock} from '../server/instance-lock.mjs'
import {spawnNode, until, RECUPERAR} from './helpers/v05-b2-c-rem.mjs'

const owned = new WeakMap()
const own = (t, proc) => { owned.set(t, [...(owned.get(t) || []), proc]); return proc }
const temp = async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'hermes-c-rec-'))
  t.after(async () => {
    for (const proc of owned.get(t) || []) { if (proc.child.exitCode === null && proc.child.signalCode === null) proc.child.kill('SIGKILL'); await proc.exit }
    await rm(dir, {recursive: true, force: true, maxRetries: 10, retryDelay: 200})
  })
  return dir
}
const lockFile = dir => path.join(dir, 'hermes.lock')
const recoveryFile = dir => path.join(dir, 'hermes.lock.recuperacao')
const HOST = os.hostname()
// PIDs: 4001 e 4002 "vivos" nos testes de unidade (isAlive injetado). Os "mortos" são PIDs de processos que acabaram de
// terminar (revisão interna E2-02): o teste com processos reais usa o pidAlive real, e um PID fixo como 999 pode existir.
const exitedPid = () => spawnSync(process.execPath, ['-e', '']).pid
const DEAD = exitedPid(), DEAD2 = exitedPid()
const isAlive = pid => pid === 4001 || pid === 4002 || pid === 4003
const STALE = {host: HOST, pid: DEAD, startedAt: '2026-01-01T00:00:00.000Z', kind: 'server'}
const opts = (pid, extra = {}) => ({kind: 'cli', recover: true, pid, host: HOST, isAlive, ...extra})
const writeStale = dir => writeFile(lockFile(dir), JSON.stringify(STALE))
const ioError = (code, what) => () => { throw Object.assign(Error(code + ': falha sintética de ' + what), {code}) }

// Intercepta a remoção de hermes.lock (rmSync ou unlinkSync) na primeira chamada; vale para qualquer versão do módulo.
function interceptRemoval(t, before) {
  const real = {rmSync: fs.rmSync, unlinkSync: fs.unlinkSync}
  let fired = false
  for (const name of Object.keys(real)) fs[name] = function (file, ...rest) {
    if (!fired && path.basename(String(file)) === 'hermes.lock') { fired = true; before() }
    return real[name].call(this, file, ...rest)
  }
  syncBuiltinESMExports()
  const restore = () => { Object.assign(fs, real); syncBuiltinESMExports() }
  t.after(restore)
  return restore
}

test('INF-03: uma segunda recuperação completa no instante em que a primeira vai remover a trava obsoleta não produz dois donos', async t => {
  const dir = await temp(t)
  await writeStale(dir)
  let second = null
  const restore = interceptRemoval(t, () => {
    try { second = {lock: acquireInstanceLock(dir, opts(4002))} } catch (error) { second = {error} }
  })
  let first
  try { first = acquireInstanceLock(dir, opts(4001)) } catch (error) { first = {error} } finally { restore() }
  const holders = [first.path ? first : null, second?.lock].filter(Boolean)
  const errors = [first.error, second?.error].filter(Boolean).map(error => error.code)
  assert.equal(holders.length, 1, 'exatamente um dono; erros: ' + errors.join(','))
  const current = readInstanceLock(dir)
  const [winner] = holders
  assert.equal(current.pid, winner.info.pid, 'o arquivo de trava pertence ao único dono')
  if (second?.error) assert.equal(second.error.code, 'LOCK_RECOVERING', 'a recuperação simultânea é recusada como "em andamento"')
  for (const holder of holders) holder.release()
  assert.deepEqual((await readdir(dir)).sort(), [], 'sem trava de recuperação nem temporários residuais')
})

test('INF-03: recuperação que termina entre a leitura da trava obsoleta e a trava de recuperação da outra faz a outra recusar sem tocar a trava nova', async t => {
  const dir = await temp(t)
  await writeStale(dir)
  let second
  const hooks = {'recuperacao:antes': () => { if (!second) second = acquireInstanceLock(dir, opts(4002)) }}
  assert.throws(() => acquireInstanceLock(dir, opts(4001, {hooks})), error => error.code === 'LOCK_HELD' && /4002/.test(error.message))
  assert.equal(readInstanceLock(dir).pid, 4002, 'a trava nova permanece intacta')
  assert.equal(existsSync(recoveryFile(dir)), false)
  second.release()
})

test('INF-03: com a trava de recuperação detida, outra recuperação é recusada ("em andamento") e a trava principal não é tocada', async t => {
  const dir = await temp(t)
  await writeStale(dir)
  let refused
  const hooks = {'recuperacao:adquirida': () => {
    assert.throws(() => acquireInstanceLock(dir, opts(4002)), error => { refused = error; return error.code === 'LOCK_RECOVERING' })
    assert.deepEqual(readInstanceLock(dir), STALE)
  }}
  const lock = acquireInstanceLock(dir, opts(4001, {hooks}))
  assert.ok(refused)
  assert.match(refused.message, /recuperação/i)
  assert.equal(readInstanceLock(dir).pid, 4001)
  assert.equal(existsSync(recoveryFile(dir)), false, 'a trava de recuperação é liberada ao fim')
  lock.release()
})

test('INF-03: aquisição comum durante a recuperação (depois de remover a obsoleta) vence; a recuperação recusa sem remover a trava nova', async t => {
  const dir = await temp(t)
  await writeStale(dir)
  let plain
  const hooks = {'recuperacao:removida': () => { plain = acquireInstanceLock(dir, {kind: 'server', pid: 4003, host: HOST, isAlive}) }}
  assert.throws(() => acquireInstanceLock(dir, opts(4001, {hooks})), error => error.code === 'LOCK_HELD')
  assert.equal(readInstanceLock(dir).pid, 4003)
  assert.equal(existsSync(recoveryFile(dir)), false)
  plain.release()
})

test('INF-03: trava de recuperação obsoleta (processo morto), de outro host ou ilegível: recusa conservadora com procedimento manual; nada é removido', async t => {
  const dir = await temp(t)
  await writeStale(dir)
  for (const content of [JSON.stringify({...STALE, pid: DEAD2}), JSON.stringify({...STALE, host: 'outra-maquina', pid: 4001}), 'lixo']) {
    await writeFile(recoveryFile(dir), content)
    assert.throws(() => acquireInstanceLock(dir, opts(4001)), error => error.code === 'LOCK_RECOVERY_STALE' && /README/.test(error.message) && /hermes\.lock\.recuperacao/.test(error.message))
    assert.equal(readFileSync(recoveryFile(dir), 'utf8'), content)
    assert.deepEqual(readInstanceLock(dir), STALE)
  }
  // Recuperação viva de outro processo: "em andamento".
  await writeFile(recoveryFile(dir), JSON.stringify({...STALE, pid: 4002, kind: 'cli'}))
  assert.throws(() => acquireInstanceLock(dir, opts(4001)), error => error.code === 'LOCK_RECOVERING')
  // Trava de recuperação vazia (fallback sem hard link em andamento): ocupada.
  await writeFile(recoveryFile(dir), '')
  assert.throws(() => acquireInstanceLock(dir, opts(4001)), error => error.code === 'LOCK_RECOVERING')
  assert.deepEqual(readInstanceLock(dir), STALE)
})

test('INF-03: trava principal vazia é tratada como OCUPADA (nunca "remova manualmente"), com ou sem recuperação', async t => {
  const dir = await temp(t)
  await writeFile(lockFile(dir), '')
  for (const recover of [false, true]) assert.throws(() => acquireInstanceLock(dir, opts(4001, {recover})), error => {
    assert.equal(error.code, 'LOCK_BUSY')
    assert.doesNotMatch(error.message, /remova/i)
    return true
  })
  assert.equal(readFileSync(lockFile(dir), 'utf8'), '')
})

test('INF-03: falhas injetadas de link, write e unlink: erro relatado, trava obsoleta preservada, sem trava de recuperação nem temporários', async t => {
  const dir = await temp(t)
  await writeStale(dir)
  // link falha (EIO) ao publicar a trava de recuperação
  assert.throws(() => acquireInstanceLock(dir, opts(4001, {io: {linkSync: ioError('EIO', 'link')}})), /EIO/)
  assert.deepEqual(readInstanceLock(dir), STALE)
  assert.deepEqual((await readdir(dir)).sort(), ['hermes.lock'])
  // write falha no temporário
  assert.throws(() => acquireInstanceLock(dir, opts(4001, {io: {writeSync: ioError('ENOSPC', 'write')}})), /ENOSPC/)
  assert.deepEqual((await readdir(dir)).sort(), ['hermes.lock'])
  // unlink da trava obsoleta falha (EBUSY): a recuperação libera a própria trava de recuperação e relata
  const realUnlink = fs.unlinkSync
  const io = {unlinkSync: file => { if (path.basename(file) === 'hermes.lock') ioError('EBUSY', 'unlink')(); return realUnlink(file) }}
  assert.throws(() => acquireInstanceLock(dir, opts(4001, {io})), /EBUSY/)
  assert.deepEqual(readInstanceLock(dir), STALE)
  assert.deepEqual((await readdir(dir)).sort(), ['hermes.lock'])
  // sem falhas, recupera
  const lock = acquireInstanceLock(dir, opts(4001))
  assert.equal(readInstanceLock(dir).pid, 4001)
  lock.release()
  assert.deepEqual(await readdir(dir), [])
})

test('INF-03: sem hard link (EPERM no link) a trava é criada por "wx" com conteúdo completo; falha de write no fallback não deixa trava vazia', async t => {
  const dir = await temp(t)
  const lock = acquireInstanceLock(dir, {kind: 'server', io: {linkSync: ioError('EPERM', 'link')}})
  assert.equal(readInstanceLock(dir).pid, process.pid)
  lock.release()
  assert.deepEqual(await readdir(dir), [])
  let writes = 0
  const realWrite = fs.writeSync
  const io = {linkSync: ioError('EPERM', 'link'), writeSync: (...args) => { if (++writes === 2) ioError('ENOSPC', 'write')(); return realWrite(...args) }}
  assert.throws(() => acquireInstanceLock(dir, {kind: 'server', io}), /ENOSPC/)
  assert.deepEqual(await readdir(dir), [], 'a trava criada pela própria operação e não preenchida é removida')
})

test('INF-03: liberação não engole falha de remoção e nunca remove trava alheia', async t => {
  const dir = await temp(t)
  const realUnlink = fs.unlinkSync
  let failing = true
  const io = {unlinkSync: file => { if (failing && path.basename(file) === 'hermes.lock') ioError('EBUSY', 'unlink')(); return realUnlink(file) }}
  const lock = acquireInstanceLock(dir, {kind: 'cli', io})
  assert.throws(() => lock.release(), /EBUSY/)
  assert.equal(readInstanceLock(dir).pid, process.pid, 'a trava continua lá e o erro foi relatado')
  failing = false
  assert.equal(lock.release(), true, 'nova tentativa remove')
  assert.equal(existsSync(lockFile(dir)), false)
  const other = acquireInstanceLock(dir, {kind: 'cli'})
  await writeFile(lockFile(dir), JSON.stringify({...STALE, pid: 1}))
  assert.equal(other.release(), false)
  assert.equal(readInstanceLock(dir).pid, 1)
})

test('INF-03: falha ao liberar a trava de recuperação desfaz a aquisição (libera a principal) e relata', async t => {
  const dir = await temp(t)
  await writeStale(dir)
  const realUnlink = fs.unlinkSync
  const io = {unlinkSync: file => { if (path.basename(file) === 'hermes.lock.recuperacao') ioError('EBUSY', 'unlink')(); return realUnlink(file) }}
  assert.throws(() => acquireInstanceLock(dir, opts(4001, {io})), /EBUSY/)
  assert.equal(existsSync(lockFile(dir)), false, 'a trava principal adquirida é liberada; nenhum dono sem alça')
})

test('INF-03: a pasta removida entre a criação e a publicação (limpeza de outra operação) é recriada e a aquisição segue', async t => {
  const dir = await temp(t), data = path.join(dir, 'dados')
  let once = false
  const hooks = {'publicar:antes': () => { if (!once) { once = true; fs.rmdirSync(data) } }}
  const lock = acquireInstanceLock(data, {kind: 'server', hooks})
  assert.equal(readInstanceLock(data).pid, process.pid)
  lock.release()
})

test('INF-03 (processos reais): recuperação pausada antes de remover a trava obsoleta; a outra recuperação é recusada; exatamente um dono', async t => {
  const dir = await temp(t), data = path.join(dir, 'dados'), barrier = path.join(dir, 'barreira'), release = path.join(dir, 'liberar')
  fs.mkdirSync(data); fs.mkdirSync(barrier)
  await writeStale(data)
  const a = own(t, spawnNode(RECUPERAR, [data, release], {}, {pause: {dir: barrier, op: 'remover-trava'}}))
  await until(() => existsSync(path.join(barrier, 'pausado')) || a.child.exitCode !== null, 'recuperação A pausada')
  assert.ok(existsSync(path.join(barrier, 'pausado')), a.output())
  const b = own(t, spawnNode(RECUPERAR, [data, release], {}))
  await until(() => /ACQUIRED|REFUSED/.test(b.output()) || b.child.exitCode !== null, 'resultado de B')
  await writeFile(path.join(barrier, 'seguir'), '')
  await until(() => /ACQUIRED|REFUSED/.test(a.output()) || a.child.exitCode !== null, 'resultado de A')
  const outputs = [a.output(), b.output()]
  assert.equal(outputs.filter(out => out.includes('ACQUIRED')).length, 1, outputs.join(' | '))
  assert.match(b.output(), /REFUSED LOCK_RECOVERING/)
  const holder = readInstanceLock(data)
  assert.equal(holder.pid, a.child.pid)
  await writeFile(release, '')
  await Promise.all([a.exit, b.exit])
  assert.deepEqual(await readdir(data), [])
})
