// Servidor Hermes temporário e um cliente HTTP com cookie próprio. Dados fictícios.
import http from 'node:http'
import {mkdtemp, rm} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {createApp, readConfig} from '../../server/app.mjs'
import {diffStates} from '../../dist/domain/changes.mjs'
import {seed} from '../../dist/model.mjs'

export const SETUP = 'codigo-de-configuracao-de-teste', PASSWORD = 'senha-ficticia-longa-1'

export async function startHermes(t, {env = {}, options = {}, seeded = true} = {}) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'hermes-http-'))
  const config = {...readConfig({ATLAS_DATA_DIR: directory, ...env}), setupCode: SETUP, scryptCost: 1024}
  const server = createApp(config, options)
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const port = server.address().port
  t.after(async () => {
    server.closeAllConnections()
    await new Promise(resolve => server.close(resolve))
    server.hermes?.close()
    await rm(directory, {recursive: true, force: true})
  })

  // http.request permite forjar Host e Origin, o que o fetch não deixa.
  function agent() {
    let cookie = ''
    const call = (route, {method, body, headers = {}} = {}) => new Promise((resolve, reject) => {
      const payload = body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)
      const req = http.request({host: '127.0.0.1', port, path: route, method: method || (payload === undefined ? 'GET' : 'POST'), headers: {'x-atlas-request': '1', ...(cookie ? {cookie} : {}), ...(payload === undefined ? {} : {'content-type': 'application/json', 'content-length': Buffer.byteLength(payload)}), ...headers}}, res => {
        let text = ''
        res.on('data', chunk => text += chunk)
        res.on('end', () => {
          const set = res.headers['set-cookie']?.[0]
          if (set) cookie = set.split(';')[0].endsWith('=') ? '' : set.split(';')[0]
          let json = null
          try { json = JSON.parse(text) } catch {}
          resolve({status: res.statusCode, headers: res.headers, text, json})
        })
      })
      req.on('error', reject)
      req.end(payload)
    })
    call.cookie = () => cookie
    call.setCookie = value => { cookie = value }
    return call
  }

  const owner = agent()
  const created = await owner('/api/hermes/setup', {body: {code: SETUP, username: 'dona', password: PASSWORD, displayName: 'Pessoa Proprietária'}})
  if (created.status !== 200) throw Error('setup falhou: ' + created.text)
  if (seeded) {
    const replaced = await owner('/api/hermes/replace', {body: {demo: true}})
    if (replaced.status !== 200) throw Error('semente falhou: ' + replaced.text)
  }

  async function member(username, roles) {
    const user = await owner('/api/hermes/users', {body: {username, password: PASSWORD, displayName: username, kind: 'human'}})
    if (user.status !== 200) throw Error('usuário: ' + user.text)
    for (const [project, role] of Object.entries(roles)) {
      const result = await owner('/api/hermes/members', {body: {project, userId: user.json.user.id, role}})
      if (result.status !== 200) throw Error('papel: ' + result.text)
    }
    const session = agent()
    await session('/api/hermes/login', {body: {username, password: PASSWORD}})
    return Object.assign(session, {userId: user.json.user.id})
  }

  let count = 0
  // Lê o estado como a interface, altera uma cópia e envia a diferença.
  async function change(session, mutate, {target = null} = {}) {
    const loaded = (await session('/api/hermes/state')).json
    const next = structuredClone(loaded.state)
    // Para forjar alterações em projetos que o usuário não vê, parte da semente.
    const base = target ? seed() : loaded.state
    const draft = target ? structuredClone(base) : next
    mutate(draft)
    return session('/api/hermes/changes', {body: {opId: 'http-' + (++count), epoch: loaded.epoch, ops: diffStates(base, draft, loaded.versions)}})
  }

  return {server, port, directory, config, agent, owner, member, change}
}
