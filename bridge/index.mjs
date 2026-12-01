// Uso: npm run bridge -- pair <url-do-hermes> <código> [nome]   |   npm run bridge -- run
import os from 'node:os'
import path from 'node:path'
import {parseMemoryBindings} from '../server/memory/api.mjs'
import {pairBridge, runBridge} from './agent.mjs'

const [command, url, code, name] = process.argv.slice(2)
const directory = path.resolve(process.env.HERMES_BRIDGE_DIR || path.join(os.homedir(), '.hermes-bridge'))

try {
  if (command === 'pair' && url && code) {
    const result = await pairBridge({coreUrl: url, code, name: name || os.hostname(), directory})
    console.log('Dispositivo pareado: ' + result.deviceId + '\nIdentidade guardada em ' + directory)
  } else if (command === 'run') {
    const bindings = parseMemoryBindings(process.env.ATLAS_MEMORY_BINDINGS)
    if (!bindings?.size) throw Error('Defina ATLAS_MEMORY_BINDINGS com os repositórios autorizados nesta máquina.')
    const stop = new AbortController()
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => stop.abort())
    console.log('Ponte local com ' + bindings.size + ' fonte(s). Ctrl+C desconecta.')
    const outcome = await runBridge({directory, bindings, signal: stop.signal, report: status => console.log('Ponte ' + status)})
    console.log(outcome === 'revoked' ? 'Acesso revogado ou recusado pelo núcleo. Faça um novo pareamento.' : 'Ponte desconectada.')
    if (outcome === 'revoked') process.exitCode = 1
  } else {
    console.log('Uso: npm run bridge -- pair <url-do-hermes> <código> [nome]\n     npm run bridge -- run')
    process.exitCode = 1
  }
} catch (error) {
  console.error('Falha: ' + error.message)
  process.exitCode = 1
}
