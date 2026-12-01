import {fileURLToPath} from 'node:url'
import config from '../../../playwright.config.mjs'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const {channel, ...use} = config.use
export default {
  ...config,
  testDir: new URL('../../../e2e/', import.meta.url).pathname,
  outputDir: '/tmp/hermes-b1-playwright-results',
  use: {...use, launchOptions: {...use.launchOptions, executablePath: '/usr/bin/chromium'}},
  webServer: config.webServer.map(server => ({...server, cwd: root}))
}
