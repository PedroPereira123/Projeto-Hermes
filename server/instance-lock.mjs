// Trava de instância (R1, substitui C8): <dataDir>/hermes.lock. Toda operação que escreve no banco da instância ou substitui
// o arquivo dele segura esta trava durante toda a operação: o servidor enquanto vive ('server'); a CLI durante cada operação
// escritora ou de manutenção ('cli'). Conteúdo: {host, pid, startedAt, kind}.
//
// Aquisição: grava um temporário exclusivo com o conteúdo completo e o publica com link() (EEXIST se a trava já existe); assim
// ninguém lê uma trava pela metade. Sem hard link (exFAT/FAT), fallback por criação exclusiva 'wx'; a janela em que a trava
// está vazia é tratada como OCUPADA por quem a lê (recusa e nova tentativa; nunca "remova").
//
// Recuperação de trava obsoleta: só com confirmação explícita (--recuperar-trava), no MESMO host e com o PID inexistente.
// É serializada por uma segunda trava exclusiva, hermes.lock.recuperacao, publicada também por link(): só quem a detém relê,
// compara e remove a trava principal; outra recuperação simultânea é recusada ("em andamento"). Se a trava de recuperação
// ficar obsoleta (processo interrompido), não há recuperação automática: recusa com o procedimento manual do README.
// Limitação: o PID pode ser reaproveitado pelo SO; nesse caso a trava parece viva e é recusada (lado seguro).
//
// Liberação: remove só a trava cujo conteúdo é exatamente o do dono; falha de remoção é lançada, nunca engolida.
// Testes: `hooks` (chamados entre etapas) e `io` (operações de arquivo substituíveis) permitem forçar intercalações e falhas.
import os from 'node:os'
import path from 'node:path'
import {randomBytes} from 'node:crypto'
import {mkdirSync, openSync, writeSync, closeSync, readFileSync, unlinkSync, linkSync, rmdirSync, existsSync} from 'node:fs'

export const LOCK_NAME = 'hermes.lock'
export const RECOVERY_LOCK_NAME = 'hermes.lock.recuperacao'
export const RECOVER_FLAG = '--recuperar-trava'
const KINDS = ['server', 'cli']
// Erros de link() que indicam sistema de arquivos sem hard link: usa o fallback 'wx'.
// EISDIR/EINVAL (revisão interna E2-01): no Windows, CreateHardLink em FAT/exFAT pode chegar mapeado assim pelo libuv.
// Só valem aqui, depois de o temporário ter sido criado com sucesso no mesmo diretório.
const NO_HARD_LINK = ['EPERM', 'ENOSYS', 'ENOTSUP', 'EOPNOTSUPP', 'EXDEV', 'EACCES', 'EISDIR', 'EINVAL']
const MANUAL = 'Procedimento manual (README, "Trava travada"): confirme que nenhum servidor nem operação da CLI do Hermes usa esta pasta'

const lockPath = dir => path.join(dir, LOCK_NAME)
const fail = (code, message, holder) => Object.assign(Error(message), {code, holder})
// Lidas a cada chamada (vínculos vivos de node:fs), para que `io` substitua só o que o teste injeta.
const defaultIo = () => ({mkdirSync, openSync, writeSync, closeSync, readFileSync, unlinkSync, linkSync, rmdirSync, existsSync})

export function pidAlive(pid) {
  try { process.kill(pid, 0); return true } catch (error) { return error.code === 'EPERM' }
}

const valid = value => value && typeof value.host === 'string' && Number.isInteger(value.pid) && value.pid >= 1 && typeof value.startedAt === 'string' && KINDS.includes(value.kind)

// Lê um arquivo de trava: null se não existe; {empty} se vazio (criação em andamento pelo fallback); {invalid} se ilegível.
function readLockFile(io, file) {
  let text
  try { text = io.readFileSync(file, 'utf8') } catch (error) { if (error.code === 'ENOENT') return null; throw error }
  if (text === '') return {empty: true}
  let value
  try { value = JSON.parse(text) } catch { value = null }
  return valid(value) ? {host: value.host, pid: value.pid, startedAt: value.startedAt, kind: value.kind} : {invalid: true}
}

// Lê a trava principal. null se não existe; LOCK_BUSY se vazia (criação em andamento); LOCK_INVALID se ilegível.
export function readInstanceLock(dir, {io = {}} = {}) {
  const read = readLockFile({...defaultIo(), ...io}, lockPath(dir))
  if (!read) return null
  if (read.empty) throw fail('LOCK_BUSY', 'A trava ' + lockPath(dir) + ' está sendo criada por outra operação do Hermes (arquivo ainda vazio): a pasta está ocupada. Tente novamente em instantes; se a recusa persistir com tudo parado, veja "Trava travada" no README.')
  if (read.invalid) throw fail('LOCK_INVALID', 'O arquivo de trava ' + lockPath(dir) + ' está ilegível ou inválido. ' + MANUAL + ' e remova-o.')
  return read
}

const same = (a, b) => a.host === b.host && a.pid === b.pid && a.startedAt === b.startedAt && a.kind === b.kind
const who = holder => (holder.kind === 'server' ? 'o servidor do Hermes' : 'uma operação da CLI do Hermes') + ' (host ' + holder.host + ', PID ' + holder.pid + ', desde ' + holder.startedAt + ')'

// Publica `text` em `file` sem sobrescrever (EEXIST se já existe). Remove só os arquivos que ela mesma criou.
function publish(io, file, text, pid, hook) {
  for (let attempt = 0; ; attempt++) {
    hook('publicar:antes', {file})
    const temporary = file + '.' + pid + '.' + randomBytes(6).toString('hex')
    let fd
    try { fd = io.openSync(temporary, 'wx') } catch (error) {
      // A pasta sumiu (limpeza de outra operação que a tinha criado): recria e tenta de novo, poucas vezes.
      if (error.code === 'ENOENT' && attempt < 3) { io.mkdirSync(path.dirname(file), {recursive: true}); continue }
      throw error
    }
    let published = false, failure = null
    try {
      try { io.writeSync(fd, text) } finally { io.closeSync(fd) }
      hook('publicar:temporario', {file, temporary})
      try { io.linkSync(temporary, file); published = true } catch (error) {
        if (error.code === 'EEXIST' || !NO_HARD_LINK.includes(error.code)) throw error
        // Fallback sem hard link: criação exclusiva direta. Se a escrita falhar, remove o arquivo que esta chamada criou.
        const direct = io.openSync(file, 'wx')
        try {
          try { io.writeSync(direct, text) } finally { io.closeSync(direct) }
          published = true
        } catch (writeError) {
          try { io.unlinkSync(file) } catch (cleanup) { writeError.message += ' (e a trava vazia criada por esta operação não pôde ser removida: ' + cleanup.message + ')' }
          throw writeError
        }
      }
    } catch (error) { failure = error }
    // O temporário é sempre desta chamada. Se não puder ser removido depois de publicar, a publicação é desfeita e relatada.
    try { io.unlinkSync(temporary) } catch (error) {
      if (error.code !== 'ENOENT' && !failure) {
        if (published) try { io.unlinkSync(file) } catch {}
        failure = error
      }
    }
    if (failure) throw failure
    return
  }
}

// Remove `file` se o conteúdo for exatamente `text`. true: removida; false: ausente ou de outro dono. Falha de E/S: lança.
function removeOwn(io, file, text) {
  let current
  try { current = io.readFileSync(file, 'utf8') } catch (error) { if (error.code === 'ENOENT') return false; throw error }
  if (current !== text) return false
  try { io.unlinkSync(file) } catch (error) { if (error.code === 'ENOENT') return false; throw error }
  return true
}

const safeRead = (dir, io) => { try { return readInstanceLock(dir, {io}) } catch { return null } }

export function acquireInstanceLock(dir, {kind = 'server', recover = false, host = os.hostname(), pid = process.pid, now = Date.now, isAlive = pidAlive, hooks = {}, io: custom = {}} = {}) {
  if (!KINDS.includes(kind)) throw TypeError('kind inválido')
  const io = {...defaultIo(), ...custom}
  const hook = (name, context) => hooks[name]?.(context)
  io.mkdirSync(dir, {recursive: true})
  const file = lockPath(dir), info = {host, pid, startedAt: new Date(now()).toISOString(), kind}, text = JSON.stringify(info)
  const tryPublish = target => {
    try { publish(io, target, text, pid, hook); return true } catch (error) { if (error.code === 'EEXIST') return false; throw error }
  }
  const handle = () => {
    let released = false
    return {path: file, info, release() {
      if (released) return false
      const removed = removeOwn(io, file, text)
      released = true
      return removed
    }}
  }

  if (tryPublish(file)) return handle()
  hook('aquisicao:ocupada')
  const holder = readInstanceLock(dir, {io})
  if (!holder) {
    // A trava sumiu entre a tentativa e a leitura (foi liberada): uma única nova tentativa atômica.
    if (tryPublish(file)) return handle()
    throw fail('LOCK_HELD', 'Outra instância adquiriu a pasta de dados neste instante. Tente novamente.', safeRead(dir, io))
  }
  if (holder.host !== host) throw fail('LOCK_OTHER_HOST', 'Esta pasta de dados está em uso por ' + who(holder) + ', em outro computador. Não é possível recuperar a trava de outro host; encerre lá a instância. ' + MANUAL + ' e remova ' + file + ' se tiver certeza.', holder)
  if (isAlive(holder.pid)) throw fail('LOCK_HELD', 'Esta pasta de dados está em uso por ' + who(holder) + '. Encerre-o antes de continuar.', holder)
  if (!recover) throw fail('LOCK_STALE', 'Há uma trava obsoleta de ' + who(holder) + ': o processo não existe mais. Se tiver certeza de que nenhuma instância usa esta pasta, repita com ' + RECOVER_FLAG + '.', holder)

  // Recuperação serializada pela trava de recuperação.
  hook('recuperacao:antes', {holder})
  const recovery = path.join(dir, RECOVERY_LOCK_NAME)
  if (!tryPublish(recovery)) {
    let other = null
    try { other = readLockFile(io, recovery) } catch {}
    const known = other && !other.empty && !other.invalid
    if (!other || other.empty || (known && other.host === host && isAlive(other.pid)))
      throw fail('LOCK_RECOVERING', 'Outra recuperação da trava desta pasta está em andamento' + (known ? ' (' + who(other) + ')' : '') + '. Aguarde e tente novamente.', known ? other : null)
    throw fail('LOCK_RECOVERY_STALE', 'Uma recuperação anterior da trava foi interrompida e deixou ' + recovery + '. Não há recuperação automática da trava de recuperação. ' + MANUAL + ' e remova ' + recovery + '; depois repita com ' + RECOVER_FLAG + '.', known ? other : null)
  }
  let acquired = null, failure = null
  try {
    hook('recuperacao:adquirida', {holder})
    // Só quem detém a trava de recuperação relê, compara e remove.
    const again = readInstanceLock(dir, {io})
    if (again && !same(again, holder)) throw fail('LOCK_HELD', 'A trava mudou durante a recuperação: agora pertence a ' + who(again) + '.', again)
    if (again) try { io.unlinkSync(file) } catch (error) { if (error.code !== 'ENOENT') throw error }
    hook('recuperacao:removida', {holder})
    if (!tryPublish(file)) throw fail('LOCK_HELD', 'Outra instância assumiu a pasta de dados durante a recuperação da trava.', safeRead(dir, io))
    acquired = handle()
  } catch (error) { failure = error }
  try { removeOwn(io, recovery, text) } catch (error) {
    // Não deixa um dono sem alça: desfaz a aquisição e relata.
    if (acquired) try { acquired.release() } catch {}
    if (!failure) failure = Object.assign(error, {message: 'Não foi possível liberar a trava de recuperação ' + recovery + ': ' + error.message + '. ' + MANUAL + ' e remova-a.'})
  }
  if (failure) throw failure
  return acquired
}

// Executa `work` segurando a trava (R1). Pasta inexistente: com createIfMissing, cria a pasta, adquire a trava e segue; ao
// final, depois de liberar, remove as pastas que ela mesma criou, só se vazias (rmdir não recursivo; ENOTEMPTY é ignorado).
// Sem createIfMissing, recusa (DATA_DIR_MISSING) sem criar nada. Falha de liberação é lançada (ou anexada ao erro da operação
// em `lockReleaseError`). Todo escritor da CLI (backup, restore, reset-password e, na combinação, agent …) passa por aqui.
export async function withInstanceLock(dir, {kind = 'cli', recover = false, createIfMissing = false, warn = message => console.error('Aviso: ' + message), ...options} = {}, work) {
  const io = {...defaultIo(), ...(options.io || {})}
  let created
  if (!io.existsSync(dir)) {
    if (!createIfMissing) throw fail('DATA_DIR_MISSING', 'Pasta de dados inexistente: ' + dir)
    created = io.mkdirSync(dir, {recursive: true})
  }
  let lock, result, failure = null
  try { lock = acquireInstanceLock(dir, {kind, recover, ...options}) } catch (error) { failure = error }
  if (lock) {
    try { result = await work(lock) } catch (error) { failure = error }
    try { lock.release() } catch (error) {
      error.message = 'Não foi possível liberar a trava ' + lock.path + ': ' + error.message
      if (failure) failure.lockReleaseError = error; else failure = error
    }
  }
  if (created) removeCreated(io, dir, created, warn)
  if (failure) throw failure
  return result
}

// Remove de `dir` até `created` (a primeira pasta criada pelo mkdir recursivo), cada uma só se vazia.
function removeCreated(io, dir, created, warn) {
  const top = path.resolve(created)
  for (let current = path.resolve(dir); ; current = path.dirname(current)) {
    try { io.rmdirSync(current) } catch (error) {
      if (error.code === 'ENOTEMPTY' || error.code === 'EEXIST') return
      if (error.code !== 'ENOENT') { warn('a pasta ' + current + ', criada por esta operação, não pôde ser removida: ' + error.message); return }
    }
    if (current === top || path.dirname(current) === current) return
  }
}
