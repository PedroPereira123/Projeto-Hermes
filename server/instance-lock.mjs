// Trava de instância escritora (C8): <dataDir>/hermes.lock, criada com a flag "wx" (exclusiva).
// Conteúdo: {host, pid, startedAt, kind: 'server' | 'cli'}. O servidor segura a trava enquanto vive; a CLI, durante cada operação.
// Recuperação de trava obsoleta: só no MESMO host, com o PID inexistente e com confirmação explícita (--recuperar-trava).
// Limitação: o PID pode ser reaproveitado pelo SO por outro processo; nesse caso a trava parece viva e é recusada (lado seguro).
import os from 'node:os'
import path from 'node:path'
import {randomBytes} from 'node:crypto'
import {mkdirSync, openSync, writeSync, closeSync, readFileSync, rmSync, linkSync} from 'node:fs'

export const LOCK_NAME = 'hermes.lock'
export const RECOVER_FLAG = '--recuperar-trava'
const KINDS = ['server', 'cli']

const lockPath = dir => path.join(dir, LOCK_NAME)
const fail = (code, message, holder) => Object.assign(Error(message), {code, holder})

export function pidAlive(pid) {
  try { process.kill(pid, 0); return true } catch (error) { return error.code === 'EPERM' }
}

// Lê a trava. Retorna null se não existe; lança LOCK_INVALID se o conteúdo não é uma trava válida.
export function readInstanceLock(dir) {
  let text
  try { text = readFileSync(lockPath(dir), 'utf8') } catch (error) { if (error.code === 'ENOENT') return null; throw error }
  let value
  try { value = JSON.parse(text) } catch { value = null }
  if (!value || typeof value.host !== 'string' || !Number.isInteger(value.pid) || value.pid < 1 || typeof value.startedAt !== 'string' || !KINDS.includes(value.kind))
    throw fail('LOCK_INVALID', 'O arquivo de trava ' + lockPath(dir) + ' está ilegível ou inválido. Confirme que nenhuma instância usa esta pasta e remova-o manualmente.')
  return value
}

const same = (a, b) => a.host === b.host && a.pid === b.pid && a.startedAt === b.startedAt && a.kind === b.kind
const who = holder => (holder.kind === 'server' ? 'o servidor do Hermes' : 'uma operação da CLI do Hermes') + ' (host ' + holder.host + ', PID ' + holder.pid + ', desde ' + holder.startedAt + ')'

export function acquireInstanceLock(dir, {kind = 'server', recover = false, host = os.hostname(), pid = process.pid, now = Date.now, isAlive = pidAlive} = {}) {
  if (!KINDS.includes(kind)) throw TypeError('kind inválido')
  mkdirSync(dir, {recursive: true})
  const file = lockPath(dir), info = {host, pid, startedAt: new Date(now()).toISOString(), kind}
  // Criação atômica com conteúdo completo: grava um temporário exclusivo e o publica com link() (EEXIST se a trava já existe).
  // Assim ninguém lê uma trava vazia. Fallback: em sistemas de arquivos sem hard link (por exemplo exFAT/FAT em SSD externo) usa
  // 'wx' direto; nesse caso há uma janela mínima com a trava vazia, e um leitor a trata como inválida (recusa, lado seguro).
  const create = () => {
    const temporary = file + '.' + pid + '.' + randomBytes(6).toString('hex')
    const fd = openSync(temporary, 'wx')
    try { writeSync(fd, JSON.stringify(info)) } finally { closeSync(fd) }
    try { linkSync(temporary, file) } catch (error) {
      if (error.code === 'EEXIST') throw error
      if (!['EPERM', 'ENOSYS', 'ENOTSUP', 'EOPNOTSUPP', 'EXDEV', 'EACCES'].includes(error.code)) throw error
      const direct = openSync(file, 'wx')
      try { writeSync(direct, JSON.stringify(info)) } finally { closeSync(direct) }
    } finally { rmSync(temporary, {force: true}) }
  }
  try { create() } catch (error) {
    if (error.code !== 'EEXIST') throw error
    const holder = readInstanceLock(dir)
    if (!holder) { create() } else {
      if (holder.host !== host) throw fail('LOCK_OTHER_HOST', 'Esta pasta de dados está em uso por ' + who(holder) + ', em outro computador. Não é possível recuperar a trava de outro host; encerre lá a instância e remova ' + file + ' manualmente se tiver certeza.', holder)
      if (isAlive(holder.pid)) throw fail('LOCK_HELD', 'Esta pasta de dados está em uso por ' + who(holder) + '. Encerre-o antes de continuar.', holder)
      if (!recover) throw fail('LOCK_STALE', 'Há uma trava obsoleta de ' + who(holder) + ': o processo não existe mais. Se tiver certeza de que nenhuma instância usa esta pasta, repita com ' + RECOVER_FLAG + '.', holder)
      // Reconfere antes de remover, para não apagar uma trava nova criada nesse intervalo.
      const again = readInstanceLock(dir)
      if (again && same(again, holder)) rmSync(file, {force: true})
      try { create() } catch (e) { if (e.code === 'EEXIST') throw fail('LOCK_HELD', 'Outra instância assumiu a pasta de dados durante a recuperação da trava.', readInstanceLock(dir)); throw e }
    }
  }
  let released = false
  return {path: file, info, release() {
    if (released) return
    released = true
    try { const current = readInstanceLock(dir); if (current && same(current, info)) rmSync(file, {force: true}) } catch {}
  }}
}
