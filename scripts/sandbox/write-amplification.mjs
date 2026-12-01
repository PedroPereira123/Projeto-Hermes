// REM-014: mede as gravações centrais de sincronizações repetidas contra a sandbox real, SOMENTE LEITURA.
// Banco novo numa pasta temporária (nunca o ~/.hermes): importa o Project da sandbox e repete a mesma consulta.
// Conta, por execução: linhas novas em "changes", registros de nós alterados, revisão e eventos.
// Rodado na árvore antes e depois da correção, com o mesmo script.
//
// Uso: node --env-file=<.env> scripts/sandbox/write-amplification.mjs --repeat 3 --out <arquivo.json> [--label antes|depois]
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {pathToFileURL} from 'node:url'

const arg = (name, fallback) => process.argv.includes('--' + name) ? process.argv[process.argv.indexOf('--' + name) + 1] : fallback
const repeat = Number(arg('repeat', '3')), out = arg('out'), label = arg('label', 'execucao'), root = path.resolve(arg('root', '.'))
const token = process.env.GITHUB_TOKEN
if (!token || !out || !(repeat >= 1)) { console.error('Uso: --repeat N --out <arquivo> com GITHUB_TOKEN.'); process.exit(2) }
const manifest = JSON.parse(readFileSync('docs/evidence/v04-remediation/sandbox-manifest.json', 'utf8'))
const {createApp, readConfig} = await import(pathToFileURL(path.join(root, 'server/app.mjs')).href)

let requests = 0
const guarded = async (url, init = {}) => {
  const method = (init.method || 'GET').toUpperCase(), {pathname} = new URL(url)
  const query = init.body ? JSON.parse(init.body).query || '' : ''
  if (pathname === '/graphql' ? method !== 'POST' || /\bmutation\b/i.test(query) : method !== 'GET') throw Error('Pedido de escrita bloqueado: ' + method + ' ' + pathname)
  requests++
  return fetch(url, init)
}

const directory = mkdtempSync(path.join(os.tmpdir(), 'hermes-rem014-'))
const config = {...readConfig({ATLAS_DATA_DIR: directory, ATLAS_GITHUB_MODE: 'readonly', GITHUB_TOKEN: token}), setupCode: 'codigo-rem014', scryptCost: 1024}
const server = createApp(config, {fetch: guarded})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = 'http://127.0.0.1:' + server.address().port
let cookie = ''
const call = async (route, body) => {
  const response = await fetch(base + route, {method: body ? 'POST' : 'GET', headers: {'x-atlas-request': '1', ...(cookie ? {cookie} : {}), ...(body ? {'content-type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined})
  const set = response.headers.get('set-cookie'); if (set) cookie = set.split(';')[0]
  const text = await response.text()
  if (text.includes(token)) throw Error('token presente em resposta')
  return {status: response.status, json: JSON.parse(text || 'null')}
}
// Leitura direta do banco, só para contar (consulta em modo somente leitura).
const count = () => {
  const db = new DatabaseSync(path.join(directory, 'hermes.db'), {readOnly: true})
  try {
    const one = sql => db.prepare(sql).get()
    return {changes: one('SELECT COUNT(*) AS n FROM changes').n, nodeChanges: one("SELECT COUNT(*) AS n FROM changes WHERE collection = 'nodes'").n,
      events: one("SELECT COUNT(*) AS n FROM changes WHERE collection = 'events'").n, revision: one('SELECT revision FROM workspace WHERE id = 1').revision}
  } finally { db.close() }
}

const report = {rotulo: label, executadoEm: new Date().toISOString(), repeticoes: repeat, execucoes: []}
try {
  await call('/api/hermes/setup', {code: config.setupCode, username: 'medicao', password: 'senha-ficticia-da-medicao-123', displayName: 'Medição'})
  let before = count()
  const first = await call('/api/hermes/sync', {externalProjectId: manifest.project.id})
  if (first.status !== 200) throw Error('importação: ' + first.status + ' ' + JSON.stringify(first.json?.error))
  let after = count()
  const nodes = (await call('/api/hermes/state')).json.state.nodes.filter(n => n.p === first.json.projectId).length
  report.importacao = {nos: nodes, linhas: after.changes - before.changes, complete: first.json.complete}
  for (let i = 1; i <= repeat; i++) {
    before = after
    const r = await call('/api/hermes/sync', {project: first.json.projectId})
    after = count()
    report.execucoes.push({n: i, status: r.status, complete: r.json?.complete, added: r.json?.added, updated: r.json?.updated,
      linhasEmChanges: after.changes - before.changes, nosRegravados: after.nodeChanges - before.nodeChanges, eventos: after.events - before.events, revisao: after.revision - before.revision})
  }
  report.pedidosAoGitHub = requests
} finally {
  await new Promise(resolve => server.close(resolve))
  // O banco pode continuar aberto pelo processo no Windows; a pasta temporária é apagada se possível.
  try { rmSync(directory, {recursive: true, force: true, maxRetries: 3}) } catch { console.error('pasta temporária mantida: ' + directory) }
}
writeFileSync(out, JSON.stringify(report, null, 1) + '\n')
console.log(JSON.stringify({rotulo: label, importacao: report.importacao, execucoes: report.execucoes}))
