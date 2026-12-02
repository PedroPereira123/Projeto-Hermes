// Fault injection only for the synthetic child process.
import fs from 'node:fs'
import {syncBuiltinESMExports} from 'node:module'
import {DatabaseSync} from 'node:sqlite'

const {AUDIT_TRACE, AUDIT_SCENARIO} = process.env
const record = event => fs.appendFileSync(AUDIT_TRACE, event + '\n')
const exec = DatabaseSync.prototype.exec
const close = DatabaseSync.prototype.close
const prepare = DatabaseSync.prototype.prepare
const unlink = fs.unlinkSync
let attemptedClose = false

DatabaseSync.prototype.exec = function (sql) {
  if (AUDIT_SCENARIO.startsWith('init-') && sql.includes('PRAGMA foreign_keys = ON')) {
    record('sqlite-aberto')
    throw Error('falha sintética da inicialização SQLite')
  }
  return exec.call(this, sql)
}
DatabaseSync.prototype.close = function () {
  attemptedClose = true
  if (AUDIT_SCENARIO === 'init-close-falha' || AUDIT_SCENARIO === 'signal-probe-falha') {
    record('sqlite-close-falhou')
    throw Error('falha sintética de fechamento SQLite')
  }
  const result = close.call(this)
  record('sqlite-fechado')
  return result
}
DatabaseSync.prototype.prepare = function (sql) {
  if (AUDIT_SCENARIO === 'signal-probe-falha' && attemptedClose && sql === 'SELECT 1') {
    record('sonda-erro-desconhecido')
    throw Object.assign(Error('falha sintética da sonda SQLite'), {code: 'ERR_SQLITE_ERROR'})
  }
  return prepare.call(this, sql)
}
fs.unlinkSync = function (file, ...args) {
  const result = unlink.call(this, file, ...args)
  if (String(file).endsWith('hermes.lock')) record('trava-liberada')
  return result
}
syncBuiltinESMExports()
