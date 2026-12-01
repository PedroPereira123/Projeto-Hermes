// Fases F e G: leitura Git em lote, modo estrito, redaction, proveniência e ancestralidade exata.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp, mkdir, rm, writeFile, access, chmod} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {createGitProvider} from '../server/git/local.mjs'
import {createLocalVault} from '../server/memory/local.mjs'
import {createMemoryApi, parseMemoryBindings} from '../server/memory/api.mjs'
import {branchPackage} from '../dist/domain/branch-memory.mjs'
import {redact, redactDeep} from '../dist/domain/redact.mjs'

async function repository(t, {notes = 3} = {}) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'hermes-mg-'))
  t.after(() => rm(root, {recursive: true, force: true, maxRetries: 5}))
  const run = (...args) => execFileSync('git', ['-C', root, ...args], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: {...process.env, GIT_COMMITTER_DATE: '2026-10-01T10:00:00Z', GIT_AUTHOR_DATE: '2026-10-01T10:00:00Z'}}).trim()
  run('init', '-q', '-b', 'main'); run('config', 'user.email', 'fixture@example.test'); run('config', 'user.name', 'Fixture'); run('config', 'core.autocrlf', 'false')
  await mkdir(path.join(root, 'vault'))
  const put = (name, content) => writeFile(path.join(root, name), content)
  for (let i = 0; i < notes; i++) await put('vault/nota-' + i + '.md', '# Nota ' + i + ' — ação\n\nConteúdo ' + i + '\n')
  run('add', '.'); run('commit', '-q', '-m', 'Base')
  const commit = async (name, content, message) => { await put(name, content); run('add', '.'); run('commit', '-q', '-m', message) }
  return {root, run, put, commit}
}

test('a leitura em lote devolve o mesmo conteúdo, isola falhas e usa um só processo', async t => {
  const {root, run} = await repository(t, {notes: 40})
  await writeFile(path.join(root, 'vault', 'binario.md'), Buffer.from([0, 1, 2]))
  await writeFile(path.join(root, 'vault', 'vazio.md'), '')
  await writeFile(path.join(root, 'vault', 'grande.md'), 'x'.repeat(600 * 1024))
  run('add', '.'); run('commit', '-q', '-m', 'Casos de borda')
  const git = await createGitProvider(root)
  const entries = await git.tree('HEAD', ['vault'])
  const before = git.stats().processes
  const results = await git.readBlobs(entries)
  assert.equal(git.stats().processes - before, 1)
  assert.equal(results.size, entries.length)
  assert.equal(results.get('vault/nota-7.md').content, await git.read('HEAD', 'vault/nota-7.md'))
  assert.equal(results.get('vault/vazio.md').content, '')
  assert.equal(results.get('vault/binario.md').error.status, 415)
  assert.equal(results.get('vault/grande.md').error.status, 413)
})

test('o índice não cria um processo por documento', async t => {
  const {root} = await repository(t, {notes: 60})
  const git = await createGitProvider(root)
  const vault = await createLocalVault(root, ['vault'], {git})
  const before = git.stats().processes
  assert.equal((await vault.refresh()).parsed, 60)
  assert.ok(git.stats().processes - before <= 8, 'processos: ' + (git.stats().processes - before))
  assert.equal((await vault.refresh()).parsed, 0, 'o cache incremental continua valendo')
  const start = git.stats().processes
  assert.equal((await vault.revision('HEAD')).documents.length, 60)
  assert.ok(git.stats().processes - start <= 4)
})

test('há orçamento total de tempo e cancelamento', async t => {
  const {root} = await repository(t)
  const git = await createGitProvider(root)
  const entries = await git.tree('HEAD', ['vault'])
  const cancelled = new AbortController(); cancelled.abort()
  await assert.rejects(git.readBlobs(entries, {signal: cancelled.signal}), e => e.status === 499)
  await assert.rejects(git.readBlobs(entries, {deadline: Date.now() - 1}), e => e.status === 504)
  const slow = await createLocalVault(root, ['vault'], {git, timeBudgetMs: 0})
  await assert.rejects(slow.refresh(), e => e.status === 504)
  const normal = await createLocalVault(root, ['vault'], {git})
  await assert.rejects(normal.refresh({signal: cancelled.signal}), e => e.status === 499)
  assert.equal((await normal.refresh()).documents.length, 3, 'um cancelamento não deixa o índice preso')
})

test('CLA-AUD-012: reindexação forçada não reaproveita a varredura comum em andamento', async t => {
  const {root} = await repository(t)
  const git = await createGitProvider(root)
  const vault = await createLocalVault(root, ['vault'], {git})
  await vault.refresh()
  const [normal, forced] = await Promise.all([vault.refresh(), vault.refresh({force: true})])
  assert.equal(normal.parsed, 0)
  assert.equal(forced.parsed, 3)
})

test('CLA-AUD-013: origem do documento e estado do worktree são separados, com datas da revisão', async t => {
  const {root, run, put} = await repository(t)
  await put('vault/nota-0.md', '# Alterada só no disco')
  const git = await createGitProvider(root)
  const snapshot = await (await createLocalVault(root, ['vault'], {git})).refresh()
  const note = snapshot.documents.find(d => d.path === 'vault/nota-0.md')
  assert.deepEqual([note.source, note.commit, note.state, note.worktreeState], ['git', run('rev-parse', 'HEAD'), 'tracked', 'modified'])
  assert.equal(Date.parse(note.modified), Date.parse('2026-10-01T10:00:00Z'), 'a data é a do commit, não a do arquivo')
  assert.ok(!note.body.includes('Alterada'))
  const local = await (await createLocalVault(root, ['vault'], {git, includeUncommitted: true})).refresh()
  const draft = local.documents.find(d => d.path === 'vault/nota-0.md')
  assert.deepEqual([draft.source, draft.commit, draft.state], ['worktree', null, 'modified'])
})

test('modo estrito: só objetos Git; nada do worktree é lido e nenhum filtro roda', async t => {
  const {root, run, put} = await repository(t)
  const marker = path.join(root, '..', path.basename(root) + '.marca')
  t.after(() => rm(marker, {force: true}))
  const script = path.join(root, 'filtro.sh')
  await writeFile(script, '#!/bin/sh\necho executado > "' + marker.replaceAll('\\', '/') + '"\ncat\n')
  await chmod(script, 0o755)
  await put('.gitattributes', '*.md filter=hostil\n')
  run('config', 'filter.hostil.clean', 'sh "' + script.replaceAll('\\', '/') + '"')
  await put('vault/nota-1.md', '# segredo local não commitado')
  await put('vault/novo.md', '# não rastreado')
  const git = await createGitProvider(root, {strict: true})
  const overview = await git.overview()
  assert.deepEqual([overview.status, overview.statusAvailable], [[], false])
  const snapshot = await (await createLocalVault(root, ['vault'], {git, strict: true})).refresh()
  assert.deepEqual(snapshot.documents.map(d => d.path), ['vault/nota-0.md', 'vault/nota-1.md', 'vault/nota-2.md'])
  assert.ok(!JSON.stringify(snapshot).includes('não commitado'))
  assert.equal(snapshot.documents[0].worktreeState, 'not_consulted')
  await assert.rejects(access(marker), 'o filtro não pode ter sido executado')
  await assert.rejects(createLocalVault(root, ['vault'], {git, strict: true, includeUncommitted: true}))
  const binding = trust => JSON.stringify({s: {directory: root, projects: ['atlas'], roots: ['vault'], trust, includeUncommitted: true}})
  assert.throws(() => parseMemoryBindings(binding('strict')), /inválido/i)
  assert.throws(() => parseMemoryBindings(binding('qualquer')), /inválido/i)
  const api = createMemoryApi(parseMemoryBindings(JSON.stringify({s: {directory: root, projects: ['atlas'], roots: ['vault'], trust: 'strict', initialize: 'vault'}})))
  const [source] = (await api('sources', 'GET', new URLSearchParams({project: 'atlas'}))).sources
  assert.deepEqual([source.trust, source.initialize], ['strict', null])
  await assert.rejects(api('initialize', 'POST', new URLSearchParams({project: 'atlas', source: 's'})), e => e.status === 403)
})

test('CLA-AUD-009: commits exclusivos saem da ancestralidade, mesmo além de 50 commits', async t => {
  const {root, run, commit} = await repository(t)
  run('branch', 'feature')
  for (let i = 0; i < 60; i++) { run('commit', '-q', '--allow-empty', '-m', 'main ' + i) }
  // A base recebe um merge do início da feature: os commits antigos dela não são exclusivos.
  run('switch', '-q', 'feature')
  await commit('vault/f1.md', '# f1', 'feature 1')
  run('switch', '-q', 'main')
  run('merge', '-q', '--no-ff', '--no-edit', 'feature')
  for (let i = 0; i < 55; i++) { run('commit', '-q', '--allow-empty', '-m', 'main depois ' + i) }
  run('switch', '-q', 'feature')
  await commit('vault/f2.md', '# f2', 'feature 2')
  run('switch', '-q', 'main')
  const git = await createGitProvider(root)
  const exclusive = await git.exclusive('main', 'feature')
  assert.equal(exclusive.total, Number(run('rev-list', '--count', 'main..feature')))
  assert.deepEqual(exclusive.commits.map(c => c.subject), ['feature 2'])
  const reverse = await git.exclusive('feature', 'main', {limit: 40})
  assert.equal(reverse.total, Number(run('rev-list', '--count', 'feature..main')))
  assert.equal(reverse.commits.length, 40)
  assert.equal(reverse.hasMore, true)
  const second = await git.exclusive('feature', 'main', {limit: 40, offset: 40})
  assert.ok(second.commits.every(c => !reverse.commits.some(d => d.commit === c.commit)))
  const page = await git.history('main', undefined, {offset: 50, limit: 10})
  assert.equal(page.length, 10)
  assert.notEqual(page[0].commit, (await git.history('main'))[0].commit)

  const comparison = {...await git.compare('main', 'feature', 'snapshot'), before: await git.history('main'), after: await git.history('feature'), exclusive}
  const result = branchPackage({project: 'atlas', repository: 'x/y', ref: 'feature', commit: comparison.right, profile: 'merge', comparison, includeCommits: true})
  assert.deepEqual(result.manifest.commits.map(c => c.subject), ['feature 2'])
  assert.match(result.markdown, /Commits exclusivos do destino/)
  const partial = branchPackage({project: 'atlas', ref: 'main', commit: comparison.right, profile: 'merge', comparison: {...comparison, exclusive: {...exclusive, total: 90, hasMore: true}}, includeCommits: true})
  assert.ok(partial.manifest.omitted.some(o => /89 commit/.test(o.reason)))
  const missing = branchPackage({project: 'atlas', ref: 'main', commit: comparison.right, profile: 'merge', comparison: {...comparison, exclusive: undefined}, includeCommits: true})
  assert.deepEqual(missing.manifest.commits, [])
  assert.ok(missing.manifest.omitted.some(o => /ancestralidade/.test(o.reason)))
})

test('a proveniência distingue referências locais, remotas conhecidas e a última busca', async t => {
  const {root, run} = await repository(t)
  run('update-ref', 'refs/remotes/origin/main', 'HEAD')
  const git = await createGitProvider(root)
  const overview = await git.overview()
  assert.equal(overview.provenance.lastFetch, null)
  assert.match(overview.provenance.note, /não consulta o servidor remoto/)
  assert.equal(overview.references.find(r => r.ref === 'refs/remotes/origin/main').scope, 'remote-known')
  assert.equal(overview.references.find(r => r.ref === 'refs/heads/main').scope, 'local')
  await writeFile(path.join(root, '.git', 'FETCH_HEAD'), '')
  assert.ok(Date.parse((await git.overview()).provenance.lastFetch))
})

test('CLA-AUD-010: pasta-pai inexistente na inicialização é 409 com explicação', async t => {
  const {root} = await repository(t)
  const api = createMemoryApi(parseMemoryBindings(JSON.stringify({s: {directory: root, projects: ['atlas'], roots: ['docs/vault'], initialize: 'docs/vault'}})))
  await assert.rejects(api('initialize', 'POST', new URLSearchParams({project: 'atlas', source: 's'})), e => e.status === 409 && /pasta-pai/i.test(e.message))
})

test('a comparação pela API traz até 200 commits exclusivos de uma vez', async t => {
  const {root, run} = await repository(t)
  run('branch', 'base')
  for (let i = 0; i < 60; i++) run('commit', '-q', '--allow-empty', '-m', 'c' + i)
  const api = createMemoryApi(parseMemoryBindings(JSON.stringify({s: {directory: root, projects: ['atlas'], roots: ['vault']}})))
  const result = await api('compare', 'GET', new URLSearchParams({project: 'atlas', source: 's', base: 'base', target: 'main'}))
  assert.deepEqual([result.exclusive.total, result.exclusive.commits.length, result.exclusive.hasMore], [60, 60, false])
})

test('o catálogo é paginado e informa o total', async t => {
  const {root} = await repository(t, {notes: 12})
  const api = createMemoryApi(parseMemoryBindings(JSON.stringify({s: {directory: root, projects: ['atlas'], roots: ['vault']}})))
  const page = body => api('catalog', 'POST', new URLSearchParams({project: 'atlas', source: 's'}), async () => ({roots: ['vault'], exclude: [], ...body}))
  const first = await page({limit: 5}), second = await page({limit: 5, offset: 10})
  assert.deepEqual([first.documents.length, first.total, first.hasMore], [5, 12, true])
  assert.deepEqual([second.documents.length, second.hasMore], [2, false])
  await assert.rejects(page({limit: 0}), e => e.status === 400)
  await assert.rejects(page({offset: -1}), e => e.status === 400)
})

// Montados em partes para que o próprio repositório não contenha nada com formato de credencial.
const FAKE = {
  github: 'gh' + 'p_' + 'a1B2'.repeat(8),
  jwt: 'ey' + 'JhbGciOiJIUzI1NiJ9.' + 'eyJzdWIiOiJmaWN0aWNpbyJ9.' + 'c2lnbmF0dXJhLWZpY3RpY2lh',
  slack: 'xo' + 'xb-1234567890-abcdefghijkl',
  google: 'AI' + 'za' + 'Sy'.repeat(17) + 'x',
  stripe: 'sk_' + 'live_' + 'a1B2c3D4e5F6g7H8',
  url: 'postgres://usuario:' + 'senhaFicticia9' + '@banco.example.test:5432/app',
  env: 'DATABASE_PASSWORD=' + 'ficticia-12345678',
  bearer: 'Authorization: Bearer ' + 'abcdef0123456789abcdef0123456789',
  key: '-----BEGIN ' + 'PRIVATE KEY-----\nMIIfake\n-----END ' + 'PRIVATE KEY-----'
}

test('CLA-AUD-003: padrões conhecidos de segredo são ocultados e o texto comum é preservado', () => {
  for (const [name, value] of Object.entries(FAKE)) {
    const result = redact('antes ' + value + ' depois')
    assert.ok(result.includes('[segredo removido]'), name)
    for (const piece of ['a1B2a1B2', 'senhaFicticia9', 'ficticia-12345678', 'abcdef0123456789', 'MIIfake', 'c2lnbmF0dXJh', '1234567890-abc', 'SySySySy']) if (value.includes(piece)) assert.ok(!result.includes(piece), name + ' ' + piece)
  }
  const ordinary = 'const token = getToken()\nA senha precisa ter 12 caracteres.\nhttps://github.com/dono/repo\nPASSWORD=${SENHA}\nTOKEN=<defina>'
  assert.equal(redact(ordinary), ordinary)
  const counter = {count: 0}
  assert.ok(!JSON.stringify(redactDeep({a: [FAKE.github], b: {c: FAKE.slack}}, counter)).includes('a1B2'))
  assert.equal(counter.count, 2)
})

test('a exportação da revisão oculta segredos em todos os formatos e informa a contagem', () => {
  const commit = 'a'.repeat(40), from = 'b'.repeat(40)
  const note = {source: 'git', commit, path: 'vault/x.md', id: 'X', title: 'Título ' + FAKE.github, content: 'Corpo ' + FAKE.url, summary: FAKE.env, metadata: {chave: FAKE.stripe}, issues: [], strategic: [{title: FAKE.slack, url: 'https://exemplo.test'}]}
  const comparison = {from, right: commit, mode: 'snapshot', ahead: 1, behind: 0, changes: [], exclusive: {total: 1, hasMore: false, commits: [{commit, subject: 'usa ' + FAKE.google, parents: []}]}}
  const selectedDiff = {from, to: commit, change: {path: 'src/config.js'}, patch: '+' + FAKE.bearer + '\n+' + FAKE.key}
  for (const profile of ['merge', 'strategic']) {
    const result = branchPackage({project: 'atlas', ref: 'x', commit, profile, documents: [note], comparison, selectedDiff, includeCommits: true})
    const everything = result.markdown + JSON.stringify(result.json) + JSON.stringify(result.manifest)
    for (const piece of ['a1B2a1B2', 'senhaFicticia9', 'ficticia-12345678', 'abcdef0123456789', 'MIIfake', '1234567890-abc', 'SySySySy']) assert.ok(!everything.includes(piece), profile + ' ' + piece)
    assert.ok(result.manifest.redactions > 0)
    assert.match(result.markdown, /não garante a ausência de segredos/)
  }
})
