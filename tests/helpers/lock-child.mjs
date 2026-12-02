// Processo filho dos testes da trava: tenta adquirir, informa o resultado e segura por um tempo.
import {acquireInstanceLock} from '../../server/instance-lock.mjs'
const [dir, hold] = process.argv.slice(2)
try {
  const lock = acquireInstanceLock(dir, {kind: 'server'})
  console.log('ACQUIRED ' + process.pid)
  setTimeout(() => { lock.release(); console.log('RELEASED') }, Number(hold))
} catch (error) { console.log('REFUSED ' + error.code) }
