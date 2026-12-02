// Contrato único de encerramento da persistência (B2R-01, R1). Estados:
//   not-opened   nenhuma tentativa nativa de abertura (falha antes de DatabaseSync#open; o construtor usa {open: false}).
//                Uma abertura que FALHA não é not-opened: o handle pode ter sido alocado (Node 22.13.0); vale o fechamento;
//   open         conexão aberta;
//   closed       fechamento CONFIRMADO;
//   close-failed fechamento falhou ou não pôde ser confirmado.
// A trava da instância só pode ser liberada em not-opened ou closed. Uma exceção desconhecida não é confirmação.
export const STORAGE = Object.freeze({NOT_OPENED: 'not-opened', OPEN: 'open', CLOSED: 'closed', CLOSE_FAILED: 'close-failed'})
export const releasable = state => state === STORAGE.NOT_OPENED || state === STORAGE.CLOSED

// Única condição reconhecida como "já estava fechado": o que o node:sqlite devolve ao fechar ou usar um banco fechado,
// idêntica no Node 22.13.0, 24 e 26 (docs/evidence/v05-b2/rem3/02-semantica-sqlite-por-versao.txt).
const alreadyClosed = error => error?.code === 'ERR_INVALID_STATE' && error.message === 'database is not open'

// Fecha e confirma. Confirmação positiva: close() retornou (ou lançou exatamente "database is not open") e, onde o
// Node expõe `isOpen` (24+), ele é false. Sem sonda por consulta: qualquer outra exceção é close-failed.
export function closeDatabase(db) {
  try { db.close() } catch (error) {
    if (!alreadyClosed(error)) return {state: STORAGE.CLOSE_FAILED, error}
  }
  if ('isOpen' in db && db.isOpen !== false) return {state: STORAGE.CLOSE_FAILED, error: Error('o SQLite informa que o banco continua aberto depois do fechamento')}
  return {state: STORAGE.CLOSED}
}
