// Instrumentação de processos de teste. Não fecha nada durante a remoção da trava.
import fs from 'node:fs'
import {syncBuiltinESMExports} from 'node:module'
import {basename} from 'node:path'
import {DatabaseSync} from 'node:sqlite'

const {AUDIT_TRACE, AUDIT_RESUME} = process.env
const record = event => fs.appendFileSync(AUDIT_TRACE, event + '\n')
const {open, close} = DatabaseSync.prototype
const unlink = fs.unlinkSync
let connection, confirmed = false

DatabaseSync.prototype.open = function (...args) {
  connection = this
  confirmed = false
  try { const result = open.apply(this, args); record('abertura-ok'); return result }
  catch (error) { record('abertura-falhou'); throw error }
}
DatabaseSync.prototype.close = function (...args) {
  if (AUDIT_RESUME && this === connection) {
    record('fechamento-injetado')
    const barrier = new Int32Array(new SharedArrayBuffer(4))
    const deadline = Date.now() + 12000
    while (!fs.existsSync(AUDIT_RESUME) && Date.now() < deadline) Atomics.wait(barrier, 0, 0, 15)
    if (!fs.existsSync(AUDIT_RESUME)) throw Error('barreira de auditoria expirou')
    throw Error('fechamento sintético recusado')
  }
  try { const result = close.apply(this, args); confirmed = this === connection; record('fechado'); return result }
  catch (error) {
    if (error.code === 'ERR_INVALID_STATE' && error.message === 'database is not open') {
      confirmed = this === connection
      record('já-fechado')
    }
    throw error
  }
}
fs.unlinkSync = function (file, ...args) {
  if (basename(String(file)) === 'hermes.lock') {
    const state = !connection ? 'sem-abertura' : confirmed && connection.isOpen !== true ? 'confirmado' : 'incerto'
    record('remoção:' + state)
  }
  return unlink.call(this, file, ...args)
}
syncBuiltinESMExports()
