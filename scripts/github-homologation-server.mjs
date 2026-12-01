// Homologação somente leitura do fluxo do SERVIDOR com a API real do GitHub (V04-REMEDIATION, GATE 3).
// Sobe o Hermes em pasta temporária (nunca o ~/.hermes), importa e ressincroniza um Project real e confere a
// autoridade do GitHub, a persistência da sincronização e a ausência do token no banco e nas respostas.
// Uso: node --env-file=<.env> scripts/github-homologation-server.mjs --project <ID do Project v2> [--out <arquivo.json>]
import {readFileSync, readdirSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import {startHermes} from '../tests/helpers/v04-http.mjs'

const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, arg, i, list) => arg.startsWith('--') ? [...pairs, [arg.slice(2), list[i + 1]]] : pairs, []))
const token = process.env.GITHUB_TOKEN
if (!token || !args.project) { console.error('Exige GITHUB_TOKEN no --env-file e --project.'); process.exit(2) }

const sent = []
const guarded = async (url, init = {}) => {
  const method = (init.method || 'GET').toUpperCase(), {pathname} = new URL(url)
  if (pathname === '/graphql' ? method !== 'POST' || /\bmutation\b/i.test(JSON.parse(init.body || '{}').query || '') : method !== 'GET') throw Error('Pedido de escrita bloqueado: ' + method + ' ' + pathname)
  const response = await fetch(url, init)
  sent.push(method + ' ' + (pathname === '/graphql' ? '/graphql' : pathname.replace(/\/[^/]+\/[^/]+(?=\/)/, '/:repo')) + ' → ' + response.status)
  return response
}
const cleanup = []
const t = {after: fn => cleanup.push(fn)}
const report = []
const check = (step, ok, detail = {}) => report.push({step, ok: !!ok, ...detail})
let texts = ''
const record = response => { texts += response.text; return response }

try {
  const hermes = await startHermes(t, {env: {ATLAS_GITHUB_MODE: 'readonly', GITHUB_TOKEN: token}, options: {fetch: guarded}})
  const owner = (...a) => hermes.owner(...a).then(record)
  const first = await owner('/api/hermes/sync', {body: {externalProjectId: args.project}})
  check('importação pelo servidor', first.status === 200, {status: first.status, complete: first.json?.complete, created: first.json?.created?.length ?? first.json?.created, code: first.json?.error?.code})
  const project = first.json?.projectId
  const state = async () => (await owner('/api/hermes/state')).json.state
  const before = await state()
  const external = before.nodes.filter(n => n.p === project && n.external?.connectionId)
  check('itens importados com identidade externa', external.length > 0, {nodes: external.length, unique: new Set(external.map(n => n.external.nodeId)).size, dependencies: Object.fromEntries(Object.entries(Object.groupBy(before.dependencies.filter(d => d.p === project), d => (d.source || 'sem origem') + '/' + (d.type || d.kind || '?'))).map(([k, v]) => [k, v.length])), parents: external.filter(n => n.parent).length})
  const again = await owner('/api/hermes/sync', {body: {project}})
  const after = await state()
  const same = JSON.stringify(after.nodes.filter(n => n.p === project).map(n => [n.id, n.title, n.execution, n.external?.nodeId])) === JSON.stringify(before.nodes.filter(n => n.p === project).map(n => [n.id, n.title, n.execution, n.external?.nodeId]))
  check('ressincronização idempotente', again.status === 200 && same, {status: again.status, created: again.json?.created?.length ?? again.json?.created, updated: again.json?.updated?.length ?? again.json?.updated})
  const [status] = (await owner('/api/hermes/sync')).json.sync.filter(s => s.project === project)
  check('estado da sincronização persistido', status?.status === 'success' && !!status.lastSuccess, {status: status?.status, lastSuccess: !!status?.lastSuccess})
  const target = external[0]
  const worker = await hermes.member('colaboracao', {[project]: 'collaborator'})
  const denied = await hermes.change(worker, s => { s.nodes.find(n => n.id === target.id).title = 'alterado fora do GitHub' })
  const deniedOwner = await hermes.change(hermes.owner, s => { s.nodes.find(n => n.id === target.id).title = 'alterado fora do GitHub' })
  check('autoridade do GitHub preservada', denied.status === 403 && deniedOwner.status === 403, {collaborator: denied.status, owner: deniedOwner.status})
  const ci = await owner('/api/hermes/ci', {body: {project, node: target.id, commit: '0'.repeat(40)}})
  check('CI só para commit vinculado ao item', ci.status === 404, {status: ci.status})
  const linked = after.nodes.filter(n => n.p === project && (n.commits?.length || n.pullRequests?.length)).length
  check('itens com commit ou PR vinculado (para importar CI)', true, {linked, note: linked ? undefined : 'sem vínculo nos dados de teste: importar CI real exige vincular um PR (mutação externa)'})
  const files = readdirSync(hermes.directory, {recursive: true}).map(f => path.join(hermes.directory, f)).filter(f => /\.(db|db-wal|sqlite|json|log)$/.test(f))
  const inFiles = files.some(f => { try { return readFileSync(f).includes(token) } catch { return false } })
  check('token ausente do banco, dos arquivos e das respostas', !inFiles && !texts.includes(token), {filesChecked: files.length})
  check('somente leitura', sent.every(line => /^(GET \/|POST \/graphql)/.test(line)), {requests: sent.length, distinct: [...new Set(sent)]})
} catch (error) {
  check('execução', false, {message: String(error.message).split(token).join('<token>').slice(0, 200)})
} finally {
  for (const fn of cleanup.reverse()) await fn()
}
const text = JSON.stringify({executadoEm: new Date().toISOString(), passos: report}, null, 2)
if (args.out) writeFileSync(args.out, text + '\n')
console.log(text)
process.exit(report.every(r => r.ok) ? 0 : 1)
