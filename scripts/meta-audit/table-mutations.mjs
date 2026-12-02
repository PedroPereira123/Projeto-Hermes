// B1 · E2: mutações semânticas e de completude da autorização Default Deny.
// Para cada mutação: altera a tabela (reescrita a partir dos dados) ou um trecho do verificador, roda os grupos de
// testes, registra quem a detectou e restaura o original (conferido por hash). Tempo esgotado NÃO conta como detecção.
// Uso: node scripts/meta-audit/table-mutations.mjs <pasta-de-saída> [filtro-de-tipo]
import {readFileSync, writeFileSync as rawWrite, mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import {classify} from './equivalences.mjs'

// No Windows, antivírus e indexação seguram arquivos por instantes (EBUSY, EPERM, UNKNOWN): grava com novas tentativas.
function writeFileSync(file, text, options) {
  for (let attempt = 0; ; attempt++) {
    try { return rawWrite(file, text, options) } catch (error) {
      if (attempt >= 40 || !['EBUSY', 'EPERM', 'UNKNOWN', 'EACCES'].includes(error.code)) throw error
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250)
    }
  }
}
const repo = fileURLToPath(new URL('../..', import.meta.url))
const [out = path.join(repo, 'mutation-results'), only] = process.argv.slice(2)
mkdirSync(out, {recursive: true})
const TABLE = path.join(repo, 'server/auth/permission-table.mjs')
const sha = text => createHash('sha256').update(text).digest('hex')
const original = readFileSync(TABLE, 'utf8'), originalHash = sha(original)
const {PERMISSIONS, AUTHORSHIP, ROLES} = await import(new URL('../../server/auth/permission-table.mjs', import.meta.url))

const W = ['owner', 'admin', 'collaborator'], A = ['owner', 'admin']
const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x))
const clone = () => structuredClone({PERMISSIONS, AUTHORSHIP})

// Grupos de testes, do mais rápido ao mais caro. Os dois primeiros sempre rodam (o relatório separa quem detectou).
const GROUPS = [
  {name: 'gerados', args: ['--test-name-pattern=^(completude: toda|completude: cada|Default Deny|pares gerados)', 'tests/v05-default-deny.test.mjs']},
  {name: 'E1-matriz', args: ['tests/v05-authorization-expectations.test.mjs']},
  // B2: enunciados à mão das estruturas novas (matriz do AgentRun, supervisão, Learning Log), sem ler a tabela.
  {name: 'E1-B2', args: ['tests/v05-b2-authorization-expectations.test.mjs', 'tests/v05-b2-integrador-rota-contexto.test.mjs', 'tests/v05-b2-integrador-curadoria.test.mjs']},
  {name: 'golden-campo-papel', args: ['tests/v05-authorization-golden.test.mjs']},
  {name: 'ingestao', args: ['tests/v05-ingestion-integrity.test.mjs'], onlyIfSurvived: true},
  {name: 'independentes-codex', args: ['--test-skip-pattern=^Risco 4: reclassificação mantém proveniência da evidência$', 'docs/evidence/independent-audit-v05-b1/contratos.test.mjs', 'docs/evidence/independent-audit-v05-b1/sensibilidade.test.mjs'], onlyIfSurvived: true},
  {name: 'E1-E3-http', args: ['tests/v05-authorization-behavior.test.mjs', 'tests/v05-trust-boundary.test.mjs'], onlyIfSurvived: true},
  {name: 'regressao-v04', args: ['tests/v04-auth.test.mjs', 'tests/v04-independent-defenses.test.mjs', 'tests/v04-independent-audit.test.mjs'], onlyIfSurvived: true}
]
const TIMEOUT_MS = 180000

function run(args) {
  return new Promise(resolve => {
    const started = Date.now()
    const child = spawn(process.execPath, ['--test', '--test-reporter=tap', ...args], {cwd: repo, stdio: ['ignore', 'pipe', 'pipe']})
    let stdout = ''
    child.stdout.on('data', d => { stdout += d })
    child.stderr.on('data', () => {})
    const timer = setTimeout(() => { child.kill('SIGKILL') }, TIMEOUT_MS)
    child.on('close', (code, signal) => {
      clearTimeout(timer)
      const fail = Number(/^# fail (\d+)/m.exec(stdout)?.[1] || 0)
      const names = [...stdout.matchAll(/^\s*not ok \d+ - (.+)$/gm)].map(m => m[1]).filter(n => !/^tests[\\/]/.test(n)).slice(0, 2)
      resolve({timeout: !!signal && Date.now() - started >= TIMEOUT_MS - 1000, killed: !signal && (code !== 0 || fail > 0), seconds: Math.round((Date.now() - started) / 1000), names})
    })
  })
}

const moduleFor = ({PERMISSIONS, AUTHORSHIP}) => '// Gerado pela meta-auditoria (mutação temporária). O original é restaurado em seguida.\n' +
  'export const ROLES = ' + JSON.stringify(ROLES) + '\nexport const PERMISSIONS = ' + JSON.stringify(PERMISSIONS) + '\nexport const AUTHORSHIP = ' + JSON.stringify(AUTHORSHIP) + '\n'

// ---- Geração das mutações da tabela ----
const mutations = []
const add = (kind, id, what, apply) => mutations.push({kind, id, what, apply})
const rolesOf = spec => Array.isArray(spec) ? spec : null
for (const [c, rules] of Object.entries(PERMISSIONS)) {
  // Remoção de linhas (completude).
  for (const field of Object.keys(rules.fields)) add('remocao-linha', `rm:${c}.${field}`, `remove a linha de ${c}.${field}`, t => { delete t.PERMISSIONS[c].fields[field] })
  for (const [field, spec] of Object.entries(rules.fields)) if (spec.transitions) spec.transitions.forEach(([from, to], i) =>
    add('remocao-linha', `rm:${c}.${field}:${from}>${to}`, `remove a transição ${c}.${field} ${from} → ${to}`, t => { t.PERMISSIONS[c].fields[field].transitions.splice(i, 1) }))
  ;(rules.locks || []).forEach((lock, i) => add('remocao-selo', `rm-trava:${c}:${lock.when}:${lock.acts.join('+')}`, `remove a trava ${lock.when} (${lock.acts.join(', ')}) de ${c}`, t => { t.PERMISSIONS[c].locks.splice(i, 1) }))

  // Papel mínimo rebaixado (quem aprova → quem escreve) e servidor aberto ao cliente.
  for (const act of ['create', 'delete']) {
    if (sameSet(rules[act], A) || sameSet(rules[act], ['owner'])) add('papel-minimo', `min:${c}.${act}`, `${act} de ${c} passa a quem escreve`, t => { t.PERMISSIONS[c][act] = [...W] })
    if (!rules[act].length) add('servidor-para-cliente', `abre:${c}.${act}`, `${act} de ${c} passa a quem escreve`, t => { t.PERMISSIONS[c][act] = [...W] })
    if (!rules[act].includes('agent')) add('ampliacao-agente', `agente:${c}.${act}`, `agente ganha ${act} em ${c}`, t => { t.PERMISSIONS[c][act] = [...t.PERMISSIONS[c][act], 'agent'] })
    if (rules[act].length && !rules[act].includes('observer')) add('ampliacao-observador', `obs:${c}.${act}`, `observador ganha ${act} em ${c}`, t => { t.PERMISSIONS[c][act] = [...t.PERMISSIONS[c][act], 'observer'] })
  }
  for (const [field, spec] of Object.entries(rules.fields)) {
    const roles = rolesOf(spec)
    if (roles && sameSet(roles, A)) add('papel-minimo', `min:${c}.${field}`, `${c}.${field} passa a quem escreve`, t => { t.PERMISSIONS[c].fields[field] = [...W] })
    if (['server', 'key', 'fixed'].includes(spec)) add('servidor-para-cliente', `abre:${c}.${field}`, `${c}.${field} (${spec}) passa a quem escreve`, t => { t.PERMISSIONS[c].fields[field] = [...W] })
    if (spec === 'stamp') add('autoria', `stamp:${c}.${field}`, `${c}.${field} deixa de ser carimbado (cliente grava)`, t => { t.PERMISSIONS[c].fields[field] = [...W] })
    if (spec.history) add('papel-minimo', `min:${c}.${field}:historico`, `acréscimo ao histórico ${c}.${field} passa a quem escreve`, t => { t.PERMISSIONS[c].fields[field].history = [...W] })
    if (spec.set) add('papel-minimo', `min:${c}.${field}:preencher`, `preencher ${c}.${field} passa a quem escreve`, t => { t.PERMISSIONS[c].fields[field].set = [...W] })
    if (spec.transitions) spec.transitions.forEach(([from, to, tr], i) => {
      if (sameSet(tr, A)) add('transicao-indevida', `min:${c}.${field}:${from}>${to}`, `${c}.${field} ${from} → ${to} passa a quem escreve`, t => { t.PERMISSIONS[c].fields[field].transitions[i][2] = [...W] })
      if (!tr.length) add('transicao-indevida', `abre:${c}.${field}:${from}>${to}`, `${c}.${field} ${from} → ${to} liberada a quem escreve`, t => { t.PERMISSIONS[c].fields[field].transitions[i][2] = [...W] })
    })
  }
  // Ampliação de privilégio para observador e agente em todos os campos comuns da coleção.
  const plain = Object.entries(rules.fields).filter(([, spec]) => Array.isArray(spec) && spec.length)
  if (plain.length) {
    add('ampliacao-observador', `obs:${c}.campos`, `observador altera os campos comuns de ${c}`, t => { for (const [f] of plain) t.PERMISSIONS[c].fields[f] = [...t.PERMISSIONS[c].fields[f], 'observer'] })
    if (plain.some(([, spec]) => !spec.includes('agent'))) add('ampliacao-agente', `agente:${c}.campos`, `agente altera os campos comuns de ${c}`, t => { for (const [f] of plain) t.PERMISSIONS[c].fields[f] = [...new Set([...t.PERMISSIONS[c].fields[f], 'agent'])] })
  }
  // Selos e travas: papéis da trava ampliados a quem escreve.
  ;(rules.locks || []).forEach((lock, i) => { if (!sameSet(lock.roles, W)) add('remocao-selo', `abre-trava:${c}:${lock.when}:${lock.acts.join('+')}`, `trava ${lock.when} de ${c} passa a aceitar quem escreve`, t => { t.PERMISSIONS[c].locks[i].roles = [...W] }) })
}
// ---- A-03: ampliação e estreitamento por campo INDIVIDUAL e por PAPEL (um papel por mutação) ----
// Cada mutação acrescenta, ou retira, um único papel de uma única linha: campo, preenchimento, histórico, transição,
// criação, exclusão e papéis/campos de trava. O oráculo é a matriz de comportamento fixa (golden), não a tabela.
const swap = (list, role) => list.includes(role) ? list.filter(r => r !== role) : [...list, role]
const flip = (id, what, role, list, assign) => add('campo-papel', id, what, t => assign(t, swap(list, role)))
for (const [c, rules] of Object.entries(PERMISSIONS)) {
  for (const act of ['create', 'delete']) for (const role of ROLES) {
    const verb = rules[act].includes(role) ? 'perde' : 'ganha'
    flip(`fp:${c}.${act}:${role}`, `${role} ${verb} ${act} em ${c}`, role, rules[act], (t, list) => { t.PERMISSIONS[c][act] = list })
  }
  for (const [field, spec] of Object.entries(rules.fields)) {
    const place = (id, what, list, assign) => ROLES.forEach(role => flip(`${id}:${role}`, `${role} ${list.includes(role) ? 'perde' : 'ganha'} ${what}`, role, list, assign))
    if (Array.isArray(spec)) place(`fp:${c}.${field}`, `${c}.${field}`, spec, (t, list) => { t.PERMISSIONS[c].fields[field] = list })
    if (spec.set) place(`fp:${c}.${field}:preencher`, `preencher ${c}.${field}`, spec.set, (t, list) => { t.PERMISSIONS[c].fields[field].set = list })
    if (spec.clear) place(`fp:${c}.${field}:esvaziar`, `esvaziar ${c}.${field}`, spec.clear, (t, list) => { t.PERMISSIONS[c].fields[field].clear = list })
    if (spec.history) place(`fp:${c}.${field}:historico`, `acrescentar a ${c}.${field}`, spec.history, (t, list) => { t.PERMISSIONS[c].fields[field].history = list })
    if (spec.transitions) spec.transitions.forEach(([from, to, roles], i) => place(`fp:${c}.${field}:${from}>${to}`, `${c}.${field} ${from} → ${to}`, roles, (t, list) => { t.PERMISSIONS[c].fields[field].transitions[i][2] = list }))
  }
  ;(rules.locks || []).forEach((lock, i) => {
    const tag = `${c}:${lock.when}:${lock.acts.join('+')}`
    ROLES.forEach(role => flip(`fp-trava:${tag}:${role}`, `${role} ${lock.roles.includes(role) ? 'perde' : 'ganha'} a trava ${tag}`, role, lock.roles, (t, list) => { t.PERMISSIONS[c].locks[i].roles = list }))
    if (Array.isArray(lock.fields)) lock.fields.forEach(field => add('campo-papel', `fp-trava-campo:${tag}:${field}`, `trava ${tag} deixa de proteger ${field}`, t => { t.PERMISSIONS[c].locks[i].fields = lock.fields.filter(f => f !== field) }))
  })
}
for (const [c, map] of Object.entries(AUTHORSHIP)) for (const [trigger, value] of Object.entries(map))
  add('autoria', `autoria:${c}.${trigger}`, `remove a autoria do servidor ${c} (${trigger})`, t => { delete t.AUTHORSHIP[c][trigger] })

// ---- Mutações do código (verificador, repositório, rota) ----
const CODE = [
  ['origem', 'server/auth/permissions.mjs', "  return (op, current, next) => {\n    const role = actor.isOwner", "  return (op, current, next) => {\n    if (typeof options === 'string' && options !== 'ui') return next\n    const role = actor.isOwner", 'reintroduz a dispensa por origem informada'],
  ['origem', 'server/persistence/repository.mjs', "    if (typeof authorize !== 'function' && authority !== SERVER_AUTHORITY) throw", "    if (false) throw", 'repositório grava sem verificador nem autoridade'],
  ['origem', 'server/hermes/api.mjs', "origin: 'ui', authorize: authorizer(user)})", "origin: 'ui', authorize: input.authority === 'server' ? undefined : authorizer(user), authority: input.authority === 'server' ? SERVER_AUTHORITY : undefined})", 'rota aceita autoridade informada no corpo'],
  ['autoria', 'server/auth/permissions.mjs', '    return stamped()\n', '    return next\n', 'verificador devolve o registro do cliente, sem carimbo'],
  ['autoria', 'server/hermes/api.mjs', "name: user.displayName || user.username}", "name: 'Diretor'}", 'nome da autoria deixa de vir da conta'],
  ['historico', 'server/auth/permissions.mjs', "if (after.length < before.length || before.some((entry, i) => !same(strip(entry), strip(after[i])))) throw denied", "if (false) throw denied", 'histórico deixa de ser só de acréscimos'],
  ['historico', 'server/auth/permissions.mjs', "if (spec.link && (entry.from === entry.to || entry.from !== (current[spec.link] ?? null) || entry.to !== (next[spec.link] ?? null))) throw", "if (false) throw", 'entrada do histórico deixa de refletir a transição'],
  ['historico', 'server/auth/permissions.mjs', "if (fresh.length > 1) throw", "if (false) throw", 'várias entradas num único ato'],
  ['completude', 'server/auth/permissions.mjs', "      if (extra.length) throw denied('Campo não declarado: ' + op.collection + '.' + extra[0] + '.')\n      for (const [field, value]", "      for (const [field, value]", 'criação aceita campo aninhado não declarado'],
  ['completude', 'server/auth/permissions.mjs', "        const extra = undeclaredPaths(op.collection, {[field]: next[field]})\n        if (extra.length) throw", "        const extra = undeclaredPaths(op.collection, {[field]: next[field]})\n        if (false) throw", 'alteração aceita campo aninhado não declarado'],
  ['completude', 'server/auth/permissions.mjs', "      for (const field of Object.keys(next)) if (!rules.fields[field] || !SCHEMA[op.collection][field]) throw", "      for (const field of Object.keys(next)) if (false) throw", 'criação aceita campo desconhecido'],
  ['completude', 'server/auth/permissions.mjs', "        if (!spec || !SCHEMA[op.collection][field]) throw denied('Campo não autorizado: '", "        if (!spec) continue; if (!SCHEMA[op.collection][field]) throw denied('Campo não autorizado: '", 'alteração ignora campo sem regra'],
  ['completude', 'server/auth/permissions.mjs', "    if (!rules || !SCHEMA[op.collection]) throw denied('Coleção não autorizada.')", "    if (!rules || !SCHEMA[op.collection]) return next", 'coleção desconhecida liberada'],
  ['transicao', 'server/auth/permissions.mjs', "      if (!rule) throw denied('Transição não autorizada: '", "      if (!rule) return; if (!rule) throw denied('Transição não autorizada: '", 'transição ausente da tabela liberada'],
  ['papel', 'server/auth/permissions.mjs', "    if (op.collection === 'projects' && op.type === 'create' && !current && !actor.isOwner) throw", "    if (false) throw", 'qualquer um cria projeto'],
  ['papel', 'server/auth/permissions.mjs', "    if (!role) throw hidden()", "    if (!role) return next", 'projeto sem associação liberado'],
  ['papel', 'server/auth/permissions.mjs', "      for (const lock of locks('delete')) need(lock.roles, role, lock.message)", "      ", 'exclusão ignora travas'],
  ['papel', 'server/auth/permissions.mjs', "      for (const lock of locks('create')) need(lock.roles, role, lock.message)", "      ", 'criação ignora travas'],
  ['selo', 'server/auth/permissions.mjs', "        if (acted.some(field => fields.includes(field))) need(lock.roles, role, lock.message)", "        ", 'alteração ignora travas e selos'],
  ['servidor', 'server/auth/permissions.mjs', "        if (spec === 'server') throw", "        if (spec === 'server') continue; if (false) throw", 'campo do servidor alterável'],
  ['servidor', 'server/auth/permissions.mjs', "        if (spec === 'server' && !empty(value)) throw", "        if (false) throw", 'campo do servidor na criação'],
  ['servidor', 'server/auth/permissions.mjs', "        if (spec.history && !empty(value)) throw", "        if (false) throw", 'registro nasce com histórico'],
  ['servidor', 'server/auth/permissions.mjs', "        if (spec === 'key' || spec === 'fixed') throw", "        if (false) throw", 'identificador e origem mudam'],
  ...['githubProject', 'githubItem', 'githubBlockChange', 'approvalClosed', 'decisionDecided', 'evidenceVerified', 'evidenceImported', 'githubMilestone', 'githubDependency', 'runClosed', 'runOfAnotherAgent', 'always',
    // B2 (acrescentadas ao fim para não renumerar as do B1)
    'notSupervisorOfTarget', 'learningOfAnotherAgent', 'recordOfAnotherAccount', 'runOfIdentity']
    .map(name => ['condicao', 'server/auth/permissions.mjs', `  ${name}: `, `  ${name}: () => false, _${name}: `, `condição ${name} nunca vale` + (name === 'runOfAnotherAgent' ? ' (propriedade da sessão)' : '')]),
  // B2: contexto relacional e carimbos que só valem para conta de agente (contratos C1, C2 e C6).
  ['condicao', 'server/auth/permissions.mjs', "const supervises = typeof options?.supervises === 'function' ? options.supervises : null", "const supervises = () => true", 'supervisão aceita sem conferir a relação'],
  ['condicao', 'server/auth/permissions.mjs', "const lookup = typeof options?.lookup === 'function' ? options.lookup : null", "const lookup = () => ({ownerAccount: actor.userId})", 'aprendizado aceito sem conferir o dono da sessão'],
  ['autoria', 'server/auth/permissions.mjs', "if (!current && authorship.agentCreate) Object.assign", "if (false) Object.assign", 'sessão criada por agente guarda o agente enviado pelo cliente'],
  ['autoria', 'server/auth/permissions.mjs', "if (authorship.agentSignal && effective) Object.assign", "if (false) Object.assign", 'sinal do dono deixa de ser carimbado pelo servidor'],
  // Revisão interna A-02: a rota de alterações monta o verificador sem o contexto relacional (C6).
  ['condicao', 'server/hermes/api.mjs', "{now, lookup: agents.context.lookup, supervises: agents.context.supervises}", "{now}", 'rota de alterações sem o contexto relacional']
]
CODE.forEach(([kind, file, from, to, what], i) => add(kind === 'condicao' && what.includes('propriedade') ? 'propriedade' : kind, `codigo:${String(i + 1).padStart(2, '0')}:${kind}`, what, {file, from, to}))

// Mutações equivalentes: a regra mutada continua garantida por outra defesa independente, então nenhum
// teste pode distingui-las. Cada uma tem justificativa e é revisada no pacote do G1; não contam como detectadas.
const EQUIVALENT = {
  // B2 (campanha local de 2026-12-02 sobre as 978 mutações novas: 874 mortas, 95 equivalentes já classificadas, 9 sobreviventes, todas abaixo)
  'abre-trava:supervision:notSupervisorOfTarget:create+update': 'Trava relacional do B2: abrir a trava a quem escreve (owner, admin, collaborator) não alcança o agente, único papel em que a condição vale; o colaborador continua negado pela regra de criação/campo da coleção.',
  'fp-trava:supervision:notSupervisorOfTarget:create+update:owner': "Trava relacional do B2: a condição começa por role === 'agent' e é falsa para todo papel humano (provado em tests/v05-b2-authorization-expectations.test.mjs, 'equivalências'); tirar o papel humano da trava não muda nenhuma decisão.",
  'fp-trava:supervision:notSupervisorOfTarget:create+update:admin': "Trava relacional do B2: a condição começa por role === 'agent' e é falsa para todo papel humano (provado em tests/v05-b2-authorization-expectations.test.mjs, 'equivalências'); tirar o papel humano da trava não muda nenhuma decisão.",
  'abre-trava:supervision:recordOfAnotherAccount:update': 'Trava relacional do B2: abrir a trava a quem escreve (owner, admin, collaborator) não alcança o agente, único papel em que a condição vale; o colaborador continua negado pela regra de criação/campo da coleção.',
  'fp-trava:supervision:recordOfAnotherAccount:update:owner': "Trava relacional do B2: a condição começa por role === 'agent' e é falsa para todo papel humano (provado em tests/v05-b2-authorization-expectations.test.mjs, 'equivalências'); tirar o papel humano da trava não muda nenhuma decisão.",
  'fp-trava:supervision:recordOfAnotherAccount:update:admin': "Trava relacional do B2: a condição começa por role === 'agent' e é falsa para todo papel humano (provado em tests/v05-b2-authorization-expectations.test.mjs, 'equivalências'); tirar o papel humano da trava não muda nenhuma decisão.",
  'fp-trava:learningLog:learningOfAnotherAgent:create+update:owner': "Trava relacional do B2: a condição começa por role === 'agent' e é falsa para todo papel humano (provado em tests/v05-b2-authorization-expectations.test.mjs, 'equivalências'); tirar o papel humano da trava não muda nenhuma decisão.",
  'fp-trava:agentRuns:runOfIdentity:update:owner': "Trava relacional do B2: a condição começa por role === 'agent' e é falsa para todo papel humano (provado em tests/v05-b2-authorization-expectations.test.mjs, 'equivalências'); tirar o papel humano da trava não muda nenhuma decisão.",
  'fp-trava:learningLog:learningOfAnotherAgent:create+update:admin': "Trava relacional do B2: a condição começa por role === 'agent' e é falsa para todo papel humano (provado em tests/v05-b2-authorization-expectations.test.mjs, 'equivalências'); tirar o papel humano da trava não muda nenhuma decisão.",
  'fp-trava:agentRuns:runOfIdentity:update:admin': "Trava relacional do B2: a condição começa por role === 'agent' e é falsa para todo papel humano (provado em tests/v05-b2-authorization-expectations.test.mjs, 'equivalências'); tirar o papel humano da trava não muda nenhuma decisão.",
  'fp-trava:learningLog:learningOfAnotherAgent:create+update:collaborator': "Trava relacional do B2: a condição começa por role === 'agent' e é falsa para todo papel humano (provado em tests/v05-b2-authorization-expectations.test.mjs, 'equivalências'); tirar o papel humano da trava não muda nenhuma decisão.",
  'fp-trava:agentRuns:runOfIdentity:update:collaborator': "Trava relacional do B2: a condição começa por role === 'agent' e é falsa para todo papel humano (provado em tests/v05-b2-authorization-expectations.test.mjs, 'equivalências'); tirar o papel humano da trava não muda nenhuma decisão.",
  'min:approvals.history:historico': 'Acrescentar ao histórico exige mudança de situação (entrada sem transição é negada), e mudar a situação da solicitação é de quem aprova.',
  'min:decisions.status:Aprovada>Rejeitada': 'A trava decisionDecided sela o campo status de decisão decidida para quem aprova.',
  'min:decisions.status:Aprovada>Substituída': 'A trava decisionDecided sela o campo status de decisão decidida para quem aprova.',
  'min:decisions.status:Rejeitada>Aprovada': 'A trava decisionDecided sela o campo status de decisão decidida para quem aprova.',
  'min:decisions.status:Rejeitada>Substituída': 'A trava decisionDecided sela o campo status de decisão decidida para quem aprova.',
  'min:decisions.status:Substituída>Aprovada': 'A trava decisionDecided sela o campo status de decisão decidida para quem aprova.',
  'min:decisions.status:Substituída>Rejeitada': 'A trava decisionDecided sela o campo status de decisão decidida para quem aprova.',
  'min:evidence.verification:verified>declared': 'A trava evidenceVerified sela o campo verification de evidência verificada para quem aprova.',
  'obs:snapshots.campos': 'A trava always de snapshots exige quem aprova para qualquer alteração.',
  'agente:snapshots.campos': 'A trava always de snapshots exige quem aprova para qualquer alteração.',
  'obs:syncRuns.campos': 'A trava always de syncRuns exige quem aprova para qualquer alteração.',
  'agente:syncRuns.campos': 'A trava always de syncRuns exige quem aprova para qualquer alteração.',
  'rm-trava:connections:always:create+update+delete': 'Conexões têm criação e exclusão sem papéis e todos os campos do servidor: a trava é redundante.',
  'abre-trava:connections:always:create+update+delete': 'Idem: criação e exclusão sem papéis e campos do servidor continuam negando.',
  'abre:connections.create': 'A trava always e os campos do servidor continuam negando a criação.',
  'agente:connections.create': 'A trava always e os campos do servidor continuam negando a criação.',
  'abre:connections.delete': 'A trava always (exclusão) continua negando.',
  'agente:connections.delete': 'A trava always (exclusão) continua negando.',
  // 'codigo:11:completude' deixou de ser equivalente (A-04): sem a guarda, campo do esquema sem linha na tabela dá TypeError ou é aceito
  // em silêncio (valor undefined). Detectada por tests/v05-default-deny.test.mjs ("campo declarado no esquema mas sem linha na tabela").
  'codigo:15:papel': 'A tabela já restringe a criação de projetos ao proprietário (projects.create).',
  'codigo:23:servidor': 'Sem o desvio, identificador e campo fixo caem em "Campo sem regra" e continuam negados.'
}

// ---- Execução ----
const wanted = only?.includes(',') ? new Set(only.split(',')) : null
const selected = mutations.filter(m => !only || (wanted ? wanted.has(m.id) : m.kind === only || m.id.startsWith(only)))
// MUTATION_LIST=1 só lista os identificadores selecionados (nada é alterado nem executado).
if (process.env.MUTATION_LIST) { for (const m of selected) console.log(m.id + '\t' + m.kind); process.exit(0) }
// MUTATION_EQUIV=1: para cada mutação de TABELA, mede em processo quantas das decisões da matriz de comportamento
// (golden-authorization.mjs: coleção x campo/transição x contexto x papel) mudam. Zero = a mutação não altera nenhum
// comportamento do espaço enumerado (candidata a equivalente; a justificativa estrutural é conferida à parte).
// Não grava arquivos nem roda testes; altera só os objetos em memória e os restaura.
if (process.env.MUTATION_EQUIV) {
  const golden = await import('./golden-authorization.mjs')
  const baseline = golden.cases().map(c => c.expected)
  const originalParts = {PERMISSIONS: {...PERMISSIONS}, AUTHORSHIP: {...AUTHORSHIP}}
  for (const m of selected) {
    if (m.apply.file) continue
    const mutated = clone()
    m.apply(mutated)
    for (const part of ['PERMISSIONS', 'AUTHORSHIP']) { for (const k of Object.keys(originalParts[part])) delete (part === 'PERMISSIONS' ? PERMISSIONS : AUTHORSHIP)[k]; Object.assign(part === 'PERMISSIONS' ? PERMISSIONS : AUTHORSHIP, mutated[part]) }
    let changed = 0, first = ''
    try { golden.cases().forEach((c, i) => { if (c.expected !== baseline[i]) { changed++; first ||= c.id } }) } finally {
      for (const part of ['PERMISSIONS', 'AUTHORSHIP']) { const live = part === 'PERMISSIONS' ? PERMISSIONS : AUTHORSHIP; for (const k of Object.keys(live)) delete live[k]; Object.assign(live, originalParts[part]) }
    }
    console.log([m.id, m.kind, changed, first].join('\t'))
  }
  process.exit(0)
}
const results = []
const tsv = path.join(out, 'table-mutations.tsv')
writeFileSync(tsv, 'id\ttipo\tresultado\tdetectada_por\tsegundos\tdescricao\ttestes\n')

async function evaluate(label) {
  const killers = [], names = []
  let seconds = 0, timeout = false
  for (const group of GROUPS) {
    if (group.onlyIfSurvived && killers.length) continue
    const r = await run(group.args)
    seconds += r.seconds
    if (r.timeout) { timeout = true; continue }
    if (r.killed) { killers.push(group.name); names.push(...r.names) }
  }
  return {label, killers, names, seconds, timeout}
}

function restoreTable() { writeFileSync(TABLE, original); if (sha(readFileSync(TABLE, 'utf8')) !== originalHash) throw Error('restauração da tabela falhou') }

// Controle: a tabela reescrita a partir dos dados, sem mutação, precisa passar em todos os grupos.
try {
  writeFileSync(TABLE, moduleFor(clone()))
  const control = await evaluate('controle')
  if (control.killers.length || control.timeout) { console.error('CONTROLE FALHOU', control); process.exitCode = 2 }
  else console.error('controle: tabela reescrita passa em todos os grupos (' + control.seconds + 's)')
} finally { restoreTable() }

if (!process.exitCode) for (const m of selected) {
  let result
  if (m.apply.file) {
    const file = path.join(repo, m.apply.file), text = readFileSync(file, 'utf8'), crlf = text.includes('\r\n')
    const from = crlf ? m.apply.from.replace(/\n/g, '\r\n') : m.apply.from, to = crlf ? m.apply.to.replace(/\n/g, '\r\n') : m.apply.to
    const hits = text.split(from).length - 1
    if (hits !== 1) { result = {invalid: 'trecho encontrado ' + hits + ' vezes'} }
    else {
      let patched = text.replace(from, () => to)
      if (m.apply.file === 'server/hermes/api.mjs' && to.includes('SERVER_AUTHORITY') && !patched.includes('import {SERVER_AUTHORITY}')) patched = patched.replace("import {openRepository} from '../persistence/repository.mjs'", "import {openRepository, SERVER_AUTHORITY} from '../persistence/repository.mjs'")
      writeFileSync(file, patched)
      try { result = await evaluate(m.id) } finally { writeFileSync(file, text) }
      if (sha(readFileSync(file, 'utf8')) !== sha(text)) throw Error('restauração falhou: ' + m.apply.file)
    }
  } else {
    const mutated = clone()
    m.apply(mutated)
    writeFileSync(TABLE, moduleFor(mutated))
    try { result = await evaluate(m.id) } finally { restoreTable() }
  }
  const status = result.invalid ? 'INVALIDA' : result.killers.length ? 'MORTA' : result.timeout ? 'TEMPO ESGOTADO' : (EQUIVALENT[m.id] || (m.kind === 'campo-papel' && classify(m.id))) ? 'EQUIVALENTE' : 'SOBREVIVEU'
  results.push({id: m.id, kind: m.kind, status, killers: result.killers || [], what: m.what})
  writeFileSync(tsv, [m.id, m.kind, status + (result.invalid ? ' (' + result.invalid + ')' : ''), (result.killers || []).join('+'), result.seconds ?? '-', m.what, (result.names || []).join(' | ')].join('\t') + '\n', {flag: 'a'})
  console.error(status.padEnd(14), m.id)
}

const summary = {total: results.length, byStatus: {}, byKind: {}, killedBy: {geradosApenas: 0, E1Matriz: 0, ambos: 0, outros: 0}, survivors: results.filter(r => r.status === 'SOBREVIVEU').map(r => r.id), timeouts: results.filter(r => r.status === 'TEMPO ESGOTADO').map(r => r.id), invalid: results.filter(r => r.status === 'INVALIDA').map(r => r.id), equivalent: Object.fromEntries(results.filter(r => r.status === 'EQUIVALENTE').map(r => [r.id, EQUIVALENT[r.id] || (() => { const c = classify(r.id); return c.klass + ': ' + c.why })()]))}
for (const r of results) {
  summary.byStatus[r.status] = (summary.byStatus[r.status] || 0) + 1
  summary.byKind[r.kind] ??= {}
  summary.byKind[r.kind][r.status] = (summary.byKind[r.kind][r.status] || 0) + 1
  if (r.status !== 'MORTA') continue
  const g = r.killers.includes('gerados'), e = r.killers.includes('E1-matriz')
  if (g && e) summary.killedBy.ambos++; else if (g) summary.killedBy.geradosApenas++; else if (e) summary.killedBy.E1Matriz++; else summary.killedBy.outros++
}
writeFileSync(path.join(out, 'table-mutations-summary.json'), JSON.stringify(summary, null, 1))
console.log(JSON.stringify(summary, null, 1))
if (summary.survivors.length || summary.timeouts.length || summary.invalid.length) process.exitCode = 1
