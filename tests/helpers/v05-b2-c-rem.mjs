// Apoio dos testes da remediação C do B2: processos reais da CLI com barreira (v05-b2-c-pausa.mjs) e espera por condição.
import {spawn} from 'node:child_process'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {ROOT, CLI} from './v05-b2-c.mjs'

export const PAUSA = path.join(ROOT, 'tests', 'helpers', 'v05-b2-c-pausa.mjs')
export const RECUPERAR = path.join(ROOT, 'tests', 'helpers', 'v05-b2-c-recuperar.mjs')

export const cleanEnv = extra => {
  const env = {...process.env, ...extra}
  for (const key of ['ATLAS_DATA_DIR', 'ATLAS_PERSISTENCE', 'ATLAS_INSTANCE_ROOT', 'ATLAS_MACHINE_PROFILE', 'ATLAS_MEMORY_BINDINGS', 'HERMES_BACKUP_PASSPHRASE', 'ATLAS_RECUPERAR_TRAVA', 'HERMES_TESTE_PAUSA', 'HERMES_NEW_PASSWORD'])
    if (!(key in extra)) delete env[key]
  return env
}

// Espera uma condição (barreira), nunca um tempo fixo; o limite só evita travar a suíte se a condição nunca vier.
export async function until(predicate, what, limit = 60000) {
  const start = Date.now()
  while (!(await predicate())) {
    if (Date.now() - start > limit) throw Error('tempo esgotado esperando: ' + what)
    await new Promise(resolve => setTimeout(resolve, 20))
  }
}

// Processo real (CLI ou script), opcionalmente pausado numa barreira: {dir, op}.
export function spawnNode(script, args, env, {pause} = {}) {
  const execArgv = pause ? ['--import', pathToFileURL(PAUSA).href] : []
  const child = spawn(process.execPath, [...execArgv, script, ...args], {cwd: ROOT, env: cleanEnv({...env, ...(pause ? {HERMES_TESTE_PAUSA: JSON.stringify(pause)} : {})}), stdio: ['ignore', 'pipe', 'pipe']})
  let out = ''
  child.stdout.on('data', d => { out += d }); child.stderr.on('data', d => { out += d })
  const exit = new Promise(resolve => child.once('exit', (code, signal) => resolve({code, signal})))
  return {child, output: () => out, exit}
}
export const spawnCli = (args, env, options) => spawnNode(CLI, args, env, options)
