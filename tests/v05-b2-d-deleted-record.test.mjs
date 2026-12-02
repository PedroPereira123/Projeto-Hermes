// B2/D R-12 (IND-V04-011, AC-19): alterar registro excluído em paralelo.
// Quem tem papel no projeto recebe conflito explícito; quem não tem recebe 404 igual ao de projeto inexistente;
// o conflito nunca grava nada nem "quebra" a regra de escrita do papel.
import assert from 'node:assert/strict'
import test from 'node:test'
import {authorizeChange} from '../server/auth/permissions.mjs'
import {PERMISSIONS} from '../server/auth/permission-table.mjs'
import {SCHEMA} from '../dist/domain/schema.mjs'
import {temporaryRepository} from './helpers/v04.mjs'

const ROLES = ['owner', 'admin', 'collaborator', 'observer', 'agent']
const MUTABLE = Object.keys(PERMISSIONS).filter(c => c !== 'projects')
const actor = role => ({userId: role === 'agent' ? 'u-agente' : 'u-' + role, name: role, isOwner: role === 'owner', kind: role === 'agent' ? 'agent' : 'human'})

function attempt(repo, role, collection, type, {project = 'atlas'} = {}) {
  const roleOf = p => p === 'atlas' ? (role === 'none' ? null : role === 'owner' ? 'owner' : role) : null
  const field = Object.keys(SCHEMA[collection]).find(f => !['id', 'p'].includes(f)) || 'x'
  const op = type === 'update'
    ? {type, collection, project, key: 'excluido-xyz', base: 1, fields: {[field]: {before: 'a', after: 'b'}}}
    : {type, collection, project, key: 'excluido-xyz', base: 1}
  try {
    const result = repo.applyChanges({opId: 'op-' + Math.random(), epoch: repo.loadState().epoch, ops: [op], userId: 'u1', authorize: authorizeChange(actor(role === 'none' ? 'observer' : role), roleOf)})
    return result.status
  } catch (error) { return error.status || error.message }
}

const count = (repo, sql = 'SELECT COUNT(*) AS n FROM conflicts') => repo.one(sql).n
const send = (repo, role, op, opts) => {
  const roleOf = p => p === 'atlas' && role !== 'none' ? role : null
  try {
    return repo.applyChanges({opId: 'op-' + Math.random(), epoch: repo.loadState().epoch, ops: [op], userId: 'u1', authorize: authorizeChange(actor(role === 'none' ? 'observer' : role), roleOf), ...opts})
  } catch (error) { return {status: error.status, message: error.message} }
}
const edit = (collection, fields, key = 'excluido-xyz') => ({type: 'update', collection, project: 'atlas', key, base: 1, fields})

test('R-12: papel que pode escrever na coleção recebe conflito "excluído" (não 403), em toda coleção com escritores', async t => {
  const {repo} = await temporaryRepository(t)
  const probes = {nodes: {title: {before: 'a', after: 'b'}}, links: {note: {before: 'a', after: 'b'}}, docs: {title: {before: 'a', after: 'b'}},
    milestones: {title: {before: 'a', after: 'b'}}, decisions: {title: {before: 'a', after: 'b'}}}
  for (const [collection, fields] of Object.entries(probes)) for (const role of ['owner', 'admin', 'collaborator']) {
    const result = send(repo, role, edit(collection, fields))
    assert.equal(result.status, 'conflict', collection + ' ' + role)
    assert.equal(result.conflicts[0].reason, 'excluído')
  }
})

test('R-12: sem papel no projeto, registro excluído e projeto inexistente respondem 404 idêntico (nada vaza)', async t => {
  const {repo} = await temporaryRepository(t)
  const none = send(repo, 'none', edit('nodes', {title: {before: 'a', after: 'b'}}))
  const noProject = send(repo, 'none', {...edit('nodes', {title: {before: 'a', after: 'b'}}), project: 'inexistente'})
  const existing = send(repo, 'none', edit('nodes', {title: {before: 'a', after: 'b'}}, 'atlas-6'))
  assert.deepEqual([none.status, none.message], [404, 'Projeto inexistente.'])
  assert.deepEqual(noProject, none)
  assert.deepEqual(existing, none)
  assert.equal(count(repo), 0)
})

test('R-12: o conflito não grava nada que o papel não poderia escrever (observador, agente, campo proibido ou desconhecido)', async t => {
  const {repo} = await temporaryRepository(t)
  const before = repo.loadState()
  const cases = [
    ['observer', edit('nodes', {title: {before: 'a', after: 'b'}})],
    ['agent', edit('nodes', {title: {before: 'a', after: 'b'}})],
    ['collaborator', edit('supervision', {note: {before: 'a', after: 'b'}})],
    // colaborador não aprova: o campo status de aprovação é proibido mesmo com o registro excluído
    ['collaborator', edit('approvals', {status: {before: 'Aguardando aprovação', after: 'Aprovada'}})],
    ['collaborator', edit('nodes', {campoInexistente: {before: 'a', after: 'b'}})],
    ['collaborator', edit('nodes', {['x'.repeat(50)]: {before: 1, after: 'y'.repeat(2000)}})]
  ]
  for (const [role, op] of cases) {
    const result = send(repo, role, op)
    assert.equal(result.status, 403, role + ' ' + op.collection + ' ' + Object.keys(op.fields)[0] + ' => ' + JSON.stringify(result))
  }
  assert.equal(count(repo), 0, 'nenhum conflito foi registrado')
  assert.equal(repo.loadState().revision, before.revision)
})

test('R-12: a reaplicação do conflito de um registro excluído não recria nem grava além do papel', async t => {
  const {repo} = await temporaryRepository(t)
  const result = send(repo, 'collaborator', edit('nodes', {title: {before: 'a', after: 'b'}}))
  assert.equal(result.status, 'conflict')
  assert.ok(!repo.loadState().state.nodes.some(n => n.id === 'excluido-xyz'))
})
