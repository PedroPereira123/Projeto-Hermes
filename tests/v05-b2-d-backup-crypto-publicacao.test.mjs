// B2R/D · B2-INF-04: publicação exclusiva do backup cifrado (sem sobrescrever nem apagar arquivo alheio).
import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import {mkdtempSync, writeFileSync, readFileSync, readdirSync, existsSync, rmSync} from 'node:fs'
import {encryptFile, decryptBuffer} from '../server/persistence/backup-crypto.mjs'

const PASS = 'frase-de-teste-longa'
const setup = t => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'hermes-d-enc-'))
  t.after(() => rmSync(dir, {recursive: true, force: true}))
  const a = path.join(dir, 'a.db'), b = path.join(dir, 'b.db')
  writeFileSync(a, 'CONTEUDO-A'); writeFileSync(b, 'CONTEUDO-B')
  return {dir, a, b, dest: path.join(dir, 'saida.enc')}
}
const leftovers = dir => readdirSync(dir).filter(n => n.endsWith('.parcial'))

test('INF-04: duas operações para o mesmo destino; a que chega depois da checagem NÃO substitui o resultado da primeira', t => {
  const {dir, a, b, dest} = setup(t)
  // A passou pela checagem de existência; antes de A publicar, B conclui e publica.
  assert.throws(() => encryptFile(a, dest, PASS, {hooks: {beforePublish: () => { encryptFile(b, dest, PASS) }}}), /já existe/)
  assert.equal(decryptBuffer(readFileSync(dest), PASS).toString(), 'CONTEUDO-B', 'o resultado de B permanece')
  assert.deepEqual(leftovers(dir), [], 'cada operação removeu só o próprio temporário')
})

test('INF-04: arquivo com o nome antigo ".parcial" de outra operação não é usado nem apagado', t => {
  const {dir, a, dest} = setup(t)
  const foreign = dest + '.parcial'
  writeFileSync(foreign, 'ALHEIO')
  encryptFile(a, dest, PASS)
  assert.equal(readFileSync(foreign, 'utf8'), 'ALHEIO')
  assert.equal(decryptBuffer(readFileSync(dest), PASS).toString(), 'CONTEUDO-A')
})

test('INF-04: falha na criação do temporário (nome não é nosso) não remove nada', t => {
  const {dir, a, dest} = setup(t)
  const alien = path.join(dir, 'alheio.parcial'); writeFileSync(alien, 'ALHEIO')
  const ops = {openSync() { throw Object.assign(Error('existe'), {code: 'EEXIST'}) }}
  assert.throws(() => encryptFile(a, dest, PASS, {ops}), /existe/)
  assert.equal(readFileSync(alien, 'utf8'), 'ALHEIO')
  assert.equal(existsSync(dest), false)
})

test('INF-04: falha na escrita remove só o temporário da própria operação e não cria destino', t => {
  const {dir, a, dest} = setup(t)
  const alien = path.join(dir, 'outra.parcial'); writeFileSync(alien, 'ALHEIO')
  const ops = {writeSync() { throw Object.assign(Error('disco cheio'), {code: 'ENOSPC'}) }}
  assert.throws(() => encryptFile(a, dest, PASS, {ops}), /disco cheio/)
  assert.deepEqual(leftovers(dir), ['outra.parcial'])
  assert.equal(existsSync(dest), false)
})

test('INF-04: falha na publicação (link) remove o temporário próprio e não cria destino', t => {
  const {dir, a, dest} = setup(t)
  const ops = {linkSync() { throw Object.assign(Error('io'), {code: 'EIO'}) }}
  assert.throws(() => encryptFile(a, dest, PASS, {ops}), /io/)
  assert.deepEqual(leftovers(dir), [])
  assert.equal(existsSync(dest), false)
})

test('INF-04: sem hard link (EPERM) usa criação exclusiva do destino e funciona', t => {
  const {dir, a, dest} = setup(t)
  encryptFile(a, dest, PASS, {ops: {linkSync() { throw Object.assign(Error('sem link'), {code: 'EPERM'}) }}})
  assert.equal(decryptBuffer(readFileSync(dest), PASS).toString(), 'CONTEUDO-A')
  assert.deepEqual(leftovers(dir), [])
})

test('INF-04: fallback sem hard link também não sobrescreve destino que apareceu depois, nem o apaga', t => {
  const {dir, a, b, dest} = setup(t)
  const ops = {linkSync() { throw Object.assign(Error('sem link'), {code: 'EPERM'}) }}
  assert.throws(() => encryptFile(a, dest, PASS, {ops, hooks: {beforePublish: () => writeFileSync(dest, 'OUTRO')}}), /já existe/)
  assert.equal(readFileSync(dest, 'utf8'), 'OUTRO')
  assert.deepEqual(leftovers(dir), [])
})

test('INF-04: falha de escrita no fallback remove só o destino criado por esta operação', t => {
  const {dir, a, dest} = setup(t)
  let calls = 0
  const ops = {
    linkSync() { throw Object.assign(Error('sem link'), {code: 'EPERM'}) },
    writeSync(fd, buf, at) { if (++calls > 1) throw Object.assign(Error('disco cheio'), {code: 'ENOSPC'}); return writeSyncReal(fd, buf, at) }
  }
  assert.throws(() => encryptFile(a, dest, PASS, {ops}), /disco cheio/)
  assert.equal(existsSync(dest), false)
  assert.deepEqual(leftovers(dir), [])
})
import {writeSync as writeSyncReal} from 'node:fs'
