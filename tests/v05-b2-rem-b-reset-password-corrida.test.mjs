// B2R/B (B2-A01, R-11): a decisão de reativação é tomada na mesma transação da escrita, depois do hash.
// Determinístico: resetPassword roda síncrono até o primeiro await (o hash); a desativação entra nesse intervalo.
import assert from 'node:assert/strict'
import test from 'node:test'
import {createAuth} from '../server/auth/auth.mjs'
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
const events = (repo, id) => repo.all('SELECT event FROM security_log WHERE user_id = ? ORDER BY seq', id).map(e => e.event)

test('B2-A01: desativação durante o hash, sem confirmação: continua desativada e a senha não muda', async t => {
  const {repo, auth, id} = await setup(t)
  const before = state(repo, id)
  const pending = auth.resetPassword('caio', NEW) // decisão antiga: conta ativa; o hash está pendente
  auth.disable(id)                                // desativação legítima no intervalo
  await assert.rejects(pending, e => e.status === 409 && e.code === 'account_disabled')
  const after = state(repo, id)
  assert.ok(after.disabled_at, 'a desativação não pode ser sobrescrita')
  assert.equal(after.password_hash, before.password_hash)
  assert.ok(!events(repo, id).includes('password_reset'))
  assert.ok(!events(repo, id).includes('user_reactivated'))
})

test('B2-A01: desativação durante o hash, com confirmação: reativa e audita a transição efetiva', async t => {
  const {repo, auth, id} = await setup(t)
  const pending = auth.resetPassword('caio', NEW, {reativar: true})
  auth.disable(id)
  await pending
  assert.equal(state(repo, id).disabled_at, null)
  const log = events(repo, id)
  assert.ok(log.includes('user_reactivated'), log.join())
  assert.ok((await auth.login({username: 'caio', password: NEW})).token)
})

test('B2-A01: conta ativa e confirmação sem efeito: nenhum evento de reativação', async t => {
  const {repo, auth, id} = await setup(t)
  await auth.resetPassword('caio', NEW, {reativar: true})
  assert.ok(!events(repo, id).includes('user_reactivated'))
})
