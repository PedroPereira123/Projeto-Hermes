import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {createServer} from 'node:net'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import test from 'node:test'

test('R1: indisponibilidade da porta deve fechar SQLite antes de liberar a trava', {timeout: 15000}, async t => {
  const folder = mkdtempSync(join(tmpdir(), 'hermes-b2r-listen-'))
  t.after(() => rmSync(folder, {recursive: true, force: true, maxRetries: 5, retryDelay: 50}))
  const reserved = createServer()
  reserved.listen(0, '127.0.0.1')
  await once(reserved, 'listening')
  t.after(() => new Promise(resolve => reserved.close(resolve)))
  const trace = join(folder, 'trace.txt')
  const observe = fileURLToPath(new URL('./observar-encerramento.mjs', import.meta.url))
  const server = spawn(process.execPath, ['--import', observe, 'server/index.mjs'], {
    env: {...process.env, ATLAS_DATA_DIR: join(folder, 'data'), ATLAS_PORT: String(reserved.address().port),
      ATLAS_HOST: '127.0.0.1', ATLAS_PERSISTENCE: 'on', ATLAS_GITHUB_MODE: 'demo', B2R_TRACE: trace},
    stdio: ['ignore', 'ignore', 'pipe']
  })
  t.after(() => { if (server.exitCode === null) server.kill() })
  let stderr = ''
  server.stderr.setEncoding('utf8')
  server.stderr.on('data', text => { stderr += text })
  const [status] = await once(server, 'close')
  assert.equal(status, 1, stderr)
  assert.match(stderr, /EADDRINUSE/)
  const events = readFileSync(trace, 'utf8').trim().split('\n')
  assert.ok(events.indexOf('sqlite-fechado') >= 0 &&
    events.indexOf('sqlite-fechado') < events.indexOf('trava-liberada'), JSON.stringify(events))
})
