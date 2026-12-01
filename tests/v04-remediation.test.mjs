// Regressões da operação V04-REMEDIATION. Cada teste cita o achado (REM-NNN) do checkpoint da operação.
import assert from 'node:assert/strict'
import test from 'node:test'
import {sameFile} from '../server/memory/paths.mjs'

const stats = (dev, ino, size = 4) => ({dev, ino, size})

test('REM-002: identidade do arquivo aberto aceita dev 0 do stat por caminho só no Windows', () => {
  // Node 22.13 no Windows: stat/lstat por caminho devolvem dev 0; o fstat do descritor traz o volume real.
  assert.equal(sameFile(stats(0, 77), stats(279188720, 77), 'win32'), true)
  assert.equal(sameFile(stats(279188720, 77), stats(279188720, 77), 'win32'), true)
})

test('REM-002: a troca do arquivo entre a verificação e a abertura continua rejeitada', () => {
  for (const platform of ['win32', 'linux', 'darwin']) {
    assert.equal(sameFile(stats(0, 77), stats(279188720, 78), platform), false, 'inode diferente em ' + platform)
    assert.equal(sameFile(stats(5, 77), stats(6, 77), platform), false, 'volume diferente em ' + platform)
    assert.equal(sameFile(stats(5, 77, 4), stats(5, 77, 5), platform), false, 'tamanho diferente em ' + platform)
  }
  // Fora do Windows, dev 0 não é tratado como desconhecido.
  assert.equal(sameFile(stats(0, 77), stats(279188720, 77), 'linux'), false)
})

// REM-009: a reaplicação de um conflito roda com a autoridade de quem resolve. Na detecção, a autorização
// vê o registro mesclado sem os campos em conflito; por isso o envio de outra pessoa não pode ser reaplicado.
test('REM-009: administrador não reaplica com a própria autoridade o conflito enviado por um colaborador', async t => {
  const {startHermes} = await import('./helpers/v04-http.mjs')
  const {decideApproval} = await import('../dist/domain/ops.mjs')
  const hermes = await startHermes(t)
  const worker = await hermes.member('caio', {atlas: 'collaborator'}), admin = await hermes.member('ada', {atlas: 'admin'})
  const stale = (await worker('/api/hermes/state')).json
  const key = 'approvals\natlas\natlas-ap', before = stale.state.approvals.find(a => a.id === 'atlas-ap').status
  assert.equal((await hermes.change(admin, s => decideApproval(s, 'atlas-ap', 'Solicitar revisão', 'ajustar'))).status, 200)
  // O colaborador, com a versão antiga, tenta aprovar: o campo "status" entra em conflito.
  const sent = await worker('/api/hermes/changes', {body: {opId: 'rem-009-' + Math.random(), epoch: stale.epoch,
    ops: [{type: 'update', collection: 'approvals', project: 'atlas', key: 'atlas-ap', base: stale.versions[key], fields: {status: {before, after: 'Aprovada'}}}]}})
  assert.equal(sent.status, 409)
  const [conflict] = (await admin('/api/hermes/conflicts')).json.conflicts
  assert.ok(conflict, 'o conflito aparece para quem escreve no projeto')
  const reapplied = await admin('/api/hermes/conflicts/' + conflict.id, {body: {choice: 'reapply'}})
  assert.equal(reapplied.status, 403)
  assert.notEqual((await hermes.owner('/api/hermes/state')).json.state.approvals.find(a => a.id === 'atlas-ap').status, 'Aprovada')
  // O próprio autor reaplica sob a própria autoridade e continua impedido de aprovar.
  assert.equal((await worker('/api/hermes/conflicts/' + conflict.id, {body: {choice: 'reapply'}})).status, 403)
  assert.notEqual((await hermes.owner('/api/hermes/state')).json.state.approvals.find(a => a.id === 'atlas-ap').status, 'Aprovada')
  // Descartar continua permitido a quem escreve no projeto: mantém o que está no servidor.
  assert.equal((await admin('/api/hermes/conflicts/' + conflict.id, {body: {choice: 'discard'}})).status, 200)
})

test('REM-009: a interface só oferece reaplicar ao autor do conflito', async () => {
  const {hermesView} = await import('../dist/features/hermes/view.mjs')
  const conflict = (id, userId) => ({id, userId, project: 'atlas', collection: 'approvals', key: 'atlas-ap', at: '2026-11-30T00:00:00Z', details: {reason: 'campo alterado em paralelo', fields: {status: {base: 'a', theirs: 'b', mine: 'c'}}}})
  const html = hermesView({user: {id: 'usr-eu', displayName: 'Eu', username: 'eu'}, role: 'admin', project: 'atlas', githubMode: 'demo', projectName: id => id,
    connection: {phase: 'saved', revision: 1}, sessions: [], sync: [], conflicts: [conflict('conf-meu', 'usr-eu'), conflict('conf-outro', 'usr-outra')]})
  assert.match(html, /data-hz="conflict-reapply" data-val="conf-meu"/)
  assert.doesNotMatch(html, /data-hz="conflict-reapply" data-val="conf-outro"/)
  assert.match(html, /data-hz="conflict-discard" data-val="conf-outro"/)
  assert.match(html, /enviado por outra conta/)
})
