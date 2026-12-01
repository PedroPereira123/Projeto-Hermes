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

// REM-010: checkpoints e sessões de agente encerradas são registros históricos. Excluí-los já exigia
// aprovação, mas alterá-los era livre para qualquer papel que escreve, inclusive a identidade de agente.
test('REM-010: checkpoint e sessão de agente encerrada não são reescritos por quem não aprova', async t => {
  const {startHermes} = await import('./helpers/v04-http.mjs')
  const hermes = await startHermes(t)
  const worker = await hermes.member('caio', {atlas: 'collaborator'}), admin = await hermes.member('ada', {atlas: 'admin'})
  const state = (await worker('/api/hermes/state')).json.state
  const snapshot = state.snapshots.find(s => s.p === 'atlas'), finished = state.agentRuns.find(r => r.p === 'atlas' && r.state !== 'started')
  assert.ok(snapshot && finished, 'a semente traz checkpoint e sessão encerrada')
  for (const [name, mutate] of [
    ['rótulo do checkpoint', s => { s.snapshots.find(x => x.id === snapshot.id).label = 'reescrito' }],
    ['métricas do checkpoint', s => { s.snapshots.find(x => x.id === snapshot.id).metrics = {} }],
    ['handoff da sessão encerrada', s => { s.agentRuns.find(x => x.id === finished.id).handoff = 'reescrito' }],
    ['estado da sessão encerrada', s => { s.agentRuns.find(x => x.id === finished.id).state = 'started' }]
  ]) assert.equal((await hermes.change(worker, mutate)).status, 403, name)
  const after = (await hermes.owner('/api/hermes/state')).json.state
  assert.deepEqual(after.snapshots.find(x => x.id === snapshot.id), snapshot)
  assert.deepEqual(after.agentRuns.find(x => x.id === finished.id), finished)
  // Quem aprova ainda corrige, e o colaborador continua criando checkpoints e sessões novas.
  assert.equal((await hermes.change(admin, s => { s.snapshots.find(x => x.id === snapshot.id).label = 'corrigido pela administração' })).status, 200)
  assert.equal((await hermes.change(worker, s => { s.snapshots.push({id: 'snap-rem-010', p: 'atlas', label: 'novo', date: '2026-11-30', kind: 'manual', metrics: {}, nodes: []}) })).status, 200)
})

test('REM-010: sessão de agente em andamento continua editável até ser encerrada', async t => {
  const {startHermes} = await import('./helpers/v04-http.mjs')
  const hermes = await startHermes(t)
  const worker = await hermes.member('caio', {atlas: 'collaborator'})
  const run = {id: 'run-rem-010', p: 'atlas', agent: 'claude', node: 'atlas-6', start: '2026-11-30T00:00:00Z', end: null, state: 'started', objective: 'o', context: [], actions: [], artifacts: [], errors: [], evidence: [], handoff: null}
  assert.equal((await hermes.change(worker, s => { s.agentRuns.push(run) })).status, 200)
  assert.equal((await hermes.change(worker, s => { Object.assign(s.agentRuns.find(x => x.id === run.id), {state: 'finished', end: '2026-11-30T01:00:00Z', handoff: 'feito'}) })).status, 200)
  assert.equal((await hermes.change(worker, s => { s.agentRuns.find(x => x.id === run.id).handoff = 'reescrito' })).status, 403)
})

// REM-011 (meta-auditoria): testes que faltavam para defesas que sobreviveram a mutações controladas.
// Cada teste cita a mutação que passou sem ser detectada (ver CHECKPOINT_V04_REMEDIATION, bloco 4).

test('REM-011/M22: conflito com envio em vários projetos não aparece a quem escreve em só um deles', async t => {
  const {startHermes} = await import('./helpers/v04-http.mjs')
  const hermes = await startHermes(t)
  const orionOnly = await hermes.member('olga', {orion: 'collaborator'})
  const stale = (await hermes.owner('/api/hermes/state')).json
  assert.equal((await hermes.change(hermes.owner, s => { s.nodes.find(n => n.id === 'atlas-6').priority = 4 })).status, 200)
  const before = stale.state.nodes.find(n => n.id === 'atlas-6').priority
  const ops = [
    {type: 'update', collection: 'nodes', project: 'atlas', key: 'atlas-6', base: stale.versions['nodes\natlas\natlas-6'], fields: {priority: {before, after: 1}}},
    {type: 'update', collection: 'nodes', project: 'orion', key: 'orion-1', base: stale.versions['nodes\norion\norion-1'], fields: {weight: {before: stale.state.nodes.find(n => n.id === 'orion-1').weight, after: 9}}}
  ]
  assert.equal((await hermes.owner('/api/hermes/changes', {body: {opId: 'rem-011-m22', epoch: stale.epoch, ops}})).status, 409)
  const [conflict] = (await hermes.owner('/api/hermes/conflicts')).json.conflicts
  assert.ok(conflict)
  assert.deepEqual((await orionOnly('/api/hermes/conflicts')).json.conflicts, [])
  assert.equal((await orionOnly('/api/hermes/conflicts/' + conflict.id, {body: {choice: 'discard'}})).status, 404)
})

test('REM-011/M23: cada padrão conhecido de segredo é ocultado', async () => {
  const {redact, MARK} = await import('../dist/domain/redact.mjs')
  // Montados em partes para que o próprio repositório não contenha os padrões.
  const samples = {
    github: 'gh' + 'p_' + 'a'.repeat(36), githubPat: 'github' + '_pat_' + 'b'.repeat(30), openai: 's' + 'k-' + 'c'.repeat(30),
    notion: 'secret' + '_' + 'd'.repeat(40), notionNtn: 'nt' + 'n_' + 'e'.repeat(40), aws: 'AK' + 'IA' + 'F'.repeat(16),
    jwt: 'ey' + 'J' + 'g'.repeat(12) + '.' + 'h'.repeat(12) + '.' + 'i'.repeat(12), slack: 'xo' + 'xb-' + 'j'.repeat(20),
    google: 'AI' + 'za' + 'k'.repeat(35), stripe: 's' + 'k_live_' + 'l'.repeat(20), npm: 'np' + 'm_' + 'm'.repeat(36),
    key: '-----BEGIN ' + 'PRIVATE KEY-----\nAAAA\n-----END ' + 'PRIVATE KEY-----'
  }
  for (const [name, value] of Object.entries(samples)) {
    const result = redact('antes ' + value + ' depois')
    assert.ok(result.includes(MARK), name)
    assert.ok(!result.includes(value), name)
  }
  assert.equal(redact('const token = obter()'), 'const token = obter()')
})

test('REM-011/M26: documento do worktree que não pode ser lido aparece como indisponível, não some', async t => {
  const {mkdtemp, mkdir, writeFile, rm} = await import('node:fs/promises')
  const os = await import('node:os'), path = await import('node:path')
  const {createLocalVault} = await import('../server/memory/local.mjs')
  const root = await mkdtemp(path.join(os.tmpdir(), 'atlas-rem-011-'))
  t.after(() => rm(root, {recursive: true, force: true}))
  await mkdir(path.join(root, 'vault'))
  await writeFile(path.join(root, 'vault', 'a.md'), '# A\n')
  await writeFile(path.join(root, 'vault', 'binario.md'), Buffer.from([0x23, 0x00, 0x41]))
  const result = await (await createLocalVault(root, ['vault'])).refresh()
  assert.deepEqual(result.documents.map(d => d.path), ['vault/a.md'])
  assert.deepEqual(result.unavailable, [{path: 'vault/binario.md', state: 'unavailable'}])
})

test('REM-011/M29: o identificador de envio de outra conta não faz a alteração sumir como duplicada', async t => {
  const {temporaryRepository, client} = await import('./helpers/v04.mjs')
  const {repo} = await temporaryRepository(t)
  const {diffStates} = await import('../dist/domain/changes.mjs')
  const send = (userId, priority) => {
    const loaded = repo.loadState(), next = structuredClone(loaded.state)
    next.nodes.find(n => n.id === 'atlas-6').priority = priority
    return repo.applyChanges({opId: 'mesmo-id', epoch: loaded.epoch, ops: diffStates(loaded.state, next, loaded.versions), userId})
  }
  assert.equal(send('usr-a', 4).status, 'applied')
  assert.equal(send('usr-a', 4).status, 'duplicate')
  assert.equal(send('usr-b', 2).status, 'invalid')
  assert.ok(client)
})

// REM-014 (homologação real, 2026-12-01): uma ressincronização sem nenhuma mudança na origem regrava
// sync.lastSeen em todos os nós importados. No modo central isso cria uma versão nova de cada nó e cerca de
// uma linha de "changes" por item a cada execução (62 itens: +67 linhas por sincronização na sandbox).
// Corrigir exige decidir o que "Última consulta" significa por item; até essa decisão o teste fica como
// pendente ("todo"): roda em toda execução e aparece no relatório, sem derrubar a suíte.
test('REM-014: ressincronização sem mudanças na origem não altera nenhum nó', {todo: 'aguarda decisão sobre a semântica de "Última consulta" (ver REAUDIT-V04)'}, async () => {
  const {seed} = await import('../dist/model.mjs')
  const {applyImport} = await import('../dist/domain/sync.mjs')
  const {diffStates} = await import('../dist/domain/changes.mjs')
  const {demoSnapshot} = await import('../dist/data/github-demo.mjs')
  const state = seed()
  applyImport(state, {...demoSnapshot(), fetchedAt: '2026-12-01T00:00:00Z'})
  const before = structuredClone(state)
  applyImport(state, {...demoSnapshot(), fetchedAt: '2026-12-01T00:05:00Z'})
  const changedNodes = diffStates(before, state, {}).filter(op => op.collection === 'nodes')
  assert.deepEqual(changedNodes.map(op => Object.keys(op.fields || {})), [])
})
