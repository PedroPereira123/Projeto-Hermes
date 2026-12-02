// Desligamento seguro (C8): para de aceitar requisições, checkpoint TRUNCATE do WAL, fecha o banco e remove a trava.
const pending = new WeakMap()

export function gracefulStop(server, lock) {
  if (!pending.has(server)) pending.set(server, (async () => {
    // O 'close' do servidor faz o checkpoint e fecha o banco (createApp); aqui garantimos a ordem mesmo se ele não estava ouvindo.
    await new Promise(resolve => { try { server.close(() => resolve()) } catch { resolve() } server.closeAllConnections?.() })
    try { server.shutdownStorage?.() } finally { lock?.release() }
  })())
  return pending.get(server)
}

// Sinais: SIGINT/SIGTERM. No Windows, só Ctrl+C no console (SIGINT) chega ao processo; kill de fora o encerra à força.
export function installShutdown(server, lock, {log = console.log, exit = process.exit, signals = ['SIGINT', 'SIGTERM']} = {}) {
  for (const signal of signals) process.once(signal, () => {
    gracefulStop(server, lock).then(() => { log('Hermes encerrado com segurança.'); exit(0) }, error => { console.error('Falha ao encerrar: ' + error.message); exit(1) })
  })
}
