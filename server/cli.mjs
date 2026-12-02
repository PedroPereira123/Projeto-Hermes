// Manutenção local: backup, restauração e redefinição de senha. Não usa a rede.
import path from 'node:path'
import {createInterface} from 'node:readline/promises'
import {existsSync} from 'node:fs'
import {openRepository, restoreDatabase} from './persistence/repository.mjs'
import {createAuth} from './auth/auth.mjs'
import {dataDirectory} from './data-dir.mjs'
import {inspectDatabase, formatReport} from './persistence/inspect.mjs'

const args = process.argv.slice(2), flags = args.filter(item => item.startsWith('--'))
const [command, argument] = args.filter(item => !item.startsWith('--'))
const database = path.join(dataDirectory(process.env), 'hermes.db')
const usage = 'Uso: npm run hermes -- backup | verify [arquivo.db] | restore <cópia.db> | reset-password <usuário> [--reativar]\nreset-password em conta desativada só funciona com --reativar (a conta volta a ficar ativa e o evento é auditado).\nverify e restore só aceitam banco parado ou cópia autocontida (sem WAL/journal); verify não migra nem corrige.\nPare o servidor antes de verificar o banco em uso ou de restaurar.'

try {
  if (command === 'backup') {
    if (!existsSync(database)) throw Error('Banco inexistente em ' + database)
    const repo = openRepository(database)
    console.log('Cópia verificada em ' + repo.backup('manual'))
    repo.close()
  } else if (command === 'verify') {
    // Somente leitura, com o servidor PARADO: sem argumento, o banco de dados; recusa fonte com WAL/journal com conteúdo.
    const report = inspectDatabase(argument ? path.resolve(argument) : database)
    console.log(formatReport(report))
    if (!report.ok) process.exitCode = 1
  } else if (command === 'restore' && argument) {
    // A cópia inspecionada é a instalada (ver restoreDatabase). Falha de estrutura, versão, integridade, isolamento ou
    // dependência de WAL RECUSA a restauração com o diagnóstico; achados de conteúdo são só um aviso (nada é corrigido).
    let result
    try { result = restoreDatabase(path.resolve(argument), database) } catch (error) {
      if (!error.report) throw error
      console.log('Restauração recusada; o banco atual não foi alterado.\n' + formatReport(error.report))
      process.exitCode = 1
      throw Object.assign(error, {reported: true})
    }
    if (!result.report.ok) console.log('Atenção: a cópia tem achados de verificação (nada foi corrigido):\n' + formatReport(result.report))
    console.log('Banco restaurado.' + (result.previous ? ' O anterior foi guardado em ' + result.previous : ''))
  } else if (command === 'reset-password' && argument) {
    // A senha vem do ambiente ou da entrada padrão, nunca de um argumento que fique no histórico.
    let password = process.env.HERMES_NEW_PASSWORD
    if (!password) {
      const reader = createInterface({input: process.stdin, output: process.stdout})
      password = await reader.question('Nova senha (mínimo 12 caracteres; ficará visível): ')
      reader.close()
    }
    const repo = openRepository(database)
    try { await createAuth(repo).resetPassword(argument, password, {reativar: flags.includes('--reativar')}) } finally { repo.close() }
    console.log('Senha redefinida e sessões encerradas.')
  } else {
    console.log(usage)
    process.exitCode = 1
  }
} catch (error) {
  if (!error.reported) console.error('Falha: ' + error.message)
  process.exitCode = 1
}
