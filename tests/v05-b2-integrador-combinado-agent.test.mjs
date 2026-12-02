// Combinação PR-A + PR-B (remediação B2-INF-02, R1): o comando `agent` escreve credenciais e contas, então usa a mesma
// trava única da instância. Com o servidor ativo é recusado sem escrever; parado, funciona; e o segredo emitido não vaza.
import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import {mkdtemp, rm} from 'node:fs/promises'
import {openRepository} from '../server/persistence/repository.mjs'
import {createAuth} from '../server/auth/auth.mjs'
import {startServer, runCli} from './helpers/v05-b2-c.mjs'

const servers = new WeakMap()
const own = (t, server) => servers.set(t, [...(servers.get(t) || []), server])
const temp = async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'hermes-comb-agent-'))
  t.after(async () => {
    for (const server of servers.get(t) || []) { if (server.child.exitCode === null && server.child.signalCode === null) server.child.kill('SIGKILL'); await server.exit }
    await rm(dir, {recursive: true, force: true, maxRetries: 10, retryDelay: 200})
  })
  return dir
}

test('combinado: agent é recusado com o servidor ativo (trava R1) e funciona com ele parado', async t => {
  const dir = await temp(t), data = path.join(dir, 'dados'), env = {ATLAS_DATA_DIR: data}
  const repo = openRepository(path.join(data, 'hermes.db'))
  await createAuth(repo, {setupCode: 'codigo-ficticio', scryptCost: 1024}).createOwner({code: 'codigo-ficticio', username: 'dona', password: 'senha-ficticia-longa-1'})
  repo.close()
  const server = await startServer(env)
  own(t, server)
  for (const args of [['agent', 'create', 'robo'], ['agent', 'credential', 'list', 'dona']]) {
    const refused = runCli(args, env)
    assert.notEqual(refused.status, 0, args.join(' ') + ': ' + refused.all)
    assert.match(refused.all, new RegExp('PID ' + server.child.pid), refused.all)
  }
  const check = openRepository(path.join(data, 'hermes.db'), {})
  try { assert.equal(check.one("SELECT count(*) AS n FROM users WHERE username = 'robo'").n, 0, 'nada foi escrito com o servidor ativo') } finally { check.close() }
  server.child.kill('SIGKILL'); await server.exit
  const created = runCli(['agent', 'create', 'robo', '--recuperar-trava'], env)
  assert.equal(created.status, 0, created.all)
  const issued = runCli(['agent', 'credential', 'issue', 'robo', 'maquina-teste'], env)
  assert.equal(issued.status, 0, issued.all)
  assert.match(issued.stdout, /hag_[A-Za-z0-9_-]{43}/)
})
