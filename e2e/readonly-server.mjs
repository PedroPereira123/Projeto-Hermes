// Servidor em modo readonly com o GitHub substituído por fixtures. Valores fictícios, só para teste local.
import {createApp, readConfig} from '../server/app.mjs'
import {fixtureFetch} from '../tests/fixtures/github.mjs'

const config = readConfig({ATLAS_GITHUB_MODE: 'readonly', GITHUB_TOKEN: 'token-ficticio-de-teste', ATLAS_ACCESS_KEY: 'chave-ficticia-de-teste-e2e', ATLAS_PORT: '8132'})
createApp(config, {fetch: fixtureFetch()}).listen(8132, '127.0.0.1')
