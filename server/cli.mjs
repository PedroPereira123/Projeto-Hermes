// Manutenção local: backup, restauração e redefinição de senha. Não usa a rede.
import path from 'node:path'
import {createInterface} from 'node:readline/promises'
import {existsSync} from 'node:fs'
import {openRepository, restoreDatabase} from './persistence/repository.mjs'
import {createAuth} from './auth/auth.mjs'
import {dataDirectory} from './data-dir.mjs'
import {inspectDatabase, formatReport} from './persistence/inspect.mjs'

const [command, argument] = process.argv.slice(2)
const database = path.join(dataDirectory(process.env), 'hermes.db')
const usage = 'Uso: npm run hermes -- backup | verify [arquivo.db] | restore <cópia.db> | reset-password <usuário>\nverify só lê: não migra nem corrige.\nPare o servidor antes de restaurar.'

try {
  if (command === 'backup') {
    if (!existsSync(database)) throw Error('Banco inexistente em ' + database)
    const repo = openRepository(database)
    console.log('Cópia verificada em ' + repo.backup('manual'))
    repo.close()
  } else if (command === 'verify') {
    // Somente leitura: sem argumento, o banco em uso (também com o servidor parado ou rodando).
    const report = inspectDatabase(argument ? path.resolve(argument) : database)
    console.log(formatReport(report))
    if (!report.ok) process.exitCode = 1
  } else if (command === 'restore' && argument) {
    // Aviso prévio e não bloqueante: mostra o que a cópia contém fora do esquema; a restauração segue as regras de sempre.
    const preview = inspectDatabase(path.resolve(argument))
    if (!preview.ok && !preview.fatal) console.log('Atenção: a cópia tem achados de verificação (nada será corrigido):\n' + formatReport(preview))
    const {previous} = restoreDatabase(path.resolve(argument), database)
    console.log('Banco restaurado.' + (previous ? ' O anterior foi guardado em ' + previous : ''))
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
  console.error('Falha: ' + error.message)
  process.exitCode = 1
}
