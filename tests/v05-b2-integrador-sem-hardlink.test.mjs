// Revisão interna E2-01: códigos que o Windows pode devolver para hard link em FAT/exFAT (EISDIR, EINVAL) caem no
// fallback exclusivo 'wx', tanto na trava da instância quanto na publicação do backup cifrado; nada é sobrescrito.
import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import {mkdtemp, rm, writeFile, readFile} from 'node:fs/promises'
import {acquireInstanceLock, readInstanceLock} from '../server/instance-lock.mjs'
import {encryptFile} from '../server/persistence/backup-crypto.mjs'

const temp = async t => { const dir = await mkdtemp(path.join(os.tmpdir(), 'hermes-sem-link-')); t.after(() => rm(dir, {recursive: true, force: true})); return dir }
const failing = code => () => { throw Object.assign(Error('link indisponível'), {code}) }

for (const code of ['EISDIR', 'EINVAL']) {
  test('E2-01: trava sem hard link (' + code + ') usa "wx" com conteúdo completo e é exclusiva', async t => {
    const dir = await temp(t)
    const lock = acquireInstanceLock(dir, {kind: 'cli', io: {linkSync: failing(code)}})
    assert.equal(readInstanceLock(dir).pid, process.pid)
    assert.throws(() => acquireInstanceLock(dir, {kind: 'cli', pid: process.pid + 1, io: {linkSync: failing(code)}}), error => ['LOCK_HELD', 'LOCK_BUSY'].includes(error.code))
    lock.release()
    assert.equal(readInstanceLock(dir), null)
  })
  test('E2-01: backup cifrado sem hard link (' + code + ') publica por criação exclusiva e não sobrescreve', async t => {
    const dir = await temp(t), source = path.join(dir, 'origem.db'), dest = path.join(dir, 'saida.enc')
    await writeFile(source, Buffer.from('conteúdo sintético'))
    encryptFile(source, dest, 'frase-de-teste-longa', {ops: {linkSync: failing(code)}})
    const first = await readFile(dest)
    assert.ok(first.length > 0)
    assert.throws(() => encryptFile(source, dest, 'frase-de-teste-longa', {ops: {linkSync: failing(code)}}), /destino já existe/)
    assert.deepEqual(await readFile(dest), first)
  })
}
