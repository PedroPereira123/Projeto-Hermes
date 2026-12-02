// B2R/C · R1: exclusão operacional da CLI sobre a instância (B2-INF-01 pasta inexistente, B2-INF-02 escritores sem trava).
// Concorrência entre processos reais com barreira explícita (tests/helpers/v05-b2-c-pausa.mjs): nada depende de tempo ou sorte.
import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import {mkdtemp, mkdir, writeFile, rm, readdir} from 'node:fs/promises'
import {existsSync, readFileSync} from 'node:fs'
import * as lockModule from '../server/instance-lock.mjs'
import {openRepository} from '../server/persistence/repository.mjs'
import {createAuth} from '../server/auth/auth.mjs'
import {startServer, runCli} from './helpers/v05-b2-c.mjs'
import {spawnCli, until} from './helpers/v05-b2-c-rem.mjs'

const {readInstanceLock} = lockModule
const withInstanceLock = lockModule.withInstanceLock

// Windows (566307a): a limpeza encerra antes os processos do teste e aguarda a saída; só então apaga a pasta.
const owned = new WeakMap()
const own = (t, proc) => { owned.set(t, [...(owned.get(t) || []), proc]); return proc }
const temp = async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'hermes-c-excl-'))
  t.after(async () => {
    for (const proc of owned.get(t) || []) { if (proc.child.exitCode === null && proc.child.signalCode === null) proc.child.kill('SIGKILL'); await proc.exit }
    await rm(dir, {recursive: true, force: true, maxRetries: 10, retryDelay: 200})
  })
  return dir
}
const lockFile = dir => path.join(dir, 'hermes.lock')
const OWNER = {username: 'dono-teste', password: 'senha-original-12345'}

// Banco com proprietário sintético; devolve uma cópia autocontida feita por backup.
async function seeded(dir) {
  await mkdir(dir, {recursive: true})
  const repo = openRepository(path.join(dir, 'hermes.db'))
  try {
    const auth = createAuth(repo)
    await auth.createOwner({code: auth.setupCode, ...OWNER})
    return repo.backup('rem-c')
  } finally { repo.close() }
}
const passwordHash = dir => {
  const repo = openRepository(path.join(dir, 'hermes.db'))
  try { return repo.one('SELECT password_hash FROM users WHERE username = ?', OWNER.username).password_hash } finally { repo.close() }
}

// ---------- B2-INF-01: pasta de dados inexistente ----------

test('INF-01: withInstanceLock existe e é exportada (interface R1)', () => {
  assert.equal(typeof withInstanceLock, 'function')
})

test('INF-01: restore para pasta inexistente cria a pasta e segura a trava até instalar; servidor e outro restore são recusados nesse intervalo', async t => {
  const dir = await temp(t), source = path.join(dir, 'origem'), data = path.join(dir, 'nova', 'dados'), barrier = path.join(dir, 'barreira')
  const backup = await seeded(source)
  await mkdir(barrier)
  const env = {ATLAS_DATA_DIR: data}
  const restore = own(t, spawnCli(['restore', backup], env, {pause: {dir: barrier, op: 'instalar'}}))
  await until(() => existsSync(path.join(barrier, 'pausado')) || restore.child.exitCode !== null, 'restore pausado antes de instalar')
  assert.ok(existsSync(path.join(barrier, 'pausado')), restore.output())
  // Pausado imediatamente antes da instalação: a trava da CLI precisa estar publicada.
  const holder = readInstanceLock(data)
  assert.ok(holder, 'a restauração em andamento segura a trava da pasta que criou')
  assert.equal(holder.kind, 'cli')
  assert.equal(holder.pid, restore.child.pid)
  const server = own(t, await startServer(env, {expectStart: false}))
  const serverExit = await server.exit
  assert.equal(serverExit.code, 1, 'o servidor não inicializa a pasta durante a restauração: ' + server.output())
  assert.match(server.output(), /CLI/)
  const second = runCli(['restore', backup], env)
  assert.equal(second.status, 1, second.all)
  assert.match(second.all, /em uso/)
  await writeFile(path.join(barrier, 'seguir'), '')
  const {code} = await restore.exit
  assert.equal(code, 0, restore.output())
  assert.equal(existsSync(lockFile(data)), false, 'a trava é liberada ao terminar')
  assert.deepEqual(readFileSync(path.join(data, 'hermes.db')), readFileSync(backup))
})

test('INF-01: restore recusado para pasta inexistente não deixa pasta, nem pasta vazia, nem ancestrais criados', async t => {
  const dir = await temp(t), garbage = path.join(dir, 'lixo.db')
  await writeFile(garbage, 'x'.repeat(300))
  const data = path.join(dir, 'a', 'b', 'dados')
  const refused = runCli(['restore', garbage], {ATLAS_DATA_DIR: data})
  assert.equal(refused.status, 1, refused.all)
  assert.match(refused.all, /Restauração recusada/)
  assert.equal(existsSync(path.join(dir, 'a')), false, 'nenhuma pasta criada pela operação permanece')
  const sealed = path.join(dir, 'nada.enc')
  await writeFile(sealed, 'não é um backup cifrado')
  const encrypted = runCli(['restore-cifrado', sealed], {ATLAS_DATA_DIR: data, HERMES_BACKUP_PASSPHRASE: 'frase-de-teste-longa'})
  assert.equal(encrypted.status, 1, encrypted.all)
  assert.equal(existsSync(path.join(dir, 'a')), false)
  const verify = runCli(['verify'], {ATLAS_DATA_DIR: data})
  assert.equal(verify.status, 1, verify.all)
  assert.equal(existsSync(path.join(dir, 'a')), false, 'verify do banco padrão em pasta inexistente também não deixa resíduo')
})

test('INF-01: withInstanceLock({createIfMissing}) remove só pastas criadas por ela e só se vazias; preserva conteúdo; sem createIfMissing recusa sem criar', async t => {
  const dir = await temp(t)
  const missing = path.join(dir, 'x', 'y')
  await assert.rejects(withInstanceLock(missing, {kind: 'cli', createIfMissing: true}, () => {
    assert.equal(readInstanceLock(missing).kind, 'cli')
    throw Error('falha sintética da operação')
  }), /falha sintética/)
  assert.equal(existsSync(path.join(dir, 'x')), false, 'pasta e ancestral criados são removidos (rmdir não recursivo)')
  // Operação que deixou conteúdo: a pasta fica, a trava não.
  await assert.rejects(withInstanceLock(missing, {kind: 'cli', createIfMissing: true}, async () => {
    await writeFile(path.join(missing, 'parcial'), 'conteúdo')
    throw Error('falha depois de escrever')
  }), /falha depois/)
  assert.deepEqual(await readdir(missing), ['parcial'], 'ENOTEMPTY é ignorado: nada é apagado recursivamente')
  // Pasta preexistente nunca é removida, mesmo vazia.
  const existing = path.join(dir, 'existente')
  await mkdir(existing)
  await assert.rejects(withInstanceLock(existing, {kind: 'cli', createIfMissing: true}, () => { throw Error('falha') }))
  assert.deepEqual(await readdir(existing), [])
  // Sucesso: devolve o resultado e libera a trava.
  assert.equal(await withInstanceLock(existing, {kind: 'cli'}, () => 42), 42)
  assert.equal(existsSync(lockFile(existing)), false)
  // Sem createIfMissing: recusa e não cria nada.
  const absent = path.join(dir, 'ausente')
  await assert.rejects(withInstanceLock(absent, {kind: 'cli'}, () => 1), error => error.code === 'DATA_DIR_MISSING')
  assert.equal(existsSync(absent), false)
})

test('INF-01: falha ao adquirir a trava numa pasta criada pela operação remove a pasta e relata o erro', async t => {
  const dir = await temp(t), missing = path.join(dir, 'nova')
  const io = {linkSync: () => { throw Object.assign(Error('EIO: falha sintética de link'), {code: 'EIO'}) }}
  await assert.rejects(withInstanceLock(missing, {kind: 'cli', createIfMissing: true, io}, () => assert.fail('não deveria executar')), /EIO/)
  assert.equal(existsSync(missing), false)
})

// ---------- B2-INF-02: reset-password (e futuros escritores, como agent) sob a trava ----------

test('INF-02: reset-password com servidor ativo é recusado e não altera o banco', async t => {
  const dir = await temp(t), data = path.join(dir, 'dados')
  await seeded(data)
  const before = passwordHash(data)
  const server = own(t, await startServer({ATLAS_DATA_DIR: data}))
  const result = runCli(['reset-password', OWNER.username], {ATLAS_DATA_DIR: data, HERMES_NEW_PASSWORD: 'senha-nova-de-teste-123'})
  assert.equal(result.status, 1, result.all)
  assert.match(result.all, /servidor/i)
  assert.match(result.all, new RegExp(String(server.child.pid)))
  server.child.kill('SIGKILL')
  await server.exit
  // O servidor morto à força deixa a trava; a leitura direta do banco confirma que nada mudou.
  assert.equal(passwordHash(data), before)
})

test('INF-02: reset-password durante uma restauração em andamento é recusado (nenhuma escrita no banco que será substituído)', async t => {
  const dir = await temp(t), data = path.join(dir, 'dados'), barrier = path.join(dir, 'barreira')
  const backup = await seeded(data)
  await mkdir(barrier)
  const env = {ATLAS_DATA_DIR: data}
  const restore = own(t, spawnCli(['restore', backup], env, {pause: {dir: barrier, op: 'instalar'}}))
  await until(() => existsSync(path.join(barrier, 'pausado')) || restore.child.exitCode !== null, 'restore pausado antes de instalar')
  assert.ok(existsSync(path.join(barrier, 'pausado')), restore.output())
  const reset = runCli(['reset-password', OWNER.username], {...env, HERMES_NEW_PASSWORD: 'senha-nova-de-teste-123'})
  assert.equal(reset.status, 1, 'a redefinição não pode escrever no banco prestes a ser substituído: ' + reset.all)
  assert.match(reset.all, /em uso/)
  await writeFile(path.join(barrier, 'seguir'), '')
  assert.equal((await restore.exit).code, 0, restore.output())
})

test('INF-02: sem servidor, reset-password funciona, segura a trava só durante a operação e a libera', async t => {
  const dir = await temp(t), data = path.join(dir, 'dados')
  await seeded(data)
  const before = passwordHash(data)
  const result = runCli(['reset-password', OWNER.username], {ATLAS_DATA_DIR: data, HERMES_NEW_PASSWORD: 'senha-nova-de-teste-123'})
  assert.equal(result.status, 0, result.all)
  assert.notEqual(passwordHash(data), before)
  assert.equal(existsSync(lockFile(data)), false)
  // Usuário inexistente: falha relatada, trava liberada.
  const missing = runCli(['reset-password', 'ninguem'], {ATLAS_DATA_DIR: data, HERMES_NEW_PASSWORD: 'senha-nova-de-teste-123'})
  assert.equal(missing.status, 1)
  assert.equal(existsSync(lockFile(data)), false)
})

test('INF-02: reset-password em pasta de dados inexistente recusa sem criar pasta nem banco', async t => {
  const dir = await temp(t), data = path.join(dir, 'nao-existe')
  const result = runCli(['reset-password', OWNER.username], {ATLAS_DATA_DIR: data, HERMES_NEW_PASSWORD: 'senha-nova-de-teste-123'})
  assert.equal(result.status, 1, result.all)
  assert.match(result.all, /inexistente/i)
  assert.equal(existsSync(data), false)
})

test('INF-02: verify <arquivo> apontando para o banco ativo da instância usa a trava (recusa com servidor ativo)', async t => {
  const dir = await temp(t), data = path.join(dir, 'dados')
  await seeded(data)
  const server = own(t, await startServer({ATLAS_DATA_DIR: data}))
  const result = runCli(['verify', path.join(data, 'hermes.db')], {ATLAS_DATA_DIR: data})
  assert.equal(result.status, 1, result.all)
  assert.match(result.all, /em uso/)
  assert.equal(readInstanceLock(data).pid, server.child.pid)
})

test('INF-01: restore-cifrado para pasta inexistente adquire a trava antes de decifrar e instalar; recusa (frase errada) não deixa a pasta', async t => {
  const {encryptFile} = await import('../server/persistence/backup-crypto.mjs')
  const dir = await temp(t), source = path.join(dir, 'origem'), barrier = path.join(dir, 'barreira')
  const backup = await seeded(source)
  const sealed = path.join(dir, 'copia.enc'), phrase = 'frase-de-teste-longa-rem-c'
  encryptFile(backup, sealed, phrase)
  const data = path.join(dir, 'nova', 'dados')
  const wrong = runCli(['restore-cifrado', sealed], {ATLAS_DATA_DIR: data, HERMES_BACKUP_PASSPHRASE: 'frase-completamente-errada'})
  assert.equal(wrong.status, 1, wrong.all)
  assert.equal(existsSync(path.join(dir, 'nova')), false, 'recusa: a pasta criada pela operação volta a não existir')
  await mkdir(barrier)
  const env = {ATLAS_DATA_DIR: data, HERMES_BACKUP_PASSPHRASE: phrase}
  const restore = own(t, spawnCli(['restore-cifrado', sealed], env, {pause: {dir: barrier, op: 'instalar'}}))
  await until(() => existsSync(path.join(barrier, 'pausado')) || restore.child.exitCode !== null, 'restore-cifrado pausado antes de instalar')
  assert.ok(existsSync(path.join(barrier, 'pausado')), restore.output())
  const holder = readInstanceLock(data)
  assert.ok(holder, 'a trava está publicada antes da instalação')
  assert.equal(holder.pid, restore.child.pid)
  const server = own(t, await startServer({ATLAS_DATA_DIR: data}, {expectStart: false}))
  assert.equal((await server.exit).code, 1, server.output())
  await writeFile(path.join(barrier, 'seguir'), '')
  assert.equal((await restore.exit).code, 0, restore.output())
  assert.equal(existsSync(lockFile(data)), false)
  assert.deepEqual(readFileSync(path.join(data, 'hermes.db')), readFileSync(backup))
})
