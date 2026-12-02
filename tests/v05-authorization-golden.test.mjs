// B1 · remediação A-03: autorização por campo, transição, contexto de trava e papel, com expectativas FIXAS.
// - tests/fixtures/v05-authorization-golden.json guarda a decisão esperada (A efetivo, S aceito sem efeito,
//   N negado) para cada papel, em mais de 1.200 casos enumerados a partir do ESQUEMA declarado e dos enums do domínio.
//   O arquivo é uma fotografia revisada: a lista de casos NÃO vem da tabela de permissões, então ampliar ou
//   estreitar um papel num campo, transição ou trava muda o resultado sem mudar o caso e é detectado.
// - As invariantes abaixo são escritas à mão a partir do ADR-V05-001 e não leem a tabela nem a fotografia
//   como oráculo de "o que deveria ser": se a fotografia for regenerada com um erro, elas falham.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cases, decide, ROLES} from '../scripts/meta-audit/golden-authorization.mjs'

const golden = JSON.parse(readFileSync(new URL('./fixtures/v05-authorization-golden.json', import.meta.url), 'utf8'))
const [OWNER, ADMIN, COLLAB, OBSERVER, AGENT] = [0, 1, 2, 3, 4]
const op = (collection, type) => ({type, collection, project: 'p1', key: 'k'})
const parts = c => { const [collection, rest] = c.id.split('@')[0].split(/\.(.+)/); return {collection, kind: rest.split(':')[0], name: rest.split(':').slice(1).join(':')} }

test('golden: o conjunto de casos acompanha o esquema declarado (campo novo exige nova linha revisada)', () => {
  assert.deepEqual(cases().map(c => c.id), golden.cases.map(c => c.id))
  assert.deepEqual(golden.roles, ROLES)
})

test('golden: cada decisão, por papel, é a fotografia revisada', () => {
  let decisions = 0
  for (const c of golden.cases) {
    const current = c.current === null ? null : structuredClone(c.current)
    const next = c.next === null ? null : structuredClone(c.next)
    ROLES.forEach((role, i) => {
      // JSON descarta chaves undefined; o caso "limpar" depende delas só para esvaziar o campo.
      assert.equal(decide(role, op(c.collection, c.op), current && structuredClone(current), next && structuredClone(next)), c.expected[i], `${c.id} por ${role}`)
      decisions++
    })
  }
  assert.equal(decisions, golden.cases.length * ROLES.length)
  assert.ok(decisions > 6000)
})

test('invariante ADR: observador nunca escreve, em nenhum campo, transição ou contexto', () => {
  const written = golden.cases.filter(c => c.expected[OBSERVER] === 'A')
  assert.deepEqual(written.map(c => c.id), [])
})

test('invariante ADR: agente só declara eventos e evidências, e só age nas próprias sessões ativas', () => {
  const allowed = golden.cases.filter(c => c.expected[AGENT] === 'A')
  // B2 (contratos C4 e C5): o agente também registra aprendizado da própria sessão e supervisão de quem supervisiona.
  assert.deepEqual([...new Set(allowed.map(c => parts(c).collection))].sort(), ['agentRuns', 'events', 'evidence', 'learningLog', 'supervision'])
  for (const c of allowed) {
    const {collection, kind} = parts(c)
    // Eventos e evidências: criar, ou declarar o estado de um registro que ainda não o tinha (null > valor declarado).
    // Eventos nem chegam ao verificador numa alteração (repositório: só acréscimos); a evidência "declared" é do agente.
    if (collection === 'events') assert.ok(kind === 'criar' || /null>(agent_claim|operation)@sem-nature$/.test(c.id), c.id)
    if (collection === 'evidence') assert.ok(kind === 'criar' || /null>declared@sem-verification$/.test(c.id), c.id)
    // A evidência de base já é "declared"; criada como verificada ou importada, o agente não pode.
    if (collection === 'evidence') assert.match(c.id, /^evidence\.criar@base$|verification=declared|null>declared@sem-verification$/, c.id)
    // Criar sessão é sempre da conta autenticada (ownerAccount é carimbo); alterar só a própria, não encerrada.
    if (collection === 'agentRuns' && kind !== 'criar') assert.match(c.id, /@(base|interrompida|sem-state|identidade)$/, 'sessão encerrada ou alheia: ' + c.id)
    // B2: aprendizado só da própria sessão (criar, ou declarar a curadoria ausente); nunca alterar o conteúdo.
    if (collection === 'learningLog') assert.match(c.id, /^learningLog\.(criar(:curation=candidate)?@base|estado:curation:null>candidate@sem-curation)$/, c.id)
    // B2: supervisão só sobre o agente supervisionado; depois, só o resultado do próprio registro.
    if (collection === 'supervision') assert.match(c.id, /^supervision\.(criar(:kind=\w+)?@(base|propria)|(campo|limpar):result@propria)$/, c.id)
  }
  // Sessão alheia, legada (sem proprietário) ou encerrada: nenhuma alteração do agente.
  for (const c of golden.cases.filter(c => c.collection === 'agentRuns' && /@(alheia|legada|encerrada|comFim)$/.test(c.id) && c.op === 'update')) {
    assert.notEqual(c.expected[AGENT], 'A', c.id)
  }
  // Evidência verificada ou importada e verificação "verified" nunca são do agente.
  for (const c of golden.cases.filter(c => c.collection === 'evidence' && /verification=(verified|imported)|@(verificada|importada)/.test(c.id))) assert.notEqual(c.expected[AGENT], 'A', c.id)
})

test('invariante ADR: o que já foi aceito (aprovado, decidido, verificado, encerrado) só muda por quem aprova', () => {
  const sealed = golden.cases.filter(c => c.op === 'update' && (
    /^approvals\.estado:status.*@fechada$/.test(c.id) || /^decisions\.estado:status:(Aprovada|Rejeitada|Substituída)>/.test(c.id) ||
    /^evidence\.estado:verification:(verified|imported)>/.test(c.id) || (/^agentRuns\.(campo|limpar)/.test(c.id) && /@(encerrada|comFim)$/.test(c.id)) || /^agentRuns\.estado:state:finished>/.test(c.id)))
  assert.ok(sealed.length > 20, 'casos selados: ' + sealed.length)
  for (const c of sealed) {
    assert.notEqual(c.expected[COLLAB], 'A', c.id + ' (colaborador)')
    assert.notEqual(c.expected[AGENT], 'A', c.id + ' (agente)')
    assert.notEqual(c.expected[OBSERVER], 'A', c.id + ' (observador)')
  }
  const decided = golden.cases.filter(c => /^decisions\.estado:status:Aprovada>Rejeitada@/.test(c.id))
  assert.ok(decided.every(c => c.expected[ADMIN] === 'A' && c.expected[OWNER] === 'A'), 'quem aprova consegue decidir')
})

test('invariante ADR: identificador, projeto e campos do servidor não mudam pelo cliente, nem para o proprietário', () => {
  for (const c of golden.cases.filter(c => c.op === 'update' && /^[a-zA-Z]+\.campo:(id|p)@/.test(c.id) && parts(c).collection !== 'dependencies' && parts(c).collection !== 'integrations')) {
    assert.deepEqual([...c.expected], ['N', 'N', 'N', 'N', 'N'], c.id)
  }
  // Checkpoints e execuções de sincronização: quem escreve cria; alterar ou excluir é de quem aprova; agente e observador nunca.
  for (const c of golden.cases.filter(c => ['syncRuns', 'snapshots'].includes(c.collection))) {
    assert.notEqual(c.expected[OBSERVER], 'A', c.id)
    assert.notEqual(c.expected[AGENT], 'A', c.id)
    if (c.op !== 'create') assert.notEqual(c.expected[COLLAB], 'A', c.id)
  }
  // Conexões são do servidor: ninguém as cria, altera ou exclui pelo cliente.
  for (const c of golden.cases.filter(c => c.collection === 'connections')) assert.ok(!c.expected.includes('A'), c.id)
})

test('invariante ADR: autoria é do servidor — o valor de carimbo enviado pelo cliente nunca tem efeito', () => {
  const stamps = ['account', 'approverAccount', 'verifiedAccount', 'verifiedBy', 'verifiedAt', 'createdBy', 'proposer']
  for (const c of golden.cases.filter(c => c.op === 'update' && new RegExp('\\.campo:(' + stamps.join('|') + ')@').test(c.id) && !/^agentRuns/.test(c.id))) {
    ROLES.forEach((role, i) => assert.notEqual(c.expected[i], 'A', c.id + ' por ' + role))
  }
})

const NEW_RUN_STATES = /awaiting_approval|awaiting_supervision|paused/
const RELATIONAL = c => (c.collection === 'agentRuns' && /^agentRuns\.estado:state:/.test(c.id) && NEW_RUN_STATES.test(c.id) && /@(base|identidade)$/.test(c.id)) || c.collection === 'supervision'
test('invariante: os papéis são monotônicos — o que um papel menor faz, o maior também faz', () => {
  const effective = x => x === 'A' || x === 'S'
  for (const c of golden.cases) {
    const [owner, admin, collab, , agent] = c.expected
    if (effective(admin)) assert.ok(effective(owner), c.id + ' admin > owner')
    if (effective(collab)) assert.ok(effective(admin), c.id + ' colaborador > admin')
    // B2: direitos RELACIONAIS do agente (dono da sessão nos estados novos da matriz C1; supervisor em C4) não
    // pertencem a nenhum papel humano. A arquitetura reserva ao humano só a interrupção. Fora deles, a ordem vale.
    if (effective(agent) && !RELATIONAL(c)) assert.ok(effective(collab), c.id + ' agente > colaborador')
  }
})

test('isolamento: sem papel no projeto, todo caso da matriz é 404 (nada vaza) (papéis sem vínculo ao projeto)', async () => {
  const {authorizeChange} = await import('../server/auth/permissions.mjs')
  const {actorFor} = await import('../scripts/meta-audit/golden-authorization.mjs')
  let checked = 0
  for (const c of golden.cases) {
    for (const role of ['admin', 'collaborator', 'observer', 'agent']) {
      const verify = authorizeChange(actorFor(role), () => null)
      assert.throws(() => verify(op(c.collection, c.op), c.current && structuredClone(c.current), c.next && structuredClone(c.next)), {status: 404}, `${c.id} por ${role}`)
      checked++
    }
  }
  assert.ok(checked > 5000)
  // O papel num projeto não vale em outro: quem escreve em p1 não escreve em p2.
  const verify = authorizeChange(actorFor('collaborator'), project => project === 'p1' ? 'collaborator' : null)
  const current = {id: 'd', p: 'p2', title: 'T'}
  assert.throws(() => verify({type: 'update', collection: 'docs', project: 'p2', key: 'd'}, current, {...current, title: 'X'}), {status: 404})
})

// Estados sintéticos da golden precisam respeitar o esquema declarado: um caso com registro estruturalmente inválido
// mede a recusa do esquema, não a política de papéis. (Reauditoria do Codex, golden-estrutura.json: seis casos em
// nodes.external e snapshots.nodes tinham listas e objetos aninhados preenchidos com texto.)
test('validade estrutural: todo registro sintético da golden (atual e resultante) obedece ao esquema declarado', async () => {
  const {schemaIssues} = await import('../dist/domain/schema.mjs')
  const invalid = []
  for (const c of cases()) {
    for (const [side, record] of [['current', c.current], ['next', c.next]]) {
      if (record === null) continue
      const issues = schemaIssues(c.collection, record)
      if (issues.length) invalid.push({id: c.id, side, issues: issues.map(i => i.path + ': ' + i.message)})
    }
  }
  assert.deepEqual(invalid, [])
  // O arquivo versionado também (JSON descarta apenas chaves undefined, nunca a forma dos valores).
  const stored = []
  for (const c of golden.cases) for (const record of [c.current, c.next]) if (record !== null && schemaIssues(c.collection, record).length) stored.push(c.id)
  assert.deepEqual(stored, [])
})

test('validade estrutural: o gerador de valores respeita cada tipo declarado (lista, objeto, mapa, valor, enum)', async () => {
  const {fill} = await import('../scripts/meta-audit/golden-authorization.mjs')
  const {SCHEMA, schemaIssues} = await import('../dist/domain/schema.mjs')
  for (const [collection, fields] of Object.entries(SCHEMA)) for (const [field, spec] of Object.entries(fields)) {
    assert.deepEqual(schemaIssues(collection, {[field]: fill(spec)}), [], collection + '.' + field)
  }
})
