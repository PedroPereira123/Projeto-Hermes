// Associação de agente a projeto (contrato C4): linha de memberships com role = 'agent', mais perfil funcional
// (texto livre até 80 caracteres) e supervisor opcional, que é outra conta de agente associada ao MESMO projeto.
// Sem ciclos (próprio, direto, indireto). A supervisão é relação direta: "supervises" não é transitivo.
// Quem chama decide quem pode gerir (requireManage na rota); aqui só ficam as regras da associação.
const MAX_PROFILE = 80
const fail = (status, code, message) => Object.assign(Error(message), {status, code})

export function createAgents(repo, {now = Date.now} = {}) {
  const membership = (project, userId) => repo.one('SELECT m.role, m.profile, m.supervisor_id, u.kind, u.disabled_at FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.project_id = ? AND m.user_id = ?', project, userId)
  const audit = (userId, detail) => repo.run('INSERT INTO security_log (at, user_id, event, detail) VALUES (?, ?, ?, ?)', new Date(now()).toISOString(), userId, 'agent_association', String(detail).slice(0, 200))

  function cleanProfile(profile) {
    if (profile === null || profile === '') return null
    if (typeof profile !== 'string' || profile.trim().length > MAX_PROFILE) throw fail(400, 'invalid_profile', 'O perfil do agente tem até ' + MAX_PROFILE + ' caracteres.')
    return profile.trim() || null
  }

  // Sobe a cadeia de supervisores a partir do candidato; chegar ao próprio agente é ciclo.
  function cycle(project, agentId, supervisorId) {
    const seen = new Set()
    for (let current = supervisorId; current; current = membership(project, current)?.supervisor_id) {
      if (current === agentId) return true
      if (seen.has(current)) return false   // ciclo antigo, alheio a este agente (não deveria existir)
      seen.add(current)
    }
    return false
  }

  function checkSupervisor(project, agentId, supervisorId) {
    if (supervisorId === null) return null
    if (typeof supervisorId !== 'string' || !supervisorId) throw fail(400, 'invalid_supervisor', 'Supervisor inválido.')
    if (supervisorId === agentId || cycle(project, agentId, supervisorId)) throw fail(400, 'supervision_cycle', 'A supervisão não pode formar ciclo.')
    const row = membership(project, supervisorId)
    if (!row || row.role !== 'agent' || row.kind !== 'agent' || row.disabled_at) throw fail(400, 'invalid_supervisor', 'O supervisor precisa ser uma conta de agente ativa associada a este projeto.')
    return supervisorId
  }

  // Campo omitido (undefined) é mantido; nulo ou texto vazio limpa.
  function setAgentAssociation({project, agentId, profile, supervisorId} = {}) {
    const row = typeof project === 'string' && typeof agentId === 'string' && membership(project, agentId)
    if (!row || row.role !== 'agent' || row.kind !== 'agent') throw fail(400, 'not_associated', 'Associe a conta de agente ao projeto antes de definir perfil e supervisor.')
    const nextProfile = profile === undefined ? row.profile : cleanProfile(profile)
    const nextSupervisor = supervisorId === undefined ? row.supervisor_id : checkSupervisor(project, agentId, supervisorId)
    repo.run('UPDATE memberships SET profile = ?, supervisor_id = ? WHERE project_id = ? AND user_id = ?', nextProfile, nextSupervisor, project, agentId)
    audit(agentId, project + ' supervisor ' + (nextSupervisor || 'nenhum'))
    return association(project, agentId)
  }

  // Ao remover a associação de um agente, ninguém no projeto continua apontando para ele como supervisor.
  const detach = (project, agentId) => repo.run('UPDATE memberships SET supervisor_id = NULL WHERE project_id = ? AND supervisor_id = ?', project, agentId)

  // Relação direta e viva: os dois associados ao projeto com papel de agente, e o supervisor ativo.
  function supervises(project, supervisorId, agentId) {
    if (typeof project !== 'string' || typeof supervisorId !== 'string' || typeof agentId !== 'string' || !supervisorId || supervisorId === agentId) return false
    return !!repo.one(`SELECT 1 AS x FROM memberships m JOIN memberships s ON s.project_id = m.project_id AND s.user_id = m.supervisor_id JOIN users su ON su.id = s.user_id
      WHERE m.project_id = ? AND m.user_id = ? AND m.role = 'agent' AND m.supervisor_id = ? AND s.role = 'agent' AND su.kind = 'agent' AND su.disabled_at IS NULL`, project, agentId, supervisorId)
  }

  const shape = row => ({agentId: row.user_id, username: row.username, displayName: row.display_name, disabled: !!row.disabled_at, profile: row.profile ?? null, supervisorId: row.supervisor_id ?? null})
  const query = `SELECT m.user_id, m.profile, m.supervisor_id, u.username, u.display_name, u.disabled_at FROM memberships m JOIN users u ON u.id = m.user_id
    WHERE m.project_id = ? AND m.role = 'agent' AND u.kind = 'agent'`
  const associations = project => repo.all(query + ' ORDER BY u.username', project).map(shape)
  function association(project, agentId) {
    const row = repo.one(query + ' AND m.user_id = ?', project, agentId)
    return row ? shape(row) : null
  }

  // Contexto de autorização da rota de alterações (contrato C6): leitura na mesma conexão e transação.
  const context = {
    lookup: (collection, project, key) => repo.record(collection, project, key)?.record ?? null,
    supervises
  }

  return {setAgentAssociation, supervises, associations, association, detach, context}
}
