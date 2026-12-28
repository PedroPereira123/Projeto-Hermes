---
id: ADR-HC-002
title: "Identidade, autorização e Default Deny"
type: architectural-decision
status: accepted
previous_status: proposed
accepted_at: 2026-12-25
accepted_by: "Pedro (Ordem Executiva T2, D1, com confirmação nominal de DA-01)"
direction_approved_at: 2026-12-24
direction_approved_by: Pedro (Plano de Transição v0.2, D-HC02)
supersedes_in_part: [ADR-V05-003, ADR-V04-002, ADR-V04-007]
related_documents: [ADR-V05-001, ADR-HC-003, ADR-HC-004, AUDIT-ARCH-HERMES-T3]
authors: [claude]
created: 2026-12-24
---

# ADR-HC-002 · Identidade, autorização e Default Deny

> **Aceito em 2026-12-25 (Ordem Executiva T2, D1), com confirmação nominal de `DA-01`.** No Hermes Code, a confidencialidade por projeto é substituída por integridade por projeto, **exclusivamente dentro do modelo de instalação local de confiança previsto para esta fase**. Esta decisão **não** autoriza acesso irrestrito entre projetos em instalações multiusuário, compartilhadas, expostas publicamente ou com usuários de diferentes níveis de confiança — nesses cenários exige-se nova decisão arquitetural de isolamento e confidencialidade antes da disponibilização. Autenticação, autorização, Default Deny, decisor único, auditoria e integridade permanecem obrigatórios; sessões `mcp-client` são bloqueadas pelo `subject`. CRUD humano na T2 é por RPC autenticado, sem interface gráfica. No standalone, a `DA-01` original permanece preservada. Registro completo em `docs/evidence/t1-gov/t2-executive-authorization-2026-12-25.md`.

- **Estado:** aceito (o texto original abaixo é preservado como histórico).

## Contexto

O T3 autentica **sessões de cliente** com escopos válidos para o ambiente inteiro. Não encontrei usuários, papéis nem autorização por projeto (verificação estática parcial). A documentação do T3 declara que projeto não é sandbox e que um agente com acesso total age como o usuário do sistema operacional. O Hermes standalone tem contas, cinco papéis, filtro por associação e credenciais de agente.

## Decisão

1. **Um único decisor** no MVP. Sem RBAC multiusuário, login próprio ou credencial `hag_`.
2. **Três identidades distintas:** a sessão autenticada do T3 (quem chamou), o ator declarado (quem se diz autor) e os identificadores de domínio do Hermes. O registro diz "decidido pela sessão `<subject>`, método `<method>`". Não afirma presença humana.
3. **Projeto gerencial com ID próprio.** As regras por projeto usam esse ID. O `ProjectId` do T3 é atributo de um vínculo, qualificado pelo ambiente.
4. **Isolamento de integridade por projeto,** não controle de acesso: qualquer sessão com permissão de operação alcança todos os projetos do ambiente.
5. **Default Deny no servidor.** Comando, campo, coleção ou transição não declarados são recusados. A tabela do ADR-V05-001 é adaptada, não copiada, com teste de completude, negativos e mutações dirigidas. A interface só reflete.
6. **Leitura** com `orchestration:read`, **escrita** com `orchestration:operate`, em métodos RPC declarados. Sem escopo novo no MVP.
7. **Sem escrita de agente na T2** e sem ferramenta MCP do Hermes. Aprovar nunca é ferramenta MCP, rota própria, tarefa agendada ou webhook. Escrita de agente em fase posterior exige gate e ADR próprios.
8. **Regras de integridade:** entidade endereçada por `(projectId, id)`; referências internas do mesmo projeto por chave composta; entidade de outro projeto responde como inexistente; leituras, assinaturas, exportação e importação filtradas; autoria e hora definidas pelo servidor; revisão esperada na escrita; chave de idempotência por `(projectId, sessão-subject, operação)` com hash do conteúdo, e conteúdo divergente é conflito.
9. **Limite declarado:** a aprovação é governança auditável na aplicação, sem resistência garantida contra agente com acesso total ao sistema.
10. **Sem exposição remota** dos métodos Hermes com dados reais até gate específico. O T3 foi feito para acesso remoto, portanto essa restrição precisa ser imposta e testada, não presumida.

## Justificativa

Usar a identidade do T3 evita um segundo sistema de autenticação. Prometer o que a plataforma não impõe seria falso. Negar por padrão continua necessário: campo novo não pode nascer liberado.

## Alternativas

| Alternativa | Situação |
| --- | --- |
| RBAC multiusuário próprio | adiado; exige identidade que o T3 não tem |
| Manter login e credenciais do Hermes no fork | recusado: autenticação paralela |
| Agentes em outra conta do sistema ou máquina virtual | única fronteira forte; fora do MVP, a estudar |
| Confirmação fora do alcance do agente para atos sensíveis | a estudar |
| Novo escopo `hermes:*` | adiado: sessões já emitidas não o receberiam |

## Consequências

- Papéis admin, colaborador e observador e o filtro por associação não são portados agora.
- A fronteira de confidencialidade por projeto (DA-01) **deixa de ser garantida** no Hermes Code. Só a integridade é.
- Supervisão permanece como registro de domínio, sem valor de autorização.

## Riscos

| Risco | Grau | Tratamento |
| --- | --- | --- |
| Agente em acesso total forja aprovação (o padrão documentado de thread nova é acesso total) | documentado + hipótese | limite declarado; registrar o modo das threads vinculadas; política opcional de modo restrito para atividades com gate |
| Agente com automação de navegador opera a interface autenticada | hipótese | verificar antes da T3 |
| Dados de um projeto alcançáveis por sessão ou agente de outro | verificado em parte | sem dados confidenciais separados por projeto no MVP |
| Cliente remoto pareado alcança os métodos Hermes | hipótese | sandbox local; gate para acesso remoto |

## Critérios de validação

1. Modelo de ameaça escrito, com quem decide e o que não é garantido, visível também na interface.
2. Tabela de operações com 100% dos comandos e campos classificados.
3. Negativos aprovados: ID de outro projeto; referência cruzada; projeto inexistente ou excluído; sessão só de leitura escrevendo; sessão `mcp-client` chamando método Hermes; idempotência com conteúdo divergente; revisão antiga; autoria forjada; assinatura sem vazamento entre projetos.
4. Mutações dirigidas sobre a tabela sem sobreviventes não justificados.
5. R2-A (redução de privilégio persiste após restauração) e R2-C (sem caminho paralelo de autenticação) verificados.
6. Capacidades por provedor registradas; operação sensível impedida quando o controle necessário não estiver homologado.

## Relação com decisões anteriores

| Decisão | Efeito proposto, só após o aceite |
| --- | --- |
| ADR-V05-001 (Default Deny) | **mantido** como princípio e requisito; a tabela de papéis é adaptada a um decisor |
| ADR-V05-003, item 1 (identidade e credenciais de agente) | substituído no Hermes Code |
| ADR-V05-003, item 2 (perfil e supervisor) | registro preservado; a parte de autorização por papel `agent` é adiada |
| ADR-V05-003, item 3 (projeto como fronteira de confidencialidade, DA-01) | **substituído por integridade apenas** |
| ADR-V05-003, item 4 (supervisão por registros próprios) | mantido |
| ADR-V04-002 (contas e sessões locais) | substituído no Hermes Code pela autenticação do T3 |
| ADR-V04-007 (isolamento) | chaves compostas mantidas; filtro por associação não se aplica |
| ADR-V04-006 (implantação local) | mantido como restrição para dados reais |
| DA-V05-B1-01 | mantida: rebaixar evidência importada é ato do decisor |
| Gate G1 | continua pendente; nenhuma credencial ou dado real é habilitado |

## Ponto a confirmar no aceite

A substituição de DA-01 decorre da aprovação de "integridade por projeto", mas DA-01 não foi citada nominalmente. Confirmar.

## Nota de aceite e confirmação nominal de DA-01 (2026-12-25, D1)

- **Confirmação nominal de `DA-01` (escopo exclusivo Hermes Code):** a confidencialidade por projeto é substituída por **integridade por projeto**, exclusivamente dentro do modelo de instalação local de confiança previsto para esta fase. Sessões autorizadas a operar no ambiente poderão alcançar projetos diferentes, permanecendo as operações sujeitas às regras de integridade, autorização e validação aplicáveis.
- **Limitação obrigatória:** esta decisão **não** autoriza disponibilizar a mesma política de acesso irrestrito entre projetos em instalações multiusuário, compartilhadas, expostas publicamente ou com usuários de diferentes níveis de confiança. Nesses cenários, será necessária nova decisão arquitetural de isolamento e confidencialidade antes da disponibilização.
- **Controles preservados:** não remover controles de autenticação, autorização, Default Deny, auditoria ou integridade. Decisor único de autorização e bloqueio de sessões `mcp-client` pelo `subject` (não apenas pelo escopo) permanecem vinculantes.
- **Standalone preservado:** no standalone, a `DA-01` original (projeto como fronteira de confidencialidade) permanece integralmente vigente.
- **Definições complementares de D1:** CRUD humano na T2 por RPC autenticado, sem interface gráfica; responsáveis nominais por `BY-01..BY-12` confirmados conforme `docs/evidence/t1-gov/by-bypass-map.md`.

## Histórico de estado

| Data | Estado | Registro |
| --- | --- | --- |
| 2026-12-24 | proposed | Formalizado a partir do Plano v0.2 e da auditoria |
| 2026-12-25 | accepted | Aceito formalmente por Pedro na Ordem Executiva T2 (`D1`), com confirmação nominal de `DA-01` (limitada a instalação local de confiança) e notas de substituição parcial aplicadas em `ADR-V05-003`, `ADR-V04-002` e `ADR-V04-007` (apenas Hermes Code; standalone preservado). |

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
