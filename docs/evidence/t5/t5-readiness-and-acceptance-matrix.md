# T5 — Matriz de Prontidão, Superfícies, Aceite e Obrigações Residuais

- **Data:** `2026-12-27`
- **Base homologada (somente leitura até `T5-D1`):** `github/t4/hermes-evidence-governance` @ `be798a869033c54d82ea5be300889685d2bb7332` (CI Run [`52147862659`](https://github.com/PedroPereira123/hermes-code/actions/runs/52147862659), auditoria `gpt-6.3-astra` **`APTO`**, `0B/0NB`, [decisão de homologação T4](../t4/t4-homologation-decision-2026-12-27.md))
- **Dossiê executivo associado:** [DOSSIE_TRANSICAO_T5.md](../../../vault/06%20-%20Audits/DOSSIE_TRANSICAO_T5.md)
- **Estado atual:** **`T5 = PREPARADA — AGUARDANDO AUTORIZAÇÃO HUMANA`**
- **Implementação T5:** **não iniciada.** Nenhuma branch de implementação T5 foi criada.

Esta matriz só recolhe obrigações já atribuídas à T5 nos registros vigentes. Não cria requisito novo.

## 1. Matriz de prontidão (`T5-P01..T5-P12`)

| ID | Pré-requisito / Gate | Estado | Evidência / Condição |
| --- | --- | --- | --- |
| `T5-P01` | T0–T4 homologadas | `READY` | T4 `be798a8690`, Run `52147862659` |
| `T5-P02` | `BY-09` com dono T5 e controle descrito | `READY` | Mapa BY (`docs/evidence/t1-gov/by-bypass-map.md` no worktree de governança) §2 e §4: fonte, escopo, hash, data, omissão declarada |
| `T5-P03` | `ADR-V05-004` e `ADR-MEMORY-001` aceitos | `READY` | Vault Markdown é memória operacional; Hermes não copia conteúdo canônico; índice reconstruível |
| `T5-P04` | `ADR-HC-004` crit. 5–7 (prévia, consentimento, omissões, fonte não autorizada) | `READY` | Direção aprovada; T3 já aplica no briefing |
| `T5-P05` | Reavaliação `BY-05`, `BY-07`, `BY-10` atribuída à T5 | `PLANNED_T5` | Mapa BY §4, linha T5 |
| `T5-P06` | Redação antes de `applyImport` se sync for habilitada | `CONDITIONAL` | `wave0-by11-and-debt-closure.md` item 2; só vale se `T5-D3` autorizar sincronização. Escrita externa exige `T5-D5` |
| `T5-P07` | `R8` / `ProjectId` local ao ambiente | `DECISION_REQUIRED` | `AUDIT-ARCH-HERMES-T3` R8: ID Hermes próprio mapeado a `(environmentId, ProjectId)` e identidade de repositório; exige `T5-D2` |
| `T5-P08` | GitHub Projects V2 / rede / escrita externa | `DECISION_REQUIRED` | Plano T2: volta em T4 e T5; T4 excluiu rede e escrita (`T4-R1`). Sync de leitura exige `T5-D3`; escrita externa exige `T5-D5` |
| `T5-P09` | `BY-06`/`BY-08` canais fora do briefing e `R11` `receivedStatus` | `RESIDUAL` | Matriz T4: risco contínuo T5/T6; aviso obrigatório; sem recibo não há leitura verificada |
| `T5-P10` | Dados sintéticos e `BY-10` | `READY` | Dados reais bloqueados até `DA-05` (T6). `BY-09` só com fixture/vault sintético enquanto `DA-05` não estiver integral |
| `T5-P11` | Restrições permanentes `T5-R1`/`T5-R2` | `READY` | Vigentes **antes e depois** de `T5-D1`. `T5-D1` não libera `T5-R2` |
| `T5-P12` | Separação T5/T6 documentada | `READY` | §4 desta matriz |

## 2. Critérios de aceite da T5 (`T5-A1..T5-A10`)

| ID | Critério | Evidência / Teste exigido | Onda | Fonte |
| --- | --- | --- | --- | --- |
| `T5-A1` | Fundação aditiva, Default Deny, V1–V5 literais | Checksums V1–V5 preservados; migração nova só se o schema mudar; contratos e `permissionTable` com teste | `T5-0` | Regra de migração já vigente na T2–T4 |
| `T5-A2` | `BY-09` leitura autorizada de vault/fonte externa | Fonte, escopo, hash e data por leitura autorizada; omissão declarada | `T5-1` | Mapa BY-09 |
| `T5-A3` | Fonte não autorizada não é servida | Negativo: caminho fora do escopo, vault indisponível, omissão explícita | `T5-1` | Mapa BY-09; `ADR-HC-004` crit. 6 |
| `T5-A4` | Hermes não grava conteúdo canônico no vault nem copia Notion | Referência + observação temporal; zero cliente Notion no Hermes | `T5-1` | `ADR-V05-004` itens 5–6 e 11; `ADR-MEMORY-001` |
| `T5-A5` | Reavaliação `BY-05` | Inventário MCP Hermes continua `0`, salvo ADR e gate próprios; `mcp-client` recusado | `T5-2` | Mapa BY §4 T5 |
| `T5-A6` | Reavaliação `BY-07` | Handoff sem manifesto continua não governado e não concede aceite | `T5-2` | Mapa BY-07 / §4 T5 |
| `T5-A7` | Reavaliação `BY-10` | Segredo sintético ausente de log, evidência, exportação e erro; dados reais continuam bloqueados | `T5-2` | Mapa BY-10 |
| `T5-A8` | Redação pré-`applyImport` | Só se `T5-D3` habilitar sync: snapshot redigido antes de `applyImport`. Escrita externa continua bloqueada sem `T5-D5` | `T5-2` | wave0 item 2 |
| `T5-A9` | `R8` identidade de projeto | Só se `T5-D2` incluir o mapeamento: ID Hermes próprio ligado a `(environmentId, ProjectId)` **e** identidade de repositório | `T5-3` | `AUDIT-ARCH-HERMES-T3` R8 |
| `T5-A10` | Paridade, CI, mutações, auditoria, dossiê | Regressão T1–T4; mutações T2+T3+T4+T5 100% killed; auditoria `0` bloqueantes; dossiê T5 | `T5-4` | Regime já usado na T4 |

`BY-06`/`BY-08`/`R11` permanecem risco residual contínuo: a T5 deve manter o aviso e **não** afirmar leitura verificada sem recibo. Encerrar esses riscos não é critério de saída da T5, salvo decisão humana posterior.

## 3. Ondas propostas (`T5-0..T5-4`)

| Onda | Entregáveis | Dependências | Gate de saída |
| --- | --- | --- | --- |
| `T5-0` | Branch só após `T5-D1`; preservação V1–V5; contratos de referência de fonte; Default Deny; `t5-validation.yml`; `t5-mutations.json` | `T5-D1` | `T5-A1`; CI verde; auditoria `0` bloqueantes |
| `T5-1` | Leitura `BY-09` com fixtures sintéticas de vault; proveniência, hash, omissão; negativos de fonte não autorizada e indisponível | `T5-0` | `T5-A2..T5-A4` |
| `T5-2` | Reavaliação `BY-05`/`BY-07`/`BY-10`; redação pré-`applyImport` somente se `T5-D3` = sync sintética; escrita externa só com `T5-D5` | `T5-1`; `T5-D3` se houver sync; `T5-D5` se houver escrita | `T5-A5..T5-A8` |
| `T5-3` | Mapeamento `R8` (`environmentId`, `ProjectId` e identidade de repositório) somente se `T5-D2` o incluir; senão, registro explícito de adiamento | `T5-2`; `T5-D2` | `T5-A9` ou adiamento documentado |
| `T5-4` | E2E, regressão T1–T4, mutações, auditoria final, dossiê | `T5-3` | `T5-A10`; parada em `T5 = TECNICAMENTE CONCLUÍDA — AGUARDANDO HOMOLOGAÇÃO HUMANA` |

## 4. Separação T5 / T6

| Tema | T5 | T6 |
| --- | --- | --- |
| `BY-09` vault / memória operacional | Sim, núcleo da T5 | Não |
| Reavaliar `BY-05`, `BY-07`, `BY-10` | Sim | Revalidar se o empacotamento mudar a superfície |
| `R8` `ProjectId` entre ambientes e identidade de repositório | Somente com `T5-D2` | Não |
| GitHub/rede (sync de leitura) | Somente com `T5-D3`; sem credencial real | Não |
| Escrita externa GitHub/Git | Somente com `T5-D5`; `T5-D3` não autoriza escrita | Não |
| `BY-06`/`BY-08`/`R11` | Manter aviso; não afirmar recibo | Continua residual se não houver recibo |
| Electron empacotado `BY-11` | Não | Sim |
| `RR-04` assinatura de binários | Não | Sim |
| `DA-05` volume cifrado, guarda da frase, dados reais | Não | Sim, pré-piloto |
| `DA-01` multiusuário / remoto | Não | Nova decisão arquitetural |
| Cifragem do DB vivo e `-wal` | Não | Sim (`ADR-V05-005`) |
| Mobile, importador standalone | Não, salvo autorização própria | Com autorização |
| `D4` / `D5` | Não | Não, até decisão própria |

## 5. Obrigações residuais atribuídas à T5

| ID | Obrigação | Tratamento proposto |
| --- | --- | --- |
| `BY-09` | Proveniência, escopo, hash e omissão de vault externo | `T5-1` |
| `BY-05` | Reavaliar ausência de MCP Hermes | `T5-2` |
| `BY-07` | Reavaliar handoff não governado | `T5-2` |
| `BY-10` | Reavaliar redação e bloqueio de dados reais | `T5-2` |
| `applyImport` | Redação prévia se sync existir | Condicional a `T5-D3` |
| `R8` | ID Hermes mapeado a `(environmentId, ProjectId)` e identidade de repositório | Condicional a `T5-D2` |
| GitHub Projects V2 | Equivalência de rede / sync | Condicional a `T5-D3`; fora se negado |
| Escrita externa | Push, mutação remota ou escrita GitHub/Git | Condicional a `T5-D5`; `T5-D3` não basta |
| `BY-06`/`BY-08`/`R11` | Aviso e `receivedStatus: "unverified"` | Residual contínuo, sem dispensa |

## 6. Gates de validação, CI, regressão e mutações

- CI remoto gratuito, no molde de `t4-validation.yml`, com workflow novo `t5-validation.yml` somente após `T5-D1`.
- Regressão obrigatória: hermes-core, contracts/auth, hermes-web, hermes-server Ubuntu e Windows 2025, suítes T1.
- Mutações: T2 `22`, T3 `49`, T4 `14`, mais catálogo T5 novo; 100% `killed`; `targetsUnchanged: true`.
- Auditoria independente cross-provider ao fim de cada onda e na saída.
- Varredura de PII/segredo sintético; zero dado real.
- Parada obrigatória em homologação humana da T5.

## 7. Restrições permanentes propostas

| ID | Restrição |
| --- | --- |
| `T5-R1` | Sem `T5-D1`, zero branch de implementação, zero código T5. Com `T5-D1`, fixtures sintéticas; zero escrita no vault; zero cliente Notion; zero MCP Hermes sem ADR; zero caminho proibido herdado da T4, salvo decisão explícita. `T5-D1` **não** libera `T5-R2`. |
| `T5-R2` | Permanente, inclusive depois de `T5-D1`: `D4`, `D5`, merge, PR, tag, release, deploy, standalone, dados/credenciais reais, T6, `DA-01`, `DA-05` e escrita externa sem `T5-D5` permanecem não autorizados. A ausência de resposta nunca libera esses atos. |

## 8. Decisões humanas indispensáveis

| ID | Decisão | Recomendação |
| --- | --- | --- |
| `T5-D1` | Autorizar início da implementação T5 a partir de `be798a8690` | Autorizar só depois de aceitar este pacote. Não libera `T5-R2` |
| `T5-D2` | Incluir ou adiar o mapeamento `R8` (`environmentId`, `ProjectId` e identidade de repositório) | Adiar se a T5 puder ficar em um ambiente sintético; não inventar mecanismo |
| `T5-D3` | Incluir ou adiar **sincronização** GitHub/rede, sem escrita externa | Adiar: T4 proibiu rede; credencial real exige `DA-05` |
| `T5-D5` | Autorizar ou recusar **escrita externa** GitHub/Git | Recusar até decisão própria. `T5-D3` não autoriza escrita |

`BY-09` exclusivamente sintético **não** é decisão nova: é restrição vigente de `BY-10`/`DA-05` e de `T5-R1`/`T5-R2`.

Sem `T5-D1`, a T5 permanece bloqueada. `T5-R2` permanece vigente em qualquer cenário.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
