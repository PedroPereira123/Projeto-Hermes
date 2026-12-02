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
const {acquireInstanceLock, RECOVER_FLAG} = await import('./instance-lock.mjs')
const {encryptFile, restoreEncrypted, verifyEncrypted, MIN_PASSPHRASE} = await import('./persistence/backup-crypto.mjs')

// --recuperar-trava confirma a recuperação de uma trava obsoleta (mesmo host, PID inexistente).
const args = process.argv.slice(2), recover = args.includes(RECOVER_FLAG) || process.env.ATLAS_RECUPERAR_TRAVA === '1'
const positional = args.filter(arg => arg !== RECOVER_FLAG)
const [command, argument] = positional
const dataDir = dataDirectory(process.env)
const database = path.join(dataDir, 'hermes.db')
const usage = 'Uso: npm run hermes -- backup | verify [arquivo.db] | restore <cópia.db> | reset-password <usuário>\n  backup-cifrado [destino.enc] | restore-cifrado <arquivo.enc> | verify-cifrado <arquivo.enc>  (frase em HERMES_BACKUP_PASSPHRASE ou na entrada padrão, mínimo ' + MIN_PASSPHRASE + ' caracteres)\nverify e restore só aceitam banco parado ou cópia autocontida (sem WAL/journal); verify não migra nem corrige.\nbackup, verify (do banco padrão), restore e os comandos cifrados recusam se o servidor estiver ativo (trava hermes.lock); ' + RECOVER_FLAG + ' confirma a recuperação de trava obsoleta.'
const REVERSAL = 'Atenção: restaurar uma cópia anterior pode reverter revogações de credenciais de agente e desativações de contas feitas depois da cópia. Revise as contas e credenciais (npm run hermes -- agent credential list <usuário>) e revogue o que for devido.'
const ENCRYPTED = ['backup-cifrado', 'restore-cifrado', 'verify-cifrado']

// Exclusão com o servidor: a CLI segura a trava durante a operação (kind 'cli'); servidor ativo ou outra operação a recusam.
// Pasta de dados inexistente: nenhum servidor pode estar usando-a, e a restauração só cria o destino depois de validar a cópia (B1).
async function exclusive(work) {
  if (!existsSync(dataDir)) return work()
  const lock = acquireInstanceLock(dataDir, {kind: 'cli', recover})
  try { return await work() } finally { lock.release() }
}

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
    if (!existsSync(database)) throw Error('Banco inexistente em ' + database)
    await exclusive(() => {
      const repo = openRepository(database)
      try { console.log('Cópia verificada em ' + repo.backup('manual')) } finally { repo.close() }
    })
  } else if (command === 'verify') {
    // Somente leitura. Sem argumento: o banco padrão, só com a trava do servidor ausente; com argumento, outra cópia, sem trava.
    const report = argument ? inspectDatabase(path.resolve(argument)) : existsSync(database) ? await exclusive(() => inspectDatabase(database)) : inspectDatabase(database)
    console.log(formatReport(report))
    if (!report.ok) process.exitCode = 1
  } else if (command === 'backup-cifrado') {
    if (!existsSync(database)) throw Error('Banco inexistente em ' + database)
    const secret = await passphrase({confirm: true})
    if (secret.length < MIN_PASSPHRASE) throw Error('A frase do backup precisa ter ao menos ' + MIN_PASSPHRASE + ' caracteres.')
    await exclusive(() => {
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
    })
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
    })
  } else if (command === 'reset-password' && argument) {
    // A senha vem do ambiente ou da entrada padrão, nunca de um argumento que fique no histórico.
    let password = process.env.HERMES_NEW_PASSWORD
    if (!password) {
      const reader = createInterface({input: process.stdin, output: process.stdout})
      password = await reader.question('Nova senha (mínimo 12 caracteres; ficará visível): ')
      reader.close()
    }
    const repo = openRepository(database)
    await createAuth(repo).resetPassword(argument, password)
    console.log('Senha redefinida e sessões encerradas.')
    repo.close()
  } else {
    console.log(usage)
    process.exitCode = 1
  }
} catch (error) {
  if (!error.reported) console.error('Falha: ' + error.message)
  process.exitCode = 1
}
