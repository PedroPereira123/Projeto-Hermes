// B2/C · C8: backup cifrado HERMES-ENC1 (AC-26 a AC-29).
import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import {mkdtemp, mkdir, writeFile, readFile, rm, readdir} from 'node:fs/promises'
import {existsSync, statSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {openRepository} from '../server/persistence/repository.mjs'
import {encryptBuffer, decryptBuffer, encryptFile, restoreEncrypted, verifyEncrypted, MAGIC, MAX_BYTES, MIN_PASSPHRASE} from '../server/persistence/backup-crypto.mjs'
import {runCli} from './helpers/v05-b2-c.mjs'

const PASS = 'frase-secreta-de-teste-1'
const temp = async t => { const dir = await mkdtemp(path.join(os.tmpdir(), 'hermes-c-enc-')); t.after(() => rm(dir, {recursive: true, force: true})); return dir }
const plain = Buffer.from('conteúdo sintético '.repeat(500))

test('AC-26: ida e volta preserva o conteúdo; cabeçalho declara versão, scrypt N=2^17 r=8 p=1, salt 16 B e nonce 12 B', () => {
  const sealed = encryptBuffer(plain, PASS)
  assert.ok(sealed.subarray(0, MAGIC.length).equals(Buffer.from(MAGIC)))
  const length = sealed.readUInt32BE(MAGIC.length)
  const header = JSON.parse(sealed.subarray(MAGIC.length + 4, MAGIC.length + 4 + length).toString('utf8'))
  assert.equal(header.v, 1)
  assert.equal(header.kdf, 'scrypt'); assert.equal(header.N, 131072); assert.equal(header.r, 8); assert.equal(header.p, 1)
  assert.equal(header.cipher, 'aes-256-gcm')
  assert.equal(Buffer.from(header.salt, 'base64').length, 16)
  assert.equal(Buffer.from(header.nonce, 'base64').length, 12)
  assert.equal(sealed.length, MAGIC.length + 4 + length + plain.length + 16)
  assert.ok(decryptBuffer(sealed, PASS).equals(plain))
  assert.equal(sealed.includes(Buffer.from('conteúdo')), false)
  assert.notDeepEqual(encryptBuffer(plain, PASS), sealed, 'sal e nonce novos a cada cifragem')
})

test('AC-27: adulteração de cabeçalho, corpo, tag e truncamento são detectados', () => {
  const sealed = encryptBuffer(plain, PASS)
  const headerEnd = MAGIC.length + 4 + sealed.readUInt32BE(MAGIC.length)
  const flip = at => { const copy = Buffer.from(sealed); copy[at] ^= 0x01; return copy }
  const cases = {
    'magic': flip(2), 'tamanho do cabeçalho': flip(MAGIC.length + 3), 'cabeçalho (salt)': flip(MAGIC.length + 4 + sealed.subarray(MAGIC.length + 4).toString('latin1').indexOf('"salt"') + 10),
    'corpo': flip(headerEnd + 5), 'tag': flip(sealed.length - 1), 'tag (início)': flip(sealed.length - 16),
    'truncado no último byte': sealed.subarray(0, sealed.length - 1), 'truncado sem tag': sealed.subarray(0, headerEnd + 3), 'só cabeçalho': sealed.subarray(0, headerEnd),
    'truncado no meio do cabeçalho': sealed.subarray(0, MAGIC.length + 10), 'vazio': Buffer.alloc(0), 'só magic': sealed.subarray(0, MAGIC.length), 'com lixo no fim': Buffer.concat([sealed, Buffer.from([0])])
  }
  for (const [name, data] of Object.entries(cases)) assert.throws(() => decryptBuffer(data, PASS), /Backup cifrado|inválid|adulterad/i, name)
})

test('AC-26: parâmetros do cabeçalho fora do padrão são recusados antes de gastar memória', () => {
  const sealed = encryptBuffer(plain, PASS)
  const length = sealed.readUInt32BE(MAGIC.length), start = MAGIC.length + 4
  const header = JSON.parse(sealed.subarray(start, start + length).toString())
  const rebuild = patch => {
    const next = Buffer.from(JSON.stringify({...header, ...patch}))
    const size = Buffer.alloc(4); size.writeUInt32BE(next.length)
    return Buffer.concat([Buffer.from(MAGIC), size, next, sealed.subarray(start + length)])
  }
  for (const patch of [{N: 2 ** 24}, {N: 1024}, {r: 64}, {p: 16}, {v: 2}, {kdf: 'pbkdf2'}, {cipher: 'aes-128-gcm'}, {salt: 'AAAA'}, {nonce: 'AAAA'}])
    assert.throws(() => decryptBuffer(rebuild(patch), PASS), /Backup cifrado|inválid|adulterad|não suportad/i, JSON.stringify(patch))
})

test('AC-27: frase errada é recusada sem revelar a frase; frase curta é recusada ao cifrar e ao decifrar', () => {
  const sealed = encryptBuffer(plain, PASS)
  assert.throws(() => decryptBuffer(sealed, 'frase-errada-de-teste'), error => { assert.match(error.message, /frase.*incorret|adulterad/i); assert.equal(error.message.includes('frase-errada-de-teste'), false); return true })
  assert.equal(MIN_PASSPHRASE, 12)
  for (const short of ['', 'curta', '12345678901']) {
    assert.throws(() => encryptBuffer(plain, short), /12 caracteres/)
    assert.throws(() => decryptBuffer(sealed, short), /12 caracteres/)
  }
  assert.throws(() => encryptBuffer(plain, undefined), /frase/i)
  assert.doesNotThrow(() => encryptBuffer(plain, '123456789012'))
})

test('AC-26: o limite de tamanho é documentado (constante) e imposto ao cifrar e ao decifrar', async t => {
  assert.equal(typeof MAX_BYTES, 'number')
  assert.ok(MAX_BYTES >= 64 * 2 ** 20 && MAX_BYTES <= 1024 * 2 ** 20)
  assert.throws(() => encryptBuffer(Buffer.alloc(101), PASS, {maxBytes: 100}), /limite/i)
  const sealed = encryptBuffer(Buffer.alloc(100), PASS, {maxBytes: 100})
  assert.throws(() => decryptBuffer(sealed, PASS, {maxBytes: 99}), /limite/i)
  assert.equal(decryptBuffer(sealed, PASS, {maxBytes: 100}).length, 100)
  const dir = await temp(t), big = path.join(dir, 'grande.db')
  await writeFile(big, Buffer.alloc(200))
  assert.throws(() => encryptFile(big, path.join(dir, 'x.enc'), PASS, {maxBytes: 100}), /limite/i)
  assert.equal(existsSync(path.join(dir, 'x.enc')), false)
})

const makeRepo = async (dir, name = 'hermes.db') => {
  const file = path.join(dir, name), repo = openRepository(file)
  repo.run("INSERT INTO projects (id, version, pos, body, updated_at) VALUES ('p-teste', 1, 1, '{\"id\":\"p-teste\",\"name\":\"Projeto sintético\"}', '2026-12-02T00:00:00.000Z')")
  return {repo, file}
}

test('AC-28: backup cifrado de repo.backup() restaura em outro banco com integrity_check ok e conteúdo igual', async t => {
  const dir = await temp(t), {repo, file} = await makeRepo(dir)
  const sealedFile = path.join(dir, 'copia.enc')
  const out = encryptFile(repo.backup('cifrado'), sealedFile, PASS)
  repo.close()
  assert.ok(statSync(sealedFile).size > 0)
  assert.equal((await readFile(sealedFile)).includes(Buffer.from('SQLite format 3')), false)
  const report = verifyEncrypted(sealedFile, PASS)
  assert.equal(report.ok, true)
  const target = path.join(dir, 'novo', 'hermes.db')
  const result = restoreEncrypted(sealedFile, PASS, target)
  assert.ok(result.report.ok)
  const db = new DatabaseSync(target, {readOnly: true})
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
  assert.equal(db.prepare("SELECT json_extract(body, '$.name') AS name FROM projects WHERE id = 'p-teste'").get().name, 'Projeto sintético')
  db.close()
  assert.deepEqual((await readdir(path.join(dir, 'novo'))).filter(n => n.startsWith('.restaur')), [], 'sem temporários')
})

test('AC-28: restauração com frase errada ou arquivo adulterado não altera o destino nem deixa temporários', async t => {
  const dir = await temp(t), {repo} = await makeRepo(dir)
  const sealedFile = path.join(dir, 'copia.enc')
  encryptFile(repo.backup('cifrado'), sealedFile, PASS)
  repo.close()
  const target = path.join(dir, 'destino', 'hermes.db')
  await mkdir(path.dirname(target))
  await writeFile(target, 'conteudo original')
  assert.throws(() => restoreEncrypted(sealedFile, 'outra-frase-qualquer', target), /frase|adulterad/i)
  const bytes = await readFile(sealedFile); bytes[bytes.length - 20] ^= 1
  await writeFile(sealedFile, bytes)
  assert.throws(() => restoreEncrypted(sealedFile, PASS, target), /adulterad|frase/i)
  assert.equal(await readFile(target, 'utf8'), 'conteudo original')
  assert.deepEqual(await readdir(path.dirname(target)), ['hermes.db'])
})

test('AC-29: CLI ponta a ponta com a frase por variável de ambiente; nada da frase em argv, saída, nome ou conteúdo do arquivo', async t => {
  const dir = await temp(t), data = path.join(dir, 'dados')
  await mkdir(data)
  const seeded = openRepository(path.join(data, 'hermes.db'))
  seeded.run("INSERT INTO projects (id, version, pos, body, updated_at) VALUES ('p-cli', 1, 1, '{\"id\":\"p-cli\",\"name\":\"Projeto CLI\"}', '2026-12-02T00:00:00.000Z')")
  seeded.close()
  const sealed = path.join(dir, 'saida.enc'), env = {ATLAS_DATA_DIR: data, HERMES_BACKUP_PASSPHRASE: PASS}
  const made = runCli(['backup-cifrado', sealed], env)
  assert.equal(made.status, 0, made.all)
  assert.equal((await readdir(path.join(data, 'backups'))).length, 0, 'a cópia em claro intermediária é removida')
  assert.equal(existsSync(path.join(data, 'hermes.lock')), false)
  const verified = runCli(['verify-cifrado', sealed], env)
  assert.equal(verified.status, 0, verified.all)
  const other = path.join(dir, 'outra'), restored = runCli(['restore-cifrado', sealed], {ATLAS_DATA_DIR: other, HERMES_BACKUP_PASSPHRASE: PASS})
  assert.equal(restored.status, 0, restored.all)
  const db = new DatabaseSync(path.join(other, 'hermes.db'), {readOnly: true})
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
  assert.equal(db.prepare("SELECT json_extract(body, '$.name') AS name FROM projects WHERE id = 'p-cli'").get().name, 'Projeto CLI')
  db.close()
  const wrong = runCli(['restore-cifrado', sealed], {ATLAS_DATA_DIR: path.join(dir, 'terceira'), HERMES_BACKUP_PASSPHRASE: 'frase-completamente-errada'})
  assert.equal(wrong.status, 1)
  assert.equal(existsSync(path.join(dir, 'terceira', 'hermes.db')), false)
  for (const text of [made.all, verified.all, restored.all, wrong.all, path.basename(sealed)]) { assert.equal(text.includes(PASS), false); assert.equal(text.includes('frase-completamente-errada'), false) }
  assert.equal((await readFile(sealed)).includes(Buffer.from(PASS)), false)
  assert.equal(made.all.includes('Projeto CLI'), false)
})

test('AC-29: a frase pode vir da entrada padrão; frase curta no ambiente é recusada; a frase não é aceita como argumento', async t => {
  const dir = await temp(t), data = path.join(dir, 'dados')
  await mkdir(data)
  openRepository(path.join(data, 'hermes.db')).close()
  const sealed = path.join(dir, 'stdin.enc')
  const viaStdin = runCli(['backup-cifrado', sealed], {ATLAS_DATA_DIR: data}, {input: PASS + '\n'})
  assert.equal(viaStdin.status, 0, viaStdin.all)
  assert.equal(viaStdin.all.includes(PASS), false)
  assert.equal(runCli(['verify-cifrado', sealed], {ATLAS_DATA_DIR: data}, {input: PASS + '\n'}).status, 0)
  const short = runCli(['backup-cifrado', path.join(dir, 'curta.enc')], {ATLAS_DATA_DIR: data, HERMES_BACKUP_PASSPHRASE: 'curta'})
  assert.equal(short.status, 1)
  assert.match(short.all, /12 caracteres/)
  assert.equal(existsSync(path.join(dir, 'curta.enc')), false)
  const extra = runCli(['backup-cifrado', path.join(dir, 'arg.enc'), 'frase-por-argumento-123'], {ATLAS_DATA_DIR: data, HERMES_BACKUP_PASSPHRASE: PASS})
  assert.equal(extra.status, 1)
  assert.equal(extra.all.includes('frase-por-argumento-123'), false)
  assert.equal(existsSync(path.join(dir, 'arg.enc')), false)
})
