// Homologação controlada e SOMENTE LEITURA da integração com a API real do GitHub (V04-REMEDIATION, GATE 3).
// Não rode sem autorização explícita do responsável pelo projeto: usa uma credencial real.
//
// Uso, com o token só no .env, nunca na linha de comando:
//   node --env-file=<.env> scripts/github-homologation.mjs --discover
//   node --env-file=<.env> scripts/github-homologation.mjs --project <ID do Project v2> [--owner <login> --owner-type user|organization]
//        [--repository dono/repo --sha <commit de 40 hex> --pr <número>] [--out <arquivo.json>]
//
// Garantias:
// - todo pedido REST é GET e nenhuma consulta GraphQL contém "mutation"; qualquer outro pedido aborta antes do envio;
// - a saída traz contagens, estados, códigos e mensagens de erro do GitHub e a FORMA das respostas (nomes de
//   campos), nunca o token, títulos, corpos ou nomes de pessoas;
// - nada é gravado no banco do Hermes; com --out, só este relatório é gravado.
import {writeFileSync} from 'node:fs'
import {GitHubClient} from '../server/github/client.mjs'
import {RealGitHubProvider, CONTINUATIONS, restrictRepositories} from '../server/github/provider.mjs'
import {fixtureFetch} from '../tests/fixtures/github.mjs'

const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, arg, i, list) => arg.startsWith('--') ? [...pairs, [arg.slice(2), list[i + 1]?.startsWith('--') ? true : list[i + 1] ?? true]] : pairs, []))
const token = process.env.GITHUB_TOKEN
if (!token) { console.error('GITHUB_TOKEN ausente. Use --env-file; não passe o token na linha de comando.'); process.exit(2) }
if (!args.project && !args.discover) { console.error('Informe --project <ID> ou --discover.'); process.exit(2) }

// Forma de uma resposta: caminhos de campos, com listas colapsadas em "[]". Sem valores.
function shape(value, prefix = '', out = new Set()) {
  if (Array.isArray(value)) { for (const item of value) shape(item, prefix + '[]', out); return out }
  if (value && typeof value === 'object') { for (const [key, child] of Object.entries(value)) { out.add(prefix + '.' + key); shape(child, prefix + '.' + key, out) } }
  return out
}
// Nome estável da consulta: a primeira lista paginada ou o primeiro campo de raiz.
const kind = query => {
  const more = Object.keys(CONTINUATIONS).find(name => CONTINUATIONS[name].query === query)
  if (more) return 'continuação:' + more
  return /\bitems\(/.test(query) ? 'Q_ITEMS' : /\bfields\(/.test(query) ? 'Q_FIELDS' : /projectsV2\(/.test(query) ? 'Q_PROJECTS' : /\bProjectV2\b/.test(query) ? 'Q_PROJECT' : 'outra'
}

function recorder(fetcher, enforce) {
  const log = []
  const wrapped = async (url, init = {}) => {
    const method = (init.method || 'GET').toUpperCase(), {pathname} = new URL(url)
    const body = init.body ? JSON.parse(init.body) : null
    if (enforce && (pathname === '/graphql' ? method !== 'POST' || /\bmutation\b/i.test(body?.query || '') : method !== 'GET')) throw Error('Pedido de escrita bloqueado: ' + method + ' ' + pathname)
    const response = await fetcher(url, init)
    const entry = {method, path: pathname === '/graphql' ? '/graphql' : pathname.replace(/\/\d+(?=\/|$)/g, '/:n').replace(/\/[0-9a-f]{40}(?=\/|$)/g, '/:sha'), status: response.status}
    if (pathname === '/graphql') {
      entry.kind = kind(body.query)
      const json = await response.clone().json().catch(() => null)
      entry.errors = (json?.errors || []).map(e => ({type: e.type || null, message: hide(String(e.message || '').slice(0, 300))}))
      entry.shape = [...shape(json?.data)]
    } else {
      const json = await response.clone().json().catch(() => null)
      entry.shape = [...shape(json)].filter(p => p.split('.').length <= 3)
    }
    log.push(entry)
    return response
  }
  return {log, fetch: wrapped}
}

// Mensagens do GitHub citam o login consultado; o relatório não o guarda.
const hide = text => found.login ? text.split(found.login).join('<login>') : text
const found = {}
const real = recorder(fetch, true)
const provider = new RealGitHubProvider(new GitHubClient({token, fetch: real.fetch}))
const report = []
async function step(name, run) {
  const started = Date.now()
  try { const value = await run(); report.push({step: name, ok: true, ms: Date.now() - started, ...value}) }
  catch (error) { report.push({step: name, ok: false, ms: Date.now() - started, code: error.code || 'erro', status: error.status || null, message: error.code ? undefined : hide(String(error.message).slice(0, 200))}) }
}

await step('capacidades', async () => {
  const c = await provider.getCapabilities(); found.login = c.login
  return {scopes: c.scopes, readProjects: c.readProjects, writeEnabled: c.writeEnabled, excessive: c.excessive}
})
if (args.discover) {
  const owners = [found.login, ...String(process.env.ATLAS_GITHUB_ALLOWED_OWNERS || '').split(',').map(s => s.trim()).filter(Boolean)]
  for (const owner of [...new Set(owners)].filter(Boolean)) for (const ownerType of ['user', 'organization'])
    await step('descobrir Projects (' + ownerType + ')', async () => ({owner: owner === found.login ? '<conta do token>' : '<dono autorizado>', projects: (await provider.listProjects({owner, ownerType})).projects.map(p => ({id: p.nodeId, number: p.number, closed: p.closed}))}))
} else {
  if (args.owner) await step('listar Projects', async () => ({projects: (await provider.listProjects({owner: args.owner, ownerType: args['owner-type'] || 'user'})).projects.length}))
  await step('Project', async () => ({found: !!(await provider.getProject(args.project))}))
  await step('campos', async () => { const r = await provider.getProjectFields(args.project); return {fields: r.fields.length, complete: r.complete} })
  await step('sincronização completa (Q_ITEMS + continuações)', async () => {
    const snapshot = await provider.syncProject(args.project)
    const items = snapshot.items || []
    found.issue = items.find(i => i.type === 'ISSUE')
    found.draft = items.find(i => i.type === 'DRAFT_ISSUE')
    found.item = items.find(i => i.type !== 'REDACTED')
    found.snapshot = snapshot
    const count = list => items.reduce((n, i) => n + (i[list]?.length || 0), 0)
    return {items: items.length, complete: snapshot.complete, errors: (snapshot.errors || []).map(e => e.code || e), types: [...new Set(items.map(i => i.type))],
      archived: items.filter(i => i.archived).length, truncated: items.filter(i => i.truncated?.length).length, redacted: items.filter(i => i.type === 'REDACTED').length,
      relationsIncomplete: items.filter(i => i.relationsComplete === false).length,
      totals: {labels: count('labels'), assignees: count('assignees'), pullRequests: count('pullRequests'), commits: count('commits'), blockedBy: count('blockedBy')},
      repositories: new Set(items.map(i => i.repository).filter(Boolean)).size}
  })
  await step('filtro de repositórios sobre os dados reais (COD-AUD-006)', async () => {
    const items = found.snapshot?.items || [], scoped = items.filter(i => i.repository).length
    const restricted = restrictRepositories(structuredClone(found.snapshot), ['repositorio/inexistente'])
    const hidden = restricted.items.filter(i => i.type === 'REDACTED')
    return {itemsWithRepository: scoped, redacted: hidden.length, leakedFields: hidden.flatMap(i => Object.keys(i)).filter(k => !['itemId', 'type', 'outOfScope'].includes(k))}
  })
  // Continuações: mesma consulta da paginação, com cursor nulo, sobre nós reais. Valida o esquema sem precisar de listas longas.
  for (const [name, spec] of Object.entries(CONTINUATIONS)) {
    await step('continuação ' + name, async () => {
      const target = spec.of === 'item' ? found.item?.itemId : spec.types.includes('Issue') ? found.issue?.nodeId : null
      if (!target) return {skipped: 'sem nó de teste do tipo ' + spec.types.join('/')}
      const {data, errors} = await provider.client.graphql(spec.query, {id: target, cursor: null})
      const list = data?.node?.[name]
      return {errors, returned: list?.nodes?.length ?? null, hasNextPage: list?.pageInfo?.hasNextPage ?? null, endCursorPresent: list ? 'endCursor' in list.pageInfo : null}
    })
    if (name === 'assignees' && found.draft) await step('continuação assignees (rascunho)', async () => {
      const {data, errors} = await provider.client.graphql(spec.query, {id: found.draft.nodeId, cursor: null})
      return {errors, returned: data?.node?.assignees?.nodes?.length ?? null}
    })
  }
  if (args.repository && args.sha) await step('check-runs', async () => { const r = await provider.getCheckRuns(args.repository, args.sha); return {runs: r.runs.length, complete: r.complete, conclusions: [...new Set(r.runs.map(x => x.conclusion))], apps: [...new Set(r.runs.map(x => x.app))]} })
  if (args.repository && args.pr) await step('cabeça do Pull Request', async () => ({sha: /^[0-9a-f]{40}$/.test(await provider.getPullRequestHead(args.repository, Number(args.pr)))}))
  await step('pedido de escrita é bloqueado antes do envio', async () => {
    const before = real.log.length
    try { await real.fetch('https://api.github.com/repos/o/r/issues', {method: 'POST', body: '{}'}); return {blocked: false} }
    catch (error) { return {blocked: /bloqueado/.test(error.message), sent: real.log.length !== before} }
  })

  // Mesmas operações contra as fixtures, para comparar a forma das respostas.
  const fixture = recorder(fixtureFetch(), false)
  const simulated = new RealGitHubProvider(new GitHubClient({token: 'token-ficticio', fetch: fixture.fetch, sleep: async () => {}}))
  await simulated.syncProject('PVT_1').catch(() => {})
  await simulated.getProjectFields('PVT_1').catch(() => {})
  const union = (log, k) => new Set(log.filter(e => e.kind === k).flatMap(e => e.shape))
  report.push({step: 'formas: real × fixtures', ok: true, comparison: ['Q_ITEMS', 'Q_FIELDS'].map(k => {
    const r = union(real.log, k), f = union(fixture.log, k)
    return {kind: k, onlyInReal: [...r].filter(p => !f.has(p)).sort(), onlyInFixture: [...f].filter(p => !r.has(p)).sort()}
  })})
}

const graphql = real.log.filter(r => r.path === '/graphql')
const result = {executadoEm: new Date().toISOString(), modo: args.discover ? 'descoberta' : 'homologação', passos: report,
  pedidos: {total: real.log.length, graphql: graphql.length, rest: real.log.length - graphql.length, metodos: [...new Set(real.log.map(r => r.method))], status: [...new Set(real.log.map(r => r.status))],
    porTipo: Object.entries(Object.groupBy(graphql, r => r.kind)).map(([k, list]) => ({kind: k, count: list.length, errors: list.flatMap(r => r.errors)})),
    rest: real.log.filter(r => r.path !== '/graphql').map(r => r.method + ' ' + hide(r.path) + ' → ' + r.status)}}
const text = JSON.stringify(result, null, 2)
if (typeof args.out === 'string') writeFileSync(args.out, text + '\n')
console.log(text)
process.exit(report.every(r => r.ok) ? 0 : 1)
