// F-01 / F-02 sob o escopo do B1 (DA-V05-B1-02): só banco parado ou cópia autocontida. A inspeção nunca toca o diretório
// original (SHA-256 de cada arquivo e listagem antes e depois), recusa fonte que dependa de WAL/journal, e a restauração
// instala exatamente a cópia que foi validada.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import fs, {copyFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {syncBuiltinESMExports} from 'node:module'
import {inspectDatabase} from '../server/persistence/inspect.mjs'
import {openRepository, restoreDatabase, SERVER_AUTHORITY} from '../server/persistence/repository.mjs'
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

// Imagem de queda: principal + WAL + SHM copiados de um banco em uso, com um documento confirmado SÓ no WAL.
function crashImage(t) {
  const live = folder(t), image = folder(t)
  const {repo} = database(live)
  const initial = repo.loadState().state.docs.length
  repo.db.exec('PRAGMA wal_checkpoint(TRUNCATE); PRAGMA wal_autocheckpoint=0')
  addDoc(repo, 'doc-so-no-wal')
  for (const name of ['hermes.db', 'hermes.db-wal', 'hermes.db-shm']) copyFileSync(path.join(live, name), path.join(image, name))
  return {repo, live, image, initial, file: path.join(image, 'hermes.db')}
}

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

test('F-01b fonte com WAL (imagem de queda) é RECUSADA com diagnóstico e nenhum byte do diretório muda', async t => {
  const {repo, image, file} = crashImage(t)
  repo.close()
  const before = tree(image)
  assert.ok(statSync(path.join(image, 'hermes.db-wal')).size > 0, 'pré-condição: há WAL')
  const report = inspectDatabase(file)
  assert.equal(report.ok, false)
  assert.equal(report.kind, 'dependente-de-wal')
  assert.equal(report.file, file)
  assert.match(report.fatal, /hermes\.db-wal/)
  assert.deepEqual(report.counts, {}, 'nenhuma contagem parcial é apresentada')
  unchanged(image, before)
})

test('banco ATIVO com transações no WAL é recusado (não é lido, não é copiado às cegas) e o dono continua gravando', async t => {
  const directory = folder(t)
  const {repo} = database(directory)
  repo.db.exec('PRAGMA wal_autocheckpoint=0')
  addDoc(repo, 'doc-ativo-1')
  const before = tree(directory)
  const report = inspectDatabase(path.join(directory, 'hermes.db'))
  assert.equal(report.kind, 'dependente-de-wal', report.fatal)
  unchanged(directory, before)
  addDoc(repo, 'doc-ativo-2')
  repo.close()
})

test('journal com conteúdo também torna a fonte dependente: recusa', async t => {
  const directory = folder(t)
  const {repo, file} = database(directory)
  repo.close()
  writeFileSync(file + '-journal', Buffer.alloc(512, 1))
  const before = tree(directory)
  const report = inspectDatabase(file)
  assert.equal(report.kind, 'dependente-de-wal')
  assert.match(report.fatal, /journal/)
  unchanged(directory, before)
})

test('tamanho e data de modificação não são usados como prova: mudar a data durante a cópia não altera o resultado', async t => {
  const directory = folder(t)
  const {repo, file} = database(directory)
  repo.close()
  let calls = 0
  const report = inspectDatabase(file, {onCopied: () => { calls++; const now = new Date(Date.now() + calls * 1000); utimesSync(file, now, now) }})
  assert.equal(calls, 1, 'uma única cópia, sem novas tentativas')
  assert.equal(report.ok, true, report.fatal)
})

test('F-02a falha ao criar o diretório temporário: diagnóstico estruturado de isolamento, sem tocar na origem', async t => {
  const directory = folder(t)
  const {repo, file} = database(directory)
  repo.close()
  const before = tree(directory)
  const report = inspectDatabase(file, {temporaryDirectory: path.join(directory, 'nao-existe', 'raiz')})
  assert.equal(report.ok, false)
  assert.equal(report.kind, 'isolamento')
  assert.equal(report.file, file)
  assert.match(report.fatal, /diretório temporário/)
  unchanged(directory, before)
})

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

test('CLI verify recusa fonte dependente de WAL com saída 1 e diagnóstico', async t => {
  const {repo, image, file} = crashImage(t)
  repo.close()
  const before = tree(image)
  const outcome = cli('verify', file)
  assert.equal(outcome.status, 1)
  assert.match(outcome.stdout, /\[dependente-de-wal\]/)
  unchanged(image, before)
})

test('CLI restore: esquema incompleto é recusado com o diagnóstico e o destino não muda; cópia íntegra restaura', async t => {
  const target = folder(t), source = folder(t)
  const {repo: good} = database(source, 'boa.db')
  const backup = good.backup('iso')
  good.close()
  const {repo: broken, file: brokenFile} = database(source, 'quebrada.db')
  broken.close()
  const db = new DatabaseSync(brokenFile)
  try { db.exec('PRAGMA foreign_keys = OFF; DROP TABLE c_nodes') } finally { db.close() }
  const {repo: current} = database(target)
  current.close()
  const before = tree(target), sourceBefore = tree(source)
  const env = {...process.env, ATLAS_DATA_DIR: target}
  const refused = spawnSync(process.execPath, ['server/cli.mjs', 'restore', brokenFile], {encoding: 'utf8', env})
  assert.equal(refused.status, 1)
  assert.match(refused.stdout, /Restauração recusada/)
  assert.match(refused.stdout, /c_nodes/)
  assert.deepEqual(tree(target), before, 'restore recusado não altera o destino nem cria cópias')
  assert.deepEqual(tree(source), sourceBefore, 'nem a origem')
  const accepted = spawnSync(process.execPath, ['server/cli.mjs', 'restore', backup], {encoding: 'utf8', env})
  assert.equal(accepted.status, 0, accepted.stdout + accepted.stderr)
  assert.equal(digest(path.join(target, 'hermes.db')), digest(backup), 'instalado = cópia validada')
})

test('CLI restore recusa imagem que depende de WAL: origem e destino intactos, destino inexistente não é criado', async t => {
  const {repo, image} = crashImage(t)
  repo.close()
  const root = folder(t)
  const target = path.join(root, 'destino-novo')
  const sourceBefore = tree(image)
  const outcome = spawnSync(process.execPath, ['server/cli.mjs', 'restore', path.join(image, 'hermes.db')], {encoding: 'utf8', env: {...process.env, ATLAS_DATA_DIR: target}})
  assert.equal(outcome.status, 1)
  assert.match(outcome.stdout, /Restauração recusada/)
  assert.match(outcome.stdout, /\[dependente-de-wal\]/)
  assert.equal(existsSync(target), false)
  unchanged(image, sourceBefore)
  // Destino existente com WAL próprio também fica intacto.
  const live = folder(t)
  const {repo: current} = database(live)
  addDoc(current, 'doc-destino')
  const destinationBefore = tree(live)
  const second = spawnSync(process.execPath, ['server/cli.mjs', 'restore', path.join(image, 'hermes.db')], {encoding: 'utf8', env: {...process.env, ATLAS_DATA_DIR: live}})
  assert.equal(second.status, 1)
  assert.deepEqual(tree(live), destinationBefore)
  current.close()
})

test('F-01b a fonte trocada entre a inspeção e a instalação não é instalada: o destino recebe exatamente a cópia validada', async t => {
  const source = folder(t), target = folder(t)
  const {repo} = database(source, 'boa.db')
  const backup = repo.backup('troca')
  repo.close()
  const other = database(source, 'outra.db')
  other.repo.close()
  const validated = digest(backup)
  const file = path.join(target, 'hermes.db')
  // Logo depois que a cópia foi feita, a fonte é substituída por OUTRO banco válido (e depois por lixo).
  const result = restoreDatabase(backup, file, {onCopied: () => { copyFileSync(other.file, backup) }})
  assert.equal(digest(file), validated, 'o instalado é o validado, não o que a fonte virou')
  assert.notEqual(digest(backup), validated)
  assert.equal(result.report.ok, true)
  assert.deepEqual(readdirSync(target).sort(), ['hermes.db'], 'sem arquivos temporários no destino')
  // Se a CÓPIA validada fosse alterada antes de instalar, a instalação recusaria; aqui o gancho altera a cópia ANTES do hash.
})

test('restoreDatabase recusa destino que depende de WAL: nada é removido nem reescrito (inclusive com o banco aberto)', async t => {
  const source = folder(t), target = folder(t)
  const {repo} = database(source, 'boa.db')
  const backup = repo.backup('anterior')
  repo.close()
  const {repo: current, file} = database(target)
  current.db.exec('PRAGMA wal_autocheckpoint=0')
  addDoc(current, 'doc-no-wal-do-destino')
  assert.ok(statSync(file + '-wal').size > 0, 'pré-condição: o destino depende do WAL')
  const before = tree(target)
  assert.throws(() => restoreDatabase(backup, file), error => error.destinationDependent === true && /hermes\.db-wal/.test(error.message))
  unchanged(target, before)
  const cli = spawnSync(process.execPath, ['server/cli.mjs', 'restore', backup], {encoding: 'utf8', env: {...process.env, ATLAS_DATA_DIR: target}})
  assert.equal(cli.status, 1)
  assert.match(cli.stderr + cli.stdout, /depende de hermes\.db-wal/)
  unchanged(target, before)
  addDoc(current, 'doc-depois')   // o dono do banco segue gravando
  current.close()
})

test('restoreDatabase em destino autocontido: instala exatamente a cópia validada, guarda o anterior e não cria nem remove auxiliares', async t => {
  const source = folder(t), target = folder(t)
  const {repo} = database(source, 'boa.db')
  const backup = repo.backup('legitima')
  repo.close()
  const {repo: current, file} = database(target)
  current.close()
  const old = digest(file)
  assert.deepEqual(readdirSync(target), ['hermes.db'])
  const result = restoreDatabase(backup, file)
  assert.equal(digest(file), digest(backup))
  assert.equal(digest(result.previous), old, 'a cópia anterior é o banco substituído, byte a byte')
  assert.deepEqual(readdirSync(target).sort(), ['hermes.db', path.basename(result.previous)].sort())
})

test('falha de instalação (renomeação recusada, como EBUSY/EPERM no Windows): o destino fica integralmente como estava e nada é deixado para trás', async t => {
  const source = folder(t), target = folder(t)
  const {repo} = database(source, 'boa.db')
  const backup = repo.backup('falha')
  repo.close()
  const {repo: current, file} = database(target)
  current.close()
  const before = tree(target)
  const real = fs.renameSync
  fs.renameSync = () => { throw Object.assign(new Error('EBUSY: resource busy or locked, rename'), {code: 'EBUSY'}) }
  syncBuiltinESMExports()
  try { assert.throws(() => restoreDatabase(backup, file), /EBUSY/) } finally { fs.renameSync = real; syncBuiltinESMExports() }
  unchanged(target, before)   // sem arquivo preparado e sem cópia anterior órfã
  assert.ok(existsSync(backup))
})

// ---------- Variantes sob o escopo do B1 dos contratos do Codex substituídos (DA-V05-B1-02) ----------
// Os arquivos originais (docs/evidence/independent-f01-f02-v05-b1/) permanecem inalterados. Três testes deles pressupõem
// suporte a imagem com WAL ou a repetição por mudança de tamanho/mtime, que a decisão retirou. O que cada um protege continua aqui.

test('VARIANTE do contrato F-01 (restauração): imagem com documento confirmado só no WAL é recusada e o destino é preservado', async t => {
  const {repo, image, file} = crashImage(t)
  repo.close()
  const root = folder(t)
  const destination = path.join(root, 'destino')
  const outcome = spawnSync(process.execPath, ['server/cli.mjs', 'restore', file], {env: {...process.env, ATLAS_DATA_DIR: destination}, encoding: 'utf8'})
  assert.equal(outcome.status, 1, outcome.stdout + outcome.stderr)
  assert.match(outcome.stdout, /Restauração recusada/)
  assert.equal(existsSync(destination), false)
  assert.ok(image)
})

test('VARIANTE do contrato F-01 (temporários): removidos após sucesso e após qualquer recusa', async t => {
  const directory = folder(t), temporaries = folder(t)
  const {repo, file} = database(directory)
  repo.close()
  assert.equal(inspectDatabase(file, {temporaryDirectory: temporaries}).ok, true)
  assert.deepEqual(readdirSync(temporaries), [])
  const bad = path.join(directory, 'lixo.db')
  writeFileSync(bad, 'x'.repeat(300))
  assert.equal(inspectDatabase(bad, {temporaryDirectory: temporaries}).kind, 'corrompido')
  assert.deepEqual(readdirSync(temporaries), [])
  const db = new DatabaseSync(file)
  try { db.exec('PRAGMA foreign_keys = OFF; DROP TABLE c_nodes') } finally { db.close() }
  assert.equal(inspectDatabase(file, {temporaryDirectory: temporaries}).kind, 'estrutura')
  assert.deepEqual(readdirSync(temporaries), [])
  assert.throws(() => restoreDatabase(file, path.join(directory, 'x', 'hermes.db'), {temporaryDirectory: temporaries}))
  assert.deepEqual(readdirSync(temporaries), [])
  assert.equal(existsSync(path.join(directory, 'x')), false)
})

test('VARIANTE do contrato F-01 (gerações): principal e WAL com tamanho e mtime iguais não são aceitos como consistentes — a fonte com WAL é recusada', async t => {
  const directory = folder(t)
  const {repo, file} = database(directory)
  repo.db.exec('PRAGMA wal_checkpoint(TRUNCATE); PRAGMA wal_autocheckpoint=0')
  addDoc(repo, 'doc-geracao-a')
  const old = new Date('2025-01-01T00:00:00Z')
  for (const name of [file, file + '-wal']) utimesSync(name, old, old)
  const before = tree(directory)
  const report = inspectDatabase(file)
  assert.equal(report.kind, 'dependente-de-wal')
  assert.deepEqual(report.counts, {})
  unchanged(directory, before)
  repo.close()
})
