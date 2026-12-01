// Usa um navegador já instalado (Edge por padrão), sem baixar nada. Defina ATLAS_BROWSER=chrome para trocar.
import {defineConfig} from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 90000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {baseURL: 'http://127.0.0.1:8131', channel: process.env.ATLAS_BROWSER || 'msedge', trace: 'retain-on-failure'},
  webServer: [
    {command: 'node server/index.mjs', url: 'http://127.0.0.1:8131', env: {ATLAS_PORT: '8131', ATLAS_GITHUB_MODE: 'demo', ATLAS_PERSISTENCE: 'off'}, reuseExistingServer: false},
    {command: 'node e2e/readonly-server.mjs', url: 'http://127.0.0.1:8132', reuseExistingServer: false},
    {command: 'node e2e/hermes-server.mjs', url: 'http://127.0.0.1:8133', reuseExistingServer: false}
  ]
})
