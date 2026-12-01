// Homologação controlada e SOMENTE LEITURA da integração com a API real do GitHub (V04-REMEDIATION, GATE 3).
// Não rode sem autorização explícita do responsável pelo projeto: usa uma credencial real.
//
// Uso (PowerShell ou bash), com o token só no .env, nunca na linha de comando:
//   node --env-file=.env scripts/github-homologation.mjs --project <ID do Project v2> [--owner <login> --owner-type user|organization]
//        [--repository dono/repo --sha <commit de 40 hex> --pr <número>]
//
// Garantias deste script:
// - todo pedido REST é GET e nenhuma consulta GraphQL contém "mutation"; qualquer outro pedido aborta antes do envio;
// - a saída traz só contagens, estados, códigos de erro e o formato das respostas; nunca o token, títulos ou corpos;
// - nada é gravado em disco nem no banco do Hermes.
import {GitHubClient} from '../server/github/client.mjs'
import {RealGitHubProvider} from '../server/github/provider.mjs'

const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, arg, i, list) => arg.startsWith('--') ? [...pairs, [arg.slice(2), list[i + 1]]] : pairs, []))
const token = process.env.GITHUB_TOKEN
if (!token) { console.error('GITHUB_TOKEN ausente. Use --env-file=.env; não passe o token na linha de comando.'); process.exit(2) }
if (!args.project) { console.error('Informe --project <ID do Project v2>.'); process.exit(2) }

const requests = []
const guarded = async (url, init = {}) => {
  const method = (init.method || 'GET').toUpperCase(), {pathname} = new URL(url)
  const body = init.body ? JSON.parse(init.body) : null
  if (pathname === '/graphql' ? method !== 'POST' || /\bmutation\b/i.test(body?.query || '') : method !== 'GET') throw Error('Pedido de escrita bloqueado: ' + method + ' ' + pathname)
  const response = await fetch(url, init)
  requests.push({method, path: pathname === '/graphql' ? '/graphql' : pathname.replace(/\/\d+(?=\/|$)/g, '/:n'), status: response.status})
  return response
}
const provider = new RealGitHubProvider(new GitHubClient({token, fetch: guarded}))
const report = []
async function step(name, run) {
  const started = Date.now()
  try { report.push({step: name, ok: true, ms: Date.now() - started, ...(await run())}) }
  catch (error) { report.push({step: name, ok: false, ms: Date.now() - started, code: error.code || 'erro', status: error.status || null}) }
}

await step('capacidades', async () => { const c = await provider.getCapabilities(); return {readProjects: c.readProjects, writeEnabled: c.writeEnabled, excessive: c.excessive} })
if (args.owner) await step('listar Projects', async () => ({projects: (await provider.listProjects({owner: args.owner, ownerType: args['owner-type'] || 'user'})).length}))
await step('Project', async () => ({found: !!(await provider.getProject(args.project))}))
await step('campos', async () => ({fields: (await provider.getProjectFields(args.project)).length}))
await step('sincronização completa (Q_ITEMS + continuações)', async () => {
  const snapshot = await provider.syncProject(args.project)
  const items = snapshot.items || []
  return {items: items.length, complete: snapshot.complete, errors: (snapshot.errors || []).map(e => e.code || e),
    truncated: items.filter(i => i.truncated?.length).length, redacted: items.filter(i => i.type === 'REDACTED').length,
    types: [...new Set(items.map(i => i.type))], withPullRequests: items.filter(i => i.pullRequests?.length).length, withCommits: items.filter(i => i.commits?.length).length}
})
if (args.repository && args.sha) await step('check-runs', async () => { const r = await provider.getCheckRuns(args.repository, args.sha); return {runs: r.runs.length, complete: r.complete, conclusions: [...new Set(r.runs.map(x => x.conclusion))]} })
if (args.repository && args.pr) await step('cabeça do Pull Request', async () => ({sha: /^[0-9a-f]{40}$/.test(await provider.getPullRequestHead(args.repository, Number(args.pr)))}))

const graphql = requests.filter(r => r.path === '/graphql')
console.log(JSON.stringify({executadoEm: new Date().toISOString(), passos: report,
  pedidos: {total: requests.length, graphql: graphql.length, rest: requests.length - graphql.length, status: [...new Set(requests.map(r => r.status))], metodos: [...new Set(requests.map(r => r.method))]}}, null, 2))
process.exit(report.every(r => r.ok) ? 0 : 1)
