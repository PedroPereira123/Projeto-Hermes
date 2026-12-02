import {test, expect} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {seed} from '../tests/fixtures/model-v1.mjs'
import {seed as currentSeed} from '../dist/model.mjs'
import {applyImport} from '../dist/domain/sync.mjs'
import {demoSnapshot} from '../dist/data/github-demo.mjs'

// Todo teste falha se o console registrar erro ou se a página lançar exceção.
let problems
test.beforeEach(async ({page}) => {
  problems = []
  page.on('pageerror', e => problems.push(e.message))
  page.on('console', m => { if (m.type() === 'error') problems.push(m.text()) })
  page.on('dialog', d => { problems.push('diálogo inesperado: ' + d.message()); d.dismiss() })
})
test.afterEach(() => { expect(problems).toEqual([]) })

const go = async (page, route) => { await page.goto('/#/' + route); await expect(page.locator('.content')).not.toBeEmpty() }
const state = page => page.evaluate(() => JSON.parse(localStorage.getItem('atlas-v2')))
const act = (page, name, value) => page.locator('[data-act="' + name + '"]' + (value === undefined ? '' : '[data-val="' + value + '"]')).first()

async function importDemo(page) {
  await go(page, 'atlas/settings')
  await act(page, 'wizard').click()
  await act(page, 'wizard-demo').click()
  await act(page, 'wizard-project').click()
  await expect(page.locator('[data-fieldmap="progress"]')).toBeVisible()
  await act(page, 'wizard-confirm').click()
  await expect(page).toHaveURL(/#\/gh-[^/]+\/overview/)
  return (await state(page)).projects.at(-1).id
}
const nodeId = async (page, project, title) => (await state(page)).nodes.find(n => n.p === project && n.title === title).id

test('inicialização, troca de projeto e navegação profunda com minimapa e breadcrumbs', async ({page}) => {
  await page.goto('/')
  await expect(page.locator('.project')).toHaveCount(4)
  await page.selectOption('#project', 'orion')
  await expect(page).toHaveURL(/#\/orion\/overview/)
  await go(page, 'atlas/road/atlas-6')
  await expect(page.locator('.levels > li')).toHaveCount(5)
  await expect(page.locator('.crumbtrail a')).toHaveCount(6)
  await page.getByRole('link', {name: 'Próxima →'}).click()
  await expect(page).toHaveURL(/atlas-7$/)
  await page.getByRole('link', {name: '← Anterior'}).click()
  await expect(page).toHaveURL(/atlas-6$/)
  await page.getByRole('link', {name: '↑ Pai'}).click()
  await expect(page.locator('h1')).toHaveText('Rodada 01')
  await page.goBack()
  await expect(page).toHaveURL(/atlas-6$/)
  await page.locator('.levels .segments a').first().click()
  await expect(page.locator('h1')).toHaveText('Planejamento')
})

test('modo Focus, mapa geral e dependências', async ({page}) => {
  await go(page, 'atlas/focus/atlas-15')
  await expect(page.locator('aside.sidebar')).toBeHidden()
  await page.getByRole('link', {name: '✕ Sair do foco'}).click()
  await act(page, 'mode', 'map').click()
  const before = await page.locator('.mapnode').count()
  await act(page, 'expand-all').click()
  expect(await page.locator('.mapnode').count()).toBeGreaterThan(before)
  await act(page, 'fit').click(); await act(page, 'center').click()
  await page.locator('[data-act="zoom"][data-val="1"]').click()
  await go(page, 'atlas/road'); await act(page, 'mode', 'deps').click()
  await expect(page.locator('.depflow li').first()).toBeVisible()
})

test('documentação com sumário e modo de leitura', async ({page}) => {
  await go(page, 'atlas/docs')
  await page.fill('#docsearch', 'segunda alçada')
  await page.locator('#docrows a.item').first().click()
  await expect(page.locator('article.prose h2').first()).toBeVisible()
  await act(page, 'reading').click()
  await expect(page.locator('.reading')).toBeVisible()
  await expect(page.locator('aside.sidebar')).toBeHidden()
})

test('Context Builder e conteúdo dos quatro arquivos exportados', async ({page}) => {
  const project = await importDemo(page)
  await go(page, project + '/context')
  await act(page, 'profile', 'full').click()
  await expect(page.locator('#md')).toContainText('Dar visão do andamento')
  const files = {}
  for (const kind of ['md', 'json', 'manifest', 'zip']) {
    const [download] = await Promise.all([page.waitForEvent('download'), act(page, 'ctx-download', kind).click()])
    files[kind] = {name: download.suggestedFilename(), body: await readFile(await download.path())}
  }
  expect(files.md.body.toString()).toContain('# Contexto ·')
  const json = JSON.parse(files.json.body)
  expect(json.format).toBe('atlas-context'); expect(json.issues.length).toBeGreaterThanOrEqual(5)
  expect(JSON.parse(files.manifest.body).project).toBe(project)
  const zip = files.zip.body
  expect([...zip.subarray(0, 4)]).toEqual([80, 75, 3, 4])
  for (const name of ['context.md', 'context.json', 'manifest.json']) expect(zip.includes(name)).toBe(true)
  for (const f of Object.values(files)) expect(f.body.toString('latin1')).not.toMatch(/ghp_|github_pat_|GITHUB_TOKEN|ATLAS_ACCESS_KEY/)
})

test('importação demonstrativa: dados da origem, dependências e repetição sem duplicar', async ({page}) => {
  const project = await importDemo(page), count = (await state(page)).nodes.length
  await importDemo(page)
  expect((await state(page)).nodes.length).toBe(count)
  await go(page, project + '/settings')
  await act(page, 'resync').click()
  await expect(page.locator('#toast')).toContainText('0 novos, 0 atualizados')
  await go(page, project + '/road/' + await nodeId(page, project, 'Painel de acompanhamento'))
  await expect(page.locator('.external')).toContainText('Mostrar o estado de cada entrega')
  await expect(page.locator('.datatable')).toContainText('Pontos')
  await expect(page.locator('.chip')).toContainText('demonstração')
  await go(page, project + '/road/' + await nodeId(page, project, 'Revisar limites'))
  await expect(page.locator('.fields').first()).toContainText('externa, pendente')
  await act(page, 'edit').click()
  await expect(page.locator('#editform [name="execution"]')).toHaveCount(0)
})

test('aprovações, critérios, solicitação, decisão e vínculo criados pela interface', async ({page}) => {
  await go(page, 'atlas/road/atlas-16')
  await act(page, 'new-form', 'approval').click()
  await page.fill('#newform [name="title"]', 'Aceitar testes'); await page.fill('#newform [name="justification"]', 'Pronto para avaliar')
  await page.locator('#newform button.primary').click()
  await act(page, 'new-form', 'decision').click()
  await page.fill('#newform [name="title"]', 'Decisão criada no teste')
  await page.locator('#newform button.primary').click()
  await act(page, 'new-form', 'link').click()
  await page.fill('#newform [name="url"]', 'https://example.test/referencia')
  await page.locator('#newform button.primary').click()
  await act(page, 'tab', 'Documentos').click()
  await expect(page.locator('.content')).toContainText('https://example.test/referencia')
  await act(page, 'link-remove').click(); await act(page, 'link-remove-confirm').click()
  await expect(page.locator('.content')).not.toContainText('https://example.test/referencia')
  await go(page, 'atlas/road/atlas-16'); await act(page, 'tab', 'Visão geral').click()
  await act(page, 'edit').click()
  await page.fill('#editform [name="newCriterion"]', 'Critério novo do teste')
  await page.locator('#editform button.primary').click()
  await expect(page.locator('.criteria')).toContainText('Critério novo do teste')
  await go(page, 'atlas/approval')
  const card = page.locator('.approval', {hasText: 'Aceitar testes'})
  await card.getByRole('button', {name: 'Rejeitar'}).click()
  await page.fill('#reviewform textarea', 'Falta evidência'); await page.locator('#reviewform button.primary').click()
  await expect(page.locator('.approval', {hasText: 'Aceitar testes'})).toContainText('Rejeitada')
  await page.reload()
  const s = await state(page)
  expect(s.approvals.find(a => a.title === 'Aceitar testes').status).toBe('Rejeitada')
  expect(s.decisions.some(d => d.title === 'Decisão criada no teste' && d.status === 'Proposta')).toBe(true)
  await expect(page.locator('#toast')).not.toContainText('corrompido')
})

test('minimapa aparece onde há etapa em contexto e não aparece sem ela', async ({page}) => {
  await go(page, 'orion/time')
  await expect(page.locator('.minimap')).toHaveCount(0)
  await go(page, 'orion/portfolio')
  await expect(page.locator('.minimap')).toHaveCount(0)
  await go(page, 'orion/road/orion-4')
  for (const route of ['orion/time', 'orion/approval', 'orion/decisions/orion-adr0', 'orion/context/orion-4']) {
    await go(page, route)
    await expect(page.locator('.minimap'), route).toHaveCount(1)
  }
})

test('após recarregar, volta ao último ponto com modo, árvore e histórico', async ({page}) => {
  await go(page, 'atlas/road/atlas-2')
  await act(page, 'mode', 'tree').click()
  await page.locator('details[data-tree="atlas-14"] > summary').click({position: {x: 8, y: 8}})
  await go(page, 'atlas/road/atlas-3')
  await page.goto('/')
  await expect(page).toHaveURL(/atlas\/road\/atlas-3$/)
  await expect(page.locator('[data-act="mode"][data-val="tree"]')).toHaveClass(/on/)
  await expect(page.locator('details[data-tree="atlas-14"]')).toHaveAttribute('open', '')
  await expect(page.getByRole('link', {name: /Voltar a/})).toBeVisible()
})

test('migração de um estado da v0.1 e recuperação de estado corrompido', async ({page}) => {
  const legacy = seed(), edited = legacy.nodes.find(n => n.id === 'atlas-3')
  edited.title = 'Título editado na v0.1'
  await page.goto('/')
  await page.evaluate(text => { localStorage.clear(); localStorage.setItem('atlas-v1', text) }, JSON.stringify(legacy))
  await page.reload()
  await go(page, 'atlas/road/atlas-3')
  await expect(page.locator('h1')).toHaveText('Título editado na v0.1')
  expect(await page.evaluate(() => !!localStorage.getItem('atlas-v1'))).toBe(true)
  await page.evaluate(() => localStorage.setItem('atlas-v2', '{quebrado'))
  await page.reload()
  await expect(page.locator('#toast')).toContainText('corrompido')
  expect(await page.evaluate(() => localStorage.getItem('atlas-corrupt-backup'))).toBe('{quebrado')
})

test('backup exportado volta pela importação e a restauração pede confirmação', async ({page}) => {
  await go(page, 'atlas/road/atlas-15')
  await act(page, 'edit').click(); await page.fill('#editform [name="weight"]', '7'); await page.locator('#editform button.primary').click()
  await go(page, 'atlas/settings')
  const [download] = await Promise.all([page.waitForEvent('download'), act(page, 'backup').click()])
  const path = await download.path()
  await act(page, 'reset').click(); await act(page, 'reset-confirm').click()
  await expect.poll(async () => (await state(page)).nodes.find(n => n.id === 'atlas-15').weight).toBe(1)
  await go(page, 'atlas/settings')
  await page.setInputFiles('#importfile', path)
  await act(page, 'import-confirm').click()
  await expect.poll(async () => (await state(page)).nodes.find(n => n.id === 'atlas-15').weight).toBe(7)
})

test('sincronização automática começa desligada e a escolha persiste', async ({page}) => {
  const project = await importDemo(page)
  await go(page, project + '/settings')
  await expect(page.locator('#autosync-on')).not.toBeChecked()
  await page.locator('#autosync-on').check()
  await expect(page.locator('.content')).toContainText('Ligada')
  await page.reload()
  await expect(page.locator('#autosync-on')).toBeChecked()
  await page.locator('#autosync-on').uncheck()
  await expect(page.locator('.content')).toContainText('Desligada')
})

test('modo readonly pela interface, com GitHub simulado por fixtures', async ({page}) => {
  await page.goto('http://127.0.0.1:8132/#/atlas/settings')
  await act(page, 'wizard').click(); await act(page, 'wizard-check').click()
  // A chave errada é recusada; o 401 aparece no console do navegador e é esperado.
  await page.fill('#sessionform [name="key"]', 'chave-errada-de-teste'); await page.locator('#sessionform button').click()
  await expect(page.locator('.errorbox')).toContainText('incorreta')
  await page.fill('#sessionform [name="key"]', 'chave-ficticia-de-teste-e2e'); await page.locator('#sessionform button').click()
  await expect(page.locator('#dialog')).toContainText('usuario-ficticio')
  await expect(page.locator('#dialog')).toContainText('reduza o token')
  await page.fill('#ownerform [name="owner"]', 'acme'); await page.selectOption('#ownerform [name="type"]', 'organization'); await page.locator('#ownerform button').click()
  await act(page, 'wizard-project').click()
  await act(page, 'wizard-confirm').click()
  await expect(page).toHaveURL(/overview/)
  await expect(page.locator('.sim')).toContainText('Com dados importados')
  const stored = await page.evaluate(() => JSON.stringify({...localStorage}) + document.cookie)
  expect(stored).not.toMatch(/token-ficticio|chave-ficticia|atlas_session/)
  expect(problems.every(p => p.includes('401'))).toBe(true)
  problems.length = 0
})

const ROUTES = ['atlas/portfolio', 'atlas/overview', 'atlas/road', 'atlas/road/atlas-6', 'atlas/focus/atlas-15', 'atlas/docs', 'atlas/docs/atlas-doc1', 'atlas/source/atlas-doc1', 'atlas/decisions', 'atlas/decisions/atlas-adr0', 'atlas/time', 'atlas/time/atlas-snap0', 'atlas/context/atlas-3', 'atlas/agents', 'atlas/approval', 'atlas/settings']

for (const width of [320, 390, 768, 1366, 1920]) {
  test('sem rolagem horizontal da página em ' + width + ' px, nos dois temas', async ({page}) => {
    await page.setViewportSize({width, height: 800})
    const project = await importDemo(page)
    const routes = [...ROUTES, project + '/road/' + await nodeId(page, project, 'Painel de acompanhamento'), project + '/settings']
    const overflow = []
    for (const theme of [0, 1]) {
      if (theme) await page.locator('[data-act="theme"]').click()
      for (const route of routes) {
        await go(page, route)
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        if (extra > 1) overflow.push(route + ' tema ' + theme + ' +' + extra)
      }
      for (const mode of ['tree', 'deps', 'map']) {
        await go(page, 'atlas/road/atlas-6'); await act(page, 'mode', mode).click()
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        if (extra > 1) overflow.push(mode + ' tema ' + theme + ' +' + extra)
      }
    }
    expect(overflow).toEqual([])
    // Assistente de importação dentro da largura da tela.
    await go(page, 'atlas/settings'); await act(page, 'wizard').click(); await act(page, 'wizard-demo').click(); await act(page, 'wizard-project').click()
    const dialog = await page.locator('#dialog').evaluate(d => [d.getBoundingClientRect().right - innerWidth, d.scrollWidth - d.clientWidth])
    expect(dialog[0]).toBeLessThanOrEqual(1); expect(dialog[1]).toBeLessThanOrEqual(1)
  })
}

test('celular: drawer de contexto abre, fecha com Escape e os alvos têm área de toque', async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 390, height: 780}, hasTouch: true, isMobile: true})
  const page = await context.newPage()
  page.on('pageerror', e => problems.push(e.message))
  await page.goto('http://127.0.0.1:8131/#/atlas/road/atlas-6')
  await expect(page.locator('.contextpanel')).toBeHidden()
  await page.locator('.drawerbtn').tap()
  await expect(page.locator('.contextpanel .minimap')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.contextpanel')).toBeHidden()
  await page.locator('.drawerbtn').tap(); await page.locator('.drawerclose').tap()
  await expect(page.locator('.contextpanel')).toBeHidden()
  const small = await page.evaluate(() => [...document.querySelectorAll('.content .btn, .content .tabs button, header .icon, .drawerbtn')].filter(e => e.offsetParent).map(e => [e.textContent.trim().slice(0, 20), Math.round(e.getBoundingClientRect().height)]).filter(([, h]) => h < 40))
  expect(small).toEqual([])
  await context.close()
})

test('desktop: painel contextual recolhe e a escolha persiste', async ({page}) => {
  await page.setViewportSize({width: 1366, height: 850})
  await go(page, 'atlas/road/atlas-6')
  await act(page, 'panel').click()
  await expect(page.locator('.contextpanel')).toBeHidden()
  await page.reload()
  await expect(page.locator('.contextpanel')).toBeHidden()
  await act(page, 'panel').click()
  await expect(page.locator('.contextpanel')).toBeVisible()
})

test('teclado: pular para o conteúdo, foco visível, diálogo e mapa', async ({page}) => {
  await go(page, 'atlas/road/atlas-15')
  await page.keyboard.press('Tab')
  await expect(page.locator('.skip')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#conteudo')).toBeFocused()
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab')
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle)
  expect(outline).not.toBe('none')
  await act(page, 'edit').focus(); await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', {name: /Editar/})).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#dialog')).toBeHidden()
  await act(page, 'mode', 'map').click()
  const toggler = page.getByRole('button', {name: /Expandir Planejamento|Recolher Planejamento/})
  const count = await page.locator('.mapnode').count()
  await toggler.focus(); await page.keyboard.press('Enter')
  expect(await page.locator('.mapnode').count()).not.toBe(count)
  const unnamed = await page.evaluate(() => [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea')].filter(e => e.offsetParent && !(e.textContent.trim() || e.getAttribute('aria-label') || e.getAttribute('title') || e.labels?.length || e.getAttribute('placeholder'))).map(e => e.outerHTML.slice(0, 90)))
  expect(unnamed).toEqual([])
})

test('contraste do texto nos dois temas', async ({page}) => {
  const low = []
  for (const theme of ['dark', 'light']) {
    for (const route of ['atlas/portfolio', 'atlas/road/atlas-15', 'atlas/approval', 'atlas/time', 'atlas/settings']) {
      await go(page, route)
      if (await page.evaluate(() => document.documentElement.dataset.theme) !== theme) await page.locator('[data-act="theme"]').click()
      // Mede a razão de contraste de textos sobre fundos sólidos; áreas com imagem ficam de fora.
      low.push(...await page.evaluate(([theme, route]) => {
        const canvas = document.createElement('canvas').getContext('2d', {willReadFrequently: true})
        const rgba = c => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = c; canvas.fillRect(0, 0, 1, 1); const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255] }
        const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b) }
        const backdrop = el => { for (; el; el = el.parentElement) { const c = rgba(getComputedStyle(el).backgroundColor); if (c[3] > .9) return c } return rgba(getComputedStyle(document.documentElement).backgroundColor) }
        const found = new Map()
        for (const el of document.querySelectorAll('main *, aside.sidebar *')) {
          if (!el.offsetParent || el.closest('.visual, .hero, svg, .disabled') || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue
          const style = getComputedStyle(el), a = lum(rgba(style.color)), b = lum(backdrop(el))
          const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), large = parseFloat(style.fontSize) >= 24
          if (ratio < (large ? 3 : 4.5)) found.set(el.tagName + '.' + el.className, theme + ' ' + route + ' ' + el.tagName + '.' + el.className + ' ' + ratio.toFixed(2) + ' "' + el.textContent.trim().slice(0, 30) + '"')
        }
        return [...found.values()]
      }, [theme, route]))
    }
  }
  expect([...new Set(low)]).toEqual([])
})

test('duas abas: a segunda não apaga a importação feita na primeira (COD-AUD-004)', async ({page, context}) => {
  const other = await context.newPage()
  other.on('pageerror', e => problems.push(e.message))
  await go(other, 'atlas/road/atlas-16')
  const project = await importDemo(page)
  await act(other, 'new-form', 'decision').click()
  await other.fill('#newform [name="title"]', 'Decisão criada na segunda aba')
  await other.locator('#newform button.primary').click()
  const saved = await state(page)
  expect(saved.projects.some(p => p.id === project)).toBe(true)
  expect(saved.decisions.some(d => d.title === 'Decisão criada na segunda aba')).toBe(true)
})

// HOM-031-010: a resposta de uma sincronização iniciada antes de uma restauração é descartada.
const RESTORES = {
  'restaurar a demonstração': async page => { await act(page, 'reset').click(); await act(page, 'reset-confirm').click() },
  'importar um backup sem o projeto': async (page, backups) => restoreBackup(page, backups.empty),
  'importar um backup anterior do mesmo projeto': async (page, backups) => restoreBackup(page, backups.same)
}
async function restoreBackup(page, value) {
  await page.setInputFiles('#importfile', {name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({format: 'atlas-backup', version: 2, state: value}))})
  await act(page, 'import-confirm').click()
}
async function heldSync(page, response) {
  const initial = currentSeed(), snapshot = {...demoSnapshot(), origin: 'github'}
  const {projectId: p} = applyImport(initial, snapshot)
  await page.goto('/')
  await page.evaluate(s => localStorage.setItem('atlas-v2', JSON.stringify(s)), initial)
  await go(page, p + '/settings')
  await page.reload()
  let release, intercepted
  const gate = new Promise(r => release = r), started = new Promise(r => intercepted = r)
  const changed = structuredClone(snapshot)
  changed.items[0].title = 'Título que só existe na resposta antiga'
  await page.route('**/api/integrations/github/sync', async route => { intercepted(); await gate; await route.fulfill(response?.() ?? {json: changed}) })
  await act(page, 'resync').click()
  await started
  return {p, release, backups: {empty: currentSeed(), same: structuredClone(initial)}}
}
const FINISHED = /descartada|concluída|parcial|Falha simulada/

for (const [name, restore] of Object.entries(RESTORES)) {
  test('HOM-031-010: resposta antiga é descartada após ' + name, async ({page}) => {
    const {release, backups} = await heldSync(page)
    await restore(page, backups)
    await expect(page.locator('#toast')).toContainText(/restaurada|Backup importado/)
    const restored = await state(page)
    release()
    await expect(page.locator('#toast')).toContainText(FINISHED)
    expect(await state(page)).toEqual(restored)
    await page.reload()
    expect(await state(page)).toEqual(restored)
  })
}

test('HOM-031-010: falha antiga não marca o projeto restaurado como desatualizado', async ({page}) => {
  const {release, backups} = await heldSync(page, () => ({status: 502, json: {error: {code: 'unavailable', message: 'Falha simulada'}}}))
  await restoreBackup(page, backups.same)
  await expect(page.locator('#toast')).toContainText('Backup importado')
  const restored = await state(page)
  release()
  await expect(page.locator('#toast')).toContainText(FINISHED)
  expect(await state(page)).toEqual(restored)
  // O 502 simulado aparece no console do navegador e é esperado.
  expect(problems.every(x => x.includes('502'))).toBe(true)
  problems.length = 0
})

test('HOM-031-010: restauração feita em outra aba também descarta a resposta antiga', async ({page, context}) => {
  const {p, release} = await heldSync(page)
  const other = await context.newPage()
  other.on('pageerror', e => problems.push(e.message))
  await go(other, 'atlas/settings')
  await act(other, 'reset').click(); await act(other, 'reset-confirm').click()
  await expect(other.locator('#toast')).toContainText('restaurada')
  const restored = await state(other)
  await expect(page.locator('#toast')).toContainText('outra aba')
  release()
  await expect(page.locator('#toast')).toContainText(FINISHED)
  const after = await state(page)
  expect(after.projects.some(x => x.id === p)).toBe(false)
  expect(after).toEqual(restored)
})

test('HOM-031-009: sem espaço para o backup, o estado original não é sobrescrito e pode ser baixado', async ({page}) => {
  await page.addInitScript(() => {
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'atlas-corrupt-backup') throw new DOMException('cheio', 'QuotaExceededError')
      return set.call(this, key, value)
    }
  })
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('atlas-v2', '{estado original quebrado'))
  await page.reload()
  await expect(page.locator('#toast')).toContainText('Gravação suspensa')
  const raw = () => page.evaluate(() => localStorage.getItem('atlas-v2'))
  await go(page, 'atlas/road/atlas-16')
  await act(page, 'new-form', 'decision').click()
  await page.fill('#newform [name="title"]', 'Decisão que não pode sobrescrever')
  await page.locator('#newform button.primary').click()
  expect(await raw()).toBe('{estado original quebrado')
  await go(page, 'atlas/settings')
  const [download] = await Promise.all([page.waitForEvent('download'), act(page, 'download-original').click()])
  expect((await readFile(await download.path())).toString()).toBe('{estado original quebrado')
  await act(page, 'reset').click(); await act(page, 'reset-confirm').click()
  expect((await state(page)).version).toBe(3)  // B2: estado v3 (a chave de armazenamento 'atlas-v2' é mantida)
  await go(page, 'atlas/settings')
  await expect(page.locator('[data-act="download-original"]')).toHaveCount(0)
})
