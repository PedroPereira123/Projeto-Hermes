// Justificativas ESTRUTURAIS e executáveis para as mutações de tabela da família "campo-papel" (A-03) que a matriz
// de comportamento não distingue. Uma mutação só é classificada equivalente se (1) zero decisões da matriz mudam
// (medido por MUTATION_EQUIV=1 em table-mutations.mjs) E (2) uma precondição estrutural, conferida aqui contra a
// tabela vigente, prova que outra camada do verificador nega o mesmo papel em todo caso em que a camada mutada
// seria consultada. Sem as duas, a mutação continua "SOBREVIVEU" e é uma lacuna.
//
// Camadas do verificador (server/auth/permissions.mjs), em ordem: papel da criação/exclusão; papel do campo ou da
// transição; travas (papéis exigidos a mais quando a condição vale). Uma alteração exige TODAS.
import {PERMISSIONS} from '../../server/auth/permission-table.mjs'
import {CONDITIONS} from '../../server/auth/permissions.mjs'
import {BASE, actorFor} from './golden-authorization.mjs'

const ROLE = '(owner|admin|collaborator|observer|agent)'

export function parse(id) {
  let m
  if ((m = id.match(new RegExp(`^fp-trava-campo:([^:]+):([^:]+):([^:]+):(.+)$`)))) return {kind: 'trava-campo', c: m[1], when: m[2], acts: m[3], field: m[4]}
  if ((m = id.match(new RegExp(`^fp-trava:([^:]+):([^:]+):([^:]+):${ROLE}$`)))) return {kind: 'trava', c: m[1], when: m[2], acts: m[3], role: m[4]}
  if ((m = id.match(new RegExp(`^fp:(\\w+)\\.(create|delete):${ROLE}$`)))) return {kind: 'lista', c: m[1], act: m[2], role: m[3]}
  if ((m = id.match(new RegExp(`^fp:(\\w+)\\.(\\w+):(preencher|esvaziar|historico):${ROLE}$`)))) return {kind: m[3], c: m[1], field: m[2], role: m[4]}
  if ((m = id.match(new RegExp(`^fp:(\\w+)\\.(\\w+):(.+)>(.+):${ROLE}$`)))) return {kind: 'transicao', c: m[1], field: m[2], from: m[3], to: m[4], role: m[5]}
  if ((m = id.match(new RegExp(`^fp:(\\w+)\\.(\\w+):${ROLE}$`)))) return {kind: 'campo', c: m[1], field: m[2], role: m[3]}
  return null
}

const A = ['owner', 'admin']
// Papéis que a tabela admite para um campo, em qualquer forma de especificação ('server', 'key' e 'fixed' não admitem nenhum).
const rolesOf = spec => Array.isArray(spec) ? spec
  : spec?.transitions ? [...new Set(spec.transitions.flatMap(t => t[2]))]
  : spec?.set ? [...new Set([...spec.set, ...spec.clear])] : spec?.history || []
const fieldsOf = (c, lock) => lock.fields === '*' || !lock.fields ? Object.keys(PERMISSIONS[c].fields) : lock.fields.filter(f => f !== '@ownedFields')
const holds = (when, c, record, role) => CONDITIONS[when](record, record, {actor: actorFor(role), role})

// Papéis que o campo admite NOS ESTADOS em que a trava vale. Para um campo de estado cuja condição depende do próprio
// valor (ex.: evidenceVerified vale com verification = 'verified'), só contam as transições que partem desses estados.
function rolesUnderLock(rules, c, field, lock, role) {
  const spec = rules.fields[field]
  if (!spec?.transitions) return rolesOf(spec)
  const values = [...new Set(spec.transitions.map(t => t[0]))].filter(v => v !== null)
  const at = v => holds(lock.when, c, {...BASE[c], [field]: v}, role)
  const dependent = !values.every(at) || !at(undefined)
  if (!dependent) return rolesOf(spec)
  const states = values.filter(at)
  return [...new Set(spec.transitions.filter(t => states.includes(t[0])).flatMap(t => t[2]))]
}

// Uma trava vigente do registro nega o papel em todo caso em que este campo/transição é consultado?
function lockDenies(c, field, record, role, act = 'update') {
  return (PERMISSIONS[c].locks || []).find(lock => lock.acts.includes(act) && (act !== 'update' || lock.fields === '*' || lock.fields?.includes(field)) &&
    !lock.roles.includes(role) && holds(lock.when, c, act === 'create' ? null : record, role) && (act !== 'create' || holds(lock.when, c, record, role)))
}

const note = (klass, why) => ({klass, why})

export function classify(id) {
  const p = parse(id)
  if (!p) return null
  const rules = p.c && PERMISSIONS[p.c]
  if (!rules) return null
  const base = BASE[p.c]

  if (p.kind === 'lista') {
    const lock = lockDenies(p.c, null, base, p.role, p.act)
    if (lock) return note('trava-domina', `a trava ${lock.when} (${p.act}) exige ${lock.roles.join('+') || 'ninguém'} e nega ${p.role} antes da lista`)
    return null
  }
  if (p.kind === 'campo' || p.kind === 'preencher' || p.kind === 'esvaziar') {
    // Em atualização, a trava `always`/condicional do campo nega o papel quando a condição vale no registro de base.
    const lock = lockDenies(p.c, p.field, base, p.role)
    if (lock) return note('trava-domina', `a trava ${lock.when} cobre ${p.c}.${p.field} e exige ${lock.roles.join('+') || 'ninguém'}: ${p.role} é negado antes e depois`)
    return null
  }
  if (p.kind === 'transicao') {
    if (p.from === 'null') return null   // ausente → valor: a matriz já cobre (sem equivalência)
    const record = {...base, [p.field]: p.from}
    const lock = lockDenies(p.c, p.field, record, p.role)
    if (lock) return note('trava-domina', `a trava ${lock.when} vale quando ${p.field} = ${p.from} e exige ${lock.roles.join('+') || 'ninguém'}: ${p.role} é negado antes e depois`)
    return null
  }
  if (p.kind === 'historico') {
    // Acrescentar ao histórico exige mudar o campo ligado (entrada com de = para é negada); mudar o campo exige a transição.
    const link = rules.fields[p.field].link
    const transitions = rules.fields[link].transitions
    if (transitions.every(t => !t[2].includes(p.role))) return note('historico-exige-transicao', `${p.role} não consta de nenhuma transição de ${p.c}.${link}; sem mudar ${link} não há entrada de histórico válida`)
    return null
  }
  if (p.kind === 'trava') {
    const lock = (rules.locks || []).find(l => l.when === p.when && l.acts.join('+') === p.acts)
    if (!lock) return null
    // (a) a condição não vale para este papel em nenhum contexto (ex.: runOfAnotherAgent só vale para o papel agent);
    if (p.role !== 'agent' && p.when === 'runOfAnotherAgent') {
      const contexts = [{}, {ownerAccount: 'outra'}, {ownerAccount: undefined}, {state: 'finished'}].map(x => ({...base, ...x}))
      if (contexts.every(record => !holds(p.when, p.c, record, p.role))) return note('condicao-nao-vale', `a condição ${p.when} só vale para o papel agent`)
    }
    // (b) a camada de base (lista de criação/exclusão e campos tocados pela trava) já nega o papel.
    const reasons = []
    for (const act of lock.acts) {
      if (act === 'create') { if (rules.create.includes(p.role)) { if (!serverFieldGuards(p.c, p.when)) return null; reasons.push(`criação de ${p.when} exige campo só do servidor`) } else reasons.push('criação: o papel não consta de create') }
      if (act === 'delete') { if (rules.delete.includes(p.role)) return null; reasons.push('exclusão: o papel não consta de delete') }
      if (act === 'update') { for (const f of fieldsOf(p.c, lock)) if (rolesUnderLock(rules, p.c, f, lock, p.role).includes(p.role)) return null; reasons.push('alteração: nenhum campo da trava admite o papel (nos estados em que a trava vale)') }
    }
    return note('base-domina', `${p.role}: ` + reasons.join('; '))
  }
  if (p.kind === 'trava-campo') {
    // Retirar um campo da lista da trava é equivalente se o próprio campo já nega tudo o que a trava negaria.
    const lock = (rules.locks || []).find(l => l.when === p.when && l.acts.join('+') === p.acts)
    const spec = rules.fields[p.field]
    if (!lock) return null
    if (typeof spec === 'string' && ['fixed', 'server', 'key'].includes(spec)) return note('campo-ja-negado', `${p.c}.${p.field} é '${spec}': nenhum papel o altera pelo cliente`)
    if (spec?.transitions) {
      // Nos estados em que a trava vale, toda transição de saída já exige apenas papéis que a trava também admite.
      const states = [...new Set(spec.transitions.map(t => t[0]))].filter(v => v !== null && holds(lock.when, p.c, {...base, [p.field]: v}, 'collaborator'))
      if (states.length && spec.transitions.filter(t => states.includes(t[0])).every(t => t[2].every(role => lock.roles.includes(role)))) return note('transicao-ja-restrita', `as transições de ${p.c}.${p.field} a partir de ${states.join(', ')} só admitem papéis que a trava também admite (${lock.roles.join('+')})`)
    }
    return null
  }
  return null
}

// Criar um registro com a condição verdadeira exige gravar um campo que só o servidor grava.
function serverFieldGuards(c, when) {
  const field = {githubItem: 'external', githubMilestone: 'externalId'}[when]
  return !!field && PERMISSIONS[c].fields[field] === 'server'
}
