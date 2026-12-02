import {requireEnvironment} from './environment.mjs'

// Antes de carregar o restante: Node antigo falha com mensagem clara, não com um erro de módulo.
const environment = requireEnvironment()

const {createApp, readConfig} = await import('./app.mjs')
const {dataDirectory} = await import('./data-dir.mjs')
const {acquireInstanceLock, RECOVER_FLAG} = await import('./instance-lock.mjs')
const {installShutdown, closeStorageThenRelease} = await import('./lifecycle.mjs')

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

// Falha antes de servir (B2R-01, R1): o diagnóstico original sai primeiro; depois a persistência é fechada e o fechamento
// confirmado, e SÓ ENTÃO a trava é liberada. Se a limpeza falhar, a trava é mantida (a exclusão operacional continua) e o
// processo sai com 1; a recuperação, com o processo encerrado, exige --recuperar-trava. Falha da liberação é relatada.
const abort = (message, error, server) => {
  console.error(message + error.message)
  if (error.storageStillOpen) {
    console.error('A persistência não pôde ser fechada; a trava da instância foi mantida. Depois de encerrado este processo, use --recuperar-trava.')
    process.exit(1)
  }
  try { closeStorageThenRelease(server, lock) } catch (cleanup) {
    console.error('Falha ao fechar a persistência (' + cleanup.message + '); a trava da instância foi mantida. Depois de encerrado este processo, use --recuperar-trava.')
  }
  process.exit(1)
}
let server
try { server = createApp(config) } catch (error) { abort('Não foi possível abrir o Hermes: ', error) }
server.once('error', error => abort('Não foi possível escutar: ', error, server))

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
