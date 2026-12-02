// B2 · T2 (frente A): credenciais de agente (contrato C3). Critérios AC-01 a AC-06 do plano do B2.
// Só dados sintéticos; sem rede. O segredo nunca é gravado: o teste varre os arquivos do banco para provar.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp, rm, readdir, readFile} from 'node:fs/promises'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {createHash} from 'node:crypto'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {openRepository, SERVER_AUTHORITY} from '../server/persistence/repository.mjs'
import {createAuth} from '../server/auth/auth.mjs'
import {createAgentCredentials} from '../server/auth/agent-credentials.mjs'
import {seed} from '../dist/model.mjs'

const DAY = 86400e3, CODE = 'codigo-ficticio', PASSWORD = 'senha-ficticia-longa-1'
const START = Date.parse('2026-12-02T12:00:00.000Z')
const run = promisify(execFile)
const CLI = fileURLToPath(new URL('../server/cli.mjs', import.meta.url))

async function setup(t, {seeded = true} = {}) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'hermes-b2-a-'))
  const clock = {time: START}
  const now = () => clock.time
  const repo = openRepository(path.join(directory, 'hermes.db'), {now})
  t.after(async () => { repo.close(); await rm(directory, {recursive: true, force: true}) })
  if (seeded) repo.replaceState(seed(), {userId: null, origin: 'seed', backupFirst: false})
  const auth = createAuth(repo, {now, setupCode: CODE, scryptCost: 1024})
  const owner = await auth.createOwner({code: CODE, username: 'dona', password: PASSWORD})
  const human = async (username, role) => {
    const user = await auth.createUser({username, password: PASSWORD, kind: 'human'})
    auth.setRole('atlas', user.id, role)
    return user
  }
  const agent = async (username, project = 'atlas') => {
    const user = await auth.createUser({username, kind: 'agent'})
    if (project) auth.setRole(project, user.id, 'agent')
    return user
  }
  const credentials = createAgentCredentials(repo, {now})
  return {directory, repo, auth, owner, human, agent, credentials, clock}
}

const rejects = (work, code) => assert.throws(work, error => { assert.equal(error.code, code, error.message); assert.ok(error instanceof Error); assert.ok(Number.isInteger(error.status)); return true })

test('AC-01: só o proprietário emite, renova e revoga; administrador, colaborador, observador e agente são negados', async t => {
  const {owner, human, agent, credentials} = await setup(t)
  const robo = await agent('robo')
  const {credential} = credentials.issue({ownerId: owner.id, agentId: robo.id, label: 'notebook'})
  const others = [await human('admin1', 'admin'), await human('colab1', 'collaborator'), await human('obs1', 'observer'), await agent('outro-robo')]
  for (const actor of [...others, robo]) {
    rejects(() => credentials.issue({ownerId: actor.id, agentId: robo.id, label: 'x'}), 'forbidden')
    rejects(() => credentials.renew({ownerId: actor.id, id: credential.id}), 'forbidden')
    rejects(() => credentials.revoke({ownerId: actor.id, id: credential.id}), 'forbidden')
    rejects(() => credentials.list({ownerId: actor.id, agentId: robo.id}), 'forbidden')
  }
  rejects(() => credentials.issue({ownerId: 'usr-inexistente', agentId: robo.id, label: 'x'}), 'forbidden')
  // A credencial continua intacta depois das tentativas.
  assert.equal(credentials.list({ownerId: owner.id, agentId: robo.id})[0].state, 'active')
})

test('AC-01: só conta de agente ativa recebe credencial; rótulo obrigatório', async t => {
  const {owner, human, agent, auth, credentials} = await setup(t)
  const pessoa = await human('pessoa', 'collaborator')
  rejects(() => credentials.issue({ownerId: owner.id, agentId: pessoa.id, label: 'x'}), 'invalid_agent')
  rejects(() => credentials.issue({ownerId: owner.id, agentId: owner.id, label: 'x'}), 'invalid_agent')
  rejects(() => credentials.issue({ownerId: owner.id, agentId: 'usr-nao-existe', label: 'x'}), 'not_found')
  const robo = await agent('robo')
  for (const label of [undefined, '', '   ', 7, 'x'.repeat(81)]) rejects(() => credentials.issue({ownerId: owner.id, agentId: robo.id, label}), 'invalid_label')
  auth.disable(robo.id)
  rejects(() => credentials.issue({ownerId: owner.id, agentId: robo.id, label: 'x'}), 'invalid_agent')
})

test('AC-02: o segredo aparece uma única vez e nunca é gravado (banco, WAL, security_log, changes, backup, exportação)', async t => {
  const {directory, repo, owner, agent, credentials, clock} = await setup(t)
  const robo = await agent('robo')
  const issued = credentials.issue({ownerId: owner.id, agentId: robo.id, label: 'estação de trabalho'})
  const token = issued.token
  assert.match(token, /^hag_[A-Za-z0-9_-]{43}$/)
  assert.equal(Buffer.from(token.slice(4), 'base64url').length, 32)
  const secret = token.slice(4)
  // Só o hash SHA-256 fica no banco; nenhuma outra forma devolve o segredo.
  const row = repo.one('SELECT * FROM agent_credentials WHERE id = ?', issued.credential.id)
  assert.equal(row.token_hash, createHash('sha256').update(token).digest('hex'))
  assert.ok(!JSON.stringify(issued.credential).includes(secret))
  assert.ok(!JSON.stringify(credentials.list({ownerId: owner.id, agentId: robo.id})).includes(secret))
  assert.ok(!('hash' in issued.credential) && !('tokenHash' in issued.credential) && !('token' in issued.credential))
  // Uso, renovação e revogação passam pelo log de segurança sem o segredo.
  assert.equal(credentials.verify(token).agent.id, robo.id)
  clock.time += 120e3
  credentials.verify(token)
  credentials.renew({ownerId: owner.id, id: issued.credential.id, days: 10})
  // Um ato do agente gera linha em "changes".
  const {state, epoch} = repo.loadState(['atlas'])
  const record = {...state.events.find(e => e.p === 'atlas'), id: 'evt-b2-a-segredo'}
  repo.applyChanges({opId: 'op-segredo', epoch, ops: [{type: 'create', collection: 'events', project: 'atlas', key: record.id, record}], userId: robo.id, authority: SERVER_AUTHORITY})
  const backup = repo.backup('teste-segredo')
  const exported = JSON.stringify(repo.loadState())
  credentials.revoke({ownerId: owner.id, id: issued.credential.id})

  const log = repo.all('SELECT * FROM security_log')
  const credentialEvents = log.filter(entry => entry.event.startsWith('credential_'))
  assert.deepEqual(credentialEvents.map(e => e.event), ['credential_issued', 'credential_renewed', 'credential_revoked'])
  for (const entry of credentialEvents) assert.equal(entry.detail, issued.credential.id)
  for (const text of [JSON.stringify(log), JSON.stringify(repo.all('SELECT * FROM changes')), exported]) {
    assert.ok(!text.includes(secret), 'segredo em texto gravado')
    assert.ok(!text.includes(row.token_hash), 'hash fora da tabela de credenciais')
  }
  // Varredura de todos os arquivos da pasta de dados ainda com o WAL aberto (principal, -wal, -shm, cópias).
  const files = []
  const walk = async folder => { for (const entry of await readdir(folder, {withFileTypes: true})) entry.isDirectory() ? await walk(path.join(folder, entry.name)) : files.push(path.join(folder, entry.name)) }
  await walk(directory)
  assert.ok(files.some(f => f.endsWith('hermes.db-wal')), 'WAL presente na varredura')
  assert.ok(files.includes(backup))
  const needles = [token, secret, Buffer.from(secret, 'base64url').toString('hex'), Buffer.from(secret, 'base64url').toString('base64')]
  for (const file of files) {
    const bytes = await readFile(file)
    for (const needle of needles) assert.equal(bytes.indexOf(needle), -1, 'segredo em ' + path.basename(file))
    assert.equal(bytes.indexOf(Buffer.from(secret, 'base64url')), -1, 'bytes do segredo em ' + path.basename(file))
  }
})

test('AC-03: expiração padrão de 30 dias, limites de 1 a 90 dias; expirada, revogada e desconhecida têm erros tipados', async t => {
  const {owner, agent, auth, credentials, clock} = await setup(t)
  const robo = await agent('robo')
  const padrao = credentials.issue({ownerId: owner.id, agentId: robo.id, label: 'a'})
  assert.equal(padrao.credential.expiresAt, new Date(START + 30 * DAY).toISOString())
  assert.equal(padrao.credential.createdAt, new Date(START).toISOString())
  assert.equal(padrao.credential.state, 'active')
  assert.equal(credentials.issue({ownerId: owner.id, agentId: robo.id, label: 'b', days: 1}).credential.expiresAt, new Date(START + DAY).toISOString())
  assert.equal(credentials.issue({ownerId: owner.id, agentId: robo.id, label: 'c', days: 90}).credential.expiresAt, new Date(START + 90 * DAY).toISOString())
  for (const days of [0, 91, -1, 1.5, '30', null, NaN]) rejects(() => credentials.issue({ownerId: owner.id, agentId: robo.id, label: 'd', days}), 'invalid_days')

  for (const token of ['', null, undefined, 42, 'hag_', 'hag_' + 'A'.repeat(43), 'Bearer x', padrao.token + 'x', padrao.token.slice(0, -1)]) {
    assert.throws(() => credentials.verify(token), error => error.code === 'unauthenticated' && error.status === 401)
  }
  // Expira exatamente no limite.
  clock.time = START + 30 * DAY - 1
  assert.equal(credentials.verify(padrao.token).credential.id, padrao.credential.id)
  clock.time = START + 30 * DAY
  assert.throws(() => credentials.verify(padrao.token), error => error.code === 'expired' && error.status === 401)
  assert.equal(credentials.list({ownerId: owner.id, agentId: robo.id}).find(c => c.id === padrao.credential.id).state, 'expired')
  // Renovar: nova expiração a partir de agora; volta a valer.
  const renewed = credentials.renew({ownerId: owner.id, id: padrao.credential.id, days: 7})
  assert.equal(renewed.expiresAt, new Date(clock.time + 7 * DAY).toISOString())
  assert.equal(credentials.renew({ownerId: owner.id, id: padrao.credential.id}).expiresAt, new Date(clock.time + 30 * DAY).toISOString())
  for (const days of [0, 91]) rejects(() => credentials.renew({ownerId: owner.id, id: padrao.credential.id, days}), 'invalid_days')
  assert.equal(credentials.verify(padrao.token).agent.id, robo.id)
  // Revogada: erro tipado e sem renovação.
  credentials.revoke({ownerId: owner.id, id: padrao.credential.id})
  assert.throws(() => credentials.verify(padrao.token), error => error.code === 'revoked' && error.status === 401)
  rejects(() => credentials.renew({ownerId: owner.id, id: padrao.credential.id}), 'revoked')
  rejects(() => credentials.revoke({ownerId: owner.id, id: 'crd-inexistente'}), 'not_found')
  rejects(() => credentials.renew({ownerId: owner.id, id: 'crd-inexistente'}), 'not_found')
  // Conta desativada: toda credencial dela vale como revogada.
  const outra = credentials.issue({ownerId: owner.id, agentId: robo.id, label: 'e'})
  auth.disable(robo.id)
  assert.throws(() => credentials.verify(outra.token), error => error.code === 'revoked' && error.status === 401)
})

test('AC-04: revogar uma credencial não afeta outra do mesmo agente', async t => {
  const {owner, agent, credentials} = await setup(t)
  const robo = await agent('robo')
  const a = credentials.issue({ownerId: owner.id, agentId: robo.id, label: 'máquina A'})
  const b = credentials.issue({ownerId: owner.id, agentId: robo.id, label: 'máquina B'})
  assert.notEqual(a.token, b.token)
  const revoked = credentials.revoke({ownerId: owner.id, id: a.credential.id})
  assert.equal(revoked.state, 'revoked')
  assert.throws(() => credentials.verify(a.token), error => error.code === 'revoked')
  const ok = credentials.verify(b.token)
  assert.equal(ok.agent.id, robo.id)
  assert.equal(ok.credential.id, b.credential.id)
  assert.deepEqual(credentials.list({ownerId: owner.id, agentId: robo.id}).map(c => [c.label, c.state]), [['máquina A', 'revoked'], ['máquina B', 'active']])
})

test('AC-05: várias credenciais por agente com rótulo; último uso registrado no máximo uma vez por minuto', async t => {
  const {repo, owner, agent, credentials, clock} = await setup(t)
  const robo = await agent('robo'), outro = await agent('robo-2')
  const tokens = ['notebook', 'servidor', 'desktop'].map(label => credentials.issue({ownerId: owner.id, agentId: robo.id, label: '  ' + label + ' '}))
  credentials.issue({ownerId: owner.id, agentId: outro.id, label: 'alheia'})
  const listed = credentials.list({ownerId: owner.id, agentId: robo.id})
  assert.deepEqual(listed.map(c => c.label), ['notebook', 'servidor', 'desktop'])
  assert.deepEqual(Object.keys(listed[0]).sort(), ['createdAt', 'expiresAt', 'id', 'label', 'lastUsedAt', 'revokedAt', 'state'])
  assert.ok(listed.every(c => c.lastUsedAt === null && c.revokedAt === null && /^crd-[0-9a-f-]{36}$/.test(c.id)))
  const used = () => repo.one('SELECT last_used_at FROM agent_credentials WHERE id = ?', tokens[0].credential.id).last_used_at
  credentials.verify(tokens[0].token)
  assert.equal(used(), new Date(START).toISOString())
  clock.time += 59e3
  credentials.verify(tokens[0].token)
  assert.equal(used(), new Date(START).toISOString(), 'menos de um minuto: não regrava')
  clock.time += 1e3
  credentials.verify(tokens[0].token)
  assert.equal(used(), new Date(START + 60e3).toISOString())
  assert.equal(credentials.list({ownerId: owner.id, agentId: robo.id})[0].lastUsedAt, new Date(START + 60e3).toISOString())
  assert.equal(credentials.list({ownerId: owner.id, agentId: robo.id})[1].lastUsedAt, null)
  rejects(() => credentials.list({ownerId: owner.id, agentId: 'usr-nao-existe'}), 'not_found')
})

test('AC-06: a conta de agente continua sem senha e sem sessão por cookie', async t => {
  const {repo, owner, auth, credentials} = await setup(t)
  const robo = await auth.createUser({username: 'robo', password: PASSWORD, kind: 'agent'})
  auth.setRole('atlas', robo.id, 'agent')
  assert.equal(repo.one('SELECT password_hash FROM users WHERE id = ?', robo.id).password_hash, null)
  const {token} = credentials.issue({ownerId: owner.id, agentId: robo.id, label: 'x'})
  credentials.verify(token)
  assert.equal(repo.one('SELECT count(*) AS n FROM sessions WHERE user_id = ?', robo.id).n, 0)
  await assert.rejects(auth.login({username: 'robo', password: PASSWORD}), error => error.code === 'invalid_credentials')
  await assert.rejects(auth.login({username: 'robo', password: token}), error => error.code === 'invalid_credentials')
  // O segredo da credencial não serve de cookie de sessão.
  assert.equal(auth.authenticate(token), null)
  assert.equal(auth.authenticate(token.slice(4)), null)
})

// CLI do proprietário em subprocesso, com pasta de dados temporária.
test('AC-01/AC-02: comando "agent" do CLI age como proprietário local e mostra o segredo só na emissão', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'hermes-b2-a-cli-'))
  t.after(() => rm(directory, {recursive: true, force: true}))
  const env = {...process.env, ATLAS_DATA_DIR: directory}
  delete env.HERMES_NEW_PASSWORD
  const cli = (...args) => run(process.execPath, [CLI, ...args], {env}).then(r => ({code: 0, ...r}), e => ({code: e.code, stdout: e.stdout, stderr: e.stderr}))

  // Sem proprietário configurado, nada é emitido.
  const early = await cli('agent', 'create', 'robo')
  assert.notEqual(early.code, 0)
  assert.match(early.stderr, /proprietário/i)

  const repo = openRepository(path.join(directory, 'hermes.db'))
  await createAuth(repo, {setupCode: CODE, scryptCost: 1024}).createOwner({code: CODE, username: 'dona', password: PASSWORD})
  repo.close()

  const created = await cli('agent', 'create', 'robo', 'Robô de Teste')
  assert.equal(created.code, 0, created.stderr)
  assert.match(created.stdout, /robo/)
  const issued = await cli('agent', 'credential', 'issue', 'robo', 'notebook', '--dias', '7')
  assert.equal(issued.code, 0, issued.stderr)
  const token = /hag_[A-Za-z0-9_-]{43}/.exec(issued.stdout)?.[0]
  assert.ok(token, issued.stdout)
  const id = /crd-[0-9a-f-]{36}/.exec(issued.stdout)?.[0]
  assert.ok(id)
  const listed = await cli('agent', 'credential', 'list', 'robo')
  assert.equal(listed.code, 0, listed.stderr)
  assert.ok(listed.stdout.includes(id) && listed.stdout.includes('notebook') && !listed.stdout.includes('hag_'))
  const renewed = await cli('agent', 'credential', 'renew', id, '--dias', '3')
  assert.equal(renewed.code, 0, renewed.stderr)
  assert.ok(!renewed.stdout.includes('hag_'))
  const bad = await cli('agent', 'credential', 'issue', 'robo', 'x', '--dias', '91')
  assert.notEqual(bad.code, 0)
  // O segredo nunca é aceito como argumento.
  const leaked = await cli('agent', 'credential', 'revoke', token)
  assert.notEqual(leaked.code, 0)
  assert.ok(!(leaked.stdout + leaked.stderr).includes(token))
  const revoked = await cli('agent', 'credential', 'revoke', id)
  assert.equal(revoked.code, 0, revoked.stderr)
  const after = await cli('agent', 'credential', 'list', 'robo')
  assert.match(after.stdout, /revogada/)
  const human = await cli('agent', 'credential', 'issue', 'dona', 'x')
  assert.notEqual(human.code, 0)

  const check = openRepository(path.join(directory, 'hermes.db'))
  try {
    const verifier = createAgentCredentials(check)
    assert.throws(() => verifier.verify(token), error => error.code === 'revoked')
    assert.equal(check.one('SELECT created_by FROM agent_credentials WHERE id = ?', id).created_by, check.one('SELECT id FROM users WHERE is_owner = 1').id)
    assert.equal(check.one("SELECT kind FROM users WHERE username = 'robo'").kind, 'agent')
  } finally { check.close() }
})
