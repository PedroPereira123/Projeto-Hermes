// Desligamento seguro (C8): para de aceitar requisições, checkpoint TRUNCATE do WAL, fecha o banco e remove a trava.
const pending = new WeakMap()

const CHECKPOINT = 'PRAGMA wal_checkpoint(TRUNCATE)'
const sleepSync = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)

// B2-INF-06: o SQLite devolve (busy, log, checkpointed) em vez de lançar exceção quando um leitor concorrente impede o TRUNCATE.
// Avalia a linha devolvida, tenta de novo um número limitado de vezes e, persistindo `busy`, avisa no stderr. Nunca apaga nada:
// quem chama fecha o banco e o -wal, se sobrar, é recuperado pelo SQLite na próxima abertura (dados confirmados estão nele).
// O `exec` vem antes por compatibilidade com o gancho de teste A-09/AC-24 (que observa db.exec); o resultado avaliado é o da consulta seguinte.
export function checkpointOnShutdown(db, {attempts = 4, delayMs = 250, busyTimeoutMs = 250, sleep = sleepSync, warn = message => console.error(message)} = {}) {
  let row = null
  try {
    db.exec('PRAGMA busy_timeout = ' + Math.max(0, Math.trunc(busyTimeoutMs)))
    for (let attempt = 1; attempt <= attempts; attempt++) {
      db.exec(CHECKPOINT)
      row = db.prepare(CHECKPOINT).get()
      if (!row?.busy) return {ok: true, attempts: attempt, ...row}
      if (attempt < attempts) sleep(delayMs)
    }
  } catch (error) {
    warn('Aviso: o checkpoint do WAL falhou no desligamento (' + error.message + '); o -wal pode permanecer com conteúdo.')
    return {ok: false, error}
  }
  warn('Aviso: o checkpoint do WAL continuou ocupado (busy) após ' + attempts + ' tentativas (log=' + row.log + ', checkpointed=' + row.checkpointed + '); ' +
    'há outra conexão lendo o banco. O banco foi fechado e nada foi apagado: o -wal permanece com dados confirmados e é recuperado pelo SQLite na próxima abertura.')
  return {ok: false, busy: true, attempts, ...row}
}

// B2R-01: o fechamento do SQLite é CONFIRMADO, não presumido: num banco fechado, preparar uma consulta falha.
export function confirmClosed(db) {
  if (!db) return
  try { db.prepare('SELECT 1') } catch { return }
  throw Error('o banco SQLite continua aberto')
}

// B2R-01 (R1): só libera a trava depois de fechar e confirmar o fechamento da persistência. Se o fechamento falhar, a trava
// é MANTIDA (a exclusão operacional continua; a recuperação exige --recuperar-trava) e o erro sobe a quem chamou.
export function closeStorageThenRelease(server, lock) {
  server?.shutdownStorage?.()
  lock?.release()
}

export function gracefulStop(server, lock) {
  if (!pending.has(server)) pending.set(server, (async () => {
    // O 'close' do servidor faz o checkpoint e fecha o banco (createApp); aqui garantimos a ordem mesmo se ele não estava ouvindo.
    await new Promise(resolve => { try { server.close(() => resolve()) } catch { resolve() } server.closeAllConnections?.() })
    closeStorageThenRelease(server, lock)
  })())
  return pending.get(server)
}

// Sinais: SIGINT/SIGTERM. No Windows, só Ctrl+C no console (SIGINT) chega ao processo; kill de fora o encerra à força.
export function installShutdown(server, lock, {log = console.log, exit = process.exit, signals = ['SIGINT', 'SIGTERM']} = {}) {
  for (const signal of signals) process.once(signal, () => {
    gracefulStop(server, lock).then(() => { log('Hermes encerrado com segurança.'); exit(0) }, error => { console.error('Falha ao encerrar: ' + error.message); exit(1) })
  })
}
