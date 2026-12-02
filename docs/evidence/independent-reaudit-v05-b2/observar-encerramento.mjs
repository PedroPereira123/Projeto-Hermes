// Instrumenta apenas a ordem de encerramento no processo sintético de teste.
import fs from 'node:fs'
import {syncBuiltinESMExports} from 'node:module'
import {DatabaseSync} from 'node:sqlite'

const {B2R_TRACE} = process.env
const log = event => fs.appendFileSync(B2R_TRACE, event + '\n')
const close = DatabaseSync.prototype.close
const unlink = fs.unlinkSync
DatabaseSync.prototype.close = function (...args) {
  const result = close.apply(this, args)
  log('sqlite-fechado')
  return result
}
fs.unlinkSync = function (path, ...args) {
  const result = unlink.call(this, path, ...args)
  if (String(path).endsWith('hermes.lock')) log('trava-liberada')
  return result
}
syncBuiltinESMExports()
