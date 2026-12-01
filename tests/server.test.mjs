import {describe, test, before, after} from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {createApp, readConfig} from '../server/app.mjs'
import {fixtureFetch} from './fixtures/github.mjs'

const TOKEN = 'ghp_SEGREDO_DE_TESTE', KEY = 'chave-local-de-teste-123'
const env = {ATLAS_GITHUB_MODE: 'readonly', GITHUB_TOKEN: TOKEN, ATLAS_ACCESS_KEY: KEY, ATLAS_GITHUB_ALLOWED_OWNERS: 'acme'}
let server, port, cookie

// http.request permite forjar o cabeçalho Host, o que o fetch não deixa.
const call = (path, {method = 'GET', headers = {}, body} = {}) => new Promise((resolve, reject) => {
  const req = http.request({host: '127.0.0.1', port, path, method, headers: {'x-atlas-request': '1', ...headers}}, res => {
    let text = ''
    res.on('data', c => text += c)
    res.on('end', () => resolve({status: res.statusCode, headers: res.headers, text, json: () => JSON.parse(text)}))
  })
  req.on('error', reject)
  req.end(body)
})

// Os ganchos ficam dentro da suíte: no Node 20.6, um after() na raiz só roda quando o laço de eventos
// esvazia, e o servidor aberto impedia isso: o processo de teste nunca terminava.
describe('servidor local', () => {
  before(async () => {
    server = createApp(readConfig(env), {fetch: fixtureFetch()})
    await new Promise(r => server.listen(0, '127.0.0.1', r))
    port = server.address().port
  })
  after(() => server.close())

  test('modo real recusa host fora do loopback e falta de token', () => {
    assert.throws(() => readConfig({...env, ATLAS_HOST: '0.0.0.0'}))
    assert.throws(() => readConfig({ATLAS_GITHUB_MODE: 'readonly'}))
    assert.throws(() => readConfig({ATLAS_GITHUB_MODE: 'readwrite'}))
    assert.equal(readConfig({}).mode, 'demo')
  })
  test('status é público e não contém segredos', async () => {
    const r = await call('/api/integrations/github/status')
    assert.equal(r.status, 200); assert.equal(r.json().mode, 'readonly'); assert.equal(r.json().authenticated, false)
    assert.ok(!r.text.includes(TOKEN) && !r.text.includes(KEY))
  })
  test('rotas privadas exigem sessão, cabeçalho, origem e host locais', async () => {
    assert.equal((await call('/api/integrations/github/repositories')).status, 401)
    assert.equal((await call('/api/integrations/github/status', {headers: {host: 'mal.test'}})).status, 403)
    assert.equal((await call('/api/integrations/github/status', {headers: {origin: 'https://mal.test'}})).status, 403)
    assert.equal((await call('/api/integrations/github/status', {headers: {'x-atlas-request': ''}})).status, 403)
    assert.equal((await call('/api/session', {method: 'POST', body: JSON.stringify({key: 'errada'})})).status, 401)
  })
  test('sessão válida usa cookie HttpOnly e permite leitura', async () => {
    const r = await call('/api/session', {method: 'POST', body: JSON.stringify({key: KEY})})
    assert.equal(r.status, 200)
    const header = r.headers['set-cookie'][0]
    assert.match(header, /HttpOnly/); assert.match(header, /SameSite=Strict/); assert.ok(!header.includes(KEY))
    cookie = header.split(';')[0]
    const repos = await call('/api/integrations/github/repositories', {headers: {cookie}})
    assert.equal(repos.status, 200); assert.equal(repos.json().repositories.length, 1); assert.ok(!repos.text.includes(TOKEN))
    assert.equal((await call('/api/integrations/github/capabilities', {headers: {cookie}})).json().writeEnabled, false)
  })
  test('lista, consulta e sincroniza; proprietário fora da lista é negado', async () => {
    const headers = {cookie}
    assert.equal((await call('/api/integrations/github/projects?owner=acme&type=organization', {headers})).json().projects.length, 1)
    assert.equal((await call('/api/integrations/github/projects?owner=outro', {headers})).status, 403)
    assert.equal((await call('/api/integrations/github/projects/PVT_1', {headers})).json().project.nodeId, 'PVT_1')
    const sync = await call('/api/integrations/github/sync', {method: 'POST', headers, body: JSON.stringify({projectId: 'PVT_1'})})
    assert.equal(sync.status, 200); assert.equal(sync.json().items.length, 4)
  })
  test('não há rota de escrita e entradas inválidas são recusadas', async () => {
    assert.equal((await call('/api/integrations/github/issues', {method: 'POST', headers: {cookie}, body: '{}'})).status, 404)
    assert.equal((await call('/api/integrations/github/sync', {method: 'POST', headers: {cookie}, body: '{"projectId":"a b"}'})).status, 400)
    assert.equal((await call('/api/integrations/github/sync', {method: 'POST', headers: {cookie}, body: 'x'.repeat(20000)})).status, 413)
  })
  test('arquivos estáticos sem escapar da pasta pública', async () => {
    const home = await call('/')
    assert.equal(home.status, 200); assert.match(home.headers['content-security-policy'], /default-src 'self'/)
    assert.equal((await call('/manual/README.md')).status, 200)
    for (const path of ['/../server/app.mjs', '/%2e%2e/%2e%2e/package.json', '/..%5cserver%5capp.mjs', '/.env', '/%00']) assert.equal((await call(path)).status, 404, path)
  })
  test('tentativas repetidas de sessão são limitadas', async () => {
    let last
    for (let i = 0; i < 12; i++) last = await call('/api/session', {method: 'POST', body: '{"key":"x"}'})
    assert.equal(last.status, 429)
  })
})
