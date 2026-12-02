// B2R-01 (teste): instrumenta, num processo sintético, a ordem entre fechar o SQLite e liberar a trava. Falhas injetadas:
//   B2R_CLOSE_FAIL=1  close() lança um erro desconhecido (não é "database is not open");
//   B2R_HUB_FAIL=1    a primeira consulta à tabela da ponte falha (falha DEPOIS de abrir o banco);
//   B2R_INIT_FAIL=1   a inicialização do SQLite falha DURANTE a abertura (dentro de openRepository).
import fs from 'node:fs'
import {syncBuiltinESMExports} from 'node:module'
import {DatabaseSync} from 'node:sqlite'

const {B2R_TRACE, B2R_CLOSE_FAIL, B2R_HUB_FAIL, B2R_INIT_FAIL} = process.env
const log = event => B2R_TRACE && fs.appendFileSync(B2R_TRACE, event + '\n')
const {close, prepare, exec} = DatabaseSync.prototype
const unlink = fs.unlinkSync
DatabaseSync.prototype.close = function (...args) {
  if (B2R_CLOSE_FAIL === '1') { log('sqlite-close-falhou'); throw Error('falha injetada de fechamento') }
  const result = close.apply(this, args)
  log('sqlite-fechado')
  return result
}
DatabaseSync.prototype.exec = function (sql, ...args) {
  if (B2R_INIT_FAIL === '1' && String(sql).includes('PRAGMA foreign_keys = ON')) { log('sqlite-aberto'); throw Error('falha injetada na inicialização') }
  return exec.call(this, sql, ...args)
}
DatabaseSync.prototype.prepare = function (sql, ...args) {
  if (B2R_HUB_FAIL === '1' && String(sql).includes('FROM keys')) { log('falha-depois-de-abrir'); throw Error('falha injetada depois de abrir') }
  return prepare.call(this, sql, ...args)
}
fs.unlinkSync = function (file, ...args) {
  const result = unlink.call(this, file, ...args)
  if (String(file).endsWith('hermes.lock')) log('trava-liberada')
  return result
}
syncBuiltinESMExports()
