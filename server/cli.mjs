// Manutenção local: backup, restauração, redefinição de senha e agentes (contas e credenciais). Não usa a rede.
import path from 'node:path'
import {createInterface} from 'node:readline/promises'
import {existsSync} from 'node:fs'
import {openRepository, restoreDatabase} from './persistence/repository.mjs'
import {createAuth} from './auth/auth.mjs'
import {createAgentCredentials} from './auth/agent-credentials.mjs'
import {dataDirectory} from './data-dir.mjs'
import {inspectDatabase, formatReport} from './persistence/inspect.mjs'

const args = process.argv.slice(2), flags = args.filter(item => item.startsWith('--'))
const [command, argument] = args.filter(item => !item.startsWith('--'))
const database = path.join(dataDirectory(process.env), 'hermes.db')
const usage = 'Uso: npm run hermes -- backup | verify [arquivo.db] | restore <cópia.db> | reset-password <usuário> [--reativar]\nreset-password em conta desativada só funciona com --reativar (a conta volta a ficar ativa e o evento é auditado).\nverify e restore só aceitam banco parado ou cópia autocontida (sem WAL/journal); verify não migra nem corrige.\nPare o servidor antes de verificar o banco em uso ou de restaurar.\nreset-password e agent escrevem no banco: exigem o servidor parado (com o servidor ativo, as credenciais são geridas pelas rotas do proprietário).'

const RESTORE_WARNING = 'Atenção: restaurar uma cópia anterior pode reverter revogações de credenciais de agente e desativações de contas feitas depois da cópia. Revise as contas e credenciais (npm run hermes -- agent credential list <usuário>) e revogue o que for devido.'
const AGENT_USAGE = `Agentes (exigem o servidor parado): npm run hermes -- agent create <usuário> [nome]
         npm run hermes -- agent credential issue <usuário> <rótulo> [--dias N]   (N de 1 a 90; padrão 30)
         npm run hermes -- agent credential list <usuário>
         npm run hermes -- agent credential renew <id> [--dias N]
         npm run hermes -- agent credential revoke <id>`
const STATES = {active: 'ativa', expired: 'expirada', revoked: 'revogada'}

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
    console.log(RESTORE_WARNING) // só em caso de sucesso (B2-ID-01); aceito apenas em sandbox descartável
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
  } else if (command === 'agent') {
    await agentCommand(process.argv.slice(3))
  } else {
    console.log(usage + '\n' + AGENT_USAGE)
    process.exitCode = 1
  }
} catch (error) {
  if (!error.reported) console.error('Falha: ' + error.message)
  process.exitCode = 1
}

// B2 (C3): contas e credenciais de agente, agindo como o proprietário local. O segredo só aparece na saída da
// emissão e nunca é aceito como argumento (ficaria no histórico do terminal).
async function agentCommand(args) {
  if (args.some(arg => /^hag_/i.test(arg))) throw Error('O segredo de uma credencial nunca é passado como argumento. Nada foi feito; se ele vazou, revogue a credencial pelo id.')
  const flag = args.indexOf('--dias')
  const days = flag < 0 ? undefined : /^\d+$/.test(args[flag + 1] || '') ? Number(args[flag + 1]) : NaN
  const words = flag < 0 ? args : args.filter((_, i) => i !== flag && i !== flag + 1)
  const [verb, sub, first, second] = words
  const valid = (verb === 'create' && sub) || (verb === 'credential' && ((['issue'].includes(sub) && first && second) || (['list', 'renew', 'revoke'].includes(sub) && first)))
  if (!valid) { console.log(AGENT_USAGE); process.exitCode = 1; return }
  if (!existsSync(database)) throw Error('Banco inexistente em ' + database + '. Configure o proprietário primeiro.')
  const repo = openRepository(database)
  try {
    const owner = repo.one('SELECT id FROM users WHERE is_owner = 1 AND disabled_at IS NULL')
    if (!owner) throw Error('O Hermes ainda não tem proprietário. Configure-o pelo navegador antes de criar agentes.')
    const userId = username => {
      const row = repo.one('SELECT id FROM users WHERE username = ?', username)
      if (!row) throw Error('Usuário inexistente: ' + username)
      return row.id
    }
    const credentials = createAgentCredentials(repo)
    const line = c => [c.id, c.label, STATES[c.state] || c.state, 'expira ' + c.expiresAt, 'último uso ' + (c.lastUsedAt || 'nunca')].join('  ')
    if (verb === 'create') {
      const user = await createAuth(repo).createUser({username: sub, displayName: first, kind: 'agent'})
      console.log('Conta de agente criada: ' + user.username + ' (' + user.id + '). Associe-a a um projeto com o papel de agente.')
    } else if (sub === 'issue') {
      const {credential, token} = credentials.issue({ownerId: owner.id, agentId: userId(first), label: second, days})
      console.log('Credencial emitida: ' + line(credential))
      console.log('Segredo (exibido só agora; guarde-o na máquina do agente):\n' + token)
    } else if (sub === 'list') {
      const list = credentials.list({ownerId: owner.id, agentId: userId(first)})
      console.log(list.length ? list.map(line).join('\n') : 'Nenhuma credencial.')
    } else if (sub === 'renew') {
      console.log('Credencial renovada: ' + line(credentials.renew({ownerId: owner.id, id: first, days})))
    } else {
      console.log('Credencial revogada: ' + line(credentials.revoke({ownerId: owner.id, id: first})))
    }
  } finally { repo.close() }
}
