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
| IntegrationConnection | `connections` | mode, status, counts, errors, lastAttempt, lastSuccess (última completa), lastObservedAt (última leitura, completa ou parcial), mapping |
| SyncRun | `syncRuns` | at, complete, added, updated, errors, changes |
| Integration | `integrations` | simulação preservada da v0.1 |

**Ainda não são entidades próprias:** FieldMapping fica em `connection.mapping`; ContextPackage é gerado sob demanda e não é salvo; SyncCheckpoint não existe; ExternalReference segue embutida no nó (`external`).

## Persistência central (v0.4)

A forma do estado não mudou (versão 2): cada coleção vira uma tabela, com um registro por linha, chave `(projeto, identificador)` e versão própria. O **esquema do banco** é versionado à parte (`PRAGMA user_version`, hoje 3, em `server/persistence/schema.mjs`). Entidades que existem só no banco: usuários, sessões, associações e papéis, registro de alterações, conflitos, importações, quarentena, dispositivos, atividade da ponte e estado de sincronização. `epoch` passa a ser a identidade do banco.

Campos novos, opcionais: no nó, `external.previousIdentities` (transferência de Issue); na evidência importada do CI, `ci`, `commit`, `repository` e `pullRequest`.

## Fonte da verdade por campo (itens do GitHub)

| Pertence a | Campos |
|---|---|
| GitHub (sobrescritos a cada leitura) | title, description, kind, execution, progress, hierarquia (parent, parentOutside, childrenOutside), external, fields, labels, assignees, pullRequests, commits, dependências com source `github`, bloqueio com source `github`, dados do marco |
| GitHub quando mapeados | priority, due, estimate, progress percentual |
| Atlas (preservados) | id, weight, priority e due sem mapeamento, agent, review, approval, requiresReview, criteria, acceptanceHistory, reviewStale, aprovação local do marco, vínculos, decisões, solicitações, evidências manuais e verificação |
| Vault Markdown local | conteúdo e metadados da documentação técnica; o índice é reconstruível e não é gravado no estado |
| Notion (documentação formal desde a especificação da v0.5; até a v0.4, "memória estratégica") | conteúdo das páginas; o Atlas guarda apenas referências por link |
| Derivados (nunca gravados) | percentuais agregados, situação operacional, próximas ações, estado dos agentes |

Exceção explícita: `review` e `approval` são do Atlas, mas o aceite é **invalidado** (com registro em `acceptanceHistory`) quando a Issue é reaberta, o título ou a descrição mudam, ou a execução deixa de ser "executada". Evidência nova só sinaliza. O status "In review" da origem apenas inicia a revisão quando nenhuma foi solicitada.

## Estados de sincronização

Nó: `current` (atualizado), `stale` (desatualizado, com motivo `partial`, `credential`, `forbidden`, `not_found`, `temporary` ou `error`), `archived` e `removed` (não encontrado em consulta completa). Conexão: Conectado, Sincronização parcial, Credencial expirada ou revogada (o GitHub responde 401 aos dois casos), Sem autorização, Não encontrado, Erro temporário e Erro.

## Itens fora do progresso ativo

Arquivados, não encontrados e Pull Requests colocados direto no Project são referências: não contam no progresso nem viram ação. Rascunhos contam como itens preliminares.

## Acréscimos da v0.2.1

No nó: kind, description, labels, assignees, fields (lista com fieldId, name, type, value, optionId ou iterationId), commits, estimate, parentOutside, childrenOutside, acceptanceHistory, reviewStale. Na dependência externa: resolution, state, title, url, checkedAt (hora em que a situação atual foi registrada; não avança em consulta sem mudança).

Observação × versionamento (REM-014): `node.sync` é `{state}` para item recebido na última leitura (a hora de observação é a da conexão, `lastObservedAt`) e `{state, reason?, lastSeen}` para item desatualizado ou removido, com `lastSeen` = última leitura em que ainda veio, gravada uma vez na transição. No modo central as horas da conexão vivem em `sync_state` (`last_attempt`, `last_success`, `last_observed`) e só entram no registro versionado junto com uma mudança real. No marco: externalState, externalProgress, availability. Em vínculos: url, note, notionContent, removedAt. A versão do estado continua 2: os campos novos são opcionais e preenchidos na próxima sincronização.

## Integridade

`validate()` devolve `duplicate-id`, `hierarchy-cycle`, `dependency-cycle`, `missing-ref`, `cross-project`, `invalid-weight`, `invalid-state` e `duplicate-external`. Na carga do estado, `duplicate-id`, `hierarchy-cycle`, `cross-project` e identificadores inseguros fazem a recusa.

## Identidade externa

Itens do GitHub guardam `nodeId` (Issue ou rascunho), `projectId`, `projectItemId` (diferente do ID da Issue), `repositoryId`, `issueId`, `issueNumber`, `milestoneId`, `parentIssueId`, `url`, `updatedAt` e `connectionId`.

## Estados vindos do GitHub

| Origem | Execução no Atlas |
|---|---|
| Issue fechada como concluída | executada |
| Issue fechada como não planejada ou duplicada | cancelada |
| Pull Request mesclado | executada |
| Pull Request fechado sem merge | cancelada |
| Aberto | segue o mapeamento do campo Status |

Pai em repositório não autorizado: o nó guarda `parentOutside.hidden`, sem título, referência, URL nem ID do pai.

A tabela detalhada de fonte da verdade por campo, como observada na auditoria, está em `vault/06 - Audits/CODEX_AUDIT_V030.md`. As exceções encontradas depois dela foram corrigidas: bloqueio sem origem no GitHub (HOM-031-006) e dependência local (HOM-031-008). Dependências se identificam por origem, Project, item de origem e item de destino. Em item do GitHub, `not_started` com `progress` nulo significa desconhecido.

## Identidade do estado

`epoch` é um campo opcional na raiz do estado. Ele muda quando o estado é substituído por inteiro (restaurar a demonstração ou importar um backup) e é preservado na recarga. Uma resposta de sincronização pedida com outra identidade é descartada. A ausência é um valor válido, então a versão do estado continua 2, sem migração.

## v0.5 (especificado, ainda não implementado)

O modelo acima não mudou de versão.

**No B1 (Default Deny) foram feitas duas mudanças:**
- **Esquema declarado:** `dist/domain/schema.mjs` lista todos os campos e campos aninhados por coleção.
- **Campos opcionais gravados só pelo servidor:** `account` (eventos, solicitações, decisões, evidências, vínculos), `approverAccount` (decisões), `verifiedAccount` (evidências) e `ownerAccount` (sessões de agente).

Esses campos não mudam a versão do estado: registros antigos ficam sem eles. As extensões para agentes estão especificadas em `vault/02 - Architecture/AGENT_INTEGRATION_ARCHITECTURE.md` e entram com migrações nos blocos B1 a B4:
- credenciais por máquina;
- associação com supervisor;
- registros de supervisão;
- seis estados de AgentRun;
- documento por referência;
- manifesto com categorias de saída.
