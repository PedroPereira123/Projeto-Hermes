// B1 · Default Deny (ADR-V05-001): completude e pares gerados a partir da tabela e do esquema declarado.
// Estes testes conferem que o verificador obedece à tabela. Que a tabela está certa é conferido à parte,
// com expectativas escritas à mão, em v05-authorization-behavior.test.mjs (E1).
import test from 'node:test'
import assert from 'node:assert/strict'
import {COLLECTIONS} from '../dist/domain/changes.mjs'
import {SCHEMA, stateFields, undeclaredPaths, declaredPaths} from '../dist/domain/schema.mjs'
import {PERMISSIONS, ROLES} from '../server/auth/permission-table.mjs'
import {authorizeChange, CONDITIONS} from '../server/auth/permissions.mjs'
import {seed} from '../dist/model.mjs'
import {startHermes} from './helpers/v04-http.mjs'
import {demoSnapshot} from '../dist/data/github-demo.mjs'

const ACTOR = {userId: 'u-teste', kind: 'human', isOwner: false, name: 'Pessoa de Teste'}
const AGENT = {userId: 'u-agente', kind: 'agent', isOwner: false, name: 'Agente de Teste'}
const actorFor = role => role === 'agent' ? AGENT : role === 'owner' ? {...ACTOR, isOwner: true} : ACTOR
const checker = role => authorizeChange(actorFor(role), () => role)
const allowed = (role, op, current, next) => { try { checker(role)(op, current, next); return true } catch (error) { if (error.status !== 403 && error.status !== 404) throw error; return false } }
const isRoles = spec => Array.isArray(spec)

// Registro mínimo de cada coleção, sem disparar travas condicionais (aberto, local, não verificado, da própria conta).
const BASE = {
  projects: {id: 'p1', name: 'P', origin: 'demo'},
  nodes: {id: 'n1', p: 'p1', title: 'N'},
  approvals: {id: 'a1', p: 'p1', title: 'A', status: 'Aguardando aprovação', history: []},
  decisions: {id: 'd1', p: 'p1', title: 'D', status: 'Proposta'},
  evidence: {id: 'e1', p: 'p1', title: 'E', origin: 'Local', verification: 'declared'},
  events: {id: 'ev1', p: 'p1', title: 'Ev', nature: 'operation'},
  milestones: {id: 'm1', p: 'p1', title: 'M'},
  agentRuns: {id: 'r1', p: 'p1', state: 'started', ownerAccount: AGENT.userId},
  snapshots: {id: 's1', p: 'p1', label: 'S'},
  syncRuns: {id: 'y1', p: 'p1', at: '2026-01-01'},
  links: {id: 'l1', p: 'p1', node: 'n1'},
  docs: {id: 'doc1', p: 'p1', title: 'Doc'},
  integrations: {p: 'p1', source: 'GitHub'},
  dependencies: {from: 'n1', to: 'n2', p: 'p1'},
  connections: {id: 'c1', p: 'p1'},
  presets: {id: 'pr1', p: 'p1'},
  // B2: sem as funções de contexto (lookup, supervises), as travas relacionais negam ao agente (contrato C6).
  supervision: {id: 'sv1', p: 'p1', targetAgent: 'u-supervisionado', kind: 'guidance'},
  learningLog: {id: 'll1', p: 'p1', run: 'r1', curation: 'candidate'}
}
const op = (collection, type) => ({type, collection, project: 'p1', key: 'k'})
// Expectativa = papéis da tabela, restritos pelas travas cuja condição vale no registro (avaliada por papel).
const withLocks = (roles, collection, act, field, record) => roles.filter(role => (PERMISSIONS[collection].locks || []).every(lock =>
  !lock.acts.includes(act) ||
  !CONDITIONS[lock.when](act === 'create' ? null : record, record, {actor: actorFor(role), role}) ||
  (act === 'update' && lock.fields !== '*' && !lock.fields.includes(field)) ||
  lock.roles.includes(role)))
const sample = spec => spec?.type === 'array' ? [] : spec?.type === 'object' ? {} : spec?.type === 'map' ? {} : 'valor-novo'

test('completude: toda coleção tem esquema e tabela, e nada sobra em nenhum dos dois', () => {
  assert.deepEqual(Object.keys(SCHEMA).sort(), [...COLLECTIONS].sort())
  assert.deepEqual(Object.keys(PERMISSIONS).sort(), [...COLLECTIONS].sort())
  for (const c of COLLECTIONS) {
    assert.deepEqual(Object.keys(PERMISSIONS[c].fields).sort(), Object.keys(SCHEMA[c]).sort(), c + ': campos do esquema × tabela')
    assert.ok(Array.isArray(PERMISSIONS[c].create) && Array.isArray(PERMISSIONS[c].delete), c + ': criação e exclusão declaradas')
    for (const lock of PERMISSIONS[c].locks || []) assert.ok(CONDITIONS[lock.when], c + ': condição sem implementação ' + lock.when)
  }
})

test('completude: cada campo de estado lista todas as transições possíveis, uma única vez, inclusive a partir de ausente', () => {
  let total = 0
  for (const c of COLLECTIONS) for (const [field, values] of stateFields(c)) {
    const spec = PERMISSIONS[c].fields[field]
    assert.ok(spec?.transitions, c + '.' + field + ' precisa de transições')
    const expected = [null, ...values].flatMap(from => values.filter(to => to !== from).map(to => JSON.stringify([from, to])))
    const listed = spec.transitions.map(([from, to]) => JSON.stringify([from, to]))
    assert.deepEqual([...listed].sort(), [...expected].sort(), c + '.' + field)
    assert.equal(new Set(listed).size, listed.length, c + '.' + field + ' sem duplicatas')
    for (const [, , roles] of spec.transitions) assert.ok(Array.isArray(roles) && roles.every(r => ROLES.includes(r)), c + '.' + field + ' papéis válidos')
    total += listed.length
  }
  assert.ok(total > 100, 'transições enumeradas: ' + total)
  for (const c of COLLECTIONS) for (const [field, spec] of Object.entries(PERMISSIONS[c].fields)) if (spec.transitions) assert.ok(SCHEMA[c][field].type === 'enum', c + '.' + field + ' tem transições mas não é estado')
})

test('completude: a semente e uma importação do GitHub só usam campos e campos aninhados declarados', async t => {
  const states = [seed()]
  const hermes = await startHermes(t, {env: {ATLAS_GITHUB_MODE: 'demo'}})
  assert.equal((await hermes.owner('/api/hermes/sync', {body: {externalProjectId: demoSnapshot().project.nodeId}})).status, 200)
  states.push((await hermes.owner('/api/hermes/state')).json.state)
  const seen = new Set()
  for (const s of states) for (const c of COLLECTIONS) for (const record of s[c] || []) {
    assert.deepEqual(undeclaredPaths(c, record), [], c + ' ' + JSON.stringify(record).slice(0, 80))
    seen.add(c)
  }
  // Coleções que nem a semente nem a importação preenchem continuam cobertas pelo esquema declarado.
  for (const c of COLLECTIONS) assert.ok(declaredPaths(c).size >= 2, c)
  assert.ok(seen.has('syncRuns') && seen.has('connections'), 'coleções vazias na semente cobertas pela importação')
})

test('Default Deny: coleção, campo e campo aninhado desconhecidos são negados a todos, inclusive ao proprietário', () => {
  for (const role of ROLES) {
    assert.throws(() => checker(role)(op('desconhecida', 'create'), null, {id: 'x', p: 'p1'}), {status: 403}, role + ' coleção')
    assert.throws(() => checker(role)(op('nodes', 'update'), BASE.nodes, {...BASE.nodes, campoNovo: 1}), {status: 403}, role + ' campo')
    assert.throws(() => checker(role)(op('nodes', 'create'), null, {...BASE.nodes, campoNovo: 1}), {status: 403}, role + ' campo na criação')
    assert.throws(() => checker(role)(op('nodes', 'update'), BASE.nodes, {...BASE.nodes, criteria: [{id: 'c', text: 't', oculto: true}]}), {status: 403}, role + ' aninhado')
  }
})

// A-04 (remediação da auditoria independente): a guarda de criação "campo sem linha na tabela" não é redundante
// com undeclaredPaths. Um campo declarado no esquema e ausente da tabela precisa ser recusado com 403
// ("Campo não autorizado"), não com TypeError nem aceito em silêncio quando o valor é undefined.
test('Default Deny: campo declarado no esquema mas sem linha na tabela é recusado com 403, na criação e na alteração', () => {
  let cases = 0
  for (const collection of COLLECTIONS) {
    for (const field of Object.keys(SCHEMA[collection])) {
      if (field === 'id' || field === 'p') continue
      const saved = PERMISSIONS[collection].fields[field]
      delete PERMISSIONS[collection].fields[field]
      try {
        for (const role of ROLES) {
          for (const value of ['x', undefined]) {
            const next = {...BASE[collection], [field]: value}
            const label = `${role} ${collection}.${field}=${value}`
            // Papel sem permissão e travas de criação recusam antes de chegar ao campo (também 403, outra mensagem).
            assert.throws(() => checker(role)(op(collection, 'create'), null, next), {status: 403}, label + ' criação')
            cases++
          }
          if (BASE[collection] && !(field in BASE[collection])) {
            assert.throws(() => checker(role)(op(collection, 'update'), BASE[collection], {...BASE[collection], [field]: 'x'}), error => error.status === 403 || error.status === 404, `${role} ${collection}.${field} alteração`)
            cases++
          }
        }
      } finally { PERMISSIONS[collection].fields[field] = saved }
    }
  }
  assert.ok(cases > 500, 'casos: ' + cases)
  // Caso sem trava que se antecipe: a recusa vem da guarda de campo e diz isso.
  const saved = PERMISSIONS.docs.fields.summary
  delete PERMISSIONS.docs.fields.summary
  try {
    assert.throws(() => checker('collaborator')(op('docs', 'create'), null, {...BASE.docs, summary: 'x'}), {status: 403, message: 'Campo não autorizado: docs.summary.'})
    assert.throws(() => checker('collaborator')(op('docs', 'create'), null, {...BASE.docs, summary: undefined}), {status: 403, message: 'Campo não autorizado: docs.summary.'})
  } finally { PERMISSIONS.docs.fields.summary = saved }
})

test('pares gerados: cada campo comum, por papel, permitido só a quem a tabela lista', () => {
  let cases = 0
  for (const c of COLLECTIONS) for (const [field, spec] of Object.entries(PERMISSIONS[c].fields)) {
    if (!isRoles(spec) || ['key', 'fixed'].includes(spec)) continue
    const current = BASE[c], next = {...current, [field]: sample(SCHEMA[c][field])}
    for (const role of ROLES) {
      const expected = withLocks(spec, c, 'update', field, current).includes(role)
      assert.equal(allowed(role, op(c, 'update'), current, next), expected, `${c}.${field} por ${role}`)
      cases++
    }
  }
  assert.ok(cases > 500, 'casos: ' + cases)
})

test('pares gerados: identificador, campo fixo e campo do servidor nunca mudam pelo cliente', () => {
  for (const c of COLLECTIONS) for (const [field, spec] of Object.entries(PERMISSIONS[c].fields)) {
    if (!['key', 'fixed', 'server'].includes(spec)) continue
    const current = {...BASE[c], [field]: BASE[c][field] ?? 'antes'}
    const next = {...current, [field]: SCHEMA[c][field].type === 'value' ? 'depois' : sample(SCHEMA[c][field]) === null ? 'x' : ['x']}
    for (const role of ROLES) assert.equal(allowed(role, op(c, 'update'), current, next), false, `${c}.${field} por ${role}`)
  }
})

test('pares gerados: autoria do servidor descarta o valor enviado pelo cliente', () => {
  for (const c of COLLECTIONS) for (const [field, spec] of Object.entries(PERMISSIONS[c].fields)) {
    if (spec !== 'stamp') continue
    const current = {...BASE[c], [field]: 'original'}
    const role = PERMISSIONS[c].create.includes('collaborator') ? 'collaborator' : 'owner'
    if (withLocks(['collaborator'], c, 'update', field, current).length === 0) continue
    const result = checker(role)(op(c, 'update'), current, {...current, [field]: 'forjado'})
    assert.equal((result || current)[field], 'original', `${c}.${field}`)
  }
})

test('pares gerados: cada transição de estado, por papel, inclusive na criação', () => {
  let cases = 0
  for (const c of COLLECTIONS) for (const [field] of stateFields(c)) for (const [from, to, roles] of PERMISSIONS[c].fields[field].transitions) {
    for (const role of ROLES) {
      let expected, ok
      if (from === null) {
        const record = {...BASE[c], [field]: to}
        expected = withLocks(PERMISSIONS[c].create, c, 'create', null, record).includes(role) && roles.includes(role)
        ok = allowed(role, op(c, 'create'), null, record)
      } else {
        const current = {...BASE[c], [field]: from}
        expected = withLocks(roles, c, 'update', field, current).includes(role)
        ok = allowed(role, op(c, 'update'), current, {...current, [field]: to})
      }
      assert.equal(ok, expected, `${c}.${field} ${from} → ${to} por ${role}`)
      cases++
    }
  }
  assert.ok(cases > 500, 'casos: ' + cases)
})

test('pares gerados: criação e exclusão por papel', () => {
  for (const c of COLLECTIONS) for (const role of ROLES) {
    const record = BASE[c]
    assert.equal(allowed(role, op(c, 'create'), null, record), withLocks(PERMISSIONS[c].create, c, 'create', null, record).includes(role), `criar ${c} por ${role}`)
    assert.equal(allowed(role, op(c, 'delete'), record, null), withLocks(PERMISSIONS[c].delete, c, 'delete', null, record).includes(role), `excluir ${c} por ${role}`)
  }
})
