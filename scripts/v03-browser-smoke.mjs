import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {seed} from '../dist/model.mjs'
import {createApp, readConfig} from '../server/app.mjs'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'

const launch = process.env.ATLAS_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.ATLAS_PLAYWRIGHT_MODULE).href : 'playwright'
const {chromium} = await import(launch)
const browser = await chromium.launch({headless: true, ...(process.env.ATLAS_BROWSER_EXECUTABLE ? {executablePath: process.env.ATLAS_BROWSER_EXECUTABLE} : {})})
const key = 'atlas-v03-smoke-session'
const directory = fileURLToPath(new URL('..', import.meta.url))
// Após o merge da v0.3, refs/heads/main coincide com HEAD. A base padrão passa a ser o commit anterior à criação do vault.
const added = execFileSync('git', ['-C', directory, 'log', '--diff-filter=A', '--format=%H', '--', 'vault/INDEX.md'], {encoding: 'utf8'}).trim().split('\n').pop()
const smokeBase = process.env.ATLAS_SMOKE_BASE || (added ? execFileSync('git', ['-C', directory, 'rev-parse', added + '^'], {encoding: 'utf8'}).trim() : 'refs/heads/main')
const config = readConfig({
  ATLAS_ACCESS_KEY: key,
  ATLAS_MEMORY_BINDINGS: JSON.stringify({hermes: {directory, label: 'Projeto Hermes', projects: ['atlas'], roots: ['vault']}})
})
const server = createApp(config)
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = 'http://127.0.0.1:' + server.address().port
const failures = []
let page
const fixture = seed()
const expectVisible = async locator => locator.waitFor({state: 'visible', timeout: 45000})
try {
  const desktop = await browser.newContext({acceptDownloads: true, viewport: {width: 1440, height: 1000}})
  page = await desktop.newPage()
  page.setDefaultTimeout(45000)
  page.on('pageerror', error => failures.push(error.message))
  const go = area => page.goto(origin + '/#/atlas/' + area)
  await go('memory')
  await page.getByLabel('Chave de acesso local').fill(key)
  await page.getByRole('button', {name: 'Desbloquear'}).click()
  await page.getByRole('button', {name: 'Prévia', exact: true}).click()
  await expectVisible(page.getByText(/Prévia · \d+ documentos/))
  await page.getByRole('button', {name: 'Associar e indexar'}).click()
  await expectVisible(page.getByRole('button', {name: 'Memória técnica do Hermes', exact: true}))
  await page.getByRole('button', {name: 'Memória técnica do Hermes', exact: true}).click()
  await expectVisible(page.locator('article').getByRole('heading', {name: 'Memória técnica do Hermes'}))
  await page.getByRole('button', {name: 'Arquitetura do índice', exact: true}).click()
  await expectVisible(page.locator('article').getByRole('heading', {name: 'Arquitetura da memória local'}))
  await page.getByLabel('Referência Git', {exact: true}).fill('HEAD')
  await page.getByLabel('Pesquisar documentos').fill('Checkpoint')
  await page.getByRole('button', {name: 'Pesquisar', exact: true}).click()
  await expectVisible(page.getByText(/documentos · revisão histórica/))
  await page.getByText('Exportar contexto da revisão', {exact: true}).click()
  await page.locator('input[name=document]').first().check()
  await page.getByLabel('Revisei os documentos selecionados para exportação').check()
  const download = page.waitForEvent('download')
  await page.getByRole('button', {name: 'Exportar', exact: true}).click()
  assert.match((await download).suggestedFilename(), /^atlas-contexto-.*\.md$/)
  await go('branches')
  await page.getByLabel('Base', {exact: true}).fill(smokeBase)
  await page.getByLabel('Comparação', {exact: true}).fill('HEAD')
  await page.getByRole('button', {name: 'Comparar', exact: true}).click()
  await page.getByRole('button', {name: 'Memory Diff', exact: true}).click()
  await page.getByRole('button', {name: 'A · vault/INDEX.md', exact: true}).click()
  await page.getByRole('button', {name: 'Versão candidata', exact: true}).click()
  await expectVisible(page.locator('.v03-diff').getByRole('heading', {name: 'Memória técnica do Hermes'}))
  await page.getByRole('button', {name: 'Código', exact: true}).click()
  await page.getByRole('button', {name: 'M · server/app.mjs', exact: true}).click()
  await expectVisible(page.locator('.v03-diff').getByText(/diff --git/))
  await page.getByRole('button', {name: 'Decisões', exact: true}).click()
  await expectVisible(page.getByRole('button', {name: /ADR-MEMORY-001/}))
  await page.getByRole('button', {name: 'Montar contexto da revisão candidata'}).click()
  await expectVisible(page.getByRole('button', {name: 'Checkpoint de execução da v0.3', exact: true}))
  await page.getByRole('button', {name: 'Checkpoint de execução da v0.3', exact: true}).click()
  await page.getByRole('button', {name: 'Verificar referências Git'}).click()
  await expectVisible(page.getByText(/Commit verificado no repositório local|Contido em referência remota/))
  const deep = fixture.nodes.find(node => node.p === 'atlas' && /^Q01\b/.test(node.title))
  assert.ok(deep)
  await go('road/' + encodeURIComponent(deep.id))
  await expectVisible(page.locator('.minimap'))
  await go('approval')
  await page.getByRole('button', {name: 'Aprovar', exact: true}).first().click()
  await page.getByLabel('Justificativa', {exact: true}).fill('Verificação local de navegador v0.3')
  await page.getByRole('button', {name: 'Confirmar', exact: true}).click()
  await page.reload()
  await expectVisible(page.getByRole('heading', {name: 'Decididas', exact: true}))
  const theme = await page.locator('html').getAttribute('data-theme')
  await page.getByRole('button', {name: 'Alternar tema'}).click()
  assert.notEqual(await page.locator('html').getAttribute('data-theme'), theme)
  await go('memory')
  await expectVisible(page.getByRole('button', {name: 'Pesquisar', exact: true}))
  await page.locator('#project').selectOption('orion')
  await expectVisible(page.getByText('Nenhum repositório foi autorizado para este projeto.'))
  const mobile = await desktop.newPage()
  await mobile.setViewportSize({width: 390, height: 844})
  mobile.on('pageerror', error => failures.push(error.message))
  await mobile.goto(origin + '/#/atlas/memory')
  await expectVisible(mobile.getByRole('button', {name: 'Pesquisar', exact: true}))
  await mobile.getByRole('button', {name: 'Menu', exact: true}).click()
  await mobile.getByRole('link', {name: 'Branch Intelligence', exact: true}).click()
  await expectVisible(mobile.getByRole('heading', {name: 'Branch Intelligence', exact: true}))
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
  assert.deepEqual(failures, [])
  console.log('Navegador: associação, links, histórico, exportação, diffs, aprovação, recarga, troca de projeto, tema e menu móvel verificados.')
} catch (error) {
  console.error('Tela:', await page?.title(), 'Alertas:', await page?.getByRole('alert').allTextContents(), 'Erros:', failures)
  throw error
} finally {
  await browser.close()
  await new Promise(resolve => server.close(resolve))
}
