# Manifesto de Continuidade — Hermes Code T3

- **Data de abertura:** `2026-12-26`
- **Autorização:** [t3-executive-authorization-2026-12-26.md](t3-executive-authorization-2026-12-26.md) (`T3-D1`, `T3-D2`, `T3-D3`)
- **Branch de código autorizada:** `t3/hermes-ui-context` (push exclusivo para `github`: `PedroPereira123/hermes-code`)
- **Branch de governança:** `t1-gov/transition-readiness` (**estritamente local, sem upstream, sem push**)
- **Regime:** `REMOTE-FIRST / HUMAN-ON-EXCEPTION / US$ 0 INCREMENTAL`

## 1. Linhagem de SHAs

| Marco | Branch / Referência | SHA | Estado |
| --- | --- | --- | --- |
| Baseline original T1 | `hermes/t1-baseline` (`origin` local proibido) | `40c2f88e9d3b7fdb0d60d64d1825a09b99f99009` | preservada |
| Candidato T1 homologado | `t1/remediation/t1-candidate` | `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2` | preservado |
| Dossiê congelado T1 | `t1/remediation/t1-homologation-dossier` | `38a5eff5b07f7bcb814a58d28287013e4eb61a2c` | congelado |
| Etapa 0 (`HC3-E1..E10`) | `t2-stage0/hc3-trials` | `4beb017808acefe7fe704ac5ffdec88ae961198f` | Run `51824856308` |
| Candidato T2 homologado | `github/t2/hermes-core` | `a53bbfca77f2790d2afc75dfaa71a4a1087cc5a9` | `HOMOLOGADA` (Run `51900932205`) |
| Governança de transição T3 | `t1-gov/transition-readiness` (local) | `d5c7117d67cea694b57c92c19421c3549c763164` | local-only |
| Execução T3 (`T3-0..T3-3` fechadas) | `github/t3/hermes-ui-context` | `29b1bd6f544958485f1417a8aad0f1638c9c7054` | **`T3 = HOMOLOGADA (2026-12-26) · T4 = PREPARADA — BLOQUEADA ATÉ AUTORIZAÇÃO DE INÍCIO`** (Run `51993550575`; [decisão](t3-homologation-decision-2026-12-26.md), [transição T4](../../../vault/06%20-%20Audits/DOSSIE_TRANSICAO_T4.md)) |
| Governança final T3 / transição T4 | `t1-gov/transition-readiness` (local) | `c277a69323624677a2124214e220f95a4647c7fb` + pacote de transição T4 | local-only, sem push |

## 2. Matriz de ondas e gates

| Onda | Objetivo principal | Estado | SHA / Run CI | Gate de saída |
| --- | --- | --- | --- | --- |
| **`T3-0`** | Fechar `NB-09` (P0), `NB-10` (P0), `NB-07` (P1), `NB-08` (P1); verificação empírica e barreira técnica `BY-11`; vigiar `NB-04` e pico Windows | **`FECHADA`** | `db59e1f154` / Run `51924135174` | `13/13` jobs verdes, `22/22` + `14/14` mutações, auditoria `gpt-6.3-astra` `APTO COM RESSALVAS` (`0B / 1NB`: `NB-A03` -> `T3-1`); [wave0-by11-and-debt-closure.md](wave0-by11-and-debt-closure.md) |
| **`T3-1`** | Painel de Gestão (Web/Desktop), 28 RPCs T2, `100/25` vs `100/100`, aviso `DA-01`, degradação explícita, fechamento empírico de `NB-A03` | **`FECHADA`** | `ded171fcdb` / Run `51941186241` | `14/14` jobs verdes, `hermes-web` `64/64`, `22/22` + `18/18` mutações, auditoria `gpt-6.3-astra` `APTO COM RESSALVAS` (`0B / 3NB`: `NB-02`, `NB-07`, `NB-08` -> `T3-3`); [wave1-management-ui-and-nba03.md](wave1-management-ui-and-nba03.md) |
| **`T3-2`** | Context Builder determinístico, 4 perfis, prévia/consentimento, SHA-256 enviado, `BY-06`/`BY-08`/`BY-10`, `R11`, briefing real em Codex e Claude Code | **`FECHADA`** | `6927a24051` / Run `51972749554` | `14/14` jobs verdes, `hermes-core` `371/371`, `hermes-server` `213/213`, `22/22` + `33/33` mutações, demo real Codex + Claude Code (`ccc6bf2d...`), auditoria `gpt-6.3-astra` `APTO COM RESSALVAS` (`0B / 1NB`: `R-01` -> `T3-3`/`T4`); [wave2-context-builder-and-two-provider-briefing.md](wave2-context-builder-and-two-provider-briefing.md) |
| **`T3-3`** | Vínculos observacionais (`BY-03`/`BY-04`), reconciliação (`BY-12`), handoff governado (`BY-07`), fadiga de reaprovação, `R-01`, `NB-02`/`NB-07`/`NB-08`, E2E e dossiê T3 | **`FECHADA` (`T3 = HOMOLOGADA`)** | `29b1bd6f54` / Run `51993550575` | `14/14` jobs verdes, `hermes-core` `400/400`, `hermes-server` `289/289`, `22/22` + `49/49` mutações, auditoria `gpt-6.3-astra` **`APTO` (`0B / 0NB`)**, homologada por Pedro em `2026-12-26`; [wave3-continuity-handoff-fatigue-and-e2e.md](wave3-continuity-handoff-fatigue-and-e2e.md), [t3-homologation-decision-2026-12-26.md](t3-homologation-decision-2026-12-26.md), [DOSSIE_HOMOLOGACAO_T3.md](../../../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T3.md) e [DOSSIE_TRANSICAO_T4.md](../../../vault/06%20-%20Audits/DOSSIE_TRANSICAO_T4.md) |

## 3. Acompanhamento de dívida, riscos herdados e métricas

| Item | Baseline T2 (Run `51900932205`) | Estado na T3 |
| --- | --- | --- |
| `NB-09` (P0) | `ABERTO` (diferido sem dispensa) | `FECHADO` na `T3-0` (`db59e1f154`, Run `51924135174`) |
| `NB-10` (P0) | `ABERTO` (diferido sem dispensa) | `FECHADO` na `T3-0` (`db59e1f154`, Run `51924135174`) |
| `NB-07` (P1) | `ABERTO` (diferido sem dispensa) | `FECHADO` na `T3-0` (`db59e1f154`, Run `51924135174`) |
| `NB-08` (P1) | `ABERTO` (diferido sem dispensa) | `FECHADO` na `T3-0` (`db59e1f154`, Run `51924135174`) |
| `BY-11` | `ABERTO` (hipótese não verificada) | `VERIFICADO_T3_3` (`ded171fcdb` Run `51941186241`, reforçado em `29b1bd6f54` Run `51993550575`; `NB-A03` e `NB-14` fechados com popups `6b`/`6c` determinísticos; limites Electron/`keepalive`/ServiceWorker declarados) |
| `NB-04` (`pnpm-lock.yaml` peers transitivos) | Sem regressão observada | Monitorado; lockfile intocado em toda a T3 (`T3-0..T3-3`) |
| Ressalvas não bloqueantes da `T3-1` (`NB-02`, `NB-07`, `NB-08`) | N/A | `FECHADO` na `T3-3` (`2a1682a0be`, preservado em `29b1bd6f54`, Run `51993550575`) |
| Ressalva operacional da `T3-2` (`R-01`, `hermes_briefing_dispatches`) | N/A | `FECHADO` na `T3-3` (`B-02`/`B-03`/`B-06`/`NB-12`/`NB-13` fechados em `29b1bd6f54`, Run `51993550575`) |
| Latência escrita Ubuntu (`200` escritas sintéticas) | `p50=9.26ms`, `p95=13.98ms`, `max=17.22ms`, `rss=362MB`, alerta `false` | `T3-3` final (`51993550575`): `p50=13.08ms`, `p95=16.49ms`, `max=39.67ms`, `rss=369MB`, alerta `false` |
| Latência escrita Windows 2025 (`200` escritas sintéticas) | `p50=6.32ms`, `p95=11.49ms`, **`max=138.36ms`**, `rss=362MB`, alerta `false` | `T3-3` final (`51993550575`): `p50=6.87ms`, `p95=8.99ms`, `max=107.12ms`, `rss=364MB`, alerta `false` |
| `DA-01` (integridade por projeto, local de confiança) | Documentado | Aviso visual ativo e verificado na UI (`T3-1..T3-3`) |
| `DA-05` (cifragem em repouso/backups) | Pendente | Retém dados/credenciais reais fora da T3 |
| Briefing em dois provedores (`ADR-HC-004` crit. 6) | Pendente | `VERIFICADO_T3_2` (Codex + Claude Code, `ccc6bf2d...`, `receivedStatus: "unverified"`; demo via `governed_export`) |
| `D4` / `D5` / merge / PR / tag / release / deploy / standalone | Não autorizados | Mantidos não autorizados (`T3-D3`) |

## 4. Caminhos proibidos preservados

- `apps/server/src/auth/**`
- `apps/server/src/mcp/**`
- `apps/server/src/orchestration-v2/**`
- `apps/server/src/persistence/Migrations.ts`
- `.github/workflows/t1-validation.yml` e `.github/workflows/t2-validation.yml`
- `dist/` e `server/` do standalone Hermes (`Projeto-Hermes`)
- `vault/06 - Audits/DOSSIE_HOMOLOGACAO_T1.md` e `vault/06 - Audits/DOSSIE_HOMOLOGACAO_T2.md`
- As 4 suítes golden em `packages/hermes-core/test/` (`domain.test.ts`, `operations-v021.test.ts`, `sync-v021.test.ts`, `v03-context.test.ts`)

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
