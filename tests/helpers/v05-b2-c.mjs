// Apoio dos testes da frente C do B2: processos reais do servidor e da CLI, sempre com pastas e portas temporárias.
import {spawn, spawnSync} from 'node:child_process'
import net from 'node:net'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

export const ROOT = fileURLToPath(new URL('../..', import.meta.url))
export const INDEX = path.join(ROOT, 'server', 'index.mjs')
export const CLI = path.join(ROOT, 'server', 'cli.mjs')

export const freePort = () => new Promise((resolve, reject) => {
  const probe = net.createServer().once('error', reject).listen(0, '127.0.0.1', () => { const {port} = probe.address(); probe.close(() => resolve(port)) })
})

const cleanEnv = extra => {
  const env = {...process.env, ...extra}
  for (const key of ['ATLAS_DATA_DIR', 'ATLAS_PERSISTENCE', 'ATLAS_INSTANCE_ROOT', 'ATLAS_MACHINE_PROFILE', 'ATLAS_MEMORY_BINDINGS', 'HERMES_BACKUP_PASSPHRASE', 'ATLAS_RECUPERAR_TRAVA'])
    if (!(key in extra)) delete env[key]
  return env
}

// Sobe o servidor e espera a linha "Dados em"; resolve com {child, output(), exit}.
export async function startServer(env, {args = [], cwd = ROOT, expectStart = true} = {}) {
  const port = await freePort()
  const child = spawn(process.execPath, [INDEX, ...args], {cwd, env: cleanEnv({ATLAS_PORT: String(port), ...env}), stdio: ['ignore', 'pipe', 'pipe']})
  let out = ''
  child.stdout.on('data', d => { out += d }); child.stderr.on('data', d => { out += d })
  const exit = new Promise(resolve => child.once('exit', (code, signal) => resolve({code, signal})))
  const started = new Promise(resolve => {
    const poll = setInterval(() => { if (out.includes('Dados em ')) { clearInterval(poll); resolve(true) } }, 20)
    exit.then(() => { clearInterval(poll); resolve(false) })
  })
  const up = await started
  if (expectStart && !up) throw Error('servidor não subiu: ' + out)
  return {child, port, output: () => out, exit}
}

export const runCli = (args, env, {input, cwd = ROOT} = {}) => {
  const result = spawnSync(process.execPath, [CLI, ...args], {cwd, env: cleanEnv(env), input, encoding: 'utf8', timeout: 60000})
  return {status: result.status, stdout: result.stdout, stderr: result.stderr, all: result.stdout + result.stderr}
}
