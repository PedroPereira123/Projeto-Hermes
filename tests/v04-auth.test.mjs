// Fase D: autenticação, sessões, autorização por projeto, isolamento, CSRF e autoridade externa.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {startHermes, SETUP, PASSWORD} from './helpers/v04-http.mjs'
import {readConfig} from '../server/app.mjs'
import {decideApproval, addEvidence, verifyEvidence} from '../dist/domain/ops.mjs'

const node = (s, id) => s.nodes.find(n => n.id === id)

test('persistência exige endereço local', () => {
  assert.throws(() => readConfig({ATLAS_DATA_DIR: 'x', ATLAS_HOST: '0.0.0.0'}), /local/)
  assert.equal(readConfig({}).dataDir, null)
  assert.equal(readConfig({ATLAS_DATA_DIR: 'x', ATLAS_PERSISTENCE: 'off'}).dataDir, null)
})

test('primeiro acesso exige o código, uma única vez, com senha longa', async t => {
  const {agent, owner} = await startHermes(t, {seeded: false})
  const other = agent()
  const status = await other('/api/hermes/status')
  assert.equal(status.json.setupRequired, false)
  assert.equal(status.json.authenticated, false)
  assert.equal((await other('/api/hermes/setup', {body: {code: SETUP, username: 'intrusa', password: PASSWORD}})).status, 409)
  assert.equal((await owner('/api/hermes/status')).json.user.username, 'dona')
})

test('sem o código correto ou com senha curta o proprietário não é criado', async t => {
  const {createAuth} = await import('../server/auth/auth.mjs')
  const {temporaryRepository} = await import('./helpers/v04.mjs')
  const {repo} = await temporaryRepository(t, {seeded: false})
  const auth = createAuth(repo, {setupCode: SETUP, scryptCost: 1024})
  await assert.rejects(auth.createOwner({code: 'errado', username: 'dona', password: PASSWORD}), e => e.status === 401)
  await assert.rejects(auth.createOwner({code: SETUP, username: 'dona', password: 'curta'}), e => e.status === 400)
  await assert.rejects(auth.createOwner({code: SETUP, username: '<script>', password: PASSWORD}), e => e.status === 400)
  assert.equal(auth.needsSetup(), true)
})

test('login usa cookie HttpOnly e nada expõe senha, hash ou token', async t => {
  const {agent, directory, server} = await startHermes(t)
  const session = agent()
  const login = await session('/api/hermes/login', {body: {username: 'dona', password: PASSWORD}})
  const header = login.headers['set-cookie'][0]
  assert.match(header, /^hermes_session=[\w-]{40,}; HttpOnly; SameSite=Strict; Path=\/api; Max-Age=\d+$/)
  const token = session.cookie().split('=')[1]
  for (const route of ['/api/hermes/status', '/api/hermes/sessions', '/api/hermes/users', '/api/hermes/state', '/api/hermes/export']) {
    const response = await session(route)
    assert.equal(response.status, 200, route)
    for (const secret of [PASSWORD, token, 'scrypt$', 'password_hash']) assert.ok(!response.text.includes(secret), route + ' ' + secret)
    assert.equal(response.headers['cache-control'], 'no-store')
  }
  server.hermes.repo.db.exec('PRAGMA wal_checkpoint(FULL)')
  const raw = await readFile(path.join(directory, 'hermes.db'))
  assert.ok(!raw.includes(token), 'o token não fica no banco em claro')
  assert.ok(!raw.includes(PASSWORD), 'a senha não fica no banco em claro')
})

test('sem sessão, as rotas privadas respondem 401 e a chave local antiga não vale', async t => {
  const {agent} = await startHermes(t)
  const anonymous = agent()
  for (const route of ['/api/hermes/state', '/api/hermes/export', '/api/hermes/sessions', '/api/hermes/conflicts']) assert.equal((await anonymous(route)).status, 401, route)
  assert.equal((await anonymous('/api/session', {body: {key: 'qualquer'}})).status, 410)
  assert.equal((await anonymous('/api/memory/sources?project=atlas')).status, 401)
  anonymous.setCookie('hermes_session=forjado')
  assert.equal((await anonymous('/api/hermes/state')).status, 401)
})

test('sessões expiram por inatividade e por prazo absoluto', async t => {
  let time = Date.parse('2026-11-30T12:00:00Z')
  const {owner, agent} = await startHermes(t, {options: {now: () => time}})
  time += 90 * 60e3
  assert.equal((await owner('/api/hermes/state')).status, 200)
  time += 121 * 60e3
  assert.equal((await owner('/api/hermes/state')).status, 401)
  const second = agent()
  await second('/api/hermes/login', {body: {username: 'dona', password: PASSWORD}})
  for (let i = 0; i < 7; i++) { time += 100 * 60e3; assert.equal((await second('/api/hermes/state')).status, 200, 'ativa ' + i) }
  time += 100 * 60e3
  assert.equal((await second('/api/hermes/state')).status, 401, 'o prazo absoluto de 12 h vale mesmo com uso')
})

test('logout, revogação individual e troca de senha encerram sessões', async t => {
  const {owner, agent} = await startHermes(t)
  const login = async () => { const s = agent(); await s('/api/hermes/login', {body: {username: 'dona', password: PASSWORD}}); return s }
  const a = await login(), b = await login()
  const kept = a.cookie()
  await a('/api/hermes/logout', {body: {}})
  a.setCookie(kept)
  assert.equal((await a('/api/hermes/state')).status, 401)
  const target = (await b('/api/hermes/sessions')).json.sessions.find(s => s.current).id
  assert.equal((await owner('/api/hermes/sessions/' + target, {method: 'DELETE'})).status, 200)
  assert.equal((await b('/api/hermes/state')).status, 401)
  const c = await login()
  assert.equal((await owner('/api/hermes/password', {body: {current: PASSWORD, next: 'outra-senha-ficticia-2'}})).status, 200)
  assert.equal((await c('/api/hermes/state')).status, 401)
  assert.equal((await owner('/api/hermes/state')).status, 200)
})

test('tentativas repetidas são limitadas, mesmo com a senha certa', async t => {
  const {agent} = await startHermes(t)
  const attacker = agent()
  for (let i = 0; i < 5; i++) assert.equal((await attacker('/api/hermes/login', {body: {username: 'dona', password: 'errada-errada-123'}})).status, 401)
  assert.equal((await attacker('/api/hermes/login', {body: {username: 'dona', password: PASSWORD}})).status, 429)
  let last
  for (let i = 0; i < 30; i++) last = await attacker('/api/hermes/login', {body: {username: 'nome' + i, password: 'errada-errada-123'}})
  assert.equal(last.status, 429)
})

test('CSRF: cabeçalho, origem e site são exigidos', async t => {
  const {owner} = await startHermes(t)
  const body = {opId: 'csrf', epoch: 'x', ops: []}
  for (const headers of [{'x-atlas-request': ''}, {origin: 'https://mal.test'}, {'sec-fetch-site': 'cross-site'}, {host: 'mal.test'}]) {
    assert.equal((await owner('/api/hermes/changes', {body, headers})).status, 403, JSON.stringify(headers))
    assert.equal((await owner('/api/hermes/logout', {body: {}, headers})).status, 403)
  }
  assert.equal((await owner('/api/hermes/state')).status, 200)
})

test('um usuário não enxerga nem altera projetos sem associação', async t => {
  const {member, change, owner} = await startHermes(t)
  const outsider = await member('bia', {orion: 'collaborator'})
  const loaded = (await outsider('/api/hermes/state')).json
  assert.deepEqual(loaded.state.projects.map(p => p.id), ['orion'])
  assert.ok(!JSON.stringify(loaded.state).includes('atlas-'))
  assert.deepEqual(loaded.roles, {orion: 'collaborator'})
  assert.equal((await change(outsider, s => { node(s, 'atlas-6').priority = 4 }, {target: 'atlas'})).status, 404)
  assert.equal((await outsider('/api/hermes/history?project=atlas&collection=nodes&key=atlas-6')).status, 404)
  assert.equal((await outsider('/api/hermes/members?project=atlas')).status, 404)
  assert.equal((await outsider('/api/hermes/members', {body: {project: 'atlas', userId: outsider.userId, role: 'admin'}})).status, 404)
  const exported = JSON.stringify((await outsider('/api/hermes/export')).json.state)
  assert.ok(exported.includes('orion-') && !exported.includes('atlas-'))
  assert.equal((await outsider('/api/hermes/users')).status, 403)
  assert.equal((await outsider('/api/hermes/replace', {body: {demo: true}})).status, 403)
  assert.equal((await outsider('/api/hermes/migration/preview', {body: {content: '{}'}})).status, 403)
  // Conflito em atlas não aparece para quem não tem acesso.
  const stale = (await owner('/api/hermes/state')).json
  await change(owner, s => { node(s, 'atlas-6').priority = 4 })
  const op = {type: 'update', collection: 'nodes', project: 'atlas', key: 'atlas-6', base: stale.versions['nodes\natlas\natlas-6'], fields: {priority: {before: 3, after: 2}}}
  const conflicted = await owner('/api/hermes/changes', {body: {opId: 'perde', epoch: stale.epoch, ops: [op]}})
  assert.equal(conflicted.status, 409)
  assert.equal((await owner('/api/hermes/conflicts')).json.conflicts.length, 1)
  assert.deepEqual((await outsider('/api/hermes/conflicts')).json.conflicts, [])
  const id = (await owner('/api/hermes/conflicts')).json.conflicts[0].id
  assert.equal((await outsider('/api/hermes/conflicts/' + id, {body: {choice: 'discard'}})).status, 404)
})

test('papéis: observador lê, colaborador opera, só administrador aprova e verifica', async t => {
  const {member, change} = await startHermes(t)
  const observer = await member('olga', {atlas: 'observer'}), worker = await member('caio', {atlas: 'collaborator'}), admin = await member('ada', {atlas: 'admin'})
  assert.equal((await change(observer, s => { node(s, 'atlas-6').priority = 4 })).status, 403)
  assert.equal((await change(worker, s => { node(s, 'atlas-6').priority = 4 })).status, 200)
  assert.equal((await change(worker, s => decideApproval(s, 'atlas-ap', 'Aprovar', 'sem poder'))).status, 403)
  assert.equal((await change(worker, s => verifyEvidence(s, s.evidence[0].id))).status, 403)
  assert.equal((await change(worker, s => { const n = s.nodes.find(n => n.id === 'atlas-6'); n.execution = 'executed'; n.progress = 100; n.review = 'approved' })).status, 403)
  assert.equal((await change(worker, s => { s.evidence.push({id: 'evd-forjada', p: 'atlas', node: 'atlas-6', type: 'Documento', title: 'já verificada', verification: 'verified'}) })).status, 403)
  assert.equal((await change(worker, s => addEvidence(s, {p: 'atlas', node: 'atlas-6', type: 'Documento', title: 'declaração'}))).status, 200)
  assert.equal((await change(admin, s => decideApproval(s, 'atlas-ap', 'Aprovar', 'conferido'))).status, 200)
  assert.equal((await change(admin, s => verifyEvidence(s, s.evidence[0].id))).status, 200)
})

test('identidade de agente só declara e não exporta', async t => {
  const {owner, change, server} = await startHermes(t)
  const created = await owner('/api/hermes/users', {body: {username: 'agente-um', displayName: 'Agente', kind: 'agent'}})
  assert.equal(created.status, 200)
  assert.equal((await owner('/api/hermes/members', {body: {project: 'atlas', userId: created.json.user.id, role: 'admin'}})).status, 400)
  assert.equal((await owner('/api/hermes/members', {body: {project: 'atlas', userId: created.json.user.id, role: 'agent'}})).status, 200)
  const {authorizeChange, canExport} = await import('../server/auth/permissions.mjs')
  const check = authorizeChange({userId: created.json.user.id, kind: 'agent', isOwner: false}, () => 'agent', 'ui')
  const evidence = {id: 'evd-ag', p: 'atlas', node: 'atlas-6', type: 'Documento', title: 'x', verification: 'declared'}
  assert.doesNotThrow(() => check({type: 'create', collection: 'evidence', project: 'atlas'}, null, evidence))
  assert.throws(() => check({type: 'create', collection: 'evidence', project: 'atlas'}, null, {...evidence, verification: 'verified'}))
  assert.throws(() => check({type: 'update', collection: 'nodes', project: 'atlas'}, {id: 'atlas-6', weight: 1}, {id: 'atlas-6', weight: 2}))
  assert.throws(() => check({type: 'create', collection: 'events', project: 'atlas'}, null, {id: 'e', p: 'atlas', nature: 'human_decision'}))
  assert.equal(canExport('agent'), false)
  const login = await owner('/api/hermes/login', {body: {username: 'agente-um', password: PASSWORD}})
  assert.equal(login.status, 401)
  assert.ok(server && change)
})

test('desativar um usuário encerra o acesso na hora', async t => {
  const {owner, member} = await startHermes(t)
  const user = await member('rui', {atlas: 'collaborator'})
  assert.equal((await user('/api/hermes/state')).status, 200)
  assert.equal((await owner('/api/hermes/users/' + user.userId + '/disable', {body: {}})).status, 200)
  assert.equal((await user('/api/hermes/state')).status, 401)
  assert.equal((await user('/api/hermes/login', {body: {username: 'rui', password: PASSWORD}})).status, 401)
})

test('a autoridade do GitHub é preservada mesmo para o proprietário', async t => {
  const {owner, change} = await startHermes(t, {env: {ATLAS_GITHUB_MODE: 'demo'}})
  const synced = await owner('/api/hermes/sync', {body: {externalProjectId: 'PVT_demo'}})
  const {demoSnapshot} = await import('../dist/data/github-demo.mjs')
  const result = synced.status === 200 ? synced : await owner('/api/hermes/sync', {body: {externalProjectId: demoSnapshot().project.nodeId}})
  assert.equal(result.status, 200, result.text)
  const p = result.json.projectId
  const imported = s => s.nodes.find(n => n.p === p && n.external?.connectionId && n.execution !== 'executed')
  for (const [name, mutate] of [
    ['título', s => { imported(s).title = 'editado localmente' }],
    ['execução', s => { const n = imported(s); n.execution = 'executed'; n.progress = 100 }],
    ['bloqueio novo', s => { imported(s).blocked = {reason: 'manual'} }],
    ['identidade externa', s => { imported(s).external = {nodeId: 'X'} }],
    ['dependência do GitHub', s => { s.dependencies = s.dependencies.filter(d => !(d.source === 'github' && d.p === p)) }],
    ['conexão', s => { s.connections[0].mode = 'readonly' }],
    ['evidência importada forjada', s => { s.evidence.push({id: 'evd-falsa', p, node: imported(s).id, type: 'Commit', title: 'falsa', origin: 'GitHub', verification: 'imported'}) }]
  ]) assert.equal((await change(owner, mutate)).status, 403, name)
  assert.equal((await change(owner, s => { imported(s).weight = 3 })).status, 200, 'campo do Atlas continua editável')
  // A origem enviada pelo cliente é ignorada.
  const loaded = (await owner('/api/hermes/state')).json
  const target = imported(loaded.state)
  const forged = await owner('/api/hermes/changes', {body: {opId: 'forja', epoch: loaded.epoch, origin: 'github-sync', ops: [{type: 'update', collection: 'nodes', project: p, key: target.id, base: loaded.versions['nodes\n' + p + '\n' + target.id], fields: {title: {before: target.title, after: 'forjado'}}}]}})
  assert.equal(forged.status, 403)
})

test('identificadores inseguros são recusados e o corpo tem limite', async t => {
  const {owner, change} = await startHermes(t)
  assert.equal((await change(owner, s => { s.links.push({id: '"><img src=x onerror=alert(1)>', p: 'atlas', node: 'atlas-6'}) })).status, 422)
  assert.equal((await owner('/api/hermes/login', {body: 'x'.repeat(20000)})).status, 413)
  assert.equal((await owner('/api/hermes/changes', {body: '{quebrado'})).status, 400)
})
