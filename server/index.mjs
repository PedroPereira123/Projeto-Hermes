import {createApp, readConfig} from './app.mjs'
import {dataDirectory} from './data-dir.mjs'

let config
try {
  // Ao iniciar pelo terminal, a persistência central vem ligada; ATLAS_PERSISTENCE=off volta ao modo do navegador.
  const env = process.env.ATLAS_PERSISTENCE === 'off' ? process.env : {...process.env, ATLAS_DATA_DIR: dataDirectory(process.env)}
  config = readConfig(env)
} catch (error) { console.error('Configuração inválida: ' + error.message); process.exit(1) }

let server
try { server = createApp(config) } catch (error) { console.error('Não foi possível abrir o Hermes: ' + error.message); process.exit(1) }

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

for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { server.closeAllConnections(); server.close(() => process.exit(0)) })
