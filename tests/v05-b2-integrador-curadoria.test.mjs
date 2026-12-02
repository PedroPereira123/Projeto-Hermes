// Remediação B2-S03 (C5, R2): Learning Log criado sem `curation` recebe `candidate` do servidor; valor do cliente
// fora do domínio continua negado pela transição; quem não pode criar continua negado.
import test from 'node:test'
import assert from 'node:assert/strict'
import {authorizeChange} from '../server/auth/permissions.mjs'

const ME = 'u-eu'
const CONTEXT = {lookup: (c, p, k) => c === 'agentRuns' && k === 'r' ? {id: 'r', p, ownerAccount: ME} : null, supervises: () => false}
const create = (role, record) => authorizeChange({userId: ME, kind: role === 'agent' ? 'agent' : 'human', isOwner: role === 'owner', name: 'Eu'}, () => role, CONTEXT)({type: 'create', collection: 'learningLog', project: 'p', key: record.id}, null, record)

test('S03: criação sem curadoria recebe candidate, para quem pode criar', () => {
  for (const role of ['owner', 'admin', 'collaborator', 'agent']) assert.equal(create(role, {id: 'l', p: 'p', run: 'r', problem: 'x'}).curation, 'candidate', role)
  assert.equal(create('agent', {id: 'l', p: 'p', run: 'r', problem: 'x', curation: 'candidate'}).curation, 'candidate')
  assert.throws(() => create('observer', {id: 'l', p: 'p', run: 'r', problem: 'x'}), {status: 403})
})
