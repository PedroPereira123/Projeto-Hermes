import {test, expect} from '@playwright/test'
import {once} from 'node:events'
import {createApp, readConfig} from '../server/app.mjs'
import {seed} from '../dist/model.mjs'
import {applyImport} from '../dist/domain/sync.mjs'
import {demoSnapshot} from '../dist/data/github-demo.mjs'

let server, origin
test.beforeAll(async () => {
  server = createApp(readConfig({}))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  origin = 'http://127.0.0.1:' + server.address().port
})
test.afterAll(async () => { await new Promise(resolve => server.close(resolve)) })
const act = (page, name) => page.locator('[data-act="' + name + '"]').first()
const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem('atlas-v2')))

for (const replacement of ['demonstração', 'backup']) {
  test('COD-AUD-011: resposta antiga não recria projeto após restaurar ' + replacement, async ({page}) => {
    const state = seed(), snapshot = demoSnapshot()
    snapshot.origin = 'github'
    const {projectId: p} = applyImport(state, snapshot)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(origin)
    await page.evaluate(s => localStorage.setItem('atlas-v2', JSON.stringify(s)), state)
    await page.goto(origin + '/#/' + p + '/settings')
    await page.reload()

    // Sinaliza o fim do processamento JSON numa tarefa posterior às continuações
    // da aplicação, sem depender de um atraso fixo para detectar a corrida.
    await page.evaluate(() => {
      const json = Response.prototype.json
      Response.prototype.json = async function () {
        const result = await json.call(this)
        if (this.url.endsWith('/api/integrations/github/sync')) setTimeout(() => { window.auditSyncConsumed = true }, 0)
        return result
      }
    })
    let release
    const held = new Promise(resolve => { release = resolve })
    let intercepted
    const started = new Promise(resolve => { intercepted = resolve })
    await page.route('**/api/integrations/github/sync', async route => {
      intercepted()
      await held
      await route.fulfill({json: snapshot})
    })
    await act(page, 'resync').click()
    await started
    if (replacement === 'demonstração') {
      await act(page, 'reset').click()
      await act(page, 'reset-confirm').click()
    } else {
      const backup = {format: 'atlas-backup', version: 2, state: seed()}
      await page.setInputFiles('#importfile', {name: 'backup-auditoria.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup))})
      await act(page, 'import-confirm').click()
    }
    expect((await stored(page)).projects.some(x => x.id === p)).toBe(false)
    const restored = await stored(page)
    release()
    await page.waitForFunction(() => window.auditSyncConsumed === true)
    expect(await stored(page)).toEqual(restored)
    expect((await stored(page)).projects.some(x => x.id === p)).toBe(false)
    await page.reload()
    expect((await stored(page)).projects.some(x => x.id === p)).toBe(false)
    expect(errors).toEqual([])
  })
}
