// B2R/C · R4 (B2-INF-07): ATLAS_INSTANCE_ROOT relativo é resolvido contra a raiz do repositório, nunca contra o diretório de trabalho.
import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import {mkdtemp, mkdir, rm, stat} from 'node:fs/promises'
import {instanceRoot, dataDirectory} from '../server/data-dir.mjs'
import {startServer} from './helpers/v05-b2-c.mjs'

const REPO = path.resolve(import.meta.dirname, '..')

test('INF-07: raiz relativa ancora na pasta do repositório, com qualquer diretório de trabalho', async t => {
  const cwd = await mkdtemp(path.join(os.tmpdir(), 'hermes-c-raiz-')), before = process.cwd()
  process.chdir(cwd)
  t.after(async () => { process.chdir(before); await rm(cwd, {recursive: true, force: true}) })
  assert.equal(instanceRoot({ATLAS_INSTANCE_ROOT: path.join('ssd', 'hermes')}), path.join(REPO, 'ssd', 'hermes'))
  assert.equal(dataDirectory({ATLAS_INSTANCE_ROOT: 'ssd', ATLAS_DATA_DIR: 'dados'}), path.join(REPO, 'ssd', 'dados'))
  assert.equal(instanceRoot({ATLAS_INSTANCE_ROOT: '.'}), REPO)
  // Absoluta continua como informada.
  assert.equal(instanceRoot({ATLAS_INSTANCE_ROOT: cwd}), cwd)
})

test('INF-07: servidor real com raiz relativa e dados relativos grava sob o repositório, não sob o diretório de trabalho', async t => {
  const cwd = await mkdtemp(path.join(os.tmpdir(), 'hermes-c-raiz-cwd-'))
  // Raiz relativa que aponta para uma pasta temporária fora do repositório (relativa à raiz do repositório).
  // CI 46948463758 (Windows): a pasta-alvo fica na MESMA unidade do repositório. Entre unidades (C: e D:), path.relative
  // devolve um caminho absoluto e a raiz "relativa" do teste deixaria de ser relativa.
  const target = await mkdtemp(path.join(path.dirname(REPO), 'hermes-c-raiz-alvo-'))
  const relative = path.relative(REPO, target)
  assert.ok(!path.isAbsolute(relative), 'a raiz do teste precisa ser relativa: ' + relative)
  let server
  t.after(async () => {
    if (server) { server.child.kill('SIGKILL'); await server.exit }
    await rm(cwd, {recursive: true, force: true, maxRetries: 10, retryDelay: 200})
    await rm(target, {recursive: true, force: true, maxRetries: 10, retryDelay: 200})
  })
  // Diretório de trabalho profundo: a mesma raiz relativa, resolvida contra ele, apontaria para outro lugar (dentro de cwd).
  const deep = path.join(cwd, 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h')
  await mkdir(deep, {recursive: true})
  const wrong = path.resolve(deep, relative)
  assert.notEqual(wrong, target)
  server = await startServer({ATLAS_INSTANCE_ROOT: relative, ATLAS_DATA_DIR: 'dados'}, {cwd: deep})
  assert.ok((await stat(path.join(target, 'dados', 'hermes.db'))).isFile())
  await assert.rejects(stat(wrong), 'nada é criado relativo ao diretório de trabalho')
})
