// B2R-01 (teste): instrumenta, num processo sintético, a ordem entre fechar o SQLite e liberar a trava; e, com
// B2R_CLOSE_FAIL=1, simula fechamento que não acontece (close vira operação vazia), para provar que a trava é mantida.
import fs from 'node:fs'
import {syncBuiltinESMExports} from 'node:module'
import {DatabaseSync} from 'node:sqlite'

const {B2R_TRACE, B2R_CLOSE_FAIL} = process.env
const log = event => B2R_TRACE && fs.appendFileSync(B2R_TRACE, event + '\n')
const close = DatabaseSync.prototype.close
const unlink = fs.unlinkSync
DatabaseSync.prototype.close = function (...args) {
  if (B2R_CLOSE_FAIL === '1') { log('sqlite-close-ignorado'); return }
  const result = close.apply(this, args)
  log('sqlite-fechado')
  return result
}
fs.unlinkSync = function (file, ...args) {
  const result = unlink.call(this, file, ...args)
  if (String(file).endsWith('hermes.lock')) log('trava-liberada')
  return result
}
syncBuiltinESMExports()
