// Backup cifrado HERMES-ENC1 (C8, ADR-V05-005): só node:crypto.
// Arquivo: MAGIC ("HERMES-ENC1\n") | tamanho do cabeçalho (uint32 BE) | cabeçalho JSON | texto cifrado AES-256-GCM | tag (16 B).
// Cabeçalho: {v:1, kdf:'scrypt', N:2^17, r:8, p:1, cipher:'aes-256-gcm', salt (16 B), nonce (12 B)}; MAGIC + tamanho + cabeçalho
// são autenticados como AAD, então qualquer alteração (inclusive de parâmetros) falha na tag.
// LIMITE: o arquivo inteiro cabe em memória (leitura única, sem streaming). MAX_BYTES = 512 MiB de banco em claro, imposto
// ao cifrar e ao decifrar; acima disso a operação é recusada antes de gastar memória. A frase NUNCA vem de argumento.
import {createCipheriv, createDecipheriv, randomBytes, scryptSync} from 'node:crypto'
import {mkdtempSync, readFileSync, writeFileSync, renameSync, rmSync, statSync, existsSync} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {restoreDatabase} from './repository.mjs'
import {inspectDatabase} from './inspect.mjs'

export const MAGIC = 'HERMES-ENC1\n'
export const MAX_BYTES = 512 * 2 ** 20
export const MIN_PASSPHRASE = 12
const KDF = {N: 2 ** 17, r: 8, p: 1}, TAG = 16, MAX_HEADER = 1024
const BAD = 'Backup cifrado inválido ou corrompido.'
const fail = message => Error(message)

const checkPassphrase = passphrase => {
  if (typeof passphrase !== 'string' || passphrase.length < MIN_PASSPHRASE) throw fail('A frase do backup precisa ter ao menos ' + MIN_PASSPHRASE + ' caracteres.')
}
const checkSize = (size, max) => { if (size > max) throw fail('Banco acima do limite de ' + max + ' bytes para backup cifrado (o arquivo inteiro cabe em memória).') }
const deriveKey = (passphrase, salt) => scryptSync(passphrase.normalize('NFC'), salt, 32, {...KDF, maxmem: 256 * 2 ** 20})

export function encryptBuffer(plain, passphrase, {maxBytes = MAX_BYTES} = {}) {
  checkPassphrase(passphrase)
  checkSize(plain.length, maxBytes)
  const salt = randomBytes(16), nonce = randomBytes(12)
  const header = Buffer.from(JSON.stringify({v: 1, kdf: 'scrypt', ...KDF, cipher: 'aes-256-gcm', salt: salt.toString('base64'), nonce: nonce.toString('base64')}))
  const size = Buffer.alloc(4)
  size.writeUInt32BE(header.length)
  const prefix = Buffer.concat([Buffer.from(MAGIC), size, header])
  const cipher = createCipheriv('aes-256-gcm', deriveKey(passphrase, salt), nonce)
  cipher.setAAD(prefix)
  return Buffer.concat([prefix, cipher.update(plain), cipher.final(), cipher.getAuthTag()])
}

export function decryptBuffer(sealed, passphrase, {maxBytes = MAX_BYTES} = {}) {
  checkPassphrase(passphrase)
  const start = MAGIC.length + 4
  if (sealed.length < start || !sealed.subarray(0, MAGIC.length).equals(Buffer.from(MAGIC))) throw fail(BAD)
  const length = sealed.readUInt32BE(MAGIC.length)
  if (length < 2 || length > MAX_HEADER || sealed.length < start + length + TAG) throw fail(BAD)
  let header
  try { header = JSON.parse(sealed.subarray(start, start + length).toString('utf8')) } catch { throw fail(BAD) }
  const salt = Buffer.from(String(header?.salt), 'base64'), nonce = Buffer.from(String(header?.nonce), 'base64')
  if (header?.v !== 1 || header.kdf !== 'scrypt' || header.cipher !== 'aes-256-gcm' || header.N !== KDF.N || header.r !== KDF.r || header.p !== KDF.p || salt.length !== 16 || nonce.length !== 12)
    throw fail('Backup cifrado com formato ou parâmetros não suportados.')
  const body = sealed.subarray(start + length, sealed.length - TAG)
  checkSize(body.length, maxBytes)
  const decipher = createDecipheriv('aes-256-gcm', deriveKey(passphrase, salt), nonce)
  decipher.setAAD(sealed.subarray(0, start + length))
  decipher.setAuthTag(sealed.subarray(sealed.length - TAG))
  try { return Buffer.concat([decipher.update(body), decipher.final()]) } catch { throw fail('Frase incorreta ou backup cifrado adulterado.') }
}

// Cifra a cópia autocontida produzida por repo.backup(). Não sobrescreve um destino existente.
export function encryptFile(source, destination, passphrase, {maxBytes = MAX_BYTES} = {}) {
  checkPassphrase(passphrase)
  checkSize(statSync(source).size, maxBytes)
  if (existsSync(destination)) throw fail('O destino já existe: ' + destination)
  const sealed = encryptBuffer(readFileSync(source), passphrase, {maxBytes})
  const staged = destination + '.parcial'
  try { writeFileSync(staged, sealed, {flag: 'wx'}); renameSync(staged, destination) } catch (error) { rmSync(staged, {force: true}); throw error }
  return destination
}

// Decifra para uma pasta temporária (ao lado do destino quando ela existe, para o claro não sair do volume) e entrega o arquivo a `work`.
function withDecrypted(sealedFile, passphrase, beside, work) {
  const plain = decryptBuffer(readFileSync(sealedFile), passphrase)
  const parent = beside && existsSync(path.dirname(beside)) ? path.dirname(beside) : os.tmpdir()
  const folder = mkdtempSync(path.join(parent, '.restauracao-'))
  try {
    const file = path.join(folder, 'copia.db')
    writeFileSync(file, plain, {flag: 'wx'})
    return work(file)
  } finally { rmSync(folder, {recursive: true, force: true}) }
}

export const verifyEncrypted = (sealedFile, passphrase) => withDecrypted(sealedFile, passphrase, null, file => inspectDatabase(file))

// A restauração em si é a do B1 (restoreDatabase): inspeção, SHA-256 conferido, destino preservado em falha.
export const restoreEncrypted = (sealedFile, passphrase, databaseFile, options) => withDecrypted(sealedFile, passphrase, databaseFile, file => restoreDatabase(file, databaseFile, options))
