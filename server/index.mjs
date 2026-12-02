import {requireEnvironment} from './environment.mjs'

// Antes de carregar o restante: Node antigo falha com mensagem clara, não com um erro de módulo.
const environment = requireEnvironment()

const {createApp, readConfig} = await import('./app.mjs')
const {dataDirectory} = await import('./data-dir.mjs')
const {acquireInstanceLock, RECOVER_FLAG} = await import('./instance-lock.mjs')
const {installShutdown} = await import('./lifecycle.mjs')

let config
try {
  // Ao iniciar pelo terminal, a persistência central vem ligada; ATLAS_PERSISTENCE=off volta ao modo do navegador.
  const env = process.env.ATLAS_PERSISTENCE === 'off' ? process.env : {...process.env, ATLAS_DATA_DIR: dataDirectory(process.env)}
  config = readConfig(env)
} catch (error) { console.error('Configuração inválida: ' + error.message); process.exit(1) }
// Sem Git, a memória Git fica indisponível (o aviso já foi impresso).
if (environment.warnings.length && config.memoryBindings) config = {...config, memoryBindings: null}

// Instância escritora única: a trava vale enquanto o servidor vive. --recuperar-trava (ou ATLAS_RECUPERAR_TRAVA=1) confirma a recuperação de trava obsoleta.
let lock = null
if (config.dataDir) {
  try { lock = acquireInstanceLock(config.dataDir, {kind: 'server', recover: process.argv.includes(RECOVER_FLAG) || process.env.ATLAS_RECUPERAR_TRAVA === '1'}) } catch (error) { console.error(error.message); process.exit(1) }
}

// Falha antes de servir: libera a trava; falha da liberação é relatada, não engolida (R1).
const releaseLock = () => { try { lock?.release() } catch (error) { console.error('Falha ao liberar a trava: ' + error.message) } }
let server
try { server = createApp(config) } catch (error) { releaseLock(); console.error('Não foi possível abrir o Hermes: ' + error.message); process.exit(1) }
server.once('error', error => { releaseLock(); console.error('Não foi possível escutar: ' + error.message); process.exit(1) })

server.listen(config.port, config.host, () => {
  console.log('Project Atlas em http://127.0.0.1:' + config.port + ' · modo GitHub: ' + config.mode)
  if (server.hermes) {
    console.log('Dados em ' + config.dataDir)
    if (server.hermes.auth.needsSetup()) console.log('Primeiro acesso. Código de configuração desta execução: ' + server.hermes.auth.setupCode)
  } else if (config.mode === 'readonly' || config.memoryBindings) {
    // A chave é do Atlas local, não do GitHub. O token nunca é impresso.
    console.log(config.generated ? 'Chave de acesso local desta execução: ' + config.accessKey : 'Use a chave definida em ATLAS_ACCESS_KEY.')
  }
})

// SIGINT/SIGTERM: parar de aceitar, checkpoint do WAL, fechar o banco e remover a trava.
installShutdown(server, lock)
