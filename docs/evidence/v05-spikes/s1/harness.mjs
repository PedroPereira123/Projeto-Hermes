// S1 — Roteiro automático (sem modelo): exercita protocolo MCP, fila, revogação, idempotência, versão e fronteiras HTTP.
// Uso: node harness.mjs <pasta de trabalho isolada>
import {spawn, spawnSync} from 'node:child_process'
import {mkdirSync, rmSync, writeFileSync, readFileSync, existsSync} from 'node:fs'
import {join, dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {randomBytes, createHash} from 'node:crypto'
import {request} from 'node:http'

const here = dirname(fileURLToPath(import.meta.url))
const work = process.argv[2]; rmSync(work, {recursive: true, force: true}); mkdirSync(work, {recursive: true})
const coreDir = join(work, 'core'), adapterDir = join(work, 'adapter'); mkdirSync(coreDir); mkdirSync(adapterDir)
const sha = s => createHash('sha256').update(s).digest('hex')
const tokA = 'hag_' + randomBytes(32).toString('base64url'), tokB = 'hag_' + randomBytes(32).toString('base64url')
const future = new Date(Date.now() + 30 * 864e5).toISOString()
let creds = [{id: 'cred-maquina-A', agent: 'agente-demo', hash: sha(tokA), expires: future}, {id: 'cred-maquina-B', agent: 'agente-demo', hash: sha(tokB), expires: future}]
const saveCreds = () => writeFileSync(join(coreDir, 'credentials.json'), JSON.stringify(creds))
saveCreds()
// Token A protegido por DPAPI (o adaptador não recebe o segredo por variável nem por argumento).
const entropy = randomBytes(16).toString('base64'); writeFileSync(join(adapterDir, 'entropy'), entropy)
const blob = join(adapterDir, 'token.dpapi')
spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `Add-Type -AssemblyName System.Security; [IO.File]::WriteAllBytes($env:B,[Security.Cryptography.ProtectedData]::Protect([Text.Encoding]::UTF8.GetBytes($env:T),[Convert]::FromBase64String($env:E),'CurrentUser'))`], {env: {...process.env, B: blob, T: tokA, E: entropy}})

const results = []
const check = (name, ok, detail) => { results.push({name, ok: !!ok, detail}); process.stderr.write((ok ? 'OK   ' : 'FALHA') + ' ' + name + (detail ? ' · ' + JSON.stringify(detail) : '') + '\n') }
const wait = ms => new Promise(r => setTimeout(r, ms))

let coreProc
async function startCore(version = 1) { rmSync(join(coreDir, 'port'), {force: true}); coreProc = spawn(process.execPath, [join(here, 'fake-core.mjs'), coreDir, String(version)], {stdio: ['ignore', 'ignore', 'pipe']}); for (let i = 0; i < 100 && !existsSync(join(coreDir, 'port')); i++) await wait(50) }
async function stopCore() { coreProc.kill(); await new Promise(r => coreProc.once('exit', r)) } // a porta antiga fica no arquivo: conexão recusada

function startAdapter(env = {}) {
  const p = spawn(process.execPath, [join(here, 'adapter.mjs')], {stdio: ['pipe', 'pipe', 'pipe'], env: {...process.env, HERMES_CORE_PORT_FILE: join(coreDir, 'port'), HERMES_ADAPTER_DIR: adapterDir, HERMES_TOKEN_DPAPI: blob, HERMES_TOKEN_ENTROPY: join(adapterDir, 'entropy'), HERMES_AGENT_TOKEN: '', ...env}})
  let buf = '', next = 1; const pending = new Map()
  p.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); const m = JSON.parse(line); pending.get(m.id)?.(m); pending.delete(m.id) } })
  const rpc = (method, params) => new Promise(r => { const id = next++; pending.set(id, r); p.stdin.write(JSON.stringify({jsonrpc: '2.0', id, method, params}) + '\n') })
  const tool = async (name, args = {}) => { const m = await rpc('tools/call', {name, arguments: args}); return {isError: !!m.result?.isError, data: JSON.parse(m.result.content[0].text)} }
  return {p, rpc, tool, close: () => { p.stdin.end(); p.kill() }}
}
const raw = (path, headers = {}, method = 'GET') => new Promise(r => { const port = readFileSync(join(coreDir, 'port'), 'utf8'); const req = request({host: '127.0.0.1', port, path, method, headers: {Host: '127.0.0.1:' + port, ...headers}}, res => { let b = ''; res.on('data', d => b += d); res.on('end', () => r({status: res.statusCode, body: JSON.parse(b || '{}')})) }); req.end(headers['Content-Type'] ? headers.__body : undefined) })

// 1. Protocolo e leitura
await startCore(1)
let t = performance.now()
let a = startAdapter()
const init = await a.rpc('initialize', {protocolVersion: '2025-06-18', capabilities: {}, clientInfo: {name: 'harness', version: '0'}})
check('initialize responde sem ler a credencial (rápido)', init.result?.protocolVersion === '2025-06-18', {ms: Math.round(performance.now() - t)})
const list = await a.rpc('tools/list', {})
check('tools/list com 4 ferramentas agrupadas', list.result.tools.length === 4, list.result.tools.map(x => x.name))
t = performance.now()
let st = await a.tool('hermes_status')
check('status conectado; credencial lida via DPAPI na 1ª chamada', st.data.connection === 'connected' && st.data.core.credential === 'cred-maquina-A', {ms: Math.round(performance.now() - t)})
check('listar projetos', (await a.tool('hermes_listar_projetos')).data.projects?.length === 1)
const ctx = await a.tool('hermes_contexto', {project: 'demo-alfa'})
check('contexto traz manifesto e marca conteúdo como não confiável', ctx.data.manifest && ctx.data.content.startsWith('[DADO NÃO CONFIÁVEL'))
const beta = await a.tool('hermes_contexto', {project: 'demo-beta'}), ghost = await a.tool('hermes_contexto', {project: 'nao-existe'})
check('projeto sem associação e inexistente respondem igual', beta.isError && JSON.stringify(beta.data) === JSON.stringify(ghost.data), beta.data)
const unk = await a.rpc('resources/list', {})
check('método não suportado devolve -32601', unk.error?.code === -32601)

// 2. Hermes indisponível: fila durável sobrevive a reinício do cliente
await stopCore()
const q1 = await a.tool('hermes_registrar_dificuldade', {project: 'demo-alfa', text: 'teste offline 1'})
check('com Hermes fora, comando vai para a fila (não é declarado aceito)', q1.data.queued === true && q1.data.accepted === false)
a.close(); a = startAdapter(); await a.rpc('initialize', {protocolVersion: '2025-03-26'})
const q2 = await a.tool('hermes_registrar_dificuldade', {project: 'demo-alfa', text: 'teste offline 2'})
st = await a.tool('hermes_status')
check('fila persiste após reinício do adaptador', st.data.queue === 2 && st.data.connection === 'core_unavailable', {queue: st.data.queue})
await startCore(1)
st = await a.tool('hermes_status')
const decl = JSON.parse(readFileSync(join(coreDir, 'declarations.json'), 'utf8'))
check('reconexão reenvia a fila; autor vem da credencial', st.data.replay?.sent === 2 && decl.every(d => d.author === 'agente-demo' && d.credential === 'cred-maquina-A' && d.receivedAt), st.data.replay)
check('data declarada e data recebida distintas e preservadas', decl.every(d => d.declaredAt && d.receivedAt && d.declaredAt !== d.receivedAt))

// 3. Idempotência por opId
const body = JSON.stringify({type: 'declare_difficulty', opId: 'op-fixo-1', project: 'demo-alfa', text: 'dup'})
const r1 = await raw('/api/agents/v1/commands', {Authorization: 'Bearer ' + tokA, 'Content-Type': 'application/json', __body: body}, 'POST')
const r2 = await raw('/api/agents/v1/commands', {Authorization: 'Bearer ' + tokA, 'Content-Type': 'application/json', __body: body}, 'POST')
check('mesmo opId duas vezes = um registro (duplicata idempotente)', r1.body.accepted && r2.body.duplicate === true && r1.body.record.id === r2.body.record.id)
const forged = await raw('/api/agents/v1/commands', {Authorization: 'Bearer ' + tokA, 'Content-Type': 'application/json', __body: JSON.stringify({type: 'declare_difficulty', opId: 'op-forjado', project: 'demo-alfa', text: 'x', author: 'humano-dono', by: 'proprietario'})}, 'POST')
check('autoria enviada pelo cliente é ignorada', forged.body.record?.author === 'agente-demo')

// 4. Fronteiras HTTP
check('Origin de navegador recusado', (await raw('/api/agents/v1/capabilities', {Authorization: 'Bearer ' + tokA, Origin: 'http://evil.example'})).status === 403)
check('cookie recusado na API de agentes', (await raw('/api/agents/v1/capabilities', {Authorization: 'Bearer ' + tokA, Cookie: 'atlas_session=x'})).status === 400)
check('Host diferente recusado (DNS rebinding)', (await raw('/api/agents/v1/capabilities', {Authorization: 'Bearer ' + tokA, Host: 'evil.example:80'})).status === 403)
check('token inválido recusado', (await raw('/api/agents/v1/capabilities', {Authorization: 'Bearer hag_' + 'x'.repeat(40)})).status === 401)

// 5. Revogação antes do reenvio; outra credencial do mesmo agente segue válida (D-4)
await stopCore()
await a.tool('hermes_registrar_dificuldade', {project: 'demo-alfa', text: 'enfileirado antes da revogação'})
creds[0].revoked = true; saveCreds()
await startCore(1)
st = await a.tool('hermes_status')
check('após revogação, status mostra revoked e não reenvia', st.data.connection === 'revoked' && st.data.queue === 1)
const afterRevoke = await a.tool('hermes_registrar_dificuldade', {project: 'demo-alfa', text: 'novo após revogação'})
const rejected = existsSync(join(adapterDir, 'rejected.jsonl')) ? readFileSync(join(adapterDir, 'rejected.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l)) : []
check('item enfileirado vira rejeição (revoked), nunca aceite', afterRevoke.isError && rejected.length === 1 && rejected[0].reason === 'revoked', {rejected: rejected.map(x => x.reason)})
check('credencial da máquina B do mesmo agente continua válida', (await raw('/api/agents/v1/capabilities', {Authorization: 'Bearer ' + tokB})).body.credential === 'cred-maquina-B')

// 6. Fila não é reenviada com autoridade diferente
creds[0].revoked = false; saveCreds(); await stopCore()
await a.tool('hermes_registrar_dificuldade', {project: 'demo-alfa', text: 'enfileirado com A'})
a.close(); a = startAdapter({HERMES_TOKEN_DPAPI: '', HERMES_AGENT_TOKEN: tokB}); await a.rpc('initialize', {protocolVersion: '2025-06-18'})
await startCore(1)
st = await a.tool('hermes_status')
check('item enfileirado com credencial A não é enviado com credencial B', st.data.replay?.held === 1 && st.data.replay?.sent === 0, st.data.replay)

// 7. Expiração e incompatibilidade de versão
creds[1].expires = new Date(Date.now() - 1000).toISOString(); saveCreds()
st = await a.tool('hermes_status')
check('credencial expirada recusada', st.data.connection === 'expired')
creds[1].expires = future; saveCreds(); await stopCore(); await startCore(2)
st = await a.tool('hermes_status')
check('API incompatível detectada com erro tipado', st.data.connection === 'incompatible_version')

a.close(); await stopCore()
const failed = results.filter(r => !r.ok)
console.log(JSON.stringify({total: results.length, passed: results.length - failed.length, failed: failed.map(f => f.name)}, null, 1))
process.exit(failed.length ? 1 : 0)
