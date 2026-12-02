// Manutenção local: backup, restauração e redefinição de senha. Não usa a rede.
import path from 'node:path'
import {createInterface} from 'node:readline/promises'
import {existsSync, rmSync} from 'node:fs'
const {requireEnvironment} = await import('./environment.mjs')

// Node antigo: mensagem clara antes de carregar node:sqlite (os módulos abaixo são importados dinamicamente).
requireEnvironment({warn: () => {}})
const {openRepository, restoreDatabase} = await import('./persistence/repository.mjs')
const {createAuth} = await import('./auth/auth.mjs')
const {dataDirectory} = await import('./data-dir.mjs')
const {inspectDatabase, formatReport} = await import('./persistence/inspect.mjs')
const {withInstanceLock, RECOVER_FLAG} = await import('./instance-lock.mjs')
const {encryptFile, restoreEncrypted, verifyEncrypted, MIN_PASSPHRASE} = await import('./persistence/backup-crypto.mjs')

// --recuperar-trava confirma a recuperação de uma trava obsoleta (mesmo host, PID inexistente).
const args = process.argv.slice(2), recover = args.includes(RECOVER_FLAG) || process.env.ATLAS_RECUPERAR_TRAVA === '1'
const positional = args.filter(arg => arg !== RECOVER_FLAG)
const [command, argument] = positional
const dataDir = dataDirectory(process.env)
const database = path.join(dataDir, 'hermes.db')
const usage = 'Uso: npm run hermes -- backup | verify [arquivo.db] | restore <cópia.db> | reset-password <usuário>\n  backup-cifrado [destino.enc] | restore-cifrado <arquivo.enc> | verify-cifrado <arquivo.enc>  (frase em HERMES_BACKUP_PASSPHRASE ou na entrada padrão, mínimo ' + MIN_PASSPHRASE + ' caracteres)\nverify e restore só aceitam banco parado ou cópia autocontida (sem WAL/journal); verify não migra nem corrige.\nbackup, verify (do banco da instância), restore, reset-password e os comandos cifrados recusam se o servidor estiver ativo (trava hermes.lock); ' + RECOVER_FLAG + ' confirma a recuperação de trava obsoleta.'
const REVERSAL = 'Atenção: restaurar uma cópia anterior pode reverter revogações de credenciais de agente e desativações de contas feitas depois da cópia. Revise as contas e credenciais (npm run hermes -- agent credential list <usuário>) e revogue o que for devido.'
const ENCRYPTED = ['backup-cifrado', 'restore-cifrado', 'verify-cifrado']

// R1: toda operação que escreve no banco da instância, o substitui ou o lê como banco da instância segura a trava (kind 'cli')
// durante a operação; servidor ativo ou outra operação a recusam. Pasta inexistente: restore e verify (createIfMissing) criam a
// pasta, adquirem a trava e seguem; ao final a pasta criada é removida se ficou vazia (recusa não deixa resíduo). Os demais
// exigem a pasta. Para a combinação com o PR-A: os comandos `agent …` (emissão, renovação, revogação) devem usar
// exclusive(work) do mesmo modo que reset-password (servidor parado; com ele ativo, as rotas do proprietário).
const exclusive = (work, {createIfMissing = false} = {}) => withInstanceLock(dataDir, {kind: 'cli', recover, createIfMissing}, work)
const requireDatabase = () => { if (!existsSync(database)) throw Error('Banco inexistente em ' + database) }
const sameFile = (a, b) => process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b

// A frase vem do ambiente ou da entrada padrão, nunca de um argumento que fique no histórico.
async function passphrase({confirm = false} = {}) {
  if (process.env.HERMES_BACKUP_PASSPHRASE) return process.env.HERMES_BACKUP_PASSPHRASE
  const reader = createInterface({input: process.stdin, output: process.stderr})
  const closed = new Promise((_, reject) => reader.once('close', () => reject(Error('Frase não informada: defina HERMES_BACKUP_PASSPHRASE ou envie-a pela entrada padrão.'))))
  const ask = text => Promise.race([reader.question(text), closed])
  try {
    const first = await ask('Frase do backup (mínimo ' + MIN_PASSPHRASE + ' caracteres; ficará visível): ')
    if (confirm && process.stdin.isTTY && first !== await ask('Repita a frase: ')) throw Error('As frases não conferem.')
    return first
  } finally { reader.close() }
}

try {
  if (ENCRYPTED.includes(command) && (positional.length > 2 || (command !== 'backup-cifrado' && !argument))) throw Error('Argumentos inválidos. A frase nunca é aceita como argumento.\n' + usage)
  if (command === 'backup') {
    requireDatabase()
    await exclusive(() => {
      requireDatabase()
      const repo = openRepository(database)
      try { console.log('Cópia verificada em ' + repo.backup('manual')) } finally { repo.close() }
    })
  } else if (command === 'verify') {
    // Somente leitura. Sem argumento (ou apontando para o banco da instância): sob a trava; outra cópia: sem trava.
    const target = argument ? path.resolve(argument) : database
    const report = sameFile(target, database) ? await exclusive(() => inspectDatabase(database), {createIfMissing: true}) : inspectDatabase(target)
    console.log(formatReport(report))
    if (!report.ok) process.exitCode = 1
  } else if (command === 'backup-cifrado') {
    requireDatabase()
    const secret = await passphrase({confirm: true})
    if (secret.length < MIN_PASSPHRASE) throw Error('A frase do backup precisa ter ao menos ' + MIN_PASSPHRASE + ' caracteres.')
    await exclusive(() => {
      requireDatabase()
      const repo = openRepository(database)
      let plain
      try {
        plain = repo.backup('cifrado')
        const destination = argument ? path.resolve(argument) : plain + '.enc'
        console.log('Backup cifrado em ' + encryptFile(plain, destination, secret))
      } finally { repo.close(); if (plain) rmSync(plain, {force: true}) }
    })
  } else if (command === 'verify-cifrado') {
    const report = verifyEncrypted(path.resolve(argument), await passphrase())
    console.log(formatReport(report))
    if (!report.ok) process.exitCode = 1
  } else if (command === 'restore-cifrado') {
    const secret = await passphrase()
    await exclusive(() => {
      let result
      try { result = restoreEncrypted(path.resolve(argument), secret, database) } catch (error) {
        if (!error.report) throw error
        console.log('Restauração recusada; o banco atual não foi alterado.\n' + formatReport(error.report))
        process.exitCode = 1
        throw Object.assign(error, {reported: true})
      }
      if (!result.report.ok) console.log('Atenção: a cópia tem achados de verificação (nada foi corrigido):\n' + formatReport(result.report))
      console.log('Banco restaurado.' + (result.previous ? ' O anterior foi guardado em ' + result.previous : ''))
      console.log(REVERSAL)
    }, {createIfMissing: true})
  } else if (command === 'restore' && argument) {
    // A cópia inspecionada é a instalada (ver restoreDatabase). Falha de estrutura, versão, integridade, isolamento ou
    // dependência de WAL RECUSA a restauração com o diagnóstico; achados de conteúdo são só um aviso (nada é corrigido).
    await exclusive(() => {
      let result
      try { result = restoreDatabase(path.resolve(argument), database) } catch (error) {
        if (!error.report) throw error
        console.log('Restauração recusada; o banco atual não foi alterado.\n' + formatReport(error.report))
        process.exitCode = 1
        throw Object.assign(error, {reported: true})
      }
      if (!result.report.ok) console.log('Atenção: a cópia tem achados de verificação (nada foi corrigido):\n' + formatReport(result.report))
      console.log('Banco restaurado.' + (result.previous ? ' O anterior foi guardado em ' + result.previous : ''))
      console.log(REVERSAL)
    }, {createIfMissing: true})
  } else if (command === 'reset-password' && argument) {
    requireDatabase()
    // A senha vem do ambiente ou da entrada padrão, nunca de um argumento que fique no histórico.
    let password = process.env.HERMES_NEW_PASSWORD
    if (!password) {
      const reader = createInterface({input: process.stdin, output: process.stdout})
      password = await reader.question('Nova senha (mínimo 12 caracteres; ficará visível): ')
      reader.close()
    }
    // Escritor de autenticação (R1): exige o servidor parado; com ele ativo, use as rotas do proprietário.
    await exclusive(async () => {
      requireDatabase()
      const repo = openRepository(database)
      try { await createAuth(repo).resetPassword(argument, password) } finally { repo.close() }
      console.log('Senha redefinida e sessões encerradas.')
    })
  } else {
    console.log(usage)
    process.exitCode = 1
  }
} catch (error) {
  if (!error.reported) console.error('Falha: ' + error.message)
  if (error.lockReleaseError) console.error('Falha: ' + error.lockReleaseError.message)
  process.exitCode = 1
}
