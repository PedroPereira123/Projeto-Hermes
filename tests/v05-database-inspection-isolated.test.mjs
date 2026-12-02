// F-01 / F-02 (homologação independente final): a inspeção de bancos nunca toca o diretório original.
// Para cada cenário compara o conteúdo (SHA-256 de cada arquivo) e a listagem do diretório antes e depois.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {appendFileSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {inspectDatabase} from '../server/persistence/inspect.mjs'
import {openRepository, SERVER_AUTHORITY} from '../server/persistence/repository.mjs'
import {SCHEMA_VERSION} from '../server/persistence/schema.mjs'

// Arquivo bloqueado pelo sistema (ex.: -shm de um banco aberto no Windows) conta como 'ilegível:<código>', igual antes e depois.
const digest = file => { try { return createHash('sha256').update(readFileSync(file)).digest('hex') } catch (error) { return 'ilegível:' + error.code } }
const tree = directory => Object.fromEntries(readdirSync(directory).sort().map(name => [name, digest(path.join(directory, name))]))
const cli = (...args) => spawnSync(process.execPath, ['server/cli.mjs', ...args], {encoding: 'utf8', env: {...process.env, ATLAS_DATA_DIR: os.tmpdir()}})

function folder(t) {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'hermes-iso-'))
  t.after(() => rmSync(directory, {recursive: true, force: true, maxRetries: 5, retryDelay: 50}))
  return directory
}
// Banco criado pelo próprio Hermes (WAL), com uma alteração confirmada que fica só no WAL (sem checkpoint).
function database(directory, name = 'hermes.db') {
  const file = path.join(directory, name)
  const repo = openRepository(file)
  repo.replaceState(seedState(), {origin: 'seed'})
  return {repo, file}
}
let seedModule
async function load() { seedModule = (await import('../dist/model.mjs')).seed }
const seedState = () => seedModule()
function addDoc(repo, id) {
  const project = repo.projectIds()[0]
  const result = repo.applyChanges({opId: 'iso-' + id, epoch: repo.epoch(), authority: SERVER_AUTHORITY, ops: [{type: 'create', collection: 'docs', project, key: id, record: {id, p: project, title: 'Só no WAL'}}]})
  assert.equal(result.status, 'applied')
}
const unchanged = (directory, before) => assert.deepEqual(tree(directory), before)

test.before(load)

test('banco WAL fechado, só com o principal: nada é criado no diretório e o principal é preservado', async t => {
  const directory = folder(t)
  const {repo, file} = database(directory)
  repo.close()
  const before = tree(directory)
  assert.deepEqual(Object.keys(before), ['hermes.db'], 'pré-condição: banco fechado sem auxiliares')
  const report = inspectDatabase(file)
  assert.equal(report.ok, true, JSON.stringify(report.issues) + report.fatal)
  assert.ok(report.counts.nodes > 0)
  unchanged(directory, before)
})

test('banco com WAL e SHM preexistentes (imagem de queda): auxiliares preservados byte a byte e transações do WAL visíveis', async t => {
  const live = folder(t), image = folder(t)
  const {repo, file} = database(live)
  const initial = repo.loadState().state.docs.length
  addDoc(repo, 'doc-so-no-wal')
  for (const name of ['hermes.db', 'hermes.db-wal', 'hermes.db-shm']) copyFileSync(path.join(live, name), path.join(image, name))
  repo.close()
  const copied = path.join(image, 'hermes.db')
  const before = tree(image)
  assert.ok(statSync(path.join(image, 'hermes.db-wal')).size > 0, 'pré-condição: há WAL')
  const report = inspectDatabase(copied)
  assert.equal(report.ok, true, JSON.stringify(report.issues) + report.fatal)
  assert.equal(report.counts.docs, initial + 1, 'a transação confirmada que só existe no WAL é considerada')
  unchanged(image, before)
  assert.ok(existsSync(path.join(image, 'hermes.db-wal')) && existsSync(path.join(image, 'hermes.db-shm')))
  assert.ok(file)
})

test('banco ATIVO (conexão aberta, WAL em uso): lê o que foi confirmado, preserva principal, WAL e SHM, e o banco continua gravável', async t => {
  const directory = folder(t)
  const {repo} = database(directory)
  const initial = repo.loadState().state.docs.length
  addDoc(repo, 'doc-ativo-1')
  const before = tree(directory)
  const report = inspectDatabase(path.join(directory, 'hermes.db'))
  unchanged(directory, before)
  if (report.fatal) {
    // Onde o sistema de arquivos não permite ler o WAL de um banco aberto, a recusa precisa ser explícita (nunca dado parcial).
    assert.equal(report.kind, 'isolamento', report.fatal)
    assert.notEqual(process.platform, 'linux', 'em Linux a leitura do banco ativo é suportada')
  } else {
    assert.equal(report.ok, true, JSON.stringify(report.issues))
    assert.equal(report.counts.docs, initial + 1)
  }
  addDoc(repo, 'doc-ativo-2')   // o verify não atrapalhou o dono do banco
  repo.close()
})

test('banco que muda durante a cópia: recusa com diagnóstico explícito (nunca um instantâneo inconsistente) e nada é alterado', async t => {
  const directory = folder(t)
  const {repo, file} = database(directory)
  repo.close()
  const before = tree(directory)
  // Simula um escritor ativo: o principal muda depois de cada tentativa de cópia.
  let touched = 0
  const report = inspectDatabase(file, {onCopied: () => { touched++; appendFileSync(file, Buffer.alloc(0)); const now = new Date(Date.now() + touched * 1000); require_utimes(file, now) }})
  assert.equal(report.ok, false)
  assert.equal(report.kind, 'isolamento')
  assert.match(report.fatal, /em uso|mudou|consistente/i)
  assert.ok(touched >= 2, 'tentou mais de uma vez')
  // O gancho só mexeu na data do arquivo; conteúdo e listagem idênticos.
  assert.deepEqual(tree(directory), before)
})
import {utimesSync} from 'node:fs'
const require_utimes = (file, date) => utimesSync(file, date, date)

test('F-02 esquema incompleto: relatório estruturado com o banco e a estrutura ausente, sem alterar o arquivo', async t => {
  const directory = folder(t)
  const {repo, file} = database(directory)
  repo.close()
  const db = new DatabaseSync(file)
  try { db.exec('PRAGMA foreign_keys = OFF; DROP TABLE c_nodes') } finally { db.close() }
  const before = tree(directory)
  const report = inspectDatabase(file)
  assert.equal(report.ok, false)
  assert.equal(report.kind, 'estrutura')
  assert.equal(report.file, file)
  assert.deepEqual(report.missing.tables, ['c_nodes'])
  assert.match(report.fatal, /c_nodes/)
  unchanged(directory, before)
})

test('F-02 coluna obrigatória ausente e qualquer outra falha de leitura do SQLite viram diagnóstico, não exceção', async t => {
  const directory = folder(t)
  const {repo, file} = database(directory)
  repo.close()
  const db = new DatabaseSync(file)
  try { db.exec('PRAGMA journal_mode = DELETE; ALTER TABLE c_docs RENAME COLUMN body TO corpo') } finally { db.close() }
  const before = tree(directory)
  const report = inspectDatabase(file)
  assert.equal(report.ok, false)
  assert.equal(report.kind, 'estrutura')
  assert.deepEqual(report.missing.columns, ['c_docs.body'])
  unchanged(directory, before)
})

test('arquivo inválido, vazio, inexistente e de versão futura: diagnóstico com a identificação do banco, arquivos intactos', async t => {
  const directory = folder(t)
  const garbage = path.join(directory, 'lixo.db'), empty = path.join(directory, 'vazio.db'), future = path.join(directory, 'futuro.db')
  writeFileSync(garbage, 'isto não é um banco SQLite, só texto com mais de cem bytes '.repeat(4))
  writeFileSync(empty, '')
  const db = new DatabaseSync(future)
  db.exec('PRAGMA journal_mode = DELETE; PRAGMA user_version = ' + (SCHEMA_VERSION + 1) + '; CREATE TABLE x (a)')
  db.close()
  const before = tree(directory)
  for (const [file, kind] of [[garbage, 'corrompido'], [empty, 'corrompido'], [future, 'versao'], [path.join(directory, 'inexistente.db'), 'inexistente']]) {
    const report = inspectDatabase(file)
    assert.equal(report.ok, false, file)
    assert.equal(report.kind, kind, file + ': ' + report.fatal)
    assert.equal(report.file, file)
    assert.ok(report.fatal)
  }
  unchanged(directory, before)
})

test('CLI verify (caso do Codex): banco WAL fechado preserva conteúdo e listagem; esquema incompleto sai 1 com relatório legível', async t => {
  const directory = folder(t)
  const {repo, file} = database(directory)
  repo.close()
  const before = tree(directory)
  const ok = cli('verify', file)
  assert.equal(ok.status, 0, ok.stderr + ok.stdout)
  unchanged(directory, before)
  const db = new DatabaseSync(file)
  try { db.exec('PRAGMA foreign_keys = OFF; DROP TABLE c_nodes') } finally { db.close() }
  const damaged = tree(directory)
  const bad = cli('verify', file)
  assert.equal(bad.status, 1)
  assert.match(bad.stdout, /Banco:/)
  assert.match(bad.stdout, /c_nodes/)
  assert.equal(bad.stderr.replace(/\(node:\d+\)[^\n]*\n|\(Use `node --trace[^\n]*\n/g, ''), '', 'sem exceção no stderr')
  unchanged(directory, damaged)
})

test('CLI restore: esquema incompleto na cópia é recusado com o diagnóstico e o banco de destino não muda; cópia íntegra restaura', async t => {
  const target = folder(t), source = folder(t)
  const {repo: good, file: goodFile} = database(source, 'boa.db')
  const backup = good.backup('iso')
  good.close()
  const {repo: broken, file: brokenFile} = database(source, 'quebrada.db')
  broken.close()
  const db = new DatabaseSync(brokenFile)
  try { db.exec('PRAGMA foreign_keys = OFF; DROP TABLE c_nodes') } finally { db.close() }
  const {repo: current} = database(target)
  current.close()
  const before = tree(target)
  const env = {...process.env, ATLAS_DATA_DIR: target}
  const refused = spawnSync(process.execPath, ['server/cli.mjs', 'restore', brokenFile], {encoding: 'utf8', env})
  assert.equal(refused.status, 1)
  assert.match(refused.stdout + refused.stderr, /c_nodes/)
  assert.deepEqual(tree(target), before, 'restore recusado não altera o destino nem cria cópias')
  const accepted = spawnSync(process.execPath, ['server/cli.mjs', 'restore', backup], {encoding: 'utf8', env})
  assert.equal(accepted.status, 0, accepted.stdout + accepted.stderr)
  assert.ok(goodFile)
})
