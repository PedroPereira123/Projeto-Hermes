// Servidor Hermes descartável para os testes de navegador. Código e contas são fictícios e locais.
import {mkdtempSync, rmSync} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {createApp, readConfig} from '../server/app.mjs'

const directory = mkdtempSync(path.join(os.tmpdir(), 'hermes-e2e-'))
const config = {...readConfig({ATLAS_DATA_DIR: directory, ATLAS_PORT: '8133', ATLAS_GITHUB_MODE: 'demo'}), setupCode: 'codigo-ficticio-e2e-hermes', scryptCost: 1024}
const server = createApp(config)
server.listen(8133, '127.0.0.1')
process.on('exit', () => { try { server.hermes.close(); rmSync(directory, {recursive: true, force: true}) } catch {} })
