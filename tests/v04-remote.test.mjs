// Fase I: o estado da interface no modo central, contra o servidor real.
import test from 'node:test'
import assert from 'node:assert/strict'
import {startHermes, PASSWORD} from './helpers/v04-http.mjs'
import {createRemoteStore} from '../dist/features/hermes/store.mjs'

const node = (s, id) => s.nodes.find(n => n.id === id)

async function tab(session, extra = {}) {
  const app = {s: null}, messages = []
  const net = {down: false, loseResponse: false, sent: []}
  const request = async (route, {method, body} = {}) => {
    if (net.down) throw new TypeError('sem rede')
    const response = await session('/api/hermes/' + route, {method, body})
    if (route === 'changes') net.sent.push(body)
    if (net.loseResponse) { net.loseResponse = false; throw new TypeError('resposta perdida') }
    return {status: response.status, json: response.json}
  }
  const store = createRemoteStore({request, getState: () => app.s, setState: s => { app.s = s }, notify: event => messages.push(event), retryMs: 10, ...extra})
  await store.load()
  return {app, store, messages, net}
}
const second = async hermes => { const s = hermes.agent(); await s('/api/hermes/login', {body: {username: 'dona', password: PASSWORD}}); return s }

test('grava só a diferença e acumula o que muda durante um envio', async t => {
  const hermes = await startHermes(t)
  const a = await tab(hermes.owner)
  node(a.app.s, 'atlas-6').priority = 4
  const first = a.store.save()
  node(a.app.s, 'atlas-7').weight = 3
  a.store.save()
  await first
  await a.store.idle()
  assert.equal(a.store.status().pending, false)
  const server = (await hermes.owner('/api/hermes/state')).json.state
  assert.deepEqual([node(server, 'atlas-6').priority, node(server, 'atlas-7').weight], [4, 3])
  assert.ok(a.net.sent.every(sent => sent.ops.every(op => op.type !== 'update' || Object.keys(op.fields).length === 1)))
  a.store.save(); await a.store.idle()
  assert.equal(a.net.sent.length <= 2, true, 'sem mudança, nada é enviado')
})

test('duas sessões não se sobrescrevem; o mesmo campo vira conflito e a tela volta ao servidor', async t => {
  const hermes = await startHermes(t)
  const a = await tab(hermes.owner), b = await tab(await second(hermes))
  node(a.app.s, 'atlas-6').priority = 4; await a.store.save()
  node(b.app.s, 'atlas-6').weight = 5; await b.store.save()
  assert.deepEqual([node(b.app.s, 'atlas-6').priority, node(b.app.s, 'atlas-6').weight], [4, 5], 'a segunda sessão recebe o que a primeira fez')
  node(a.app.s, 'atlas-6').weight = 9; await a.store.save()
  assert.equal(a.store.status().phase, 'conflict')
  assert.equal(node(a.app.s, 'atlas-6').weight, 5)
  assert.ok(a.messages.some(m => m.type === 'conflict'))
  assert.equal((await hermes.owner('/api/hermes/conflicts')).json.conflicts.length, 1)
})

test('sem conexão, a alteração fica pendente e é enviada quando a rede volta', async t => {
  const hermes = await startHermes(t)
  const a = await tab(hermes.owner)
  a.net.down = true
  node(a.app.s, 'atlas-6').priority = 4
  a.store.save()
  await new Promise(r => setTimeout(r, 40))
  assert.deepEqual([a.store.status().phase, a.store.status().pending], ['offline', true])
  assert.equal(await a.store.refresh(), false, 'a atualização não pode apagar o que está pendente')
  assert.equal(node(a.app.s, 'atlas-6').priority, 4)
  a.net.down = false
  await a.store.idle()
  assert.equal(node((await hermes.owner('/api/hermes/state')).json.state, 'atlas-6').priority, 4)
})

test('resposta perdida: o reenvio usa o mesmo identificador e não duplica', async t => {
  const hermes = await startHermes(t)
  const a = await tab(hermes.owner)
  a.app.s.links.push({id: 'link-remoto', p: 'atlas', node: 'atlas-6', url: 'https://exemplo.test/r'})
  a.net.loseResponse = true
  a.store.save()
  await a.store.idle()
  assert.equal(new Set(a.net.sent.map(s => s.opId)).size, 1)
  assert.equal(a.app.s.links.filter(l => l.id === 'link-remoto').length, 1)
  assert.equal(a.store.status().phase, 'saved')
})

test('alteração negada ou inválida volta ao estado do servidor com explicação', async t => {
  const hermes = await startHermes(t)
  const observer = await tab(await hermes.member('olga', {atlas: 'observer'}))
  node(observer.app.s, 'atlas-6').priority = 4
  await observer.store.save()
  assert.equal(observer.store.status().phase, 'denied')
  assert.equal(node(observer.app.s, 'atlas-6').priority, 3)
  assert.match(observer.messages.at(-1).message, /somente leitura/)
})

test('a atualização traz mudanças alheias; um estado substituído não é recriado', async t => {
  const hermes = await startHermes(t)
  const a = await tab(hermes.owner), b = await tab(await second(hermes))
  assert.equal(await a.store.refresh(), false)
  node(b.app.s, 'atlas-6').priority = 4; await b.store.save()
  assert.equal(await a.store.refresh(), true)
  assert.equal(node(a.app.s, 'atlas-6').priority, 4)
  await hermes.owner('/api/hermes/replace', {body: {demo: true}})
  node(a.app.s, 'atlas-7').weight = 8
  await a.store.save()
  assert.ok(a.messages.some(m => m.type === 'stale'))
  assert.equal(node(a.app.s, 'atlas-7').weight, 1)
})

test('sessão encerrada interrompe os envios e pede nova entrada', async t => {
  const hermes = await startHermes(t)
  const a = await tab(hermes.owner)
  await hermes.owner('/api/hermes/logout', {body: {}})
  node(a.app.s, 'atlas-6').priority = 4
  await a.store.save()
  assert.equal(a.store.status().phase, 'signed-out')
  assert.ok(a.messages.some(m => m.type === 'signed-out'))
})
