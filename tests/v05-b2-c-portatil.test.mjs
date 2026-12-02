// B2/C · C8: caminhos portáveis, perfis de máquina e verificação de ambiente (AC-20, AC-20, AC-20).
import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import {mkdtemp, mkdir, writeFile, rm, cp, stat} from 'node:fs/promises'
import {dataDirectory, instanceRoot} from '../server/data-dir.mjs'
import {readConfig} from '../server/app.mjs'
import {parseMemoryBindings} from '../server/memory/api.mjs'
import {checkEnvironment} from '../server/environment.mjs'
import {startServer} from './helpers/v05-b2-c.mjs'

// Mesma correção de v05-b2-c-lock (Windows): a limpeza encerra antes os servidores do teste e aguarda a saída.
const servers = new WeakMap()
const own = (t, server) => servers.set(t, [...(servers.get(t) || []), server])
const temp = async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'hermes-c-'))
  t.after(async () => {
    for (const server of servers.get(t) || []) { server.child.kill('SIGKILL'); await server.exit }
    await rm(dir, {recursive: true, force: true, maxRetries: 10, retryDelay: 200})
  })
  return dir
}
const binding = directory => ({directory, roots: ['vault'], projects: ['atlas']})

test('AC-20: ATLAS_DATA_DIR relativo resolve contra a raiz da instância, não contra o diretório de trabalho', async t => {
  // CI 46948463758 (Windows): os hooks t.after rodam na ordem de registro; a restauração do diretório de trabalho precisa
  // vir ANTES da remoção das pastas, senão o Windows recusa apagar a pasta que ainda é o cwd do processo (EBUSY).
  const before = process.cwd()
  t.after(() => process.chdir(before))
  const root = await temp(t), cwd = await temp(t)
  process.chdir(cwd)
  const env = {ATLAS_INSTANCE_ROOT: root, ATLAS_DATA_DIR: path.join('ssd', 'dados')}
  assert.equal(dataDirectory(env), path.join(root, 'ssd', 'dados'))
  assert.equal(readConfig(env).dataDir, path.join(root, 'ssd', 'dados'))
  assert.equal(instanceRoot({ATLAS_INSTANCE_ROOT: root}), root)
})

test('AC-20: sem ATLAS_INSTANCE_ROOT a raiz é a pasta do repositório; absolutos continuam valendo', async t => {
  const absolute = await temp(t)
  assert.equal(dataDirectory({ATLAS_DATA_DIR: absolute}), absolute)
  assert.equal(readConfig({ATLAS_DATA_DIR: absolute}).dataDir, absolute)
  const repo = path.resolve(import.meta.dirname, '..')
  assert.equal(instanceRoot({}), repo)
  assert.equal(dataDirectory({ATLAS_DATA_DIR: 'dados'}), path.join(repo, 'dados'))
})

test('AC-20: servidor real com ATLAS_DATA_DIR relativo e diretório de trabalho diferente grava na raiz da instância', async t => {
  const root = await temp(t), cwd = await temp(t)
  const server = await startServer({ATLAS_INSTANCE_ROOT: root, ATLAS_DATA_DIR: 'dados'}, {cwd})
  own(t, server)
  assert.ok((await stat(path.join(root, 'dados', 'hermes.db'))).isFile())
  await assert.rejects(stat(path.join(cwd, 'dados')))
  server.child.kill('SIGKILL')
  await server.exit
})

test('AC-20: raízes de memória relativas resolvem contra a raiz da instância; ATLAS_MEMORY_BINDINGS absoluto segue valendo', async t => {
  const root = await temp(t)
  const relative = parseMemoryBindings(JSON.stringify({vault: binding(path.join('repos', 'projeto'))}), {root})
  assert.equal(relative.get('vault').directory, path.join(root, 'repos', 'projeto'))
  const absolute = parseMemoryBindings(JSON.stringify({vault: binding(root)}))
  assert.equal(absolute.get('vault').directory, root)
  assert.throws(() => parseMemoryBindings(JSON.stringify({vault: binding('relativo')})), /Vínculo inválido/)
})

test('AC-20: ATLAS_MACHINE_PROFILE escolhe a entrada de machines.json; perfil ausente ou inválido é recusado', async t => {
  const root = await temp(t), data = path.join(root, 'dados')
  await mkdir(data)
  await writeFile(path.join(data, 'machines.json'), JSON.stringify({notebook: {memoryBindings: {vault: binding(path.join('repos', 'a'))}}, desktop: {memoryBindings: {vault: binding(path.join('outro', 'b'))}}}))
  const base = {ATLAS_INSTANCE_ROOT: root, ATLAS_DATA_DIR: 'dados'}
  assert.equal(readConfig({...base, ATLAS_MACHINE_PROFILE: 'notebook'}).memoryBindings.get('vault').directory, path.join(root, 'repos', 'a'))
  assert.equal(readConfig({...base, ATLAS_MACHINE_PROFILE: 'desktop'}).memoryBindings.get('vault').directory, path.join(root, 'outro', 'b'))
  assert.throws(() => readConfig({...base, ATLAS_MACHINE_PROFILE: 'inexistente'}), /perfil/i)
  assert.throws(() => readConfig({...base, ATLAS_MACHINE_PROFILE: '__proto__'}), /perfil/i)
  assert.throws(() => readConfig({ATLAS_INSTANCE_ROOT: root, ATLAS_PERSISTENCE: 'off', ATLAS_MACHINE_PROFILE: 'notebook'}), /perfil/i)
  // sem perfil, nada muda; ATLAS_MEMORY_BINDINGS explícito tem precedência
  assert.equal(readConfig(base).memoryBindings, null)
  const explicit = readConfig({...base, ATLAS_MACHINE_PROFILE: 'notebook', ATLAS_MEMORY_BINDINGS: JSON.stringify({vault: binding(root)})})
  assert.equal(explicit.memoryBindings.get('vault').directory, root)
})

test('AC-20: machines.json malformado dá diagnóstico claro', async t => {
  const root = await temp(t), data = path.join(root, 'dados')
  await mkdir(data)
  await writeFile(path.join(data, 'machines.json'), '{nao é json')
  assert.throws(() => readConfig({ATLAS_INSTANCE_ROOT: root, ATLAS_DATA_DIR: 'dados', ATLAS_MACHINE_PROFILE: 'x'}), /machines\.json/)
})

test('AC-20: simula outra letra de unidade movendo a raiz da instância; caminhos relativos seguem a raiz nova', async t => {
  const first = await temp(t), second = path.join(await temp(t), 'E-simulado')
  const layout = async root => {
    await mkdir(path.join(root, 'dados'), {recursive: true})
    await writeFile(path.join(root, 'dados', 'machines.json'), JSON.stringify({m: {memoryBindings: {vault: binding('repo')}}}))
  }
  await layout(first)
  const env = root => ({ATLAS_INSTANCE_ROOT: root, ATLAS_DATA_DIR: 'dados', ATLAS_MACHINE_PROFILE: 'm'})
  assert.equal(readConfig(env(first)).memoryBindings.get('vault').directory, path.join(first, 'repo'))
  await cp(first, second, {recursive: true})
  const moved = readConfig(env(second))
  assert.equal(moved.dataDir, path.join(second, 'dados'))
  assert.equal(moved.memoryBindings.get('vault').directory, path.join(second, 'repo'))
})

test('AC-23: verificação de ambiente: Node abaixo de 22.13 recusa, Git ausente só avisa', () => {
  for (const version of ['22.12.9', '20.18.0', '18.0.0', '22.5.0']) {
    const result = checkEnvironment({nodeVersion: version, gitAvailable: true})
    assert.equal(result.ok, false, version)
    assert.match(result.errors[0], /Node/)
    assert.match(result.errors[0], /22\.13/)
  }
  for (const version of ['22.13.0', '22.23.5', '24.0.1', '26.13.1']) assert.equal(checkEnvironment({nodeVersion: version, gitAvailable: true}).ok, true, version)
  const semGit = checkEnvironment({nodeVersion: '22.13.0', gitAvailable: false})
  assert.equal(semGit.ok, true)
  assert.equal(semGit.errors.length, 0)
  assert.match(semGit.warnings[0], /Git/)
  assert.match(semGit.warnings[0], /mem[óo]ria/i)
  assert.equal(checkEnvironment({nodeVersion: '22.13.0', gitAvailable: true}).warnings.length, 0)
})
