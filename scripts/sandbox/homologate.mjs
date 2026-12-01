// Homologação SOMENTE LEITURA do Hermes contra a sandbox real (V04-REMEDIATION, bloco 8).
// O Hermes usa a própria credencial (GITHUB_TOKEN do --env-file), separada da credencial de preparação (gh).
// Todo pedido de saída passa por uma guarda que recusa escrita antes do envio.
// Os dados ficam numa pasta temporária persistente entre as etapas, nunca no ~/.hermes.
//
// Uso: node --env-file=<.env> scripts/sandbox/homologate.mjs <etapa> --data <pasta> --out <arquivo.json>
//   etapas: import (primeira importação e registros internos) | resync (depois da fase "changes") | idempotency | filter
import {mkdirSync, readFileSync, writeFileSync, readdirSync} from 'node:fs'
import path from 'node:path'
import {createApp, readConfig} from '../../server/app.mjs'

const [stage] = process.argv.slice(2)
const arg = name => process.argv[process.argv.indexOf('--' + name) + 1]
const data = arg('data'), out = arg('out')
const token = process.env.GITHUB_TOKEN
if (!token || !data || !out || !['import', 'resync', 'idempotency', 'filter'].includes(stage)) { console.error('Uso: etapa import|resync|idempotency|filter, --data, --out e GITHUB_TOKEN.'); process.exit(2) }
const manifest = JSON.parse(readFileSync('docs/evidence/v04-remediation/sandbox-manifest.json', 'utf8'))
const SETUP = 'codigo-de-homologacao-sandbox', PASSWORD = 'senha-ficticia-da-sandbox-123'

const requests = []
const guarded = async (url, init = {}) => {
  const method = (init.method || 'GET').toUpperCase(), {pathname} = new URL(url)
  const query = init.body ? JSON.parse(init.body).query || '' : ''
  if (pathname === '/graphql' ? method !== 'POST' || /\bmutation\b/i.test(query) : method !== 'GET') throw Error('Pedido de escrita bloqueado: ' + method + ' ' + pathname)
  const response = await fetch(url, init)
  requests.push({method, kind: pathname === '/graphql' ? (/\bitems\(/.test(query) ? 'Q_ITEMS' : /\(first: 100, after: \$cursor/.test(query) ? 'continuação' : 'graphql') : 'REST ' + pathname.split('/').slice(4).filter(p => !/^\d+$|^[0-9a-f]{40}$/.test(p)).join('/'), status: response.status})
  return response
}

const directory = path.resolve(data, stage === 'filter' ? 'filtro' : 'principal')
mkdirSync(directory, {recursive: true})
const env = {ATLAS_DATA_DIR: directory, ATLAS_GITHUB_MODE: 'readonly', GITHUB_TOKEN: token, ...(stage === 'filter' ? {ATLAS_GITHUB_ALLOWED_REPOS: 'placeholder'} : {})}
const config = {...readConfig(env), setupCode: SETUP, scryptCost: 1024}
// O filtro autoriza só o repositório A; o nome completo vem da conta do token, sem gravar o login.
if (stage === 'filter') config.allowedRepos = [(await (await guarded('https://api.github.com/user', {headers: {Authorization: 'Bearer ' + token, 'User-Agent': 'atlas-homologacao'}})).json()).login.toLowerCase() + '/hermes-sandbox-a']
const server = createApp(config, {fetch: guarded})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = 'http://127.0.0.1:' + server.address().port
let cookie = ''
const call = async (route, body, method) => {
  const response = await fetch(base + route, {method: method || (body ? 'POST' : 'GET'), headers: {'x-atlas-request': '1', ...(cookie ? {cookie} : {}), ...(body ? {'content-type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined})
  const set = response.headers.get('set-cookie'); if (set) cookie = set.split(';')[0]
  const text = await response.text()
  if (text.includes(token)) throw Error('token presente em resposta')
  let json = null; try { json = JSON.parse(text) } catch {}
  return {status: response.status, json}
}
const login = async () => {
  if ((await call('/api/hermes/status')).json?.setupRequired) await call('/api/hermes/setup', {code: SETUP, username: 'homologacao', password: PASSWORD, displayName: 'Homologação'})
  else await call('/api/hermes/login', {username: 'homologacao', password: PASSWORD})
}
const state = async () => (await call('/api/hermes/state')).json
const report = {etapa: stage, executadoEm: new Date().toISOString(), cenarios: {}}
const record = (id, value) => { report.cenarios[id] = value }

try {
  await login()
  const projectId = manifest.project.id
  const t0 = Date.now()
  // Na ressincronização o proprietário configura o mapeamento dos campos personalizados (cenário 11).
  const mapping = stage === 'resync' ? {fields: {priority: 'Prioridade', due: 'Entrega', progress: 'Progresso (%)', estimate: 'Pontos'}} : undefined
  const sync = await call('/api/hermes/sync', {externalProjectId: projectId, ...(mapping ? {mapping} : {})})
  record('sincronizacao', {status: sync.status, ms: Date.now() - t0, complete: sync.json?.complete, error: sync.json?.error?.code, resumo: sync.json && Object.fromEntries(Object.entries(sync.json).filter(([k, v]) => typeof v !== 'object' || v === null).concat(Object.entries(sync.json).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length])))})
  const loaded = await state(), s = loaded.state, p = sync.json?.projectId || s.connections?.find(c => c.externalProjectId === projectId)?.p
  const nodes = s.nodes.filter(n => n.p === p), byIssue = new Map()
  for (const n of nodes) if (n.external?.issueNumber) byIssue.set(n.external.repository?.split('/')[1] + '#' + n.external.issueNumber, n)
  const node = key => { const i = manifest.issues[key]; return i && byIssue.get('hermes-sandbox-' + i.repo + '#' + i.number) }
  const brief = n => n && {title: n.title, kind: n.kind, execution: n.execution, labels: n.labels?.length, assignees: n.assignees?.length, commits: n.commits?.length, pullRequests: n.pullRequests?.map(x => x.state), parent: n.parent ? (nodes.find(x => x.id === n.parent)?.title ?? n.parent) : null, parentOutside: n.parentOutside || null, blocked: n.blocked || null, fields: n.fields, progress: n.progress, estimate: n.estimate, due: n.due, priority: n.priority, milestone: n.external?.milestoneId || null, removedAt: n.removedAt || null, archived: n.archived || n.external?.archived || null, truncated: n.sync?.truncated || n.external?.truncated || null, previousIdentities: n.external?.previousIdentities || null, repository: n.external?.repository?.split('/')[1]}
  const deps = s.dependencies.filter(d => d.p === p)
  const requestsBy = Object.entries(Object.groupBy(requests, r => r.kind + ' ' + r.status)).map(([k, v]) => k + ' ×' + v.length)
  record('itens', {nos: nodes.length, externos: nodes.filter(n => n.external?.connectionId).length, rascunhos: nodes.filter(n => n.kind === 'draft' || n.external?.type === 'DRAFT_ISSUE').length, pedidos: requestsBy})
  if (stage === 'filter') {
    record('14-filtro', {repositorios: [...new Set(nodes.map(n => n.external?.repository?.split('/')[1]).filter(Boolean))], doB: nodes.filter(n => n.external?.repository?.endsWith('hermes-sandbox-b')).length, vazamentos: ['Item do repositório B', 'Pai externo', 'Bloqueio externo', 'hermes-sandbox-b'].filter(text => JSON.stringify(s).includes(text)), paiExterno: node('A-ext-child')?.parentOutside || null, dependenciasDoBloqueado: deps.filter(d => d.to === node('A-blocked')?.id || d.node === node('A-blocked')?.id || d.target === node('A-blocked')?.id).length})
  } else {
    for (const key of ['A-epic', 'A-feature', 'A-task', 'A-ext-child', 'A-labels', 'A-events', 'A-blocked', 'A-done', 'A-notplanned', 'A-duplicate', 'A-reopened', 'A-milestone-open', 'A-milestone-closed', 'A-many-prs', 'A-pr-open', 'A-pr-merged', 'A-pr-closed', 'A-archive', 'A-fill-21', 'A-fill-22', 'A-fill-23', 'A-fill-24', 'A-fill-25', 'B-item-1'])
      record('no:' + key, brief(node(key)) || 'ausente')
    const transferred = nodes.filter(n => n.external?.previousIdentities?.length)
    record('17-transferencia', transferred.map(brief))
    record('drafts', nodes.filter(n => !n.external?.issueNumber && n.external?.connectionId).map(n => ({title: n.title, kind: n.kind, fields: n.fields})))
    record('9-dependencias', {total: deps.length, origem: Object.fromEntries(Object.entries(Object.groupBy(deps, d => String(d.source))).map(([k, v]) => [k, v.length])), doBloqueado: deps.filter(d => d.to === node('A-blocked')?.id || d.target === node('A-blocked')?.id || d.node === node('A-blocked')?.id).length, hiddenBlockers: node('A-blocked')?.blocked})
    record('10-marcos', s.milestones.filter(m => m.p === p).map(m => ({title: m.title, externalState: m.externalState, due: m.due, members: m.members?.length, availability: m.availability || null})))
    const evidence = s.evidence.filter(e => e.p === p)
    record('evidencias', {total: evidence.length, importadas: evidence.filter(e => e.verification === 'imported').length, origens: [...new Set(evidence.map(e => e.origin))]})
    if (stage === 'import') {
      // Cenário 15/16: CI real importado pelo servidor para o PR aberto e o commit mesclado vinculados.
      const prNode = node('A-pr-open'), prNumber = manifest.prs['pr-open'].number
      const ci = await call('/api/hermes/ci', {project: p, node: prNode?.id, pullRequest: prNumber})
      const merged = node('A-pr-merged'), commit = merged?.commits?.[0]?.oid
      const ciCommit = commit ? await call('/api/hermes/ci', {project: p, node: merged.id, commit}) : {status: 'sem commit vinculado'}
      const after = (await state()).state.evidence.filter(e => e.p === p && e.verification === 'imported')
      record('16-ci-importado', {pr: {status: ci.status, complete: ci.json?.complete, error: ci.json?.error?.code}, commit: {status: ciCommit.status, complete: ciCommit.json?.complete, error: ciCommit.json?.error?.code, commitVinculado: !!commit}, evidenciasImportadas: after.length, exemplos: after.slice(0, 4).map(e => ({title: e.title, origin: e.origin, externalState: e.externalState}))})
      // Cenário 19: registros internos do Hermes sobre um item importado.
      const target = node('A-fill-21'), current = await state()
      const next = structuredClone(current.state)
      next.decisions.push({id: 'dec-sandbox-1', p, node: target.id, title: 'Decisão interna sobre item importado', status: 'Proposta', why: 'homologação'})
      next.evidence.push({id: 'ev-sandbox-1', p, node: target.id, title: 'Evidência declarada interna', type: 'link', ref: 'https://example.invalid/evidencia', verification: 'declared', origin: 'Hermes'})
      next.links.push({id: 'link-sandbox-1', p, node: target.id, url: 'https://example.invalid/vinculo'})
      const {diffStates} = await import('../../dist/domain/changes.mjs')
      const applied = await call('/api/hermes/changes', {opId: 'sandbox-internos-' + Date.now(), epoch: current.epoch, ops: diffStates(current.state, next, current.versions)})
      record('19-registros-internos-criados', {status: applied.status, error: applied.json?.error?.message})
    } else {
      const has = (list, id) => !!s[list].find(x => x.id === id)
      const events = node('A-events'), head = events?.commits?.find(c => c.oid === manifest.commits.head)
      const ciCommit = head ? await call('/api/hermes/ci', {project: p, node: events.id, commit: head.oid}) : {status: 'commit de topo não vinculado'}
      record('15-ci-commit', {status: ciCommit.status, complete: ciCommit.json?.complete, error: ciCommit.json?.error?.code, evidencias: (await state()).state.evidence.filter(e => e.p === p && e.node === events?.id && /verifica|CI|check/i.test(e.title + (e.type || ''))).length})
      record('11-mapeamento', {priority: node('A-epic')?.priority, due: node('A-epic')?.due, progress: node('A-epic')?.progress, estimate: node('A-epic')?.estimate, rascunho100: nodes.find(n => n.title === 'Rascunho sintético 1')?.progress})
      record('19-registros-internos-preservados', {decisao: has('decisions', 'dec-sandbox-1'), evidencia: has('evidence', 'ev-sandbox-1'), vinculo: has('links', 'link-sandbox-1'), noAindaExiste: !!node('A-fill-21')})
    }
  }
  const files = readdirSync(directory, {recursive: true}).map(f => path.join(directory, f))
  record('seguranca', {tokenEmArquivos: files.some(f => { try { return readFileSync(f).includes(token) } catch { return false } }), metodos: [...new Set(requests.map(r => r.method))], escritasBloqueadas: 0})
} catch (error) {
  record('erro', String(error.message).split(token).join('<token>').slice(0, 300))
} finally {
  server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); server.hermes?.close()
}
const text = JSON.stringify(report, null, 1)
writeFileSync(out, text + '\n')
console.log(text.slice(0, 2000))
