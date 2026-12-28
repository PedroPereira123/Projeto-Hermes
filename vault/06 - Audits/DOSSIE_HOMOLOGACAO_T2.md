---
id: DOSSIE-HOMOLOGACAO-T2
title: "Dossiê Terminal de Homologação T2 — Hermes Code"
type: audit
status: final-reviewed
gate_status: HOMOLOGADA
homologation_date: 2026-12-26
homologation_authority: Pedro
created: 2026-12-26
updated: 2026-12-26
baseline_sha: 40c2f88e9d3b7fdb0d60d64d1825a09b99f99009
t1_candidate_sha: b7bcf3bfe49a65ffe81bc584407fe367c1a036b2
t2_candidate_sha: a53bbfca77f2790d2afc75dfaa71a4a1087cc5a9
ci_run_id: "51900932205"
audit_verdict: APTO_COM_RESSALVAS_0_BLOCKERS
related_documents: [DOSSIE-HOMOLOGACAO-T1, DOSSIE-T1-GOV-T2, ADRS-HC, AUDIT-ARCH-HERMES-T3, DOSSIE-TRANSICAO-T3]
authors: [antigravity-orchestrator-neon, claude-opus-5-6, gpt-6.3-astra, grok-4.7]
---

# Dossiê Terminal de Homologação T2 — Hermes Code

26/12/2026 · **`T2 = HOMOLOGADA`** (decisão humana formal de Pedro em 26/12/2026 sobre o candidato `a53bbfca77f2790d2afc75dfaa71a4a1087cc5a9`, CI Run [`51900932205`](https://github.com/PedroPereira123/hermes-code/actions/runs/51900932205)). **`T3 = PREPARADA — BLOQUEADA ATÉ AUTORIZAÇÃO DE INÍCIO`.**

## 1. Decisão formal de homologação humana (2026-12-26)

| Campo | Valor |
| --- | --- |
| Decisão | **`APROVADA — T2 = HOMOLOGADA`** |
| Autoridade | Pedro — proprietário do Projeto Hermes |
| Data | `2026-12-26` |
| SHA vinculante (`github/t2/hermes-core`) | `a53bbfca77f2790d2afc75dfaa71a4a1087cc5a9` |
| CI Run vinculante | [`51900932205`](https://github.com/PedroPereira123/hermes-code/actions/runs/51900932205) (`13/13` jobs ativos `success`, `Refresh lockfile` `skipped`, `"problems": []`) |
| Parecer independente final | `codex` / `gpt-6.3-astra` — **`APTO COM RESSALVAS`** (`0` bloqueantes, `4` não bloqueantes `NB-07..NB-10`; `12/12` achados numerados anteriores `RESOLVIDOS`) |
| Disposição de `NB-07..NB-10` | **Diferimento controlado à T3, sem dispensa.** Correção obrigatória **antes da consolidação da interface correspondente**, com **prioridade para `NB-09` e `NB-10`**. |
| Requisitos herdados preservados | `DA-05` (cifragem antes de dados reais), `BY-11` (verificação de automação de browser/preview antes de UI), `DA-01` (escopo local de confiança e aviso visual na UI), `NB-04` (peers transitivos em `pnpm-lock.yaml`), briefing em dois provedores (`ADR-HC-004` crit. 6) |
| Atos expressamente não autorizados | `D4` (PR #19, RS-1..RS-5, Issue #15), `D5` (publicação sanitizada T1, 6 docs v0.5), merge, abertura de PR, tag, release, deploy, alterações no standalone Hermes e início de implementação da T3 |
| Governança de transição | Encerramento documental local da T2 e preparação de [[DOSSIE-TRANSICAO-T3]] autorizados, sem iniciar código da T3 |

## 2. Linhagem de SHAs, integridade de artefatos e provas CI

| Referência | Branch / Local | SHA | Estado |
| --- | --- | --- | --- |
| Baseline original T1 | `hermes/t1-baseline` (`origin` local proibido) | `40c2f88e9d3b7fdb0d60d64d1825a09b99f99009` | preservada |
| Candidato T1 homologado | `t1/remediation/t1-candidate` | `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2` | preservado ([[DOSSIE-HOMOLOGACAO-T1]]) |
| Aceite / dossiê T1 | `t1/remediation/t1-homologation-dossier` | `38a5eff5b07f7bcb814a58d28287013e4eb61a2c` | congelado (`0` diff nos arquivos T1) |
| Etapa 0 (`HC3-E1..E10`) | `t2-stage0/hc3-trials` | `4beb017808acefe7fe704ac5ffdec88ae961198f` | Run `51824856308` (`5/5` `success`) |
| **Código T2 homologado** | **`github/t2/hermes-core`** | **`a53bbfca77f2790d2afc75dfaa71a4a1087cc5a9`** | **Run `51900932205` (`13/13` `success`)** |
| Governança local | `t1-gov/transition-readiness` (local-only, **sem push**) | commit deste encerramento | estritamente local, sem upstream |

- **Delta T2 desde `b7bcf3bfe4`:** `18` commits, `77` arquivos (`+22.916 / -65`); exatamente **`10` arquivos upstream existentes modificados** (`+161 / -65`), **`0` alterações em caminhos proibidos** (`Migrations.ts`, `orchestration-v2`, `auth`, `mcp`, `t1-validation.yml`, standalone `dist/` e `server/`).
- **Artefato remoto e local:** GitHub artifact ID `17894675003` (`9.052` bytes, **`17/17` arquivos idênticos byte a byte** ao diretório local `<HERMES_T13_ROOT>/artifacts/t2-final-run-51900932205`).
- **SHA-256 ZIP remoto:** `2d92b46163f10f40ee81c08380246320be0eb7b44443d3255d73c91dd9e2ce8c`.
- **SHA-256 `SHA256SUMS.txt`:** `96fa36bddf5661a15372c53b6cf0ccc8bb5e45e11fb1e2a670f2701ecc7e83f8` (**`16/16` OK**, `0` hits de PII nos padrões varridos).

### Resultados consolidados do CI (Run `51900932205`)

| Suíte / Job | Status | Ubuntu | Windows 2025 |
| --- | --- | --- | --- |
| `checks` (`knip:check`, `i18n:check`, `vpr check`) | `PASS` | `PASS` | — |
| `hermes-core` + `boundary-rule` | `PASS` | `171/171` (`149 + 22`) | `171/171` (`149 + 22`) |
| `contracts-auth` (contratos, RPC auth, permission table, `mutation-runner`) | `PASS` | `593/593` (`161+30+162+189+51`) | — |
| `mutations` (`targetsUnchanged: true`) | `PASS` | `22/22` `killed` | — |
| `hermes-server` (`53 + 91 + 6 + 1`, `dist/bin.mjs` real, `A8`/`A9`) | `PASS` | `151/151` | `151/151` |
| Regressão T1 | `PASS` | `7.835` passaram / `0` falhas / `70` pulados | `489` passaram / `0` falhas / `312` pulados |
| `evidence` | `PASS` | `"problems": []`, `16/16` SHA-256 OK | — |

### Telemetria de carga (200 escritas sintéticas, alerta analítico `p95 > 50 ms`)

| Ambiente | `p50` (ms) | `p95` (ms) | `max` (ms) | `rss` (MB) | `p95AlertOver50ms` |
| --- | --- | --- | --- | --- | --- |
| `ubuntu-latest` | `9,26` | `13,98` | `17,22` | `362` | `false` |
| `windows-2025` | `6,32` | `11,49` | `138,36` | `362` | `false` |

## 3. Trilha de ondas e auditorias independentes (cross-provider)

| Etapa | SHA | CI Run | Auditor independente | Veredito |
| --- | --- | --- | --- | --- |
| Etapa 0 (`HC3-E1..E10`) | `4beb017808` | `51824856308` (`5/5`) | Grok 4.7 | `APTO COM RESSALVAS` (`0B/8NB`) |
| Onda 1 (núcleo puro) | `40a9724f12` | `51864114505` (`12/12`) | Grok 4.7 (2 rodadas) | `0` bloqueantes após fix |
| Onda 2 (contratos / Default Deny / mutações) | `e88549cb1a` | `51872558623` (`12/12`) | GPT-6.3 Astra (3 rodadas) | `APTO COM RESSALVAS` (`0B/1NB`, `NB-06` fechado na Onda 3) |
| Onda 3 (persistência / RPC / servidor real) | `a511dc9f3b` | `51885866889` (`13/13`) | Grok 4.7 (2 rodadas) | `APTO COM RESSALVAS` (`0B/1NB`, `NB-W3-01` fechado na Onda 4) |
| Onda 4 (inicial — E2E `A8/A9` + docs) | `e3416260e8` | `51889505184` (`13/13`) | GPT-6.3 Astra (rodada 1) | `BLOQUEADO` (`5B/5NB`: `B-01..B-05`, `NB-01..NB-05`) |
| Onda 4 (remediação rodada 1) | `e09b2076f8` | `51897780011` (`13/13`) | GPT-6.3 Astra (reauditoria dirigida) | `BLOQUEADO` (`2B/1NB`: `B-01` parcial, `B-06`, `NB-06`) |
| **Onda 4 (remediação rodada 2 — final)** | **`a53bbfca77`** | **`51900932205` (`13/13`)** | **GPT-6.3 Astra (confirmação final)** | **`APTO COM RESSALVAS` (`0B/4NB`: `NB-07..NB-10`)** |

Referências de execução sanitizadas (substituindo `<ENV_ID>`):
- Auditoria final rodada 1: `(thread local, não pública)`
- Reauditoria dirigida: `(thread local, não pública)`
- Confirmação final: `(thread local, não pública)`

### Checklist consolidado (8 itens — parecer final `a53bbfca77`)

- `ADR-HC-001`: `ATENDE` · `ADR-HC-002`: `ATENDE` no escopo T2 (`DA-01` documentada) · `ADR-HC-003`: `ATENDE` no escopo T2 (`DA-05` obrigatória antes de dados reais) · `ADR-HC-004`: **`ATENDE COM RESSALVAS`** (`NB-07..NB-10`) · `ADR-HC-005`: `ATENDE` · E2E `A8/A9`: `ATENDE` · CI e mutações: `ATENDE` · Governança e privacidade: `ATENDE`.

## 4. Diferimento controlado de `NB-07..NB-10` (sem dispensa)

Nenhuma das quatro ressalvas foi dispensada. Todas devem ser corrigidas com testes de regressão na **Onda T3-0**, **antes da consolidação da interface correspondente na T3**:

| ID | Prioridade T3 | Severidade | Achado e ponto de código | Gate obrigatório de fechamento |
| --- | --- | --- | --- | --- |
| **`NB-09`** | **P0 (prioritário)** | Média | `invalidateAcceptance` (`packages/hermes-core/src/ops.ts:85`) retorna cedo sem aceite aprovado, mantendo `rejected`/`in_review`/`changes_requested` em nova revisão material | Antes da consolidação da UI correspondente na T3 (sem dispensa) |
| **`NB-10`** | **P0 (prioritário)** | Média | Reabertura prévia de execução (`states.ts:84–86`) seguida de regressão de `criterion.met` em patches separados não zera solicitação paralela aberta na mesma revisão | Antes da consolidação da UI correspondente na T3 (sem dispensa) |
| **`NB-07`** | P1 | Média | `isSubmitted` (`apps/server/src/hermes/HermesService.ts:925–929`, `959`) avalia estado pós-invalidação; grupo com apenas revisão técnica (`approval: "not_required"`) pode omitir sequência intermediária | Antes da consolidação da UI correspondente na T3 (sem dispensa) |
| **`NB-08`** | P1 | Baixa | `criteriaChanged`/`materialChange` (`packages/hermes-core/src/ops.ts:812–823`) comparam texto bruto em vez de `normalizeText` (`canonical.ts:40`), invalidando aceite em espaços/CRLF sem avançar sequência | Antes da consolidação da UI correspondente na T3 (sem dispensa) |

## 5. Requisitos herdados e restrições preservadas

- **`DA-05`:** cifragem em repouso e de backups obrigatória antes de qualquer dado real.
- **`BY-11`:** verificação de automação de browser/preview contra a ação "Aprovar" na UI autenticada antes de consolidar o painel de Gestão na T3.
- **`DA-01`:** política de integridade por projeto exclusiva para instalação local de confiança; aviso visual obrigatório na UI da T3; vedada exposição multiusuário/rede sem nova decisão arquitetural.
- **`NB-04`:** atualização de peers transitivos em `pnpm-lock.yaml` (sem regressão T1 observada; monitorar nas próximas atualizações de lockfile).
- **Briefing em dois provedores:** demonstração com Codex e Claude Code (`ADR-HC-004` crit. 6) permanece requisito obrigatório da T3.
- **Proibições vigentes:** `D4` e `D5` permanecem expressamente **não autorizadas**; zero merge, PR, tag, release, deploy ou alteração no standalone Hermes; `t1-gov/transition-readiness` estritamente local.

## 6. Pacote de evidências da T2

- [Dossiê técnico operacional T2](../../docs/evidence/t2/t2-homologation-dossier.md)
- [Modelo de ameaças T2](../../docs/evidence/t2/threat-model-t2.md)
- [Contrato de revisão e identificação de entregas](../../docs/evidence/t2/delivery-revision-contract.md)
- Pontos tocados no upstream (`upstream-touchpoints.md`, não publicado)
- [Matriz de paridade e aceite `A1–A10`](../../docs/evidence/t2/parity-and-acceptance-matrix.md)
- [Matriz de prontidão](../../docs/evidence/t1-gov/t2-readiness-matrix.md) · Manifesto de continuidade (`t2-continuity-manifest.md`, não publicado) · [Mapa `BY-01..BY-12`](../../docs/evidence/t1-gov/by-bypass-map.md) · results.csv (não publicado)
- Transição seguinte: [[DOSSIE-TRANSICAO-T3]]

---

> **Cópia publicada e sanitizada.** 3 identificador(es) mascarado(s) e 3 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
