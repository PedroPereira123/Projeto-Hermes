---
id: DOSSIE-TRANSICAO-T5
title: "Dossiê Executivo de Transição para a T5 — Hermes Code"
type: audit
status: final-reviewed
gate_status: T4_HOMOLOGADA_T5_PREPARADA
created: 2026-12-27
updated: 2026-12-27
t3_homologated_sha: 29b1bd6f544958485f1417a8aad0f1638c9c7054
t4_homologated_sha: be798a869033c54d82ea5be300889685d2bb7332
t4_historical_candidate_sha: 5140a228e592a3ddf3681d01cfc05e3a685dcb2e
t4_ci_run_id: "52147862659"
related_documents: [DOSSIE-HOMOLOGACAO-T4, DOSSIE-HOMOLOGACAO-T3, DOSSIE-TRANSICAO-T4, ADR-V05-004, ADR-MEMORY-001, ADR-HC-004, ADR-V05-005, AUDIT-ARCH-HERMES-T3]
authors: [grok-4.7]
---

# Dossiê Executivo de Transição para a T5 — Hermes Code

27/12/2026 · **T4 = `HOMOLOGADA`** (`be798a869033c54d82ea5be300889685d2bb7332`, Run [`52147862659`](https://github.com/PedroPereira123/hermes-code/actions/runs/52147862659), parecer `APTO` `0B/0NB`) · **`T5 = PREPARADA — AGUARDANDO AUTORIZAÇÃO HUMANA`**.

Este documento é exclusivamente preparatório. **Nenhum código, branch ou implementação da T5 foi iniciado.**

## 1. Base consolidada

| Item | Valor |
| --- | --- |
| T3 homologada | `29b1bd6f544958485f1417a8aad0f1638c9c7054` |
| T4 homologada | `be798a869033c54d82ea5be300889685d2bb7332` (`github/t4/hermes-evidence-governance`) |
| Candidato T4 histórico | `5140a228e592a3ddf3681d01cfc05e3a685dcb2e` |
| CI T4 | [`52147862659`](https://github.com/PedroPereira123/hermes-code/actions/runs/52147862659) `SUCCESS`, 14/14 jobs ativos |
| Mutações T4 | T2 22/22, T3 49/49, T4 14/14 |
| Schema | V1–V5; V4 `0f895d05f0d5115e9dd283c98fa9ab9da557ea84b45adc76111d2e7f394ecddc` |
| Decisão T4 | [t4-homologation-decision-2026-12-27.md](../../docs/evidence/t4/t4-homologation-decision-2026-12-27.md) |
| Matriz T5 | [t5-readiness-and-acceptance-matrix.md](../../docs/evidence/t5/t5-readiness-and-acceptance-matrix.md) |
| Orquestração T4 | [t4-orchestration-evaluation-grok-2026-12-27.md](../../docs/evidence/t4/t4-orchestration-evaluation-grok-2026-12-27.md) |

## 2. Escopo da T5 recolhido dos registros vigentes

Objetivo já atribuído: memória operacional e fontes externas sob `BY-09`, com reavaliação de `BY-05`, `BY-07` e `BY-10`.

Entregáveis derivados, sem ampliação:

1. Leitura autorizada de vault/fonte externa com fonte, escopo, hash, data e omissão declarada (`BY-09`).
2. Fonte não autorizada não servida; fonte indisponível vira omissão explícita.
3. Hermes referencia e observa; não copia conteúdo canônico do vault nem cria cliente Notion (`ADR-V05-004`, `ADR-MEMORY-001`).
4. Reavaliação de `BY-05`, `BY-07` e `BY-10`.
5. Redação antes de `applyImport` **somente se** a sincronização for autorizada por `T5-D3`.
6. Mapeamento `R8` **somente se** `T5-D2` o incluir: ID Hermes próprio ligado a `(environmentId, ProjectId)` e identidade de repositório.
7. Escrita externa **somente se** `T5-D5` a autorizar. `T5-D3` não autoriza escrita.

### Exclusões explícitas

- Implementação antes de `T5-D1`.
- Dados e credenciais reais (`DA-05`, T6).
- Electron empacotado, assinatura `RR-04`, `DA-01`.
- Escrita no vault; cliente Notion no Hermes.
- MCP Hermes sem ADR próprio.
- `D4`, `D5`, merge, PR, tag, release, deploy, standalone.
- Afirmar `receivedStatus` verificado sem recibo.
- GitHub/rede sem `T5-D3`; escrita externa sem `T5-D5`.
- `T5-D1` não libera `T5-R2`.

## 3. Dependências técnicas e arquiteturais

- T4 homologada e branch de código somente leitura até `T5-D1`.
- Context Builder, Default Deny, redação e manifesto já homologados na T3/T4.
- Vault Markdown local como fonte (`ADR-MEMORY-001`).
- `ProjectId` continua local ao ambiente enquanto `T5-D2` não decidir `R8`, inclusive identidade de repositório.
- Qualquer sync de rede depende de `T5-D3` e continua sem credencial real.
- Escrita externa depende de `T5-D5`, distinta de `T5-D3`.
- `T5-R2` permanece vigente depois de `T5-D1`.

## 4. Ondas, gates e CI

Ver matriz `T5-A1..T5-A10` e ondas `T5-0..T5-4`. CI, regressão T1–T4, mutações T2–T5 e auditoria cross-provider seguem o regime da T4. A saída da T5 para em homologação humana.

## 5. Decisões humanas indispensáveis

| ID | Decisão | Recomendação |
| --- | --- | --- |
| `T5-D1` | Autorizar implementação T5 | Só após aceitar este pacote. Não libera `T5-R2` |
| `T5-D2` | Incluir ou adiar `R8` (`environmentId`, `ProjectId`, identidade de repositório) | Adiar se um ambiente sintético bastar |
| `T5-D3` | Incluir ou adiar sync GitHub/rede, sem escrita | **Adiar** |
| `T5-D5` | Autorizar ou recusar escrita externa | **Recusar** até decisão própria |

`BY-09` sintético já é restrição vigente (`BY-10`/`DA-05`), não decisão nova.

## 6. Recomendação executiva

Preparar a T5 está completo. **Não iniciar a implementação** até `T5-D1`. Recomendação: autorizar T5 com `BY-09` sintético (restrição vigente), `T5-D3` = adiar sync de rede, `T5-D5` = recusar escrita externa, e `T5-D2` = adiar `R8` salvo necessidade explícita de dois ambientes. `T5-R2` continua vigente depois de `T5-D1`.

## 7. Auditoria independente da transição T5

- **Rodada 1 (`codex` / `gpt-6.3-astra`, `reasoningEffort: "high"`, somente leitura):** **`NAO_APTO`**. Bloqueantes: `B-01` (`T5-D1` não pode liberar `T5-R2`; `T5-D3` precisava separar sync de escrita externa) e `B-02` (residual `T4-A9`: backup em claro sem frase válida e cópias `.before-restore-*`). Não bloqueantes: `T5-A9` omitia identidade de repositório; `T5-D4` tratava restrição vigente como decisão nova.
- **Remediação documental:** `T5-R2` declarado permanente depois de `T5-D1`; `T5-D5` criado para escrita externa; residual `T4-A9` registrado no dossiê e na decisão de homologação T4, sem reabrir a homologação; `T5-A9` passou a incluir identidade de repositório; `T5-D4` saiu das decisões indispensáveis.
- **Rodada 2 (`codex` / `gpt-6.3-astra`, `reasoningEffort: "high"`, somente leitura):** **`APTO`** (`0` bloqueantes, `0` não bloqueantes). `B-01` e `B-02` encerrados. HEAD T4 `be798a869033c54d82ea5be300889685d2bb7332`, CI [`52147862659`](https://github.com/PedroPereira123/hermes-code/actions/runs/52147862659) `SUCCESS`, nenhuma branch T5.
- **Estado após auditoria:** **`T4 = HOMOLOGADA` · `T5 = PREPARADA — AGUARDANDO AUTORIZAÇÃO HUMANA`**. A implementação da T5 permanece sem autorização.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
