// S2 — Viabilidade de segredo protegido e cifragem portátil no Windows, sem dependências e sem dados reais.
// Uso: node secrets-spike.mjs <pasta de trabalho isolada>. Só grava dentro dessa pasta.
import {spawnSync} from 'node:child_process'
import {randomBytes, scryptSync, createCipheriv, createDecipheriv, createHash} from 'node:crypto'
import {writeFileSync, readFileSync, mkdirSync, rmSync, statSync} from 'node:fs'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'

const dir = process.argv[2]; mkdirSync(dir, {recursive: true})
const result = {node: process.version, platform: process.platform}
const ps = script => {
  const t = performance.now()
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {encoding: 'utf8'})
  return {ms: Math.round(performance.now() - t), out: r.stdout.trim(), err: r.stderr.trim(), code: r.status}
}

// 1. DPAPI (CurrentUser) protege um token artificial; o blob fica num arquivo (como ficaria no SSD).
const token = 'hag_' + randomBytes(32).toString('base64url') // token artificial de alta entropia
const entropy = randomBytes(16).toString('base64')
const blobFile = join(dir, 'agent-token.dpapi')
// (o token passa por variável de ambiente do processo filho, não pela linha de comando)
function psEnv(script) { const t = performance.now(); const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {encoding: 'utf8', env: {...process.env, SPIKE_TOKEN: token}}); return {ms: Math.round(performance.now() - t), out: r.stdout.trim(), err: r.stderr.trim(), code: r.status} }
const protect2 = psEnv(`Add-Type -AssemblyName System.Security; $b=[Text.Encoding]::UTF8.GetBytes($env:SPIKE_TOKEN); ` +
  `$p=[Security.Cryptography.ProtectedData]::Protect($b,[Convert]::FromBase64String('${entropy}'),'CurrentUser'); [IO.File]::WriteAllBytes('${blobFile}',$p); 'ok'`)
const unprotect = entropyB64 => ps(`Add-Type -AssemblyName System.Security; $p=[IO.File]::ReadAllBytes('${blobFile}'); ` +
  `try { $b=[Security.Cryptography.ProtectedData]::Unprotect($p,[Convert]::FromBase64String('${entropyB64}'),'CurrentUser'); ` +
  `[Convert]::ToBase64String([Security.Cryptography.SHA256]::Create().ComputeHash($b)) } catch { 'ERRO: ' + $_.Exception.GetType().Name }`)
const okRead = unprotect(entropy)
const wrongEntropy = unprotect(randomBytes(16).toString('base64'))
const expectedHash = createHash('sha256').update(token).digest('base64')
const blob = readFileSync(blobFile)
result.dpapi = {
  protect: {code: protect2.code, ms: protect2.ms},
  blobBytes: blob.length, blobContainsToken: blob.includes(Buffer.from(token)),
  unprotectSameUser: {matches: okRead.out === expectedHash, ms: okRead.ms},
  unprotectWrongEntropy: wrongEntropy.out.startsWith('ERRO') ? wrongEntropy.out : 'INESPERADO: decifrou',
  note: 'CurrentUser: blob só decifra para o mesmo usuário na mesma máquina; a outra máquina precisa de nova emissão (não testado: exige 2ª máquina, D-8).'
}

// 2. Cifragem de backup na aplicação (AES-256-GCM, chave por scrypt), sobre um SQLite fictício.
const dbFile = join(dir, 'fake.sqlite')
rmSync(dbFile, {force: true})
const db = new DatabaseSync(dbFile)
db.exec('CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT)')
const ins = db.prepare('INSERT INTO notes (body) VALUES (?)')
db.exec('BEGIN'); for (let i = 0; i < 40000; i++) ins.run('nota sintética ' + i + ' ' + randomBytes(256).toString('hex')); db.exec('COMMIT')
db.close()
const plain = readFileSync(dbFile)
const passphrase = randomBytes(24).toString('base64url') // frase artificial
const salt = randomBytes(16)
let t = performance.now()
const key = scryptSync(passphrase, salt, 32, {N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024})
const kdfMs = Math.round(performance.now() - t)
const iv = randomBytes(12)
t = performance.now()
const c = createCipheriv('aes-256-gcm', key, iv); const enc = Buffer.concat([c.update(plain), c.final()]); const tag = c.getAuthTag()
const encMs = Math.round(performance.now() - t)
const encFile = join(dir, 'fake.sqlite.enc'); writeFileSync(encFile, Buffer.concat([Buffer.from('HBK1'), salt, iv, tag, enc]))
// Decifra numa cópia e confere a integridade do SQLite.
const raw = readFileSync(encFile)
const [s2, iv2, tag2, body] = [raw.subarray(4, 20), raw.subarray(20, 32), raw.subarray(32, 48), raw.subarray(48)]
t = performance.now()
const d = createDecipheriv('aes-256-gcm', scryptSync(passphrase, s2, 32, {N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024}), iv2); d.setAuthTag(tag2)
const dec = Buffer.concat([d.update(body), d.final()])
const decMs = Math.round(performance.now() - t)
const restored = join(dir, 'restored.sqlite'); writeFileSync(restored, dec)
const rdb = new DatabaseSync(restored, {readOnly: true}); const integrity = rdb.prepare('PRAGMA integrity_check').get(); const count = rdb.prepare('SELECT COUNT(*) AS n FROM notes').get().n; rdb.close()
// Adulteração: um byte trocado deve falhar na autenticação.
const tampered = Buffer.from(body); tampered[1000] ^= 1
let tamperDetected = false
try { const x = createDecipheriv('aes-256-gcm', key, iv2); x.setAuthTag(tag2); x.update(tampered); x.final() } catch { tamperDetected = true }
let wrongPass = false
try { const x = createDecipheriv('aes-256-gcm', scryptSync('errada', s2, 32, {N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024}), iv2); x.setAuthTag(tag2); x.update(body); x.final() } catch { wrongPass = true }
result.backupEncryption = {
  sqliteBytes: plain.length, kdfMs, encryptMs: encMs, decryptMs: decMs,
  plaintextVisibleInCiphertext: raw.includes(Buffer.from('nota sintética')),
  restoredIntegrity: Object.values(integrity)[0], restoredRows: count,
  tamperDetected, wrongPassphraseRejected: wrongPass,
  limits: 'Protege o backup e a cópia; não protege o banco vivo nem o WAL; frase perdida = backup perdido.'
}

// 3. Cifragem de volume disponível nesta edição do Windows (somente consulta, sem privilégio).
const edition = ps('(Get-CimInstance Win32_OperatingSystem).Caption')
const manageBde = ps('if (Test-Path "$env:WINDIR\\System32\\manage-bde.exe") { "presente" } else { "ausente" }')
result.volumeEncryption = {edition: edition.out, manageBdeExe: manageBde.out,
  note: 'Edição Home: o BitLocker To Go não cifra unidades nesta edição (apenas desbloqueia unidades cifradas noutra). Alternativa sem custo: VeraCrypt. Nada foi instalado nem cifrado.'}

// 4. Custo de chamar o DPAPI a cada inicialização do adaptador (uma vez por sessão do cliente).
const runs = []; for (let i = 0; i < 3; i++) runs.push(unprotect(entropy).ms)
result.dpapi.unprotectColdMs = runs

for (const f of ['fake.sqlite', 'fake.sqlite.enc', 'restored.sqlite', 'agent-token.dpapi']) rmSync(join(dir, f), {force: true})
result.cleanup = 'arquivos de teste removidos'
console.log(JSON.stringify(result, null, 1))
