// Processo filho dos testes da remediação C: tenta adquirir a trava COM recuperação confirmada, informa o resultado e,
// se adquiriu, segura a trava até o arquivo <liberar> existir. Sem tempos fixos: o teste decide quando liberar.
import {existsSync} from 'node:fs'
import {acquireInstanceLock} from '../../server/instance-lock.mjs'
const [dir, release] = process.argv.slice(2)
let lock
try {
  lock = acquireInstanceLock(dir, {kind: 'cli', recover: true})
  console.log('ACQUIRED ' + process.pid)
} catch (error) { console.log('REFUSED ' + error.code) }
if (lock) {
  const poll = setInterval(() => { if (existsSync(release)) { clearInterval(poll); lock.release(); console.log('RELEASED') } }, 20)
}
