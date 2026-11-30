# Modelo de dados (versão 2)

| Entidade | Coleção | Campos principais |
|---|---|---|
| Project | `projects` | id, name, type, origin (`demo`, `github-demo`, `github`), team |
| WorkNode | `nodes` | id, p, parent, weight, priority, due, execution, review, approval, blocked, requiresReview, criteria, progress (null = desconhecido), external, sync |
| AcceptanceCriterion | dentro do nó | id, text, met, required |
| Dependency | `dependencies` | from, to, external, resolved, source |
| Document | `docs` | id, category, source, version, nodes, refs, content, revisions, available |
| DocumentRevision | dentro do documento | version, date, note |
| Decision | `decisions` | context, problem, alternatives, rejected, risks, proposer, approver, effective, relations, replaces, supersededBy |
| ApprovalRequest | `approvals` | kind, priority, impact, status, history, gate |
| Evidence | `evidence` | type, origin, author, date, ref, node, criterion, verification |
| ActivityEvent | `events` | id, date, by, source, nature, entity, before, after, reason |
| Agent | constante `agents` | nome e papel |
| AgentRun | `agentRuns` | agent, node, start, end, state, objective, context, actions, artifacts, errors, evidence, handoff |
| ProjectSnapshot | `snapshots` | date, kind (`demo` ou `recorded`), metrics, nodes |
| Milestone | `milestones` | title, due, members, approval |
| SourceLink | `links` | node, githubRef, notionRef, doc, decision, evidence |
| IntegrationConnection | `connections` | mode, status, counts, errors, lastAttempt, lastSuccess, mapping |
| SyncRun | `syncRuns` | at, complete, added, updated, errors, changes |
| Integration | `integrations` | simulação preservada da v0.1 |

**Ainda não são entidades próprias:** FieldMapping fica em `connection.mapping`; ContextPackage é gerado sob demanda e não é salvo; SyncConflict e SyncCheckpoint não existem; ExternalReference segue embutida no nó (`external`).

## Integridade

`validate()` devolve `duplicate-id`, `hierarchy-cycle`, `dependency-cycle`, `missing-ref`, `cross-project`, `invalid-weight`, `invalid-state` e `duplicate-external`. Na carga do estado, `duplicate-id`, `hierarchy-cycle`, `cross-project` e identificadores inseguros fazem a recusa.

## Identidade externa

Itens do GitHub guardam `nodeId` (Issue ou rascunho), `projectId`, `projectItemId` (diferente do ID da Issue), `repositoryId`, `issueId`, `issueNumber`, `milestoneId`, `parentIssueId`, `url`, `updatedAt` e `connectionId`.
