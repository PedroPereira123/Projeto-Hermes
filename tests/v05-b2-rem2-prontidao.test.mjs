// B2R-02: a prontidão do servidor de teste é o sinal específico que o teste usa, não a primeira linha de inicialização.
// A janela entre "Dados em" e o código de configuração é forçada (preload que atrasa só a segunda linha), sem sorte de escalonamento.
import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import {mkdtemp, rm} from 'node:fs/promises'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {startServer} from './helpers/v05-b2-c.mjs'

const DELAY = ['--import', pathToFileURL(fileURLToPath(new URL('./helpers/v05-b2-rem2-atrasar-codigo.mjs', import.meta.url))).href]
const SETUP_READY = /^Primeiro acesso\. Código de configuração desta execução: \S+$/m
const code = output => /Código de configuração desta execução: (\S+)/.exec(output)?.[1]

async function scenario(t, options) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'hermes-b2r02-'))
  const procs = []
  t.after(async () => {
    for (const p of procs) { if (p.child.exitCode === null && p.child.signalCode === null) p.child.kill('SIGKILL'); await p.exit }
    await rm(dir, {recursive: true, force: true, maxRetries: 10, retryDelay: 200})
  })
  return startServer({ATLAS_DATA_DIR: path.join(dir, 'dados')}, {execArgv: DELAY, track: p => procs.push(p), ...options})
}

test('B2R-02: com a linha do código atrasada, a prontidão específica espera por ela', async t => {
  const server = await scenario(t, {ready: SETUP_READY})
  assert.ok(code(server.output()), server.output())
})

test('B2R-02 (caracterização): a prontidão antiga, pela primeira linha, abre a janela que derrubava o teste de SIGTERM', async t => {
  const server = await scenario(t, {})
  assert.equal(code(server.output()), undefined, 'a linha "Dados em" chega antes do código: esperar só por ela não basta')
})
