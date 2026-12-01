// Modo central pela interface. Os testes compartilham o mesmo servidor e rodam em ordem.
import {test, expect} from '@playwright/test'
import {seed} from '../dist/model.mjs'

const ORIGIN = 'http://127.0.0.1:8133', CODE = 'codigo-ficticio-e2e-hermes', PASSWORD = 'senha-ficticia-e2e-123'
test.use({baseURL: ORIGIN})
test.describe.configure({mode: 'serial'})

let problems
test.beforeEach(async ({page}) => {
  problems = []
  page.on('pageerror', e => problems.push(e.message))
  // Respostas 401, 403 e 409 esperadas aparecem no console como falha de recurso.
  page.on('console', m => { if (m.type() === 'error' && !/status of (401|403|404|409)/.test(m.text())) problems.push(m.text()) })
  page.on('dialog', d => { problems.push('diálogo inesperado: ' + d.message()); d.dismiss() })
})
test.afterEach(() => { expect(problems).toEqual([]) })

const act = (page, name, value) => page.locator('[data-act="' + name + '"]' + (value === undefined ? '' : '[data-val="' + value + '"]')).first()
const hz = (page, name) => page.locator('[data-hz="' + name + '"]').first()
const central = page => page.evaluate(async () => (await fetch('/api/hermes/state', {headers: {'X-Atlas-Request': '1'}})).json())
async function enter(page, route = 'atlas/overview') {
  await page.goto('/#/' + route)
  await page.getByLabel('Usuário').fill('dona')
  await page.getByLabel('Senha').fill(PASSWORD)
  await page.getByRole('button', {name: 'Entrar'}).click()
  await expect(page.locator('.content')).not.toBeEmpty()
}
const saved = page => expect(page.locator('#hz-state')).toHaveText('Sincronizado')

const browserCopy = (() => {
  const state = seed()
  state.nodes.find(n => n.id === 'atlas-6').title = 'Título editado neste navegador <img src=x onerror=alert(1)>'
  return JSON.stringify(state)
})()

test('primeiro acesso cria a conta, migra os dados do navegador com prévia e preserva a origem', async ({page}) => {
  await page.goto('/')
  await page.evaluate(copy => localStorage.setItem('atlas-v2', copy), browserCopy)
  await page.reload()
  await expect(page.getByRole('heading', {name: 'Primeiro acesso'})).toBeVisible()
  await page.getByLabel('Código de configuração').fill('errado')
  await page.getByLabel('Usuário').fill('dona')
  await page.getByLabel('Nome de exibição').fill('Dona <script>alert(1)</script>')
  await page.getByLabel('Senha (mínimo 12 caracteres)').fill(PASSWORD)
  await page.getByRole('button', {name: 'Criar conta e entrar'}).click()
  await expect(page.getByRole('alert')).toContainText('Código de configuração incorreto')
  // REM-004: a falha intermitente deste passo não deixou rastro. Se voltar, o erro traz as requisições do
  // modo central e o estado dos campos, para distinguir "não enviado" de "enviado e sem resposta".
  const traffic = [], started = Date.now(), at = () => (Date.now() - started) + ' ms'
  page.on('request', r => { if (r.url().includes('/api/hermes/')) traffic.push(at() + ' → ' + r.method() + ' ' + new URL(r.url()).pathname) })
  page.on('response', r => { if (r.url().includes('/api/hermes/')) traffic.push(at() + ' ← ' + r.status() + ' ' + new URL(r.url()).pathname) })
  page.on('requestfailed', r => traffic.push(at() + ' ✕ ' + new URL(r.url()).pathname + ' ' + r.failure()?.errorText))
  page.on('framenavigated', f => { if (f === page.mainFrame()) traffic.push(at() + ' navegação') })
  await page.getByLabel('Código de configuração').fill(CODE)
  await page.getByLabel('Usuário').fill('dona')
  await page.getByLabel('Senha (mínimo 12 caracteres)').fill(PASSWORD)
  await page.getByRole('button', {name: 'Criar conta e entrar'}).click()
  traffic.push(at() + ' clique concluído')
  try {
    await expect(page.getByRole('heading', {name: 'Começar', exact: true})).toBeVisible()
  } catch (error) {
    const fields = await page.evaluate(() => [...document.querySelectorAll('form[data-hz-form] input')].map(i => i.name + ': ' + (i.value ? 'preenchido' : 'vazio') + (i.checkValidity() ? '' : ' (inválido: ' + i.validationMessage + ')'))).catch(e => ['indisponível: ' + e.message])
    error.message += '\n[REM-004] tráfego: ' + JSON.stringify(traffic) + '\n[REM-004] campos: ' + JSON.stringify(fields)
    throw error
  }
  await hz(page, 'migration-browser').click()
  await expect(page.getByText('Nenhum registro incompatível.')).toBeVisible()
  await expect(page.locator('table.datatable tbody tr')).toHaveCount(4)
  expect((await central(page)).state.projects).toHaveLength(0)
  await page.getByRole('button', {name: 'Aplicar migração'}).click()
  await expect(page.locator('.project')).toHaveCount(4)
  await saved(page)
  expect((await central(page)).state.nodes.find(n => n.id === 'atlas-6').title).toContain('Título editado neste navegador')
  await page.goto('/#/atlas/road/atlas-6')
  await expect(page.locator('h1')).toContainText('<img src=x')
  expect(await page.evaluate(() => localStorage.getItem('atlas-v2'))).toBe(browserCopy)
})

test('uma alteração é gravada no servidor e permanece após recarregar e entrar de novo', async ({page}) => {
  await enter(page, 'atlas/road/atlas-16')
  await act(page, 'new-form', 'decision').click()
  await page.fill('#newform [name="title"]', 'Decisão gravada no Hermes')
  await page.locator('#newform button.primary').click()
  await saved(page)
  await expect.poll(async () => (await central(page)).state.decisions.some(d => d.title === 'Decisão gravada no Hermes')).toBe(true)
  await page.reload()
  await saved(page)
  // O modo central não grava o estado no navegador.
  expect(await page.evaluate(() => localStorage.getItem('atlas-v2'))).toBeNull()
  await page.goto('/#/atlas/hermes')
  await hz(page, 'logout').click()
  await expect(page.getByRole('heading', {name: 'Entrar'})).toBeVisible()
  expect(await page.evaluate(async () => (await fetch('/api/hermes/state', {headers: {'X-Atlas-Request': '1'}})).status)).toBe(401)
})

test('a importação demonstrativa do GitHub é feita pelo servidor e pode ser sincronizada de novo', async ({page}) => {
  await enter(page, 'atlas/settings')
  await act(page, 'wizard').click()
  await act(page, 'wizard-demo').click()
  await act(page, 'wizard-project').click()
  await expect(page.locator('[data-fieldmap="progress"]')).toBeVisible()
  await act(page, 'wizard-confirm').click()
  await expect(page).toHaveURL(/#\/gh-[^/]+\/overview/)
  const project = /#\/(gh-[^/]+)/.exec(page.url())[1]
  await page.goto('/#/' + project + '/settings')
  await act(page, 'resync').click()
  await expect(page.locator('#toast')).toContainText('Sincronização concluída: 0 novos')
  await page.goto('/#/' + project + '/hermes')
  await expect(page.getByRole('row', {name: /Farol/}).first()).toContainText('Concluída')
})

test('edições concorrentes do mesmo campo aparecem como conflito e podem ser resolvidas', async ({page, browser}) => {
  const other = await (await browser.newContext({baseURL: ORIGIN})).newPage()
  other.on('pageerror', e => problems.push(e.message))
  await enter(page, 'atlas/road/atlas-16')
  await enter(other, 'atlas/road/atlas-16')
  const edit = async (tab, weight) => {
    await tab.locator('[data-act="edit"]').first().click()
    await tab.locator('#editform [name="weight"]').fill(String(weight))
  }
  await edit(page, 5)
  await edit(other, 9)
  await page.locator('#editform button.primary').click()
  await saved(page)
  await other.locator('#editform button.primary').click()
  await expect(other.locator('#hz-state')).toHaveText('Conflito para resolver')
  const weight = async tab => (await central(tab)).state.nodes.find(n => n.id === 'atlas-16').weight
  expect(await weight(other)).toBe(5)
  await other.goto('/#/atlas/hermes')
  await expect(other.getByRole('heading', {name: 'Conflitos (1)'})).toBeVisible()
  await expect(other.getByRole('row', {name: /weight/})).toContainText('9')
  await hz(other, 'conflict-reapply').click()
  await expect(other.getByRole('heading', {name: 'Conflitos (0)'})).toBeVisible()
  expect(await weight(other)).toBe(9)
  await other.context().close()
})

test('sessões, contas, dispositivos e recuperação pela área Infraestrutura', async ({page, browser}) => {
  const second = await (await browser.newContext({baseURL: ORIGIN})).newPage()
  await enter(second)
  await enter(page, 'atlas/hermes')
  await expect(page.getByRole('heading', {name: 'Conta e sessões'})).toBeVisible()
  await hz(page, 'revoke-others').click()
  await expect(page.locator('.hz table').filter({hasText: 'esta sessão'}).locator('tbody tr')).toHaveCount(1)
  expect(await second.evaluate(async () => (await fetch('/api/hermes/state', {headers: {'X-Atlas-Request': '1'}})).status)).toBe(401)
  await second.context().close()
  await page.getByText('Criar conta', {exact: true}).first().click()
  const form = page.locator('form[data-hz-form="user"]')
  await form.getByLabel('Usuário').fill('olga')
  await form.getByLabel('Senha inicial (pessoas)').fill(PASSWORD)
  await form.getByRole('button', {name: 'Criar conta'}).click()
  const member = page.locator('form[data-hz-form="member"]')
  await member.getByLabel('Conta').selectOption({label: 'olga'})
  await member.getByLabel('Papel').selectOption('observer')
  await member.getByRole('button', {name: 'Dar acesso'}).click()
  await expect(page.getByRole('row', {name: /olga.*Observador/})).toBeVisible()
  await hz(page, 'pair-device').click()
  await expect(page.getByText(/npm run bridge -- pair http:\/\/127\.0\.0\.1:8133/)).toBeVisible()
  await hz(page, 'server-backup').click()
  await expect(page.getByText(/Cópia criada: hermes-manual/)).toBeVisible()

  const observer = await (await browser.newContext({baseURL: ORIGIN})).newPage()
  observer.on('pageerror', e => problems.push(e.message))
  await observer.goto('/#/atlas/road/atlas-16')
  await observer.getByLabel('Usuário').fill('olga')
  await observer.getByLabel('Senha').fill(PASSWORD)
  await observer.getByRole('button', {name: 'Entrar'}).click()
  await expect(observer.locator('#project option')).toHaveCount(1)
  await observer.locator('[data-act="edit"]').first().click()
  await observer.locator('#editform [name="weight"]').fill('2')
  await observer.locator('#editform button.primary').click()
  await expect(observer.locator('#toast')).toContainText('somente leitura')
  await observer.goto('/#/atlas/hermes')
  await expect(observer.getByRole('heading', {name: 'Acesso ao projeto'})).toBeVisible()
  await expect(observer.getByRole('heading', {name: /Local Bridge/})).toHaveCount(0)
  await observer.context().close()
})

for (const width of [320, 390, 768, 1366]) {
  test('Infraestrutura e entrada sem rolagem horizontal em ' + width + ' px', async ({page}) => {
    await page.setViewportSize({width, height: 800})
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
    await page.goto('/')
    await expect(page.getByRole('heading', {name: 'Entrar'})).toBeVisible()
    expect(await fits()).toBe(true)
    await enter(page, 'atlas/hermes')
    await expect(page.getByRole('heading', {name: 'Migração e recuperação'})).toBeVisible()
    expect(await fits()).toBe(true)
    await page.getByRole('button', {name: 'Alternar tema'}).click()
    expect(await fits()).toBe(true)
  })
}
