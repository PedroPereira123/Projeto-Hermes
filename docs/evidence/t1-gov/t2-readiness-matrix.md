# T1-GOV — Matriz de prontidão da T2

- **Data:** 2026-12-26 (encerramento formal da homologação T2; transição T3 preparada sem iniciar código)
- **T1:** `HOMOLOGADA` (`b7bcf3bfe4`, dossiê em `38a5eff5b0`). **T2:** **`HOMOLOGADA` (2026-12-26)** (`a53bbfca77`, Run `51900932205` `13/13` `success`, `"problems": []`; [dossiê T2](<../../../vault/06 - Audits/DOSSIE_HOMOLOGACAO_T2.md>)). **T3:** **`PREPARADA — BLOQUEADA ATÉ AUTORIZAÇÃO DE INÍCIO`** ([transição T3](<../../../vault/06 - Audits/DOSSIE_TRANSICAO_T3.md>)). `D4`, `D5`, merge, PR, tag, release, deploy e alterações no standalone permanecem não autorizados.
- **Dossiê de decisão da Etapa 0:** [t2-stage0-hc3-decision-dossier.md](t2-stage0-hc3-decision-dossier.md) · **Resultados por item:** results.csv (não publicado).

## 1. Classificação

| Valor | Uso |
|---|---|
| `READY` | Fato atendido e verificado |
| `PREPARED` | Plano, artefato ou desenho existe; execução ou prova pendente |
| `DECISION_REQUIRED` | Só Pedro pode resolver |
| `BLOCKED` | Impedimento sem caminho disponível |

| Contagem | Total |
|---|---|
| `READY` | 27 |
| `PREPARED` | 0 |
| `DECISION_REQUIRED` | 2 (paralelas negadas: `D4` e `D5`) |
| `BLOCKED` | 0 |

Todos os pré-requisitos técnicos das Ondas 1–4 foram satisfeitos (Run `51900932205`, `13/13` `success`, `"problems": []`, `16/16` SHA-256 OK, `0` PII hits), a auditoria final `gpt-6.3-astra` encerrou com **`APTO COM RESSALVAS` (`0` bloqueantes, `4` não bloqueantes `NB-07..NB-10`; `ADR-HC-004: ATENDE COM RESSALVAS`)**, e **Pedro homologou formalmente a T2 em 2026-12-26**, com diferimento controlado sem dispensa de `NB-07..NB-10` à T3 (prioridade `NB-09`/`NB-10`, obrigatórias antes da consolidação da UI correspondente).

## 2. Matriz

### Atendidos

| ID | Pré-requisito | Classe | Base | Ressalva |
|---|---|---|---|---|
| `P-01` | T0 aceita | `READY` | Plano v0.2 §14 | — |
| `P-02` | T1 homologada | `READY` | [Dossiê](<../../../vault/06 - Audits/DOSSIE_HOMOLOGACAO_T1.md>) | Riscos residuais mantidos |
| `P-03` | PR #19 avaliado e reconciliado | `READY` | [Inventário §5.1](governance-inventory-and-reconciliation.md) | Merge não feito; ver `D4` |
| `P-04` | Cinco ADRs e auditoria importados no repositório | `READY` | [HC_ADRS](<../../../vault/03 - Decisions/HC_ADRS.md>) | `ADR-HC-001/002/004/005` aceitos em `D1`; `ADR-HC-003` ratificado em `HC3-RAT` |
| `P-05` | 64 casos de referência verificados no standalone e no fork | `READY` | `packages/hermes-core/test/golden-parity-map.json` + Run `51900932205` | `64/64` portados e verificados no fork em Ubuntu e Windows 2025 |
| `P-06` | Mapa `BY-01..BY-12` documentado, com donos nominais confirmados | `READY` | [Mapa BY](by-bypass-map.md) | Donos confirmados em `D1`; controles T2 verificados em `P-17` |
| `P-07` | Riscos `RR`, `T14` e `RB2` inventariados | `READY` | [Inventário §4](governance-inventory-and-reconciliation.md) | Inventariado não é encerrado |
| `P-08` | Evidência estática sobre a persistência do T3 | `READY` | Ensaios §6 (`hc3-persistence-trials-plan.md`, não publicado) | Não substitui ensaio |
| `P-09` | `node:sqlite` disponível no Node 26.15.1 | `READY` | `--dry-run`, SQLite 3.54.1 | Verificado só no notebook Windows |
| `P-21` | Pacote sanitizado local da evidência T1, criado e verificado | `READY` | [Proposta de privacidade §3–§4](privacy-and-publication-proposal.md): `28` PNGs e `33` arquivos de texto; `0` ocorrências reais | Fora do Git e não publicado; publicar é `D5`. Não resolve os `6` documentos v0.5 já em `origin/main` |
| `P-20` | Auditoria adversarial independente da T1-GOV (Grok 4.7) | `READY` | Sobre `6cfb9ca60f46adf7bf78eec02fa158468381bd81`: `APTO COM RESSALVAS`, `0` bloqueantes; [dossiê §8](<../../../vault/06 - Audits/DOSSIE_T1_GOV_TRANSICAO_T2.md>) | `12` não bloqueantes; o delta da Onda 6 não foi reauditado |
| `P-11` | Harness `HC3-E1..E10` | `READY` | [t2-stage0-hc3-decision-dossier.md](t2-stage0-hc3-decision-dossier.md) | Executado em `--run` (Parte A 10/10 PASS em Ubuntu e Windows 2025; blob `84005056…` preservado) |
| `P-12` | Ensaios `HC3-E1..E10` | `READY` | Run `51824856308` (`4beb017808`) e auditoria Grok 4.7 (0 bloqueantes) | Partes A e B 10/10 PASS + E10b + cross-OS E7; ressalvas `NB-01..NB-05`/`NB-07` fechadas nas Ondas 3–4 |
| `P-14` | CI da Etapa 0 | `READY` | `.github/workflows/t2-stage0-hc3-trials.yml` em `t2-stage0/hc3-trials` | Executado com 5/5 `success` em runners gratuitos padrão |
| `P-22` | Autorização executiva `D1/D2a/D2b/D3` | `READY` | [t2-executive-authorization-2026-12-25.md](t2-executive-authorization-2026-12-25.md) (`8ec48b1b19`) | `ADR-HC-001/002/004/005` aceitos em `D1`; `ADR-HC-003` ratificado posteriormente em `HC3-RAT` |

### Preparados

| ID | Pré-requisito | Classe | O que existe | O que falta |
|---|---|---|---|---|
| `P-10` | Plano técnico da T2 | `READY` | [Plano](t2-executable-plan.md) | Executado integralmente nas Ondas 1–4 |
| `P-13` | Worktree `t2/hermes-core` | `READY` | `a53bbfca77` limpa, sem `node_modules` | Descendente de `b7bcf3bfe4` (`18` commits) |
| `P-15` | CI da T2 | `READY` | `.github/workflows/t2-validation.yml` | Run `51900932205`: `13/13` `success`, `"problems": []` |
| `P-16` | Default Deny para decisor único | `READY` | `permissionTable.ts` + `authorize.ts` | `18/18` coleções, `244` transições, `162/162` testes |
| `P-17` | Controles `BY-05`, `BY-08`, `BY-10`, `BY-12` da T2 | `READY` | Implementados e testados no servidor real | `BY-11` permanece `ABERTO` para T3 |
| `P-18` | Forma canônica, hash e regras de grupo | `READY` | `canonical.ts` + `REG-D1..D3` + `delivery-revision-contract.md` | `64/64` golden + vetores SHA-256 nos dois OS + `B-01..B-06`/`NB-06` resolvidos; ressalvas não bloqueantes `NB-07..NB-10` registradas (`ADR-HC-004: ATENDE COM RESSALVAS`) |
| `P-19` | Executor de mutações sem `RB2-R11` e `RB2-R12` | `READY` | `scripts/hermes/mutation-runner.mjs` | `51/51` testes próprios, `22/22` mutantes `killed` |

### Decisões

| ID | Decisão | Classe | Antes da T2? | Recomendação |
|---|---|---|---|---|
| `D1` | Aceite formal dos ADRs | `READY` | **Sim** | **AUTORIZADO** em 2026-12-25 (`8ec48b1b19`): `HC-001/002/004/005` `accepted`, `DA-01` nominal, `DigestPort`, RPC sem tela, alerta p95, donos `BY-01..BY-12` |
| `D2a` | Execução dos ensaios da Etapa 0 | `READY` | **Sim** | **AUTORIZADO e CONCLUÍDO** (Run `51824856308`, 10/10 Partes A e B + Grok 4.7 0 bloqueantes); critério (a) Pausar aplicado |
| `D2b` | Push da branch descartável `t2-stage0/hc3-trials` para `github` | `READY` | **Sim** | **AUTORIZADO e CONCLUÍDO** dentro dos limites (sem force-push, sem PR/merge/tag) |
| `HC3-RAT` | **Ratificação do `ADR-HC-003`** | **`READY`** | **Sim (satisfeito)** | **RATIFICADO** por Pedro em 2026-12-25 (Estratégia C); ressalvas `NB-01..NB-04`/`NB-07` obrigatórias na Onda 3 e `NB-05` no CI |
| `D3` | Desbloqueio e início da T2 em `t2/hermes-core` | **`READY`** | **Sim (satisfeito)** | **LIBERADO** em 2026-12-25 (Ondas 1–4 autorizadas; push exclusivo `github/t2/hermes-core`) |
| `D4` | Merge do PR #19 e política da Issue #15 | `DECISION_REQUIRED` | Não | **NÃO AUTORIZADO** em 2026-12-25; mantidos intocados |
| `D5` | Publicação sanitizada do dossiê da T1 (decisão e execução) | `DECISION_REQUIRED` | Não | **NÃO AUTORIZADO** em 2026-12-25; pacote local preservado e 6 docs v0.5 intocados |

## 3. Decisões obrigatórias, em detalhe

**`D1` — Aceite dos ADRs.** Confirmar:

1. `HC-001` e `HC-005` como estão.
2. `HC-002`, com a substituição nominal de `DA-01` por integridade por projeto, **só no Hermes Code**. Consequência: qualquer sessão com permissão de operação alcança todos os projetos do ambiente.
3. `HC-004`, com as regras do inventário §8.2: ordenação por unidade de código UTF-16; mudança material de folha e de grupo; efeito de peso, dependência e critério atendido; e as três regras de grupo e nova revisão.
4. Os donos nominais do mapa `BY-01..BY-12`.
5. O escopo da T2 por RPC autenticado, sem tela (plano §2).

Sem `D1`, as ondas 1 e 2 não têm resultado esperado estável.

**`D2a` — Ensaios da Etapa 0.** Autorizar `--run` do harness e o protótipo de integração em sandbox ou CI isolado. Confirmar o critério: dez ensaios aprovados nas partes A e B, nos dois sistemas, com revisão independente. O padrão é pausar após a Etapa 0: a ratificação é um segundo ato de Pedro, depois dos resultados.

**`D2b` — Push dos ensaios.** Autorizar o push apenas de `t2-stage0/hc3-trials` para `github`. O remote `origin` local aceita push e está proibido. Os planos da T2 e dos ensaios, onde dizem `D2`, se referem a `D2a` e `D2b`.

**`D3` — Início da T2.** Autorizar código e push em `t2/hermes-core`. O remote `origin` local aceita push e está proibido. O Plano v0.2 §12 exige o `ADR-HC-003` ratificado antes disto.

## 4. Decisões paralelas

- **`D4`.** O inventário §5.1 marca a linha do PR #19 como obrigatória, referindo-se à **decisão registrada**, e diz que o plano não exige o merge. O que o Plano v0.2 §12 pede é a avaliação, já feita (`P-03`). Por isso `D4` não retém código da T2.
- **`D5`.** Retém qualquer push deste repositório com as capturas da T1. Não retém a T2, cujo código vive em `hermes-code`; o harness é copiado para lá na Etapa 0. O trecho sensível é `a81010c..38a5eff` (`21` arquivos de texto, `141` ocorrências, `52` identificadores de ambiente), e `t1-gov/transition-readiness`, por descender dele, é estritamente local.

## 5. Caminho até a T2

`D1`, `D2a` e `D2b` → ensaios → revisão independente → ratificação do `ADR-HC-003` → `D3` → Onda 1.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 2 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
