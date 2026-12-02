// B2/D R-11 (IND-V04-009, AC-18): redefinir a senha de conta desativada exige confirmação explícita.
import assert from 'node:assert/strict'
import test from 'node:test'
import {spawnSync} from 'node:child_process'
import {mkdtemp, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {createAuth} from '../server/auth/auth.mjs'
import {openRepository} from '../server/persistence/repository.mjs'
import {temporaryRepository} from './helpers/v04.mjs'

const OLD = 'senha-antiga-123456', NEW = 'senha-nova-9876543'
async function setup(t) {
  const {repo} = await temporaryRepository(t, {seeded: false})
  const auth = createAuth(repo, {setupCode: 'codigo-de-teste-123', scryptCost: 1024})
  await auth.createOwner({code: 'codigo-de-teste-123', username: 'dona', password: OLD})
  const user = await auth.createUser({username: 'caio', password: OLD, displayName: 'Caio'})
  return {repo, auth, id: user.id}
}
const state = (repo, id) => repo.one('SELECT password_hash, disabled_at FROM users WHERE id = ?', id)
const log = (repo, id) => repo.all('SELECT event, detail FROM security_log WHERE user_id = ? ORDER BY seq', id)

test('AC-18: conta desativada sem confirmação é recusada, continua desativada e a senha não muda', async t => {
  const {repo, auth, id} = await setup(t)
  auth.disable(id)
  const before = state(repo, id)
  await assert.rejects(auth.resetPassword('caio', NEW), e => e.status === 409 && /desativada/.test(e.message) && /reativar/i.test(e.message))
  await assert.rejects(auth.resetPassword('caio', NEW, {}), e => e.status === 409)
  await assert.rejects(auth.resetPassword('caio', NEW, {reativar: 'sim'}), e => e.status === 409, 'só true estrito confirma')
  const after = state(repo, id)
  assert.equal(after.disabled_at, before.disabled_at)
  assert.ok(after.disabled_at)
  assert.equal(after.password_hash, before.password_hash)
  assert.ok(!log(repo, id).some(e => e.event === 'password_reset'))
})

test('AC-18: com {reativar: true} a senha muda, a conta é reativada e a auditoria registra a reativação', async t => {
  const {repo, auth, id} = await setup(t)
  auth.disable(id)
  await auth.resetPassword('caio', NEW, {reativar: true})
  assert.equal(state(repo, id).disabled_at, null)
  assert.ok((await auth.login({username: 'caio', password: NEW})).token)
  const events = log(repo, id)
  assert.ok(events.some(e => e.event === 'user_reactivated'), JSON.stringify(events))
  assert.ok(events.some(e => e.event === 'password_reset'))
})

test('AC-18: conta ativa mantém o comportamento atual, com ou sem a opção', async t => {
  const {repo, auth, id} = await setup(t)
  await auth.resetPassword('caio', NEW)
  assert.ok((await auth.login({username: 'caio', password: NEW})).token)
  assert.ok(!log(repo, id).some(e => e.event === 'user_reactivated'))
  await auth.resetPassword('caio', OLD, {reativar: true})
  assert.ok((await auth.login({username: 'caio', password: OLD})).token)
  assert.ok(!log(repo, id).some(e => e.event === 'user_reactivated'), 'sem reativação real, sem evento de reativação')
})

test('AC-18: no CLI, a conta desativada só é reativada com --reativar documentado no uso', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'hermes-r11-'))
  t.after(() => rm(dir, {recursive: true, force: true}))
  const repo = openRepository(path.join(dir, 'hermes.db'))
  const auth = createAuth(repo, {setupCode: 'codigo-de-teste-123', scryptCost: 1024})
  await auth.createOwner({code: 'codigo-de-teste-123', username: 'dona', password: OLD})
  const user = await auth.createUser({username: 'caio', password: OLD, displayName: 'Caio'})
  auth.disable(user.id)
  repo.close()
  const run = args => spawnSync(process.execPath, ['server/cli.mjs', 'reset-password', ...args], {
    encoding: 'utf8', env: {...process.env, ATLAS_DATA_DIR: dir, HERMES_NEW_PASSWORD: NEW}})
  const refused = run(['caio'])
  assert.notEqual(refused.status, 0)
  assert.match(refused.stderr + refused.stdout, /desativada/)
  assert.match(refused.stderr + refused.stdout, /--reativar/)
  let check = openRepository(path.join(dir, 'hermes.db'))
  assert.ok(check.one('SELECT disabled_at FROM users WHERE username = ?', 'caio').disabled_at)
  check.close()
  const ok = run(['caio', '--reativar'])
  assert.equal(ok.status, 0, ok.stderr)
  check = openRepository(path.join(dir, 'hermes.db'))
  assert.equal(check.one('SELECT disabled_at FROM users WHERE username = ?', 'caio').disabled_at, null)
  check.close()
  assert.match(run([]).stdout, /--reativar/, 'o uso documenta a flag')
})
