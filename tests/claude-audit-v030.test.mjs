// Regressões da auditoria cruzada CLA-AUD (v0.3.0). Fixtures sintéticas em diretórios temporários.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import test from 'node:test'
import {createGitProvider} from '../server/git/local.mjs'
import {createMemoryApi} from '../server/memory/api.mjs'

function repository(t) {
  const root = mkdtempSync(path.join(tmpdir(), 'atlas-cla-'))
  t.after(() => rmSync(root, {recursive: true, force: true}))
  const run = (...args) => execFileSync('git', ['-C', root, ...args], {encoding: 'utf8', env: {...process.env, GIT_CONFIG_GLOBAL: '/dev/null'}}).trim()
  const write = (file, text) => { mkdirSync(path.dirname(path.join(root, file)), {recursive: true}); writeFileSync(path.join(root, file), text) }
  run('init', '-q', '-b', 'main'); run('config', 'user.email', 'audit@example.test'); run('config', 'user.name', 'Auditoria'); run('config', 'commit.gpgsign', 'false')
  return {root, run, write}
}
const api = (root, extra = {}) => {
  const memory = createMemoryApi(new Map([['s', {source: 's', label: 'Fixture', directory: root, roots: ['vault'], projects: ['p'], exclude: [], includeUncommitted: false, ...extra}]]))
  return (route, method, params = {}, body) => memory(route, method, new URLSearchParams({project: 'p', source: 's', ...params}), async () => body)
}
const marker = (t, name) => {
  const file = path.join(mkdtempSync(path.join(tmpdir(), 'atlas-cla-marker-')), name)
  const script = file + '.sh'
  writeFileSync(script, '#!/bin/sh\ntouch "' + file + '"\ncat\n', {mode: 0o755})
  t.after(() => rmSync(path.dirname(file), {recursive: true, force: true}))
  return {file, script}
}

test('CLA-AUD-001: log.showSignature do repositório não executa o verificador de assinatura', {skip: process.platform === 'win32'}, async t => {
  const {root, run, write} = repository(t)
  write('vault/a.md', '# A\n'); run('add', '.')
  // Assinatura OpenPGP sintética: o conteúdo é irrelevante; a verificação é que acionaria o programa configurado.
  const signer = path.join(root, '..', path.basename(root) + '-signer.sh')
  writeFileSync(signer, '#!/bin/sh\ncat >/dev/null\nprintf "\\n[GNUPG:] SIG_CREATED D 1 8 00 1 AB\\n" >&2\nprintf -- "-----BEGIN PGP SIGNATURE-----\\n\\nQUFB\\n-----END PGP SIGNATURE-----\\n"\n', {mode: 0o755})
  t.after(() => rmSync(signer, {force: true}))
  run('-c', 'gpg.format=openpgp', '-c', 'gpg.program=' + signer, 'commit', '-S', '-qm', 'base')
  assert.match(run('cat-file', '-p', 'HEAD'), /^gpgsig /m)
  const probe = marker(t, 'verify')
  const git = await createGitProvider(root)
  run('config', 'log.showSignature', 'true'); run('config', 'gpg.format', 'openpgp'); run('config', 'gpg.program', probe.script)
  const history = await git.history('HEAD')
  assert.equal(history.length, 1)
  assert.match(history[0].commit, /^[0-9a-f]{40}$/)
  assert.equal(existsSync(probe.file), false)
})

test('CLA-AUD-002: filtro declarado depois da criação do provedor não roda no status', {skip: process.platform === 'win32'}, async t => {
  const {root, run, write} = repository(t)
  write('vault/a.md', '# A\n'); run('add', '.'); run('commit', '-qm', 'base')
  const git = await createGitProvider(root)
  const probe = marker(t, 'filter')
  run('config', 'filter.audit.clean', probe.script)
  write('.gitattributes', '*.md filter=audit\n')
  write('vault/a.md', '# B\n')
  execFileSync('touch', ['-d', '2001-01-01', path.join(root, 'vault/a.md')])
  await git.status()
  await git.overview()
  assert.equal(existsSync(probe.file), false)
})

test('CLA-AUD-003: diff de chave privada ou arquivo .env fora do vault não é exposto nem exportável', async t => {
  const {root, run, write} = repository(t)
  write('vault/a.md', '# A\n'); run('add', '.'); run('commit', '-qm', 'base')
  run('switch', '-qc', 'feature')
  write('deploy/server.key', '-----BEGIN PRIVATE KEY-----\nCHAVE-SINTETICA\n-----END PRIVATE KEY-----\n')
  write('deploy/prod.env', 'TOKEN=VALOR-SINTETICO\n')
  write('deploy/cert.p12', 'p12'); write('src/app.mjs', 'export const ok = 1\n')
  run('add', '.'); run('commit', '-qm', 'feature')
  const call = api(root)
  const result = await call('compare', 'GET', {base: 'main', target: 'feature'})
  assert.deepEqual(result.changes.map(item => item.path), ['src/app.mjs'])
  assert.equal(result.restricted, 3)
  for (const file of ['deploy/server.key', 'deploy/prod.env', 'deploy/cert.p12'])
    await assert.rejects(call('change', 'GET', {base: 'main', target: 'feature', path: file}), error => error.status === 404)
  const git = await createGitProvider(root)
  await assert.rejects(git.patch('main', 'feature', 'deploy/server.key'))
  assert.match((await call('change', 'GET', {base: 'main', target: 'feature', path: 'src/app.mjs'})).patch, /export const ok/)
})

test('CLA-AUD-004: exclusões valem sem distinção de caixa em leitura atual, histórica e diffs', async t => {
  const {root, run, write} = repository(t)
  write('vault/a.md', '# A\n'); write('vault/Private/p.md', '# PRIVADO-1\n'); run('add', '.'); run('commit', '-qm', 'base')
  run('switch', '-qc', 'feature'); write('vault/Private/p.md', '# PRIVADO-2\n'); run('commit', '-qam', 'feature'); run('switch', '-q', 'main')
  for (const includeUncommitted of [false, true]) {
    const call = api(root, {exclude: ['vault/private'], includeUncommitted})
    const current = await call('catalog', 'POST', {}, {roots: ['vault']})
    assert.deepEqual(current.documents.map(item => item.path), ['vault/a.md'])
    const historical = await call('catalog', 'POST', {}, {roots: ['vault'], ref: 'feature'})
    assert.deepEqual(historical.documents.map(item => item.path), ['vault/a.md'])
    await assert.rejects(call('document', 'POST', {}, {roots: ['vault'], path: 'vault/Private/p.md'}), error => error.status === 404)
    await assert.rejects(call('history', 'POST', {}, {roots: ['vault'], path: 'vault/Private/p.md'}), error => error.status === 404)
    const comparison = await call('compare', 'GET', {base: 'main', target: 'feature'})
    assert.deepEqual(comparison.changes, [])
    await assert.rejects(call('change', 'GET', {base: 'main', target: 'feature', path: 'vault/Private/p.md'}), error => error.status === 404)
  }
})

test('CLA-AUD-005: visão Git funciona sem depender de worktree list -z', async t => {
  const {root, run, write} = repository(t)
  write('vault/a.md', '# A\n'); run('add', '.'); run('commit', '-qm', 'base')
  const extra = mkdtempSync(path.join(tmpdir(), 'atlas-cla-wt-'))
  rmSync(extra, {recursive: true})
  run('worktree', 'add', '-q', '-b', 'outra', extra)
  t.after(() => rmSync(extra, {recursive: true, force: true}))
  const git = await createGitProvider(root)
  const overview = await git.overview()
  assert.equal(overview.worktrees.length, 2)
  assert.deepEqual(overview.worktrees.map(item => item.branch).sort(), ['refs/heads/main', 'refs/heads/outra'])
  assert.equal(overview.worktrees.filter(item => item.active).length, 1)
})

test('CLA-AUD-006: snapshot commitado inclui nota removida só no worktree e ignora nota local', async t => {
  const {root, run, write} = repository(t)
  write('vault/a.md', '# A\n'); write('vault/gone.md', '# Ainda commitada\n'); run('add', '.'); run('commit', '-qm', 'base')
  rmSync(path.join(root, 'vault/gone.md')); write('vault/local.md', '# Só local\n'); write('vault/a.md', '# A local\n')
  const head = run('rev-parse', 'HEAD'), status = run('status', '--porcelain')
  // Bytes do índice capturados sem chamadas Git do oráculo entre a captura e a verificação.
  const index = readFileSync(path.join(root, '.git/index'))
  const call = api(root)
  const result = await call('catalog', 'POST', {}, {roots: ['vault']})
  assert.deepEqual(result.documents.map(item => item.path), ['vault/a.md', 'vault/gone.md'])
  const gone = result.documents.find(item => item.path === 'vault/gone.md')
  // CLA-AUD-013 (v0.4): a origem do documento e o estado do worktree são campos separados.
  assert.deepEqual([gone.source, gone.commit, gone.state, gone.worktreeState], ['git', head, 'tracked', 'removed'])
  assert.ok(!result.unavailable.some(item => item.path === 'vault/gone.md'))
  const document = await call('document', 'POST', {}, {roots: ['vault'], path: 'vault/gone.md'})
  assert.equal(document.document.content, run('show', 'HEAD:vault/gone.md') + '\n')
  assert.equal((await call('document', 'POST', {}, {roots: ['vault'], path: 'vault/a.md'})).document.content, '# A\n')
  assert.ok(readFileSync(path.join(root, '.git/index')).equals(index))
  assert.deepEqual([run('rev-parse', 'HEAD'), run('status', '--porcelain')], [head, status])
})
