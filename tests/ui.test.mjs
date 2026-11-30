// Renderiza todas as telas em Node (sem navegador) para detectar falhas e lacunas de dados.
import {test, before} from 'node:test'
import assert from 'node:assert/strict'

let app, pages
before(async () => {
  const memory = new Map()
  globalThis.window = {localStorage: {getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v), removeItem: k => memory.delete(k)}}
  ;({app} = await import('../dist/ui/core.mjs'))
  const nav = await import('../dist/ui/navigation.mjs'), mem = await import('../dist/ui/memory.mjs'), ops = await import('../dist/ui/operations.mjs')
  pages = {road: nav.roadmap, focus: nav.focus, docs: mem.docs, source: mem.sourceView, decisions: mem.decisions, time: mem.timeline, context: mem.contextBuilder, portfolio: ops.portfolio, overview: ops.overview, agents: ops.agentsPage, approval: ops.approvals, settings: ops.settings}
})

const open = (project, area, id = '', view = {}) => {
  app.project = project; app.p = project.id; app.area = area; app.id = id; Object.assign(app.view, view)
  return pages[area]()
}
// Conteúdo de <pre> e de documentos pode citar essas palavras legitimamente.
const clean = html => html.replace(/<(pre|article)[\s\S]*?<\/\1>/g, '')
const check = (html, where) => assert.doesNotMatch(clean(html), /undefined|\[object |NaN/, where)

test('todas as telas de todos os projetos renderizam sem lacunas', () => {
  for (const project of app.s.projects) {
    const id = project.id
    const routes = {docs: ['', id + '-doc1'], source: [id + '-doc1'], decisions: ['', id + '-adr0', id + '-adr-old'], time: ['', id + '-snap0'], context: ['', id + '-3', 'doc:' + id + '-doc1', 'decision:' + id + '-adr0'], focus: ['', id + '-3'], portfolio: [''], overview: [''], agents: [''], approval: [''], settings: ['']}
    for (const [area, ids] of Object.entries(routes)) for (const route of ids) check(open(project, area, route), id + '/' + area + '/' + route)
  }
})

test('roadmap: cada nó, modo e aba', () => {
  for (const project of app.s.projects) {
    for (const node of [{id: ''}, ...app.s.nodes.filter(n => n.p === project.id)]) check(open(project, 'road', node.id, {mode: 'segments', tab: 'Visão geral'}), node.id)
    const target = project.id + '-3'
    for (const mode of ['segments', 'tree', 'deps', 'map']) for (const tab of ['Visão geral', 'Subetapas', 'Documentos', 'Decisões', 'Dependências', 'Histórico', 'Evidências']) check(open(project, 'road', target, {mode, tab}), mode + tab)
  }
})

test('minimapa mostra cinco níveis e diferencia posição de execução de agente', () => {
  const project = app.s.projects[0], deep = app.s.nodes.find(n => n.title.startsWith('Q01'))
  const html = open(project, 'road', deep.id, {mode: 'segments', tab: 'Visão geral'})
  const levels = html.slice(html.indexOf('class="levels"'), html.indexOf('</ol>'))
  assert.ok((levels.match(/<li>/g) || []).length >= 5)
  assert.match(html, /aria-current="location"/); assert.match(html, /Você está aqui/); assert.match(html, /Agente executando/)
})

test('texto editável é escapado nas telas', () => {
  const node = app.s.nodes.find(n => n.id === 'atlas-3'), original = node.title
  node.title = '<img src=x onerror=alert(1)>'
  for (const [area, id] of [['road', 'atlas-3'], ['focus', 'atlas-3'], ['context', 'atlas-3'], ['overview', ''], ['time', '']]) assert.ok(!open(app.s.projects[0], area, id, {mode: 'map'}).includes('<img src=x'), area)
  node.title = original
})

test('integração simulada não recebe indicador verde', () => {
  const html = open(app.s.projects[0], 'settings')
  assert.match(html, /tag neutral"><i><\/i>Simulada/); assert.doesNotMatch(html, /tag "><i><\/i>Simulada/)
})

test('rótulo de grupo é derivado dos filhos', () => {
  const html = open(app.s.projects[0], 'road', 'atlas-4', {mode: 'segments', tab: 'Visão geral'})
  assert.match(html, /Em: Planejamento · Em andamento/)
  assert.doesNotMatch(html, /Em: Planejamento · Não iniciada/)
})

test('valores vindos de backup são escapados', () => {
  const project = app.s.projects[0], node = app.s.nodes.find(n => n.id === 'atlas-3')
  const evil = '<img src=x>', old = node.priority
  node.priority = evil
  app.s.connections.push({p: 'atlas', mode: 'demo', status: 'Modo demonstração', counts: {items: evil, redacted: evil}, errors: []})
  assert.ok(!open(project, 'road', 'atlas-3', {mode: 'segments', tab: 'Visão geral'}).includes(evil))
  assert.ok(!open(project, 'settings').includes(evil))
  node.priority = old; app.s.connections.pop()
})

test('vínculos entre fontes aparecem na etapa, marcados como fictícios', () => {
  const link = app.s.links.find(l => l.p === 'atlas')
  const html = open(app.s.projects[0], 'road', link.node, {mode: 'segments', tab: 'Documentos'})
  assert.match(html, /Vínculos entre fontes/); assert.ok(html.includes(link.notionRef)); assert.match(html, /referência fictícia/)
})

test('item importado mostra espera por dependência, rascunho e status do GitHub', async () => {
  const {applyImport} = await import('../dist/domain/sync.mjs'), {demoSnapshot} = await import('../dist/data/github-demo.mjs')
  const {projectId} = applyImport(app.s, demoSnapshot()), project = app.s.projects.find(p => p.id === projectId)
  const find = title => app.s.nodes.find(n => n.p === projectId && n.title === title)
  const view = (title, tab = 'Visão geral') => open(project, 'road', find(title).id, {mode: 'segments', tab})

  const waiting = view('Tela de resumo')
  assert.match(waiting, /<dt>Situação operacional<\/dt><dd>(?:(?!<\/dd>).)*Aguardando dependências(?:(?!<\/dd>).)*Depende de Contrato de leitura/)
  assert.match(waiting, /<dt>Bloqueio<\/dt><dd>Sem bloqueio/, 'dependência não vira bloqueio')

  assert.match(view('Ideia ainda sem Issue'), /Preliminar · rascunho do GitHub/)
  assert.doesNotMatch(waiting, /Preliminar · rascunho/)

  assert.match(view('Revisar limites'), /<dt>Status no GitHub<\/dt><dd>Triagem · sem correspondência no Atlas/)
  assert.match(waiting, /<dt>Status no GitHub<\/dt><dd>Todo<\/dd>/)

  // As listas do nível acima também precisam mostrar os três sinais.
  const list = open(project, 'road', '', {mode: 'segments', tab: 'Subetapas'})
  assert.match(list, /Rascunho/)
  const children = open(project, 'road', find('Painel de acompanhamento').id, {mode: 'segments', tab: 'Subetapas'})
  assert.match(children, /Aguardando dependências/)
})

test('descrição importada aparece uma vez, renderizada', () => {
  const node = app.s.nodes.find(n => n.external?.connectionId && n.description.includes('## Objetivo'))
  const html = open(app.s.projects.find(p => p.id === node.p), 'road', node.id, {mode: 'segments', tab: 'Visão geral'})
  assert.ok(!html.includes('## Objetivo'), 'Markdown cru visível')
  assert.equal(html.split('Dar visão do andamento').length - 1, 1)
})

test('cópias em dist/manual acompanham a documentação da raiz', async () => {
  const {readFile, readdir} = await import('node:fs/promises')
  const text = async f => (await readFile(new URL(f, import.meta.url), 'utf8')).replace(/\r\n/g, '\n')
  for (const name of await readdir(new URL('../dist/manual/', import.meta.url))) assert.equal(await text('../dist/manual/' + name), await text('../' + name), name)
})
