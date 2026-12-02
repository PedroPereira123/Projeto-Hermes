// B2R-01a (reauditoria 3, teste): observa, no processo real do servidor, a abertura EXPLÍCITA do SQLite e o estado NATIVO
// de cada conexão no instante em que a trava é liberada. Não simula o SQLite: os métodos originais do node:sqlite são
// chamados; só se registra o que acontece. Falha injetada:
//   B2R_CLOSE_FAIL=1  close() lança um erro sintético antes de chamar o original (fechamento NÃO confirmado).
// Eventos gravados em B2R_TRACE (um por linha):
//   sqlite-open, sqlite-open-ok, sqlite-open-falhou       chamadas a DatabaseSync#open (o construtor com {open: false} não abre);
//   sqlite-fechado                                         close() original concluiu (havia handle e ele foi fechado);
//   sqlite-ja-fechado                                      close() original lançou exatamente "database is not open";
//   sqlite-close-falhou                                    falha injetada;
//   handles-abertos-na-liberacao=N                         sonda nativa, imediatamente antes de remover hermes.lock;
//   trava-liberada                                         hermes.lock removido.
// A sonda chama o close() ORIGINAL em cada conexão vista por open(): se ele conclui, havia um handle aberto no momento da
// liberação (defeito; o handle é fechado pela sonda). "database is not open" prova que não havia. Funciona no Node 22.13.0,
// que não expõe DatabaseSync#isOpen.
import fs from 'node:fs'
import {syncBuiltinESMExports} from 'node:module'
import {DatabaseSync} from 'node:sqlite'

const {B2R_TRACE, B2R_CLOSE_FAIL} = process.env
const log = event => B2R_TRACE && fs.appendFileSync(B2R_TRACE, event + '\n')
const notOpen = error => error?.code === 'ERR_INVALID_STATE' && error.message === 'database is not open'
const {open, close} = DatabaseSync.prototype
const seen = []
DatabaseSync.prototype.open = function (...args) {
  seen.push(this)
  log('sqlite-open')
  try {
    const result = open.apply(this, args)
    log('sqlite-open-ok')
    return result
  } catch (error) { log('sqlite-open-falhou'); throw error }
}
DatabaseSync.prototype.close = function (...args) {
  if (B2R_CLOSE_FAIL === '1') { log('sqlite-close-falhou'); throw Error('falha injetada de fechamento') }
  try {
    const result = close.apply(this, args)
    log('sqlite-fechado')
    return result
  } catch (error) { log(notOpen(error) ? 'sqlite-ja-fechado' : 'sqlite-close-erro'); throw error }
}
const isLock = file => String(file).endsWith('hermes.lock')
const unlink = fs.unlinkSync
fs.unlinkSync = function (file, ...args) {
  if (isLock(file)) {
    let retained = 0
    for (const db of seen) { try { close.call(db); retained++ } catch (error) { if (!notOpen(error)) retained++ } }
    log('handles-abertos-na-liberacao=' + retained)
  }
  const result = unlink.call(this, file, ...args)
  if (isLock(file)) log('trava-liberada')
  return result
}
syncBuiltinESMExports()
