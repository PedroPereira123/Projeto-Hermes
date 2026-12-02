// Autorização Default Deny (ADR-V05-001): interpreta a tabela única de server/auth/permission-table.mjs.
// Decidido no servidor, registro a registro, dentro da transação. O que a tabela não lista é negado.
// A origem informada pelo chamador não dispensa nada: a autoridade interna do servidor não passa por aqui
// (ver repository.SERVER_AUTHORITY). Devolve o registro a gravar, com a autoria definida pelo servidor.
import {same} from '../../dist/domain/changes.mjs'
import {SCHEMA, undeclaredPaths} from '../../dist/domain/schema.mjs'
import {PERMISSIONS, AUTHORSHIP} from './permission-table.mjs'

const denied = message => Object.assign(Error(message), {status: 403, code: 'forbidden'})
const hidden = () => Object.assign(Error('Projeto inexistente.'), {status: 404, code: 'not_found'})

export const canWrite = role => ['owner', 'admin', 'collaborator'].includes(role)
export const canApprove = role => ['owner', 'admin'].includes(role)
export const canManage = canApprove
export const canExport = role => ['owner', 'admin', 'collaborator', 'observer'].includes(role)

const APPROVER_MESSAGE = 'Aprovar, decidir, verificar ou alterar o que já foi aceito exige papel de administrador ou proprietário.'
const OPEN = ['Aguardando aprovação', 'Revisão solicitada']
const DECIDED = ['Aprovada', 'Rejeitada', 'Substituída']
const IMPORTED_ORIGINS = ['GitHub', 'GitHub Actions']
const moved = (current, next, field) => !same(current?.[field], next?.[field])
const empty = value => value === undefined || value === null || value === '' || value === false ||
  (Array.isArray(value) && !value.length) || (typeof value === 'object' && !Array.isArray(value) && !Object.keys(value).length)
const SPECIAL = ['key', 'fixed', 'server', 'stamp']

// Condições das travas da tabela. Recebem (atual, resultante, {actor, role}); na criação, "atual" é null.
export const CONDITIONS = {
  always: () => true,
  githubProject: (current, next) => String((current || next)?.origin || '').startsWith('github'),
  githubItem: (current, next) => !!(current || next)?.external?.connectionId,
  // Só um bloqueio sem origem no GitHub pode ser removido pela interface (bloqueio legado).
  githubBlockChange: (current, next) => !!current?.external?.connectionId && moved(current, next, 'blocked') && (!!next?.blocked || current.blocked?.source === 'github'),
  approvalClosed: current => !!current && !OPEN.includes(current.status),
  decisionDecided: current => !!current && DECIDED.includes(current.status),
  evidenceVerified: current => current?.verification === 'verified',
  evidenceImported: (current, next) => IMPORTED_ORIGINS.includes((current || next)?.origin),
  githubMilestone: (current, next) => !!(current || next)?.externalId,
  githubDependency: (current, next) => (current || next)?.source === 'github' || next?.source === 'github',
  runClosed: current => !!current && (current.state === 'finished' || !!current.end),
  runOfAnotherAgent: (current, next, {actor, role}) => role === 'agent' && (current || next)?.ownerAccount !== actor.userId,
  runOfIdentity: (current, next, {role}) => role === 'agent' && typeof current?.agent === 'string' && current.agent.startsWith('usr-'),
  recordOfAnotherAccount: (current, next, {actor, role}) => role === 'agent' && current?.account !== actor.userId,
  // B2 (contrato C6): sem as funções de contexto, negam (Default Deny).
  notSupervisorOfTarget: (current, next, {actor, role, project, supervises}) => role === 'agent' &&
    !(typeof supervises === 'function' && supervises(project, actor.userId, (current || next)?.targetAgent) === true),
  learningOfAnotherAgent: (current, next, {actor, role, project, lookup}) => role === 'agent' &&
    !(typeof lookup === 'function' && !!(next || current)?.run && lookup('agentRuns', project, (next || current).run)?.ownerAccount === actor.userId)
}

// Papéis que fazem alguma escrita na coleção (para o caso de alterar registro que sumiu: vira conflito).
const writers = rules => new Set([...rules.create, ...Object.values(rules.fields).flatMap(spec =>
  Array.isArray(spec) ? spec : spec?.transitions ? spec.transitions.flatMap(t => t[2]) : spec?.set ? [...spec.set, ...spec.clear] : spec?.history || [])])

function refuse(role, roles, message) {
  if (role === 'observer') return denied('Seu papel neste projeto é somente leitura.')
  if (role === 'agent') return denied(message && roles.length ? message : 'Identidades de agente apenas declaram evidências, eventos e as próprias sessões.')
  if (!roles.length) return denied(message || 'Esta alteração é reservada ao servidor.')
  if (roles.every(r => canApprove(r))) return denied(message || APPROVER_MESSAGE)
  return denied(message || 'Alteração não autorizada pela tabela de permissões.')
}
const need = (roles, role, message) => { if (!roles.includes(role)) throw refuse(role, roles, message) }

export function authorizeChange(actor, roleOf, options = {}) {
  // O terceiro argumento já foi a origem; hoje só aceita {now}. Nenhuma origem dispensa a tabela (DA-03).
  const now = typeof options === 'object' && typeof options?.now === 'function' ? options.now : Date.now
  const lookup = typeof options?.lookup === 'function' ? options.lookup : null
  const supervises = typeof options?.supervises === 'function' ? options.supervises : null
  const stampValue = kind => kind === 'name' ? actor.name || actor.userId : kind === 'id' ? actor.userId : new Date(now()).toISOString()
  const stamps = map => Object.fromEntries(Object.entries(map).map(([field, kind]) => [field, stampValue(kind)]))

  return (op, current, next) => {
    const role = actor.isOwner ? 'owner' : roleOf(op.project)
    if (!role) throw hidden()
    if (op.collection === 'projects' && op.type === 'create' && !current && !actor.isOwner) throw denied('Só o proprietário cria projetos.')
    const rules = PERMISSIONS[op.collection]
    if (!rules || !SCHEMA[op.collection]) throw denied('Coleção não autorizada.')
    const ctx = {actor, role, project: op.project, lookup, supervises}
    const locks = act => (rules.locks || []).filter(lock => lock.acts.includes(act) && CONDITIONS[lock.when](current, next, ctx))

    // Alteração de um registro que já não existe: só confere se o papel escreve na coleção (o repositório trata o conflito).
    if (!current && !next) { need([...writers(rules)], role); return }

    if (current && !next) {
      need(rules.delete, role, 'Excluir este registro não é permitido ao seu papel.')
      for (const lock of locks('delete')) need(lock.roles, role, lock.message)
      return
    }

    const added = {}   // entradas novas de históricos, carimbadas no fim
    if (!current) {
      need(rules.create, role, 'Criar este registro não é permitido ao seu papel.')
      for (const lock of locks('create')) need(lock.roles, role, lock.message)
      for (const field of Object.keys(next)) if (!rules.fields[field] || !SCHEMA[op.collection][field]) throw denied('Campo não autorizado: ' + op.collection + '.' + field + '.')
      const extra = undeclaredPaths(op.collection, next)
      if (extra.length) throw denied('Campo não declarado: ' + op.collection + '.' + extra[0] + '.')
      for (const [field, value] of Object.entries(next)) {
        const spec = rules.fields[field]
        if (spec === 'stamp' || value === undefined) continue
        if (spec === 'server' && !empty(value)) throw denied('O campo ' + field + ' é gravado só pelo servidor.')
        if (spec.history && !empty(value)) throw denied('O histórico é escrito pelo servidor a partir dos atos; um registro não nasce com histórico.')
        if (spec.transitions && value !== null) transition(spec, field, null, value)
        if (spec.set && !empty(value)) need(spec.set, role)
      }
    } else {
      const changed = [...new Set([...Object.keys(current), ...Object.keys(next)])].filter(field => moved(current, next, field))
      for (const field of changed) {
        const spec = rules.fields[field]
        if (!spec || !SCHEMA[op.collection][field]) throw denied('Campo não autorizado: ' + op.collection + '.' + field + '.')
        if (spec === 'stamp') continue
        if (spec === 'key' || spec === 'fixed') throw denied('O campo ' + field + ' não muda depois de criado.')
        if (spec === 'server') throw (role === 'observer' || role === 'agent' ? refuse(role, []) : denied('Este dado é mantido pelo servidor (' + field + '). Altere na origem e sincronize.'))
        const extra = undeclaredPaths(op.collection, {[field]: next[field]})
        if (extra.length) throw denied('Campo não declarado: ' + op.collection + '.' + extra[0] + '.')
        if (Array.isArray(spec)) need(spec, role)
        else if (spec.set) need(empty(next[field]) ? spec.clear : spec.set, role)
        else if (spec.transitions) transition(spec, field, current[field] ?? null, next[field] ?? null)
        else if (spec.history) added[field] = appended(spec, field)
        else throw denied('Campo sem regra: ' + op.collection + '.' + field + '.')
      }
      const acted = changed.filter(field => rules.fields[field] !== 'stamp')
      for (const lock of locks('update')) {
        const fields = lock.fields === '*' ? acted : lock.fields.flatMap(f => f === '@ownedFields' ? current.external?.ownedFields || [] : [f])
        if (acted.some(field => fields.includes(field))) need(lock.roles, role, lock.message)
      }
    }
    return stamped()

    function transition(spec, field, from, to) {
      const rule = spec.transitions.find(([a, b]) => a === from && b === to)
      if (!rule) throw denied('Transição não autorizada: ' + op.collection + '.' + field + ' ' + from + ' → ' + to + '.')
      need(rule[2], role)
    }

    // Lista só de acréscimos. As chaves de autoria (quem, quando, conta) são do servidor e não contam na comparação.
    function appended(spec, field) {
      const own = Object.keys(AUTHORSHIP[op.collection]?.historyEntry || {})
      const strip = entry => Object.fromEntries(Object.entries(entry || {}).filter(([k]) => !own.includes(k)))
      const before = current[field] || [], after = Array.isArray(next[field]) ? next[field] : []
      if (after.length < before.length || before.some((entry, i) => !same(strip(entry), strip(after[i])))) throw denied('O histórico de um registro só aceita acréscimos.')
      const fresh = after.slice(before.length)
      if (!fresh.length) return []
      need(spec.history, role)
      if (fresh.length > 1) throw denied('Cada ato acrescenta uma única entrada ao histórico.')
      const entry = fresh[0]
      // A entrada registra uma mudança real do campo ligado: de onde estava para onde foi.
      if (spec.link && (entry.from === entry.to || entry.from !== (current[spec.link] ?? null) || entry.to !== (next[spec.link] ?? null))) throw denied('A entrada do histórico não corresponde à mudança registrada.')
      return fresh
    }

    // Registro final: valores de autoria do cliente descartados e os do servidor aplicados.
    function stamped() {
      const final = structuredClone(next)
      const authorship = AUTHORSHIP[op.collection] || {}
      for (const [field, spec] of Object.entries(rules.fields)) {
        if (spec !== 'stamp') continue
        if (current && field in current) final[field] = current[field]
        else delete final[field]
      }
      if (!current && authorship.create) Object.assign(final, stamps(authorship.create))
      // Remediação B2-S03: valor inicial definido pelo servidor quando o cliente não o envia (só na criação).
      if (!current) for (const [field, value] of Object.entries(authorship.defaults || {})) if (final[field] === undefined) final[field] = value
      // B2: carimbos que só valem quando o ato é de uma conta de agente (contratos C1 e C2). O sinal só é
      // carimbado quando o ato tem efeito além dos carimbos, para não transformar um envio sem efeito em gravação.
      if (role === 'agent') {
        if (!current && authorship.agentCreate) Object.assign(final, stamps(authorship.agentCreate))
        const effective = !current || [...new Set([...Object.keys(current), ...Object.keys(final)])].some(field => rules.fields[field] !== 'stamp' && moved(current, final, field))
        if (authorship.agentSignal && effective) Object.assign(final, stamps(authorship.agentSignal))
      }
      for (const [field, map] of Object.entries(authorship.set || {})) if (!empty(next[field]) && (!current || moved(current, next, field))) Object.assign(final, stamps(map))
      for (const [field, byValue] of Object.entries(authorship.become || {})) for (const [value, map] of Object.entries(byValue)) if (final[field] === value && current?.[field] !== value) Object.assign(final, stamps(map))
      for (const [field, entries] of Object.entries(added)) final[field] = [...(current[field] || []), ...entries.map(entry => ({...entry, ...stamps(authorship.historyEntry || {})}))]
      return final
    }
  }
}

export const isSpecialField = spec => SPECIAL.includes(spec)
