// Regressões da auditoria independente da v0.4 (IND-V04-NNN). Dados e contas fictícios, pastas temporárias.
import assert from 'node:assert/strict'
import test from 'node:test'
import {mkdtemp, rm, readdir} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {startHermes} from './helpers/v04-http.mjs'
import {isComplete} from '../dist/domain/states.mjs'
import {MIGRATIONS} from '../server/persistence/schema.mjs'
import {openRepository, SCHEMA_VERSION} from '../server/persistence/repository.mjs'

const nodeOf = async (hermes, id) => (await hermes.owner('/api/hermes/state')).json.state.nodes.find(n => n.id === id)

// IND-V04-001: "Retirar uma exigência de aceite" exigia aprovação só a partir de "awaiting". Um item rejeitado
// passava a "not_required" pelas mãos do colaborador e contava como concluído sem aceite.
test('IND-V04-001: colaborador não apaga uma rejeição tornando a aprovação dispensada', async t => {
  const hermes = await startHermes(t)
  const worker = await hermes.member('caio', {atlas: 'collaborator'}), admin = await hermes.member('ada', {atlas: 'admin'})
  const reject = s => Object.assign(s.nodes.find(n => n.id === 'atlas-5'), {execution: 'executed', progress: 100, requiresReview: false, review: 'not_requested', approval: 'rejected'})
  assert.equal((await hermes.change(admin, reject)).status, 200)
  for (const from of ['rejected', 'approved']) {
    if (from === 'approved') assert.equal((await hermes.change(admin, s => { s.nodes.find(n => n.id === 'atlas-5').approval = 'approved' })).status, 200)
    assert.equal((await hermes.change(worker, s => { s.nodes.find(n => n.id === 'atlas-5').approval = 'not_required' })).status, 403, from + ' → not_required')
    assert.equal((await nodeOf(hermes, 'atlas-5')).approval, from)
  }
  assert.equal(isComplete({...await nodeOf(hermes, 'atlas-5'), approval: 'rejected'}), false)
  // Reenviar para aprovação continua sendo do colaborador; dispensar é de quem aprova.
  assert.equal((await hermes.change(admin, s => { s.nodes.find(n => n.id === 'atlas-5').approval = 'rejected' })).status, 200)
  assert.equal((await hermes.change(worker, s => { s.nodes.find(n => n.id === 'atlas-5').approval = 'awaiting' })).status, 200)
  assert.equal((await hermes.change(admin, s => { s.nodes.find(n => n.id === 'atlas-5').approval = 'not_required' })).status, 200)
})

// IND-V04-002: o histórico de decisões de uma solicitação e o de aceite de um item só eram protegidos
// contra reescrita; acrescentar ou criar com entradas prontas era livre para quem escreve.
test('IND-V04-002: colaborador não acrescenta nem cria entradas de histórico de decisão ou de aceite', async t => {
  const hermes = await startHermes(t)
  const worker = await hermes.member('caio', {atlas: 'collaborator'}), admin = await hermes.member('ada', {atlas: 'admin'})
  const forged = {at: '2026-01-01T00:00:00Z', by: 'Diretor', from: 'Aguardando aprovação', to: 'Aprovada', reason: 'forjado'}
  const before = (await hermes.owner('/api/hermes/state')).json.state
  assert.equal((await hermes.change(worker, s => { s.approvals.find(a => a.id === 'atlas-ap').history.push(forged) })).status, 403, 'acréscimo em solicitação aberta')
  assert.equal((await hermes.change(worker, s => s.approvals.push({id: 'ap-forjada', p: 'atlas', title: 'x', kind: 'Escopo', node: null, status: 'Aguardando aprovação',
    proposal: 'x', justification: 'x', alternatives: [], consequences: '', evidenceIds: [], docs: [], history: [forged]}))).status, 403, 'solicitação criada com histórico')
  assert.equal((await hermes.change(worker, s => { (s.nodes.find(n => n.id === 'atlas-6').acceptanceHistory ??= []).push({at: '2026-01-01', reason: 'forjado', review: 'approved', approval: 'approved'}) })).status, 403, 'histórico de aceite')
  const after = (await hermes.owner('/api/hermes/state')).json.state
  assert.deepEqual(after.approvals.find(a => a.id === 'atlas-ap'), before.approvals.find(a => a.id === 'atlas-ap'))
  assert.equal(after.approvals.some(a => a.id === 'ap-forjada'), false)
  // O fluxo normal continua: o colaborador cria solicitação com histórico vazio; quem aprova decide.
  assert.equal((await hermes.change(worker, s => s.approvals.push({id: 'ap-normal', p: 'atlas', title: 'x', kind: 'Escopo', node: null, status: 'Aguardando aprovação',
    proposal: 'x', justification: 'x', alternatives: [], consequences: '', evidenceIds: [], docs: [], history: []}))).status, 200)
  const {decideApproval} = await import('../dist/domain/ops.mjs')
  assert.equal((await hermes.change(admin, s => decideApproval(s, 'ap-normal', 'Aprovar', 'ok'))).status, 200)
})

// IND-V04-003: "syncRuns" não tinha classificação: quem escreve apagava ou reescrevia o registro das execuções.
test('IND-V04-003: registro de execuções de sincronização só recebe acréscimos de quem não aprova', async t => {
  const hermes = await startHermes(t)
  const worker = await hermes.member('caio', {atlas: 'collaborator'}), admin = await hermes.member('ada', {atlas: 'admin'})
  const run = {id: 'sync-local', p: 'atlas', at: '2026-01-01T00:00:00Z', complete: true, added: 0, updated: 0, summary: 'verificação simulada', errors: []}
  // A verificação simulada da interface acrescenta registros: continua permitida.
  assert.equal((await hermes.change(worker, s => s.syncRuns.push(structuredClone(run)))).status, 200)
  assert.equal((await hermes.change(worker, s => { s.syncRuns.find(x => x.id === 'sync-local').added = 99 })).status, 403, 'reescrever')
  assert.equal((await hermes.change(worker, s => { s.syncRuns = s.syncRuns.filter(x => x.id !== 'sync-local') })).status, 403, 'apagar')
  assert.ok((await hermes.owner('/api/hermes/state')).json.state.syncRuns.some(x => x.id === 'sync-local' && x.added === 0))
  assert.equal((await hermes.change(admin, s => { s.syncRuns = s.syncRuns.filter(x => x.id !== 'sync-local') })).status, 200)
})

// IND-V04-004: nenhum teste abria um banco do esquema 3 com dados para conferir a migração 4 (REM-014).
test('IND-V04-004: banco do esquema 3 com dados migra para o 4 com cópia prévia e sem perda', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'hermes-mig4-'))
  t.after(() => rm(directory, {recursive: true, force: true}))
  const file = path.join(directory, 'hermes.db')
  const raw = new DatabaseSync(file)
  for (const sql of MIGRATIONS.slice(0, 3)) raw.exec(sql)
  raw.exec('PRAGMA user_version = 3')
  raw.exec("INSERT INTO workspace (id, epoch, revision, next_pos) VALUES (1, 'epoca-antiga', 7, 2)")
  raw.exec(`INSERT INTO projects (id, version, pos, body, updated_at) VALUES ('p1', 3, 1, '{"id":"p1","name":"Projeto","type":"x","color":"#000","code":"P","team":[]}', '2026-01-01')`)
  raw.exec("INSERT INTO sync_state (project_id, status, last_attempt, last_success) VALUES ('p1', 'success', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')")
  raw.close()
  // B2: o esquema seguiu (5 e 6); a migração 4 continua aplicada a partir do 3, sem perda, e as seguintes também.
  assert.ok(SCHEMA_VERSION >= 4)
  const repo = openRepository(file)
  try {
    assert.equal(repo.one('PRAGMA user_version').user_version, SCHEMA_VERSION)
    const row = repo.one('SELECT * FROM sync_state WHERE project_id = ?', 'p1')
    assert.equal(row.last_success, '2026-01-01T00:00:00Z')
    assert.equal(row.last_observed, null, 'a coluna nova não inventa uma leitura')
    assert.equal(repo.epoch(), 'epoca-antiga', 'a identidade do estado se mantém')
    assert.equal(repo.revision(), 7)
    assert.equal(repo.loadState().state.projects[0].name, 'Projeto')
  } finally { repo.close() }
  const copies = await readdir(path.join(directory, 'backups'))
  assert.equal(copies.filter(name => name.includes('antes-da-migracao-3')).length, 1)
  const copy = new DatabaseSync(path.join(directory, 'backups', copies[0]), {readOnly: true})
  try { assert.equal(copy.prepare('PRAGMA user_version').get().user_version, 3) } finally { copy.close() }
})

// IND-V04-012 (REM-001): readBlobs resolvia ao terminar de ler a saída do "git cat-file --batch", antes de o
// processo sair. O processo roda com a raiz do repositório como diretório de trabalho; no Windows isso
// impede remover a pasta (EBUSY) por alguns segundos depois de o servidor fechar, sob carga.
test('IND-V04-012: a leitura em lote só termina depois que o processo Git saiu', async t => {
  const {execFileSync} = await import('node:child_process')
  const {mkdtemp: temp, writeFile, mkdir} = await import('node:fs/promises')
  const {createGitProvider} = await import('../server/git/local.mjs')
  const root = await temp(path.join(os.tmpdir(), 'hermes-ind012-'))
  t.after(() => rm(root, {recursive: true, force: true, maxRetries: 20, retryDelay: 100}))
  const run = (...args) => execFileSync('git', ['-C', root, ...args], {stdio: ['ignore', 'pipe', 'pipe']})
  run('init', '-q', '-b', 'main'); run('config', 'user.email', 'fixture@example.test'); run('config', 'user.name', 'Fixture'); run('config', 'commit.gpgsign', 'false')
  await mkdir(path.join(root, 'vault'))
  for (let i = 0; i < 5; i++) await writeFile(path.join(root, 'vault', 'nota-' + i + '.md'), '# Nota ' + i + '\n')
  run('add', '.'); run('commit', '-q', '-m', 'Base')
  const git = await createGitProvider(root)
  const entries = await git.tree('HEAD', ['vault'])
  for (let round = 0; round < 5; round++) {
    const results = await git.readBlobs(entries)
    assert.equal(results.size, 5)
    assert.equal(git.stats().live, 0, 'processo Git ainda vivo quando a leitura terminou (rodada ' + round + ')')
  }
})
