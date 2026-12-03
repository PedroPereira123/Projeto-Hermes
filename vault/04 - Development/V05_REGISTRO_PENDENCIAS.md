---
id: PEND-V05
title: "Registro consolidado de pendências da v0.5 (antes da primeira entrega)"
type: risk-register
status: active
authors: [claude]
created: 2026-12-03
related_documents: [PLAN-V05-B3-R1, PLAN-V05-B3-R2, PLAN-V05-EOM, CLOSE-V05-B2, RISKS-V05-B3, RISKS-V04, BACKLOG-V05, ACCEPT-V05]
---

# Registro consolidado de pendências da v0.5

**Regras:**
- Reaproveita os IDs de origem. Os registros de origem continuam válidos e guardam os detalhes completos.
- Um item continua **aberto** até haver correção comprovada ou aceite residual aplicável (D14).
- Reclassificar a prioridade não resolve nada.
- O estado é revisto no checkpoint de cada marco ([[PLAN-V05-B3-R1]], §1).

**Prioridade:** P0 = bloqueia o marco ou o gate indicado; P1 = essencial ao fluxo do marco; P2 = melhoria, refinamento ou recurso avançado. **Gravidade:** A (alta), M (média), B (baixa).

**Origens:**

| Sigla | Origem | Bloco e SHA |
|---|---|---|
| Codex | Auditoria revisada do Codex | `aa5d61b` (ramo `audit/v0.5-b3-plan`), sobre o candidato `e65a82e` |
| B2 | Encerramento do B2 | `2c7aa63` (`main`), registro em `96e80ec` |
| EOM | Proposta EOM-1 | `ca92aea` |
| R1 | Revisão 1 do B3 | este candidato |

## A. Achados do Codex sobre o plano do B3 (abertos até a prova)

| ID | P | Grav. | Componente | Causa / hipótese | Impacto | Evidência · reprodução | Motivo do adiamento | Solução conhecida | Depende de | Origem | Estado | Retomada |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| P01 | P0 (G1) | A | restore, autoridade | As revogações moram no banco; uma cópia da mesma geração faz a autoridade retroceder | Uma credencial revogada volta a valer | EVIDENCIAS (Codex): `agent-credentials.mjs:56–105`, `auth.mjs:91–160` · reproduzir: copiar o `.db`, revogar, repor a cópia | — (não adiado) | C-B3-02R | C-B3-01, migração 7 | Codex | contrato revisto (R1); R1-01 poda, R1-02 autoridade revertida e R1-03 restore incerto corrigidos na R2; implementação pendente | M2 (G1) |
| P02 | P0 (G1/escrita) | A | gate de escrita | A flag no `workspace` volta com o snapshot | Escrita reabilitada por um backup | `workspace` em `schema.mjs:37` · restaurar um backup habilitado | — | C-B3-14R; R2 §2 e §5 | P01 | Codex | contrato revisto; R1-02 (aprovação revertida) corrigido na R2 | M2 |
| P03 | P0 (superfície exposta) | A | Default Deny, `approvals` | `createApproval` altera o nó; o `gate` afeta as recomendações | O agente forja um gate ou altera a etapa | `ops.mjs:90–99`, `actions.mjs:50` | — | C-B3-04/07/11R, `createAgentRequest` | integrador | Codex | contrato revisto | M1 (golden) / M2 |
| P04 | P0 (leitura exposta; G3) | A | saída de dados | `canAccess` padrão não é política de saída; a redação não cobre `hag_` isolado nem os metadados | Vazamento para o agente | `context.mjs:43–110`, `redact.mjs:5–36` | Vault e Git adiados para M3 | C-B3-07R | — | Codex | contrato revisto | M1 |
| P05 | P0 (escrita) | A | idempotência | O digest é incompleto; os conflitos são gravados fora da transação no B2 | Efeito duplicado ou resultado indevido | `repository.mjs:91–320` | — | C-B3-06R; R2 §4 | migração 7 | Codex | contrato revisto; R1-04 (escopo do `opId` e concorrência) corrigido na R2 | M2 |
| P06 | P0 (G2 / ao expor) | A | fila | `discovery` global não autoriza por operação | Reenvio sob autoridade indevida | C-B3-13 | Não é necessária em M1 e M2; fica indisponível | C-B3-13 revisto em M3 (concessão por operação) | OD-03, OD-04 | Codex | adiado, superfície fechada | M3 (G2, D10) |
| P07 | P0 guardas / P1 fluxo | M | AgentRun | `closure` e `handoffFrom` sem guardas conjuntas | Selo violado, vazamento por handoff | `validate.mjs:19–56` | — | C-B3-09/12R | integrador | Codex | contrato revisto | M2 |
| P08 | P0 no gate / P1 execução | M | executor, CI | `write-tree` atesta o índice e não o worktree; o filtro de CI cobre só a `main` | Prova inválida do candidato | `ci.yml:3–37`, `b2r01a-mutations.mjs:24–86` | — | C-B3-16R | — | Codex | contrato revisto | M1 |
| P09 | P1 (fronteira P0) | M | MCP, catálogo | Catálogo e rotas divergem; versões confundidas | Incompatibilidade silenciosa | S1 `adapter.mjs:96–104` | — | C-B3-03/05/17R | — | Codex | contrato revisto | M1 |
| P10 | P0 migração / P1 fluxo / P2 refino | M | compatibilidade, aprendizagem | Formas novas sem prova sobre bancos legados; medição do briefing indefinida | Regressão em restore e migração | `schema.mjs:4–68`, `store.mjs:12–25` | Medição adiada (PEND-B3-02) | Testes legados; P10 da R1 | migração 7 | Codex | contrato revisto | M1 / M2 |
| P11 | P0 antes do uso dos caminhos | M | trava, CLI, sequência | O restore seguro depende da trava confirmada | Restore inseguro | `instance-lock.mjs:135–200` | — | Ordem C-B3-01 → C-B3-02R | — | Codex | contrato revisto | M2 |

## B. Ressalvas e dívidas do B2

| ID | P | Grav. | Componente | Causa / hipótese | Impacto | Evidência · reprodução | Motivo do adiamento | Solução conhecida | Depende de | Origem | Estado | Retomada |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| RB2-R01 | P0 (antes do restore B3; G3) | M | CLI, trava | `withInstanceLock` libera a trava com `close-failed` | Duas instâncias escrevendo no mesmo banco | ENCERRAMENTO_B2 §5 · injetar `close-failed` | — | C-B3-01 | — | B2 | aberto | M2 |
| RB2-R02 | P0 (idem) | M | `verifyFile`, `inspect` | Abertura automática retém um handle (Node 22.13) | Cópia presa; remoção silenciada | idem | — | C-B3-01 | — | B2 | aberto | M2 |
| RB2-R03 / B2-INF-05 | P0 (G3) | A | backup em claro, temporários | Resíduo em claro após interrupção | Dado exposto fora do volume | INDEPENDENT_AUDIT_V05_B2 | Só há dado real depois do G3 | Volume homologado e saneamento após interrupção | DA-05, DA-08 | B2 | aberto | G3 |
| RB2-R04 | P2 | B | fechamento SQLite | Frequência nativa de `close-failed` não medida | Evidência sintética | — | Não bloqueia | Medir em uso | — | B2 | aberto | sem prazo |
| RB2-R05 | P2 (B2) | B | mutações | Campanhas só em Linux | Comportamento Windows sem mutação | — | As mutações dirigidas do B3 cobrem as defesas novas (B3-Q07) | Job Windows | OD-07 | B2 | aberto | antes do G3 |
| RB2-R06 | P2 | B | ponte | Diagnóstico perdido com o fechamento confirmado | Diagnóstico pior | `server/app.mjs` | Não bloqueante | Preservar a causa primária | — | B2 | aberto | sem prazo |
| RB2-R07 | P2 | B | Windows | `EPERM` transitório: recusa conservadora | Indisponibilidade pontual | — | Não bloqueante | Repetição limitada | — | B2 | aberto | sem prazo |
| RB2-R08 | P0 (G1) | A | restore | = P01 | = P01 | `CONDICAO_G1_CREDENCIAIS_RESTAURADAS.md` | — | C-B3-02R | P01 | B2 | aberto | M2 (G1) |
| RB2-R09 | — | B | administração | Comandos de agente exigem o servidor parado | Atrito operacional | — | Precondição aceita | Agent Center (B5) | B5 | B2 | precondição | B5 |
| RB2-R10 | — | — | testes históricos | Premissa superada | Nenhum | ENCERRAMENTO_B2 §2 | Registro histórico | — | — | B2 | registrado | — |

## C. Funcionalidades postergadas (IDs da EOM-1 e novos)

| ID | P | Grav. | Componente | Causa / hipótese | Impacto | Evidência · reprodução | Motivo do adiamento | Solução conhecida | Depende de | Origem | Estado | Retomada |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| P2-01 | P0 no G2 | A | fila, D10 | = P06 | Sem trabalho offline | — | Superfície fechada em M1 e M2 | C-B3-13 revisto | OD-03, OD-04 | EOM | adiado | M3 |
| P2-02 | P2 | B | heartbeat | Presença desconhecida é honesta (Q26) | O proprietário não vê atividade | — | Fora do ciclo mínimo | C-B3-10; nome reservado | — | EOM | adiado | M3 / B5 |
| P2-03 | P1 no G2 | M | `resolve_repository` | Associação Git (B3-Q10) | Na sandbox, o projeto vem da configuração | — | Fallback com revalidação | C-B3-08 | — | EOM | adiado | M3 |
| P2-04 | P1 no B4 | M | supervisão por agente | — | Supervisão só humana | — | Bloco B4 | C-B3-05 | G2 | EOM | adiado | B4 |
| P2-05 | P1 no G2 | M | capacidades, docs por referência | — | Sem registro de capacidade | — | Fora do ciclo mínimo; exige guarda própria (P03) | C-B3-15 | migração posterior | EOM | adiado | M3 |
| P2-06 | P2 | B | `propose_*`, ampliação de contexto | — | O agente usa pedido de revisão | — | Fora do ciclo mínimo | C-B3-11 | — | EOM | adiado | M3 |
| P2-07 | P0 no B4 (D06, D07) | M | curadoria, Context Builder | — | Aprendizados sem curadoria | — | Bloco B4 | Plano v0.5 §B4 | G2 | EOM | adiado | B4 |
| P2-08 | P0 no G3 (D08) | M | Agent Center, Central ampliada | — | A administração fica na CLI | — | Bloco B5 | Plano v0.5 §B5 | G2 | EOM | adiado | B5 |
| P2-09 | P0 no G3 (D09) | A | duas máquinas, SSD, cifragem | — | Sem portabilidade real | — | Gate de origem | DA-05, DA-08 | proprietário | EOM | adiado; o preparo pode começar | B6 / G3 |
| P2-10 | P0 no G3 (EXT-01) | M | conectores Notion | — | Notion fora do fluxo | — | Gate de origem | — | proprietário | EOM | adiado | B6 / G3 |
| P2-11 | P1 (dirigida B3) / P2 (B2) | M | mutações Windows | = RB2-R05 | — | — | As dirigidas do B3 entram em M1/M2 | C-B3-16R | OD-07 | EOM | parcial | M2 |
| P2-12 | P2 | B | empacotamento da skill | — | Instalação manual | — | Polimento | C-B3-17 | — | EOM | adiado | após M3 |
| P2-13 | P2 | B | `branch_comparison`, `related_runs`, `learnings` | — | Menos consultas | — | Consultas avançadas | C-B3-05 | — | EOM | adiado | após M3 |
| P2-14 | P2 | B | = RB2-R04, R06, R07 | — | — | — | — | — | — | EOM | ver seção B | — |
| PEND-B3-01 | P0 ao expor (M3); G3 | A | fontes vault e Git para agentes | O modo estrito não prova sensibilidade (P04) | Leitura limitada aos registros do Hermes | — | Exige revisão própria de saída | C-B3-07R mais classificação por fonte | P04 | R1 | adiado, `not_available` | M3 |
| PEND-B3-02 | P2 | B | medição de uso do briefing (B3-Q31) | Sem vínculo durável entre briefing e uso | Sem indicador | — | Não exigido em M1–M3; não fabricar | Gravar referência e hash do briefing no início do run | — | R1 | adiado | B4 |
| PEND-B3-03 | P1 (G3) | M | âncora independente | Limite de reposição conjunta (OD-02) | Rollback total por quem controla o disco | — | Fora do modelo de ameaça local | Âncora DPAPI ou externa homologável | OD-02 | R1 | aguardando decisão | G3 |
| PEND-B3-05 | P2 | B | poda da âncora | Volume cresce sem compactação (R1-01) | Âncora maior | Diagnóstico de tamanho | Uma poda segura exige prova independente do relógio e das cópias | Compactação com prova | — | R2 | adiado | após G3 |
| PEND-B3-04 | P2 | B | polimento visual e diagnósticos | — | Ergonomia | — | Não bloqueante | Registros pequenos por ocorrência | — | R1 | aberto | contínuo |

## D. Questões do §17 resolvidas pela opção compatível (sem nova decisão)

| Questão | Resolução |
|---|---|
| Q-B3-02 | Sessões humanas e desativações dentro de C-B3-02R (exigência registrada do G1) |
| Q-B3-03 | Associação Git como em B3-Q10 (M3) |
| Q-B3-04 | `handoffFrom` aprovado por B3-Q38; guardas em C-B3-09/12R |
| Q-B3-07 | Pedidos sem decisão (Q19, B3-Q20) com `createAgentRequest`. Um tipo novo com ato além do pedido volta ao proprietário |
| Q-B3-08 | Fonte única, instalação manual; a versão inicial da skill vai para aprovação humana quando pronta |
| Q-B3-12 | Heartbeat adiado; presença desconhecida após reinício |
| Política | A propriedade do run continua por **conta** (B2); a sessão exploratória é preservada; a lista offline de Q23 não é ampliada |

## E. Riscos herdados que continuam

| ID | P | Estado | Retomada |
|---|---|---|---|
| R-10 | P0 (G3) | Tratamento parcial em M1 (C-B3-07R); o domínio completo e o limite residual declarado ficam para o G3 | G3 |
| REM-004 / R-17 | P2 (P0 se impedir o primeiro acesso) | Aberto; resolver ou aceitar formalmente no D14 | D14 |
| R-04 a R-06 (ponte) | — | Inalterados; o adaptador não usa a ponte | — |
