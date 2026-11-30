import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp, mkdir, rm, writeFile, symlink} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import {createGitProvider} from '../server/git/local.mjs'
import {createLocalVault} from '../server/memory/local.mjs'

test('vault incremental, metadados, pesquisa, backlinks e exclusões', async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'atlas-memory-'))
  t.after(() => rm(root, {recursive: true, force: true}))
  await mkdir(path.join(root, 'vault'))
  const put = (name, content) => writeFile(path.join(root, 'vault', name), content)
  await put('index.md', '# Índice\n\n[[ADR-1|Decisão]]')
  await put('decision.md', '---\nid: ADR-1\ntitle: Índice incremental\ntags: [cache]\nissues:\n  - repository: owner/repo\n    number: 42\n---\n# Contexto\nConteúdo')
  await put('.env.md', 'segredo')
  const vault = await createLocalVault(root, ['vault'])
  const first = await vault.refresh()
  assert.equal(first.documents.length, 2)
  assert.equal(first.parsed, 2)
  assert.equal((await vault.refresh()).parsed, 0)
  const [decision] = vault.search('owner/repo 42')
  assert.equal(decision.id, 'ADR-1')
  assert.deepEqual(decision.backlinks, ['vault/index.md'])
  await put('index.md', '# Índice\n[[Inexistente]]')
  const updated = await vault.refresh()
  assert.equal(updated.parsed, 1)
  assert.equal(updated.documents.find(doc => doc.path.endsWith('/index.md')).links[0].status, 'missing')
  await assert.rejects(createLocalVault(root, ['../']))
})

test('Git resolve referências e compara contribuições sem checkout', async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'atlas-git-'))
  t.after(() => rm(root, {recursive: true, force: true}))
  const run = (...args) => execFileSync('git', ['-C', root, ...args], {encoding: 'utf8'}).trim()
  run('init', '-b', 'main')
  run('config', 'user.email', 'fixture@example.test')
  run('config', 'user.name', 'Fixture Atlas')
  const note = path.join(root, 'note.md')
  await writeFile(note, '# Base')
  run('add', '.')
  run('commit', '-m', 'Base')
  run('branch', 'feature')
  await writeFile(note, '# Main')
  run('commit', '-am', 'Main')
  run('switch', 'feature')
  await writeFile(note, '# Feature')
  run('commit', '-am', 'Feature')
  run('tag', 'candidate')
  run('switch', 'main')
  await writeFile(note, '# Alteração local')
  const git = await createGitProvider(root)
  assert.equal(await git.read('refs/tags/candidate', 'note.md'), '# Feature')
  const snapshot = await git.compare('refs/heads/main', 'refs/tags/candidate', 'snapshot')
  assert.deepEqual([snapshot.behind, snapshot.ahead], [1, 1])
  assert.equal(snapshot.changes[0].path, 'note.md')
  const contribution = await git.compare('refs/heads/main', 'refs/heads/feature', 'contribution')
  assert.equal(contribution.from, contribution.mergeBases[0])
  assert.equal(run('branch', '--show-current'), 'main')
  assert.equal((await git.overview()).status[0].path, 'note.md')
  await assert.rejects(git.resolve('--help'))
  await assert.rejects(git.read('HEAD', '../note.md'))
})
