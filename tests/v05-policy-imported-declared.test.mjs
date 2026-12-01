// DA-V05-B1-01 · decisão de política do proprietário (opção A, condicionada à revisão independente do Codex):
// rebaixar evidência importada (imported → declared) é de humano com autoridade de aprovação.
// Não é correção arbitrária de teste: o teste original do Codex ("Risco 4", contratos.test.mjs) registra a política
// anterior (v0.4: quem escreve) e permanece inalterado como evidência dela; aqui está a expectativa da política nova.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {authorizeChange} from '../server/auth/permissions.mjs'
import {SERVER_AUTHORITY} from '../server/persistence/repository.mjs'
import {temporaryRepository} from './helpers/v04.mjs'

const CODEX = 'docs/evidence/independent-audit-v05-b1/contratos.test.mjs'
const actor = {userId: 'conta-teste', name: 'Pessoa de Teste'}
const permit = role => authorizeChange(role === 'agent' ? {...actor, kind: 'agent'} : role === 'owner' ? {...actor, isOwner: true} : actor, () => role)
const current = {id: 'e', p: 'p', origin: 'GitHub Actions', verification: 'imported', title: 'CI', type: 'Teste automatizado', commit: 'abc1234'}
const op = {type: 'update', collection: 'evidence', project: 'p', key: 'e'}

test('política nova: o COLABORADOR é proibido de rebaixar importada → declarada (e observador e agente também)', () => {
  for (const role of ['collaborator', 'observer', 'agent']) {
    assert.throws(() => permit(role)(op, current, {...current, verification: 'declared'}), {status: 403, code: 'forbidden'}, role + ' deveria ser negado')
  }
  // A recusa vem da transição e não de outra camada: o mesmo colaborador ainda edita campo comum da evidência (título),
  // desde que a origem não seja importada (o selo de origem é outra regra, testada abaixo).
  assert.equal(permit('collaborator')(op, {...current, origin: 'Local', verification: 'declared'}, {...current, origin: 'Local', verification: 'declared', title: 'Novo título'}).title, 'Novo título')
})

test('política nova: proprietário e administração (papéis com autoridade de aprovação) PODEM rebaixar importada → declarada, preservando a proveniência', () => {
  for (const role of ['owner', 'admin']) {
    const saved = permit(role)(op, current, {...current, verification: 'declared'})
    assert.deepEqual([saved.verification, saved.origin, saved.title, saved.commit], ['declared', 'GitHub Actions', 'CI', 'abc1234'], role)
  }
})

test('política nova: declarada → importada continua sendo só do servidor, e o restante da regra não muda', () => {
  for (const role of ['owner', 'admin', 'collaborator', 'observer', 'agent']) {
    assert.throws(() => permit(role)(op, {...current, verification: 'declared'}, {...current, verification: 'imported'}), {status: 403}, role)
  }
  // Declarar sem estado anterior e rebaixar o verificado seguem como antes.
  assert.equal(permit('collaborator')({...op, type: 'create'}, null, {id: 'e2', p: 'p', origin: 'Local', verification: 'declared', title: 'Nota', type: 'Documento'}).verification, 'declared')
  assert.throws(() => permit('collaborator')(op, {...current, verification: 'verified'}, {...current, verification: 'declared'}), {status: 403})
})

test('proveniência e histórico preservados: origem fixa, selo de origem mantido e mudança registrada com a conta', async t => {
  const {repo} = await temporaryRepository(t)
  const state = repo.loadState().state
  const node = state.nodes[0]
  const record = {id: 'evd-ci-1', p: node.p, node: node.id, type: 'Teste automatizado', title: 'CI · build · abc1234', origin: 'GitHub Actions', author: 'github-actions',
    verification: 'imported', ref: 'https://github.com/org/repo/actions/runs/1', commit: 'abc1234', ci: true, linked: true}
  const created = repo.applyChanges({opId: 'ci-1', epoch: repo.epoch(), authority: SERVER_AUTHORITY, origin: 'github-sync',
    ops: [{type: 'create', collection: 'evidence', project: node.p, key: record.id, record}]})
  assert.equal(created.status, 'applied')
  const roleOf = role => project => project === node.p ? role : null
  const change = (role, userId) => repo.applyChanges({opId: 'rebaixar-' + role, epoch: repo.epoch(), userId, origin: 'ui',
    authorize: authorizeChange({userId, name: userId}, roleOf(role)),
    ops: [{type: 'update', collection: 'evidence', project: node.p, key: record.id, base: repo.record('evidence', node.p, record.id).version,
      fields: {verification: {before: 'imported', after: 'declared'}}}]})
  assert.throws(() => change('collaborator', 'colab'), {status: 403})
  assert.equal(repo.record('evidence', node.p, record.id).record.verification, 'imported')
  assert.equal(change('admin', 'adm').status, 'applied')
  const after = repo.record('evidence', node.p, record.id).record
  assert.deepEqual([after.verification, after.origin, after.title, after.commit, after.ref], ['declared', 'GitHub Actions', record.title, 'abc1234', record.ref])
  const history = repo.history({project: node.p, collection: 'evidence', key: record.id})
  assert.equal(history[0].kind, 'update')
  assert.deepEqual(history[0].fields, ['verification'])
  assert.equal(history[0].userId, 'adm')
  assert.equal(history[1].kind, 'create')   // o registro de criação pelo servidor continua no histórico
  // O selo da origem continua valendo depois do rebaixamento: o colaborador não edita título nem referência.
  for (const field of ['title', 'ref']) assert.throws(() => authorizeChange(actor, roleOf('collaborator'))({type: 'update', collection: 'evidence', project: node.p, key: record.id}, after, {...after, [field]: 'outro'}), {status: 403}, field)
})

test('evidência da política anterior: o teste original do Codex continua verdadeiro sob a política v0.4 e o arquivo está inalterado', () => {
  // Sem NODE_TEST_CONTEXT, o executor filho não se reporta ao pai e imprime o próprio resultado.
  const {NODE_TEST_CONTEXT, ...env} = process.env
  const run = args => spawnSync(process.execPath, [...args, '--test', '--test-reporter=tap', '--test-name-pattern=^Risco 4', CODEX], {encoding: 'utf8', env})
  // Com a política anterior restaurada (pré-carregamento), o teste original passa.
  const legacy = run(['--import', './tests/helpers/legacy-policy-imported-declared.mjs'])
  assert.equal(legacy.status, 0, legacy.stdout + legacy.stderr)
  assert.match(legacy.stdout, /# pass 1/)
  // Com a política vigente, ele falha — a divergência é a consequência da decisão, e não um defeito escondido.
  const current = run([])
  assert.notEqual(current.status, 0)
  assert.match(current.stdout, /Risco 4/)
})
