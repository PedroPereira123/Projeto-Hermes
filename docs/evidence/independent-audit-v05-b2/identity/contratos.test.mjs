import assert from 'node:assert/strict'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {createAuth} from '../../../../server/auth/auth.mjs'
import {createAgents} from '../../../../server/auth/agents.mjs'
import {createAgentCredentials} from '../../../../server/auth/agent-credentials.mjs'
import {authorizeChange} from '../../../../server/auth/permissions.mjs'
import {openRepository} from '../../../../server/persistence/repository.mjs'
import {seed} from '../../../../dist/model.mjs'

async function fixture(t) {
  const directory = mkdtempSync(join(tmpdir(), 'hermes-b2-audit-identity-'))
  const repo = openRepository(join(directory, 'data.db'))
  t.after(() => { repo.close(); rmSync(directory, {recursive: true, force: true}) })
  repo.replaceState(seed())
  const auth = createAuth(repo, {setupCode: 'audit-sandbox'})
  const owner = await auth.createOwner({code: 'audit-sandbox', username: 'auditoria', password: 'Apenas sandbox de teste'})
  const supervisor = await auth.createUser({username: 'supervisor', kind: 'agent'})
  const member = await auth.createUser({username: 'supervisionado', kind: 'agent'})
  return {repo, auth, owner, supervisor, member, projects: repo.projectIds()}
}

test('C4/C6: remover associação de supervisão retira a autoridade de registro próprio', async t => {
  const {repo, auth, supervisor, member, projects: [project]} = await fixture(t)
  for (const person of [supervisor, member]) auth.setRole(project, person.id, 'agent')
  const service = createAgents(repo)
  service.setAgentAssociation({project, agentId: member.id, supervisorId: supervisor.id})
  const check = authorizeChange({userId: supervisor.id, kind: 'agent'}, p => auth.roleOf(supervisor, p), service.context)
  const record = {id: 'observacao', p: project, targetAgent: member.id, kind: 'guidance', reason: 'Nota sintética'}
  const saved = check({type: 'create', collection: 'supervision', project, key: record.id}, null, record)
  assert.equal(saved.account, supervisor.id)
  assert.ok(saved.at)
  const update = {type: 'update', collection: 'supervision', project, key: record.id}
  assert.equal(check(update, saved, {...saved, result: 'Acompanhado'}).result, 'Acompanhado')
  service.setAgentAssociation({project, agentId: member.id, supervisorId: null})
  assert.throws(() => check(update, saved, {...saved, result: 'Acompanhado'}), {status: 403})
})

test('C3/DA-04: autenticação do núcleo identifica a mesma conta com credenciais distintas, sem conceder papel no outro projeto', async t => {
  const {repo, auth, owner, member, projects: [first, second]} = await fixture(t)
  auth.setRole(first, member.id, 'agent')
  const credentials = createAgentCredentials(repo)
  const from = label => credentials.issue({ownerId: owner.id, agentId: member.id, label})
  const desk = from('mesa sintética'), laptop = from('portátil sintético')
  for (const issued of [desk, laptop]) {
    const account = credentials.verify(issued.token).agent
    assert.equal(account.id, member.id)
    assert.equal(auth.roleOf(account, first), 'agent')
    assert.equal(auth.roleOf(account, second), null)
  }
  credentials.revoke({ownerId: owner.id, id: desk.credential.id})
  assert.throws(() => credentials.verify(desk.token), {code: 'revoked'})
  assert.equal(credentials.verify(laptop.token).credential.id, laptop.credential.id)
})
