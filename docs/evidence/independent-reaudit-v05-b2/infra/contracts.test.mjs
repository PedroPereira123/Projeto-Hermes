import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, writeSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {acquireInstanceLock, readInstanceLock, withInstanceLock} from '../../../../server/instance-lock.mjs'
import {decryptBuffer, encryptFile} from '../../../../server/persistence/backup-crypto.mjs'

test('R1: serviço mantém a mesma trava ao esperar a conclusão do trabalho', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'hermes-b2r-r1-'))
  t.after(() => rmSync(directory, {force: true, recursive: true}))
  let resume
  const waiting = new Promise(resolve => { resume = resolve })
  const running = withInstanceLock(directory, {kind: 'cli'}, async () => {
    await waiting
    return 'instalação concluída'
  })
  try {
    assert.equal(readInstanceLock(directory)?.kind, 'cli')
    assert.throws(() => acquireInstanceLock(directory, {kind: 'server'}), {code: 'LOCK_HELD'})
  } finally { resume() }
  assert.equal(await running, 'instalação concluída')
  assert.equal(readInstanceLock(directory), null)
  const writer = acquireInstanceLock(directory)
  assert.equal(writer.release(), true)
})

test('R4: backup normal preserva todos os bytes quando a escrita aceita apenas partes', t => {
  const directory = mkdtempSync(join(tmpdir(), 'hermes-b2r-r4-'))
  t.after(() => rmSync(directory, {force: true, recursive: true}))
  const source = join(directory, 'origem')
  const output = join(directory, 'copia.enc')
  const plain = Buffer.from('conteúdo sintético da auditoria independente')
  const passphrase = 'frase-sintetica-b2r'
  writeFileSync(source, plain)
  let writes = 0
  encryptFile(source, output, passphrase, {ops: {writeSync(fd, buffer, offset) {
    writes++
    return writeSync(fd, buffer, offset, Math.min(9, buffer.length - offset))
  }}})
  assert.ok(writes > 1)
  assert.deepEqual(decryptBuffer(readFileSync(output), passphrase), plain)
  assert.deepEqual(readdirSync(directory).sort(), ['copia.enc', 'origem'])
})
