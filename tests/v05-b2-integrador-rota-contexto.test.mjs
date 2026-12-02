// B2 · revisão interna A-02: a rota de alterações monta o verificador com o contexto relacional do contrato C6
// ({lookup, supervises}). Exercita o MESMO verificador que a rota usa (createHermes().authorizer), não um montado à mão:
// sem o contexto, o supervisor e o Learning Log da própria sessão seriam negados ao agente.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp, rm} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {createHermes} from '../server/hermes/api.mjs'
import {MockGitHubProvider} from '../server/github/provider.mjs'
import {seed} from '../dist/model.mjs'

test('A-02: o verificador da rota de alterações carrega lookup e supervises (supervisão e Learning Log do agente)', async t => {
  const dataDir = await mkdtemp(path.join(os.tmpdir(), 'hermes-b2-rota-'))
  const hermes = createHermes({dataDir, setupCode: 'codigo-ficticio', scryptCost: 1024}, {provider: new MockGitHubProvider()})
  t.after(async () => { hermes.close(); await rm(dataDir, {recursive: true, force: true}) })
  const {repo, auth, agents} = hermes
  repo.replaceState(seed(), {userId: null, origin: 'seed', backupFirst: false})
  await auth.createOwner({code: 'codigo-ficticio', username: 'dona', password: 'senha-ficticia-longa-1'})
  const chefe = await auth.createUser({username: 'chefe', kind: 'agent'}), robo = await auth.createUser({username: 'robo', kind: 'agent'})
  for (const user of [chefe, robo]) auth.setRole('atlas', user.id, 'agent')
  agents.setAgentAssociation({project: 'atlas', agentId: robo.id, supervisorId: chefe.id})
  let n = 0
  const apply = (user, op) => repo.applyChanges({opId: 'rota-' + (++n), epoch: repo.epoch(), ops: [op], userId: user.id, authorize: hermes.authorizer(user)})
  const create = (collection, record) => ({type: 'create', collection, project: 'atlas', key: record.id, record})
  assert.equal(apply(robo, create('agentRuns', {id: 'r-robo', p: 'atlas', node: 'atlas-5', state: 'started', objective: 'x'})).status, 'applied')
  assert.equal(apply(robo, create('learningLog', {id: 'l-robo', p: 'atlas', run: 'r-robo', problem: 'p', curation: 'candidate'})).status, 'applied', 'aprendizado da própria sessão')
  assert.equal(apply(chefe, create('supervision', {id: 's-chefe', p: 'atlas', targetAgent: robo.id, targetRun: 'r-robo', kind: 'guidance', reason: 'r'})).status, 'applied', 'supervisor sobre o supervisionado')
  // Negativas continuam: o supervisionado não supervisiona o chefe; o chefe não registra aprendizado da sessão alheia.
  assert.throws(() => apply(robo, create('supervision', {id: 's-robo', p: 'atlas', targetAgent: chefe.id, kind: 'guidance', reason: 'r'})), {status: 403})
  assert.throws(() => apply(chefe, create('learningLog', {id: 'l-chefe', p: 'atlas', run: 'r-robo', problem: 'p', curation: 'candidate'})), {status: 403})
})
