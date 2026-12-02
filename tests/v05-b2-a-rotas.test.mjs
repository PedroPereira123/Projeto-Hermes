// B2 · T2/T3 (frente A): canais do proprietário por cookie para credenciais e associação de agentes (contratos C3 e C4).
// Sem interface e sem agents/v1: só rotas /api/hermes/* com sessão humana. Dados sintéticos.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readdir, readFile} from 'node:fs/promises'
import path from 'node:path'
import {startHermes} from './helpers/v04-http.mjs'
import {createAgentCredentials} from '../server/auth/agent-credentials.mjs'

async function scenario(t) {
  const hermes = await startHermes(t)
  const {owner, member} = hermes
  const createAgent = async username => {
    const created = await owner('/api/hermes/users', {body: {username, kind: 'agent', displayName: username}})
    assert.equal(created.status, 200, created.text)
    return created.json.user
  }
  const robo = await createAgent('robo')
  assert.equal((await owner('/api/hermes/members', {body: {project: 'atlas', userId: robo.id, role: 'agent'}})).status, 200)
  const people = {admin: await member('adm', {atlas: 'admin'}), collaborator: await member('colab', {atlas: 'collaborator'}), observer: await member('obs', {atlas: 'observer'})}
  return {...hermes, robo, people, createAgent}
}

test('AC-01: rotas de credencial só para o proprietário; o segredo só aparece na emissão', async t => {
  const {owner, robo, people, server} = await scenario(t)
  const base = '/api/hermes/users/' + robo.id + '/credentials'
  const issued = await owner(base, {body: {label: 'notebook', days: 5}})
  assert.equal(issued.status, 200, issued.text)
  assert.match(issued.json.token, /^hag_[A-Za-z0-9_-]{43}$/)
  assert.equal(issued.headers['cache-control'], 'no-store')
  const id = issued.json.credential.id
  assert.equal(issued.json.credential.label, 'notebook')

  for (const [name, session] of Object.entries(people)) {
    for (const [route, body] of [[base, undefined], [base, {label: 'x'}], ['/api/hermes/credentials/' + id + '/renew', {}], ['/api/hermes/credentials/' + id + '/revoke', {}]]) {
      const answer = await session(route, body === undefined ? {} : {body})
      assert.equal(answer.status, 403, name + ' ' + route)
      assert.ok(!answer.text.includes('hag_'))
    }
  }
  const listed = await owner(base)
  assert.equal(listed.status, 200)
  assert.deepEqual(listed.json.credentials.map(c => [c.id, c.state]), [[id, 'active']])
  assert.ok(!listed.text.includes(issued.json.token.slice(4)))
  const renewed = await owner('/api/hermes/credentials/' + id + '/renew', {body: {days: 2}})
  assert.equal(renewed.status, 200, renewed.text)
  assert.ok(!renewed.text.includes('hag_'))
  assert.equal((await owner('/api/hermes/credentials/' + id + '/renew', {body: {days: 200}})).status, 400)
  const revoked = await owner('/api/hermes/credentials/' + id + '/revoke', {body: {}})
  assert.equal(revoked.status, 200)
  assert.equal(revoked.json.credential.state, 'revoked')
  assert.equal((await owner('/api/hermes/credentials/' + id + '/renew', {body: {}})).status, 409)
  assert.equal((await owner('/api/hermes/credentials/crd-inexistente/revoke', {body: {}})).status, 404)
  // Pessoa humana não recebe credencial.
  assert.equal((await owner('/api/hermes/users/' + people.admin.userId + '/credentials', {body: {label: 'x'}})).status, 400)
  // A credencial emitida pela rota vale para o serviço de verificação até ser revogada.
  assert.throws(() => createAgentCredentials(server.hermes.repo).verify(issued.json.token), error => error.code === 'revoked')
  // O segredo não aparece no estado, na exportação nem nos arquivos da pasta de dados.
  const exported = await owner('/api/hermes/export')
  assert.ok(!exported.text.includes(issued.json.token.slice(4)))
})

test('AC-02: emissão pela rota não grava o segredo em nenhum arquivo da pasta de dados', async t => {
  const {owner, robo, directory} = await scenario(t)
  const issued = await owner('/api/hermes/users/' + robo.id + '/credentials', {body: {label: 'servidor'}})
  const secret = issued.json.token.slice(4)
  assert.equal((await owner('/api/hermes/backup', {body: {}})).status, 200)
  const files = []
  const walk = async folder => { for (const entry of await readdir(folder, {withFileTypes: true})) entry.isDirectory() ? await walk(path.join(folder, entry.name)) : files.push(path.join(folder, entry.name)) }
  await walk(directory)
  assert.ok(files.some(f => f.endsWith('-wal')))
  for (const file of files) {
    const bytes = await readFile(file)
    assert.equal(bytes.indexOf(secret), -1, path.basename(file))
    assert.equal(bytes.indexOf(Buffer.from(secret, 'base64url')), -1, path.basename(file))
  }
})

test('AC-06: conta de agente criada pela rota não tem senha nem entra por cookie', async t => {
  const {agent, owner, server} = await scenario(t)
  const created = await owner('/api/hermes/users', {body: {username: 'robo-com-senha', kind: 'agent', password: 'senha-ficticia-longa-1'}})
  assert.equal(created.status, 200)
  assert.equal(server.hermes.repo.one('SELECT password_hash FROM users WHERE id = ?', created.json.user.id).password_hash, null)
  const session = agent()
  assert.equal((await session('/api/hermes/login', {body: {username: 'robo-com-senha', password: 'senha-ficticia-longa-1'}})).status, 401)
  const issued = await owner('/api/hermes/users/' + created.json.user.id + '/credentials', {body: {label: 'x'}})
  // O segredo da credencial não abre sessão nem como cookie.
  session.setCookie('hermes_session=' + issued.json.token)
  assert.equal((await session('/api/hermes/state')).status, 401)
})

test('AC-08: /members aceita perfil e supervisor de agente, com as mesmas recusas do serviço, e limpa o supervisor removido', async t => {
  const {owner, robo, people, createAgent, server} = await scenario(t)
  const chefe = await createAgent('chefe')
  const outro = await createAgent('outro')
  for (const user of [chefe, outro]) assert.equal((await owner('/api/hermes/members', {body: {project: 'atlas', userId: user.id, role: 'agent'}})).status, 200)
  assert.equal((await owner('/api/hermes/members', {body: {project: 'orion', userId: outro.id, role: 'agent'}})).status, 200)
  const set = (body, session = owner) => session('/api/hermes/members', {body: {project: 'atlas', role: 'agent', ...body}})
  assert.equal((await set({userId: robo.id, profile: 'Revisor', supervisorId: chefe.id})).status, 200)
  const members = (await owner('/api/hermes/members?project=atlas')).json.members
  assert.deepEqual(members.find(m => m.id === robo.id) && {profile: members.find(m => m.id === robo.id).profile, supervisorId: members.find(m => m.id === robo.id).supervisorId}, {profile: 'Revisor', supervisorId: chefe.id})
  // O administrador do projeto gere membros (requireManage); colaborador e observador não.
  assert.equal((await set({userId: outro.id, profile: 'Testes'}, people.admin)).status, 200)
  assert.equal((await set({userId: outro.id, profile: 'Outro'}, people.collaborator)).status, 403)
  assert.equal((await set({userId: outro.id, profile: 'Outro'}, people.observer)).status, 403)
  // Ciclo e perfil longo recusados sem alterar o papel nem a associação.
  const cycle = await set({userId: chefe.id, supervisorId: robo.id})
  assert.equal(cycle.status, 400)
  assert.equal(cycle.json.error.code, 'supervision_cycle')
  assert.equal((await set({userId: robo.id, profile: 'x'.repeat(81)})).status, 400)
  // Perfil e supervisor não valem para pessoa humana.
  assert.equal((await owner('/api/hermes/members', {body: {project: 'atlas', userId: people.collaborator.userId, role: 'collaborator', profile: 'x'}})).status, 400)
  // Supervisor de outro projeto é recusado; a associação de antes continua.
  const orionOnly = await createAgent('so-orion')
  await owner('/api/hermes/members', {body: {project: 'orion', userId: orionOnly.id, role: 'agent'}})
  assert.equal((await set({userId: robo.id, supervisorId: orionOnly.id})).status, 400)
  const row = () => ({...server.hermes.repo.one('SELECT role, profile, supervisor_id FROM memberships WHERE project_id = ? AND user_id = ?', 'atlas', robo.id)})
  assert.deepEqual(row(), {role: 'agent', profile: 'Revisor', supervisor_id: chefe.id})
  // Remover o supervisor do projeto limpa quem apontava para ele.
  assert.equal((await owner('/api/hermes/members', {body: {project: 'atlas', userId: chefe.id, role: null}})).status, 200)
  assert.deepEqual(row(), {role: 'agent', profile: 'Revisor', supervisor_id: null})
})
