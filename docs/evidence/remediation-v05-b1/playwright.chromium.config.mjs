// Mesma configuração do projeto, sem o canal msedge: usa o Chromium instalado no ambiente.
import {fileURLToPath} from 'node:url'
import config from '../../../playwright.config.mjs'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const {channel, ...use} = config.use
export default {
  ...config,
  testDir: new URL('../../../e2e/', import.meta.url).pathname,
  outputDir: '/tmp/hermes-rem-playwright-results',
  // O Playwright fixado no projeto procura outra revisão do Chromium; usa o binário já instalado no ambiente.
  use: {...use, launchOptions: {...use.launchOptions, executablePath: process.env.ATLAS_BROWSER_EXECUTABLE || '/opt/pw-browsers/chromium'}},
  webServer: config.webServer.map(server => ({...server, cwd: root}))
}
