// Manutenção local: backup, restauração, redefinição de senha e agentes (contas e credenciais). Não usa a rede.
import path from 'node:path'
import {createInterface} from 'node:readline/promises'
import {existsSync, rmSync} from 'node:fs'
const {requireEnvironment} = await import('./environment.mjs')

// Node antigo: mensagem clara antes de carregar node:sqlite (os módulos abaixo são importados dinamicamente).
requireEnvironment({warn: () => {}})
const {openRepository, restoreDatabase} = await import('./persistence/repository.mjs')
const {createAuth} = await import('./auth/auth.mjs')
const {createAgentCredentials} = await import('./auth/agent-credentials.mjs')
const {dataDirectory} = await import('./data-dir.mjs')
const {inspectDatabase, formatReport} = await import('./persistence/inspect.mjs')
const {withInstanceLock, RECOVER_FLAG} = await import('./instance-lock.mjs')
const {encryptFile, restoreEncrypted, verifyEncrypted, MIN_PASSPHRASE} = await import('./persistence/backup-crypto.mjs')

// --recuperar-trava confirma a recuperação de uma trava obsoleta (mesmo host, PID inexistente).
const args = process.argv.slice(2), recover = args.includes(RECOVER_FLAG) || process.env.ATLAS_RECUPERAR_TRAVA === '1'
// --reativar (R-11, PR-A) e --recuperar-trava (PR-B) são opções; o restante é posicional.
const flags = args.filter(item => item.startsWith('--'))
const positional = args.filter(item => !item.startsWith('--'))
const [command, argument] = positional
const dataDir = dataDirectory(process.env)
const database = path.join(dataDir, 'hermes.db')
const usage = 'Uso: npm run hermes -- backup | verify [arquivo.db] | restore <cópia.db> | reset-password <usuário> [--reativar]\nreset-password em conta desativada só funciona com --reativar (a conta volta a ficar ativa e o evento é auditado). reset-password e agent exigem o servidor parado (R1).\n  backup-cifrado [destino.enc] | restore-cifrado <arquivo.enc> | verify-cifrado <arquivo.enc>  (frase em HERMES_BACKUP_PASSPHRASE ou na entrada padrão, mínimo ' + MIN_PASSPHRASE + ' caracteres)\nverify e restore só aceitam banco parado ou cópia autocontida (sem WAL/journal); verify não migra nem corrige.\nbackup, verify (do banco da instância), restore, reset-password e os comandos cifrados recusam se o servidor estiver ativo (trava hermes.lock); ' + RECOVER_FLAG + ' confirma a recuperação de trava obsoleta.'
const REVERSAL = 'Atenção: restaurar uma cópia anterior pode reverter revogações de credenciais de agente e desativações de contas feitas depois da cópia. Revise as contas e credenciais (npm run hermes -- agent credential list <usuário>) e revogue o que for devido.'
const AGENT_USAGE = `Agentes (exigem o servidor parado): npm run hermes -- agent create <usuário> [nome]
         npm run hermes -- agent credential issue <usuário> <rótulo> [--dias N]   (N de 1 a 90; padrão 30)
         npm run hermes -- agent credential list <usuário>
         npm run hermes -- agent credential renew <id> [--dias N]
         npm run hermes -- agent credential revoke <id>`
const STATES = {active: 'ativa', expired: 'expirada', revoked: 'revogada'}
const ENCRYPTED = ['backup-cifrado', 'restore-cifrado', 'verify-cifrado']

// R1: toda operação que escreve no banco da instância, o substitui ou o lê como banco da instância segura a trava (kind 'cli')
// durante a operação; servidor ativo ou outra operação a recusam. Pasta inexistente: restore e verify (createIfMissing) criam a
// pasta, adquirem a trava e seguem; ao final a pasta criada é removida se ficou vazia (recusa não deixa resíduo). Os demais
// exigem a pasta. Os comandos `agent …` (criação, emissão, listagem, renovação, revogação) usam exclusive(work) como
// reset-password (servidor parado; com ele ativo, as rotas do proprietário). Combinação PR-A + PR-B.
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
      try { await createAuth(repo).resetPassword(argument, password, {reativar: flags.includes('--reativar')}) } finally { repo.close() }
      console.log('Senha redefinida e sessões encerradas.')
    })
  } else if (command === 'agent') {
    // Escritor de credenciais e contas (R1): sob a trava; exige a pasta de dados (não cria).
    await exclusive(() => agentCommand(process.argv.slice(3).filter(arg => arg !== RECOVER_FLAG)))
  } else {
    console.log(usage + '\n' + AGENT_USAGE)
    process.exitCode = 1
  }
} catch (error) {
  if (!error.reported) console.error('Falha: ' + error.message)
  if (error.lockReleaseError) console.error('Falha: ' + error.lockReleaseError.message)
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
