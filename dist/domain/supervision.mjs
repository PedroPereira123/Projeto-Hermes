// Regras de domínio dos registros de supervisão (contrato C4). Sem DOM nem rede.
// A sessão citada (targetRun), quando presente, é do mesmo projeto e pertence ao agente supervisionado:
// o supervisor registra sobre a sessão do alvo, nunca sobre a de outra conta. A autorização (quem registra)
// fica na tabela Default Deny; aqui só a coerência entre os registros.
export function supervisionIssues(s) {
  const issues = []
  const runs = new Map((s?.agentRuns || []).map(run => [run.p + '\n' + run.id, run]))
  for (const record of s?.supervision || []) {
    if (record.targetRun === undefined || record.targetRun === null || record.targetRun === '') continue
    const run = runs.get(record.p + '\n' + record.targetRun)
    if (!run) issues.push({code: 'missing-ref', id: record.id, message: 'Supervisão cita sessão inexistente neste projeto: ' + record.targetRun})
    else if (!record.targetAgent || run.ownerAccount !== record.targetAgent) issues.push({code: 'invalid-ref', id: record.id, message: 'A sessão citada na supervisão não pertence ao agente supervisionado.'})
  }
  return issues
}
