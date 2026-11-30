import {createApp, readConfig} from './app.mjs'

let config
try { config = readConfig() } catch (error) { console.error('Configuração inválida: ' + error.message); process.exit(1) }

createApp(config).listen(config.port, config.host, () => {
  console.log('Project Atlas em http://127.0.0.1:' + config.port + ' · modo GitHub: ' + config.mode)
  // A chave é do Atlas local, não do GitHub. O token nunca é impresso.
  if (config.mode === 'readonly' || config.memoryBindings) console.log(config.generated ? 'Chave de acesso local desta execução: ' + config.accessKey : 'Use a chave definida em ATLAS_ACCESS_KEY.')
})
