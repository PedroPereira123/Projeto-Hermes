// Tabela única de permissões (ADR-V05-001, Default Deny). Só dados: o verificador está em permissions.mjs.
// Regra geral: o que não consta desta tabela é negado a todos os papéis. A autoridade interna do servidor
// (sincronização, importação, restauração, semente) não passa por aqui: usa repository.SERVER_AUTHORITY.
//
// Papéis por projeto: owner (proprietário da instância), admin, collaborator, observer, agent.
// Formas de um campo:
//   [papéis]            dado comum; qualquer mudança exige um destes papéis
//   'key'               identificador; nunca muda
//   'fixed'             definido na criação; nunca muda depois
//   'server'            gravado só pelo servidor; o cliente não cria nem altera
//   'stamp'             autoria definida pelo servidor; o valor do cliente é descartado (ver AUTHORSHIP)
//   {set, clear}        preencher exige "set"; esvaziar exige "clear"
//   {history, link}     lista só de acréscimos; acrescentar exige "history"; cada entrada nova é carimbada
//                       pelo servidor e precisa refletir a transição do campo "link"
//   {transitions}       campo de estado: cada par (de → para) é listado; null = ausente (criação)
// Travas: quando a condição vale no registro, os atos listados exigem também os papéis da trava.

export const ROLES = ['owner', 'admin', 'collaborator', 'observer', 'agent']
const O = ['owner'], A = ['owner', 'admin'], W = ['owner', 'admin', 'collaborator'], WA = [...W, 'agent'], NONE = []

// Transições: [de, para, papéis]. Cada par possível (valores do esquema e null na origem) aparece uma vez.
const pairs = (values, roleFor) => [null, ...values].flatMap(from => values.filter(to => to !== from).map(to => [from, to, roleFor(from, to)]))

const EXEC = ['not_started', 'in_progress', 'executed', 'cancelled']
const REVIEW = ['not_requested', 'awaiting', 'in_review', 'approved', 'changes_requested']
const APPROVAL = ['not_required', 'awaiting', 'approved', 'rejected']
const AP_STATUS = ['Aguardando aprovação', 'Revisão solicitada', 'Aprovada', 'Rejeitada']
const DEC_STATUS = ['Proposta', 'Em análise', 'Aprovada', 'Rejeitada', 'Substituída']
const VERIF = ['declared', 'imported', 'verified']
const NATURES = ['fact', 'agent_claim', 'ai_suggestion', 'human_decision', 'sync', 'evidence_import', 'operation', 'external_change']
const RUN = ['started', 'awaiting_approval', 'awaiting_supervision', 'paused', 'interrupted', 'finished']
const SUPERVISION = ['guidance', 'intervention', 'curation', 'technical_validation']
const CURATION = ['candidate']
const FLAG = [true, false]

// Funções de papel por transição, escritas por extenso para revisão.
const approvalRole = (from, to) => ['approved', 'rejected'].includes(to) ? A
  : to === 'not_required' ? (from === null ? W : A)     // dispensar o aceite depois de pedido, aprovado ou rejeitado é de quem aprova (IND-V04-001)
  : W
// AgentRun (B2, contrato C1). Os pares entre ausente, started, interrupted e finished mantêm a regra do B1 (WA).
// Os pares que envolvem os estados novos seguem a matriz da arquitetura: "agente" é o dono da sessão (a trava
// runOfAnotherAgent impede outra conta de agente); "humano" é quem aprova (owner/admin). O que não está na matriz é negado.
const LEGACY_RUN = [null, 'started', 'interrupted', 'finished']
const AGENT = ['agent'], AGENT_OR_HUMAN = ['agent', 'owner', 'admin']
const WAITING = ['awaiting_approval', 'awaiting_supervision']
const runRole = (from, to) => LEGACY_RUN.includes(from) && LEGACY_RUN.includes(to) ? WA
  : from === 'started' ? (['paused', ...WAITING].includes(to) ? AGENT : NONE)
  : WAITING.includes(from) ? (to === 'interrupted' ? AGENT_OR_HUMAN : ['started', 'paused', 'finished'].includes(to) ? AGENT : NONE)
  : from === 'paused' ? (to === 'interrupted' ? AGENT_OR_HUMAN : ['started', 'finished'].includes(to) ? AGENT : NONE)
  : NONE
const natureRole = (from, to) => from !== null ? NONE    // eventos só recebem acréscimos
  : to === 'human_decision' ? A
  : ['sync', 'evidence_import', 'external_change'].includes(to) ? NONE   // natureza do servidor (R-03)
  : ['operation', 'agent_claim'].includes(to) ? WA
  : W

export const PERMISSIONS = {
  projects: {
    create: O, delete: A,
    fields: {id: 'key', name: A, description: A, type: A, color: A, code: A, team: A, origin: 'fixed', url: 'server', closed: 'server'},
    locks: [{when: 'githubProject', acts: ['update'], fields: ['name', 'description', 'origin', 'url'], roles: NONE, message: 'Este dado vem do GitHub. Altere na origem e sincronize.'},
      {when: 'githubProject', acts: ['create', 'delete'], roles: NONE, message: 'Projetos do GitHub só vêm da sincronização.'}]
  },
  nodes: {
    create: W, delete: A,
    fields: {
      id: 'key', p: 'key', parent: W, title: W, description: W, weight: W, priority: W, due: W, estimate: W, agent: W, progress: W, criteria: W, blocked: W, reviewStale: W,
      execution: {transitions: pairs(EXEC, () => W)},
      review: {transitions: pairs(REVIEW, (from, to) => to === 'approved' ? A : W)},
      approval: {transitions: pairs(APPROVAL, approvalRole)},
      requiresReview: {transitions: pairs(FLAG, (from, to) => from === true && to === false ? A : W)},
      acceptanceHistory: 'server', external: 'server', fields: 'server', labels: 'server', assignees: 'server', pullRequests: 'server', commits: 'server',
      sync: 'server', preliminary: 'server', parentOutside: 'server', childrenOutside: 'server', descriptionTruncated: 'server', kind: 'server'
    },
    locks: [
      {when: 'githubItem', acts: ['update'], fields: ['title', 'description', 'execution', 'progress', 'parent', 'estimate', '@ownedFields'], roles: NONE, message: 'Este dado vem do GitHub. Altere na origem e sincronize.'},
      {when: 'githubBlockChange', acts: ['update'], fields: ['blocked'], roles: NONE, message: 'Este bloqueio vem do GitHub. Altere na origem e sincronize.'},
      {when: 'githubItem', acts: ['create', 'delete'], roles: NONE, message: 'Itens do GitHub só vêm da sincronização.'}
    ]
  },
  approvals: {
    create: W, delete: NONE,
    fields: {
      id: 'key', p: 'key', node: W, kind: W, title: W, decision: W, reason: W, gate: W, priority: W, impact: W, created: W, proposal: W, justification: W,
      alternatives: W, consequences: W, evidenceIds: W, docs: W,
      // Criar aguardando é de quem escreve; criar já decidida e qualquer mudança de situação é de quem aprova.
      status: {transitions: pairs(AP_STATUS, (from, to) => from === null && to === 'Aguardando aprovação' ? W : A)},
      history: {history: A, link: 'status'}, account: 'stamp'
    },
    locks: [{when: 'approvalClosed', acts: ['update'], fields: ['title', 'proposal', 'justification', 'alternatives', 'consequences', 'kind', 'node', 'decision', 'reason', 'evidenceIds', 'docs'], roles: A,
      message: 'Aprovar, decidir, verificar ou alterar o que já foi aceito exige papel de administrador ou proprietário.'}]
  },
  decisions: {
    create: W, delete: NONE,
    fields: {
      id: 'key', p: 'key', title: W, category: W, node: W, nodes: W, doc: W, date: W, context: W, problem: W, alternatives: W, rejected: W, why: W, consequence: W, risks: W,
      effective: W, evidence: W, replaces: W, relations: W, supersededBy: W, reason: W,
      status: {transitions: pairs(DEC_STATUS, (from, to) => ['Aprovada', 'Rejeitada', 'Substituída'].includes(to) ? A : W)},
      approver: {set: A, clear: W}, proposer: 'stamp', account: 'stamp', approverAccount: 'stamp'
    },
    locks: [{when: 'decisionDecided', acts: ['update'], fields: ['title', 'status', 'why', 'context', 'problem', 'alternatives', 'rejected', 'risks', 'consequence', 'node', 'doc', 'approver', 'effective', 'replaces'], roles: A,
      message: 'Aprovar, decidir, verificar ou alterar o que já foi aceito exige papel de administrador ou proprietário.'}]
  },
  evidence: {
    create: WA, delete: W,
    fields: {
      id: 'key', p: 'key', node: W, criterion: W, doc: W, type: W, title: W, ref: W, author: W, date: W, origin: 'fixed',
      externalState: 'server', linked: 'server', ci: 'server', commit: 'server', repository: 'server', pullRequest: 'server',
      verification: {transitions: pairs(VERIF, (from, to) => to === 'imported' ? NONE
        : to === 'verified' ? A
        : from === null ? WA                          // declarar (to = declared)
        : from === 'verified' || from === 'imported' ? A : W)},   // rebaixar o verificado ou o importado é de quem verifica (DA-V05-B1-01)
      verifiedBy: 'stamp', verifiedAt: 'stamp', verifiedAccount: 'stamp', account: 'stamp'
    },
    locks: [
      {when: 'evidenceVerified', acts: ['update'], fields: ['title', 'ref', 'type', 'node', 'criterion', 'doc', 'verification'], roles: A, message: 'Aprovar, decidir, verificar ou alterar o que já foi aceito exige papel de administrador ou proprietário.'},
      {when: 'evidenceVerified', acts: ['delete'], roles: A, message: 'Excluir evidência verificada exige papel de administrador ou proprietário.'},
      {when: 'evidenceImported', acts: ['update'], fields: ['ref', 'title', 'node'], roles: NONE, message: 'Este dado vem do GitHub. Altere na origem e sincronize.'},
      {when: 'evidenceImported', acts: ['create', 'delete'], roles: NONE, message: 'Evidência importada só é criada pela importação do servidor.'}
    ]
  },
  events: {
    create: WA, delete: NONE,
    // Eventos só recebem acréscimos: todo campo é definido na criação e nunca muda (o repositório também recusa).
    fields: {id: 'key', p: 'key', node: 'fixed', title: 'fixed', date: 'fixed', source: 'fixed', ai: 'fixed', demo: 'fixed', entity: 'fixed', before: 'fixed', after: 'fixed', reason: 'fixed',
      nature: {transitions: pairs(NATURES, natureRole)}, by: 'stamp', account: 'stamp'}
  },
  milestones: {
    create: W, delete: A,
    fields: {id: 'key', p: 'key', node: W, title: W, members: W, description: W, due: W,
      approval: {transitions: pairs(APPROVAL, (from, to) => ['approved', 'rejected'].includes(to) ? A : W)},
      availability: 'server', checkedAt: 'server', closedAt: 'server', externalId: 'server', externalProgress: 'server', externalState: 'server', url: 'server'},
    locks: [{when: 'githubMilestone', acts: ['update'], fields: ['node', 'title', 'members', 'description', 'due'], roles: NONE, message: 'Este dado vem do GitHub. Altere na origem e sincronize.'},
      {when: 'githubMilestone', acts: ['create', 'delete'], roles: NONE, message: 'Marcos do GitHub só vêm da sincronização.'}]
  },
  agentRuns: {
    create: WA, delete: A,
    fields: {id: 'key', p: 'key', agent: WA, node: WA, start: WA, end: WA, objective: WA, context: WA, actions: WA, artifacts: WA, errors: WA, evidence: WA, handoff: WA, demo: W,
      state: {transitions: pairs(RUN, runRole)}, ownerAccount: 'stamp',
      // B2: predecessor fixo (validado no domínio), sinal do dono carimbado pelo servidor, data declarada pelo cliente à parte.
      predecessor: 'fixed', lastSignal: 'stamp', declaredAt: WA},
    locks: [
      // Sessão encerrada é selada (I03). Compatível com os seis estados do B2: só "encerrada" sela.
      {when: 'runClosed', acts: ['update'], fields: '*', roles: A, message: 'Sessão encerrada é selada: alterar exige papel de administrador ou proprietário.'},
      // B2 (revisão interna A-01, contrato C2): sessão de identidade não é reatribuída pela conta de agente.
      {when: 'runOfIdentity', acts: ['update'], fields: ['agent'], roles: W, message: 'A sessão pertence à identidade que a abriu: uma conta de agente não a reatribui.'},
      // R-13: um agente só altera a sessão que ele mesmo abriu.
      {when: 'runOfAnotherAgent', acts: ['update'], fields: '*', roles: W, message: 'Uma identidade de agente só altera as próprias sessões.'}
    ]
  },
  snapshots: {
    create: W, delete: A,
    fields: {id: 'key', p: 'key', label: W, date: W, kind: W, metrics: W, nodes: W},
    locks: [{when: 'always', acts: ['update'], fields: '*', roles: A, message: 'Checkpoints são registros históricos: alterar exige papel de administrador ou proprietário.'}]
  },
  syncRuns: {
    create: W, delete: A,
    fields: {id: 'key', p: 'key', at: W, complete: W, added: W, updated: W, redacted: W, errors: W, changes: W, changed: W, summary: W},
    locks: [{when: 'always', acts: ['update'], fields: '*', roles: A, message: 'O registro das sincronizações só recebe acréscimos.'}]
  },
  links: {
    create: W, delete: W,
    fields: {id: 'key', p: 'key', node: W, githubRef: W, notionRef: W, notionContent: W, doc: W, decision: W, evidence: W, url: W, note: W, createdAt: W, removedAt: W, demo: W,
      createdBy: 'stamp', account: 'stamp'}
  },
  docs: {
    create: W, delete: W,
    fields: {id: 'key', p: 'key', title: W, category: W, cat: W, source: W, version: W, status: W, author: W, available: W, stale: W, content: W, created: W, updated: W,
      origin: W, summary: W, ref: W, refs: W, nodes: W, revisions: W}
  },
  integrations: {create: W, delete: W, fields: {p: 'key', source: 'key', time: W}},
  dependencies: {
    create: W, delete: W,
    fields: {from: 'key', to: 'key', source: 'key', p: 'key', external: 'server', resolution: 'server', resolved: 'server', title: 'server', url: 'server', state: 'server',
      stateReason: 'server', updatedAt: 'server', checkedAt: 'server'},
    locks: [{when: 'githubDependency', acts: ['create', 'update', 'delete'], roles: NONE, message: 'Este dado vem do GitHub. Altere na origem e sincronize.'}]
  },
  connections: {
    create: NONE, delete: NONE,
    fields: {id: 'server', p: 'server', provider: 'server', mode: 'server', status: 'server', externalProjectId: 'server', scope: 'server', mapping: 'server', available: 'server',
      counts: 'server', errors: 'server', failure: 'server', lastAttempt: 'server', lastObservedAt: 'server', lastSuccess: 'server', projectClosed: 'server'},
    locks: [{when: 'always', acts: ['create', 'update', 'delete'], roles: NONE, message: 'A conexão é mantida pela sincronização.'}]
  },
  presets: {create: NONE, delete: NONE, fields: {id: 'key', p: 'key'}},
  // B2 (contrato C4): registros próprios do supervisor. Agente só registra sobre quem ele supervisiona no projeto;
  // nada muda depois da criação além do resultado; ninguém exclui.
  supervision: {
    create: [...A, 'agent'], delete: NONE,
    fields: {id: 'key', p: 'key', targetAgent: 'fixed', targetRun: 'fixed', reason: 'fixed', scope: 'fixed', result: [...A, 'agent'],
      kind: {transitions: pairs(SUPERVISION, from => from === null ? [...A, 'agent'] : NONE)}, at: 'stamp', account: 'stamp'},
    locks: [{when: 'notSupervisorOfTarget', acts: ['create', 'update'], fields: '*', roles: A, message: 'Só o supervisor do agente neste projeto registra supervisão sobre ele.'},
      {when: 'recordOfAnotherAccount', acts: ['update'], fields: '*', roles: A, message: 'Uma identidade de agente só altera os próprios registros de supervisão.'}]
  },
  // B2 (contrato C5): Learning Log preliminar. Agente só registra sobre a própria sessão; campos fixos depois de criados.
  learningLog: {
    create: WA, delete: A,
    fields: {id: 'key', p: 'key', run: 'fixed', problem: 'fixed', context: 'fixed', attempt: 'fixed', result: 'fixed', solution: 'fixed', refs: 'fixed',
      curation: {transitions: pairs(CURATION, from => from === null ? WA : NONE)}, at: 'stamp', account: 'stamp'},
    locks: [{when: 'learningOfAnotherAgent', acts: ['create', 'update'], fields: '*', roles: W, message: 'Uma identidade de agente só registra aprendizado das próprias sessões.'}]
  }
}

// Autoria definida pelo servidor a partir da conta autenticada (R-03, ADR-V05-001 item 3).
// 'name' = nome da conta; 'id' = identificador da conta; 'now' = hora do servidor.
export const AUTHORSHIP = {
  events: {create: {by: 'name', account: 'id'}},
  approvals: {create: {account: 'id'}, historyEntry: {by: 'name', at: 'now', account: 'id'}},
  decisions: {create: {proposer: 'name', account: 'id'}, set: {approver: {approver: 'name', approverAccount: 'id'}}},
  evidence: {create: {account: 'id'}, become: {verification: {verified: {verifiedBy: 'name', verifiedAt: 'now', verifiedAccount: 'id'}}}},
  links: {create: {createdBy: 'name', account: 'id'}},
  // B2: conta de agente que cria a sessão é o próprio agente (C2); o sinal do dono agente é a hora do servidor (C1).
  agentRuns: {create: {ownerAccount: 'id'}, agentCreate: {agent: 'id'}, agentSignal: {lastSignal: 'now'}},
  supervision: {create: {at: 'now', account: 'id'}},
  learningLog: {create: {at: 'now', account: 'id'}, defaults: {curation: 'candidate'}}
}
