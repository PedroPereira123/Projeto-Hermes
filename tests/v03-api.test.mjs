import assert from 'node:assert/strict'
import {once} from 'node:events'
import http from 'node:http'
import test from 'node:test'
import {createApp, readConfig} from '../server/app.mjs'

test('Atlas Memory recusa host externo e exige a sessão local mesmo no modo GitHub demo', async t => {
  const key = 'fixture-atlas-key-123'
  assert.throws(() => readConfig({ATLAS_HOST: '0.0.0.0', ATLAS_MEMORY_BINDINGS: '{}'}), /local/)
  const server = createApp(readConfig({ATLAS_MEMORY_BINDINGS: '{}', ATLAS_ACCESS_KEY: key}))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))
  const base = 'http://127.0.0.1:' + server.address().port
  const headers = {'x-atlas-request': '1'}
  const route = base + '/api/memory/sources?project=atlas'
  assert.equal((await fetch(route, {headers})).status, 401)
  const invalidHost = await new Promise((resolve, reject) => {
    http.get(route, {headers: {...headers, host: 'outside.test'}}, response => {
      response.resume()
      resolve(response.statusCode)
    }).on('error', reject)
  })
  assert.equal(invalidHost, 403)
  const session = await fetch(base + '/api/session', {method: 'POST', headers, body: JSON.stringify({key})})
  const cookie = session.headers.get('set-cookie').split(';')[0]
  const result = await fetch(route, {headers: {...headers, cookie}})
  assert.deepEqual(await result.json(), {sources: []})
  assert.equal((await fetch(base + '/api/memory/git?project=atlas&source=../../', {headers: {...headers, cookie}})).status, 404)
})
