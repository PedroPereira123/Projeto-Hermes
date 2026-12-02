import assert from 'node:assert/strict'
import test from 'node:test'
import {authorizeChange} from '../../../server/auth/permissions.mjs'
import {SERVER_AUTHORITY} from '../../../server/persistence/repository.mjs'
import {temporaryRepository} from '../../../tests/helpers/v04.mjs'

function actor(role, project) {
  return authorizeChange({userId: role, name: role, isOwner: role === 'owner'}, id => id === project ? role : null)
}

for (const approver of ['owner', 'admin']) {
  test(`DA-V05-B1-01: ${approver} muda somente verification e mantém toda a linha de criação`, async t => {
    const {repo} = await temporaryRepository(t)
    const node = repo.loadState().state.nodes[0]
    const project = node.p, key = 'audit-final-ci'
    const record = {id: key, p: project, node: node.id, type: 'Teste automatizado',
      title: 'CI sintético', origin: 'GitHub Actions', author: 'Conta original do CI',
      verification: 'imported', ref: 'https://example.com/ci', repository: 'example/fixture',
      commit: 'abc1234', ci: true, date: '2026-12-01'}
    const apply = (options, ops) => repo.applyChanges({epoch: repo.epoch(), ops, ...options})
    assert.equal(apply({opId: 'fixture', authority: SERVER_AUTHORITY, origin: 'github-sync'},
      [{type: 'create', collection: 'evidence', project, key, record}]).status, 'applied')
    const entry = repo.record('evidence', project, key)
    const query = {collection: 'evidence', project, key}
    const original = repo.history(query)
    const update = {...query, type: 'update', base: entry.version,
      fields: {verification: {before: 'imported', after: 'declared'}}}
    for (const role of ['collaborator', 'observer', 'agent']) {
      assert.throws(() => apply({opId: role, userId: role, authorize: actor(role, project)}, [update]), {status: 403})
    }
    assert.deepEqual(repo.record('evidence', project, key), entry)
    assert.deepEqual(repo.history(query), original)
    assert.equal(apply({opId: approver, userId: approver, authorize: actor(approver, project)}, [update]).status, 'applied')
    assert.deepEqual(repo.record('evidence', project, key).record, {...entry.record, verification: 'declared'})
    const [changed, ...preserved] = repo.history(query)
    assert.deepEqual(preserved, original)
    assert.deepEqual([changed.userId, changed.kind, changed.fields], [approver, 'update', ['verification']])
  })
}

for (const state of ['started', 'interrupted', 'finished']) {
  test(`caracterização: sessão própria legada sem estado pode receber ${state}`, async t => {
    const {repo} = await temporaryRepository(t)
    const node = repo.loadState().state.nodes[0]
    const project = node.p, key = 'audit-final-run'
    const op = {collection: 'agentRuns', project, key}
    const apply = (opId, userId, operation) => repo.applyChanges({opId, epoch: repo.epoch(), userId,
      authorize: authorizeChange({userId}, id => id === project ? 'agent' : null), ops: [operation]})
    assert.equal(apply('create', 'titular', {...op, type: 'create',
      record: {id: key, p: project, node: node.id, agent: 'titular'}}).status, 'applied')
    const entry = repo.record('agentRuns', project, key)
    assert.equal(entry.record.state, undefined)
    const transition = {...op, type: 'update', base: entry.version, fields: {state: {after: state}}}
    assert.throws(() => apply('third-party', 'outra-conta', transition), {status: 403})
    assert.equal(apply('own', 'titular', transition).status, 'applied')
    assert.equal(repo.record('agentRuns', project, key).record.state, state)
  })
}
