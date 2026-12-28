---
id: PARECER-T1-3
title: "T1.3 — Parecer de remediação, regressão e preparação para decisão de homologação"
type: audit
status: final-reviewed
created: 2026-12-24
baseline_sha: 40c2f88e9d3b7fdb0d60d64d1825a09b99f99009
integrated_sha: 793cc84a79f143f241fe16b0f918c8a9331ca8c8
related_documents: []
authors: [antigravity-orchestrator-neon, grok-4.7-adversarial, claude-opus-5-6-audit]
---

# T1.3 — Parecer de remediação, regressão e homologação

24/12/2026 · **Veredito técnico recomendado para decisão humana: `RETIDO`.**  
**T1 permanece `RETIDA`. T2 permanece `BLOQUEADA`. Nenhuma dispensa de requisito S1 foi concedida.**  
*(Status: `final-reviewed` — aprovado na reauditoria independente da Rodada 7 do Claude Opus 5.6 com veredito `APTO COM RESSALVAS` e `0 bloqueantes` sobre `793cc84a79` / `7ad283f`; mantém recomendação `RETIDO` para T1 e `BLOQUEADA` para T2.)*

**Fontes e preservação:**
- Plano de Transição v0.2 (Notion §§10 e 12): `[Notion privado: Plano de Transição v0.2]`
- Baseline congelada (`hermes-code`): `<USER_HOME>\hermes-t1\repo` (`40c2f88e9d3b7fdb0d60d64d1825a09b99f99009`, intacta)
- Branch integrada (`hermes-code` isolado): `<HERMES_T13_ROOT>\repo` → `t1/remediation/integrated` (**`793cc84a79f143f241fe16b0f918c8a9331ca8c8`**)
- Branch documental T1.3: `t1/remediation/t1-3-homologation` (base `b52df4b`; `main` `2c7aa63`, PR #19 `96e80ec`, Issue #15 `OPEN`, `docs/evidence/t1-2/*`, `PARECER_T1_2.md`, `T1_OVERNIGHT_HANDOFF.md`, `docs/EXECUTION_CHECKPOINT.md` e `dist/manual/` preservados intactos).

---

## 1. Resumo por frente (Plano v0.2 §§10 e 12)

Evidências detalhadas em results.csv (não publicado), remediation-matrix.md (não publicado), regression-summary.md (não publicado), windows-validation.md (não publicado), visual-inspection.md (não publicado), independent-review.md (não publicado), residual-risks.md (não publicado) e T1_3_HANDOFF.md (não publicado).

| Frente | Classificação T1.2 | Resultado T1.3 (`793cc84a79`, Windows 10) | Status |
|---|---|---|---|
| **T12-R01 — Worktrees offline** (+ **Grok B1** + **Claude C3/D1**) | **S1 confirmado** | Driver + guard (`776b37f209`) + `storageCleanup.ts` (`4179f32e43`) + fixes `C3`/`D1` (`fa18c30949` + `152d3cab6d`). RED reproduzido (`12` + `2` + `1` + `2` failed). GREEN integrado: `22/22` driver + `4/4` `storageCleanup -t R01`. `PROD_PRUNE_HITS=0`. | **REMEDIADO localmente** *(trade-off C2/`RR-16` para decisão humana; residuais `RR-01`, `RR-17`)* |
| **T12-R02 — PowerShell / ConPTY** | **S1 confirmado em `exit N`** | `.ps1` UTF-8 BOM isolado (`d495d7befe` + `f60cd95abc`). RED (`3 failed`). GREEN integrado: `16/16` ConPTY PS 5.1 + `25/25` unitários. | **REMEDIADO (PS 5.1)** *(`pwsh` 7 `NOT_RUN`; semântica `-NoProfile -NonInteractive` `RR-18`)* |
| **T12-R03 — Serviço / SQLite** | Indeterminado (sonda prematura) | Sonda corrigida (`984127fd63`): **`9/9 PASS`**, `integrity_check=ok`. `S6` prova recuperação pós-`SIGKILL` + escrita offline concorrente (`write-2` `exit 78`, `NB4`). | **VALIDADO localmente (`RR-02`, `NB4`)** |
| **T12-R04 — Service Launcher / Archive** | Indeterminado (runtime sintético) | Archive completo (`984127fd63`, `198,6 MB`) + fix IPC stop (`040b0b7c86`). `layout`, `S-B`, `S-C`, `S-D XML` = `PASS`. **`S-A` = `FAIL` em `t3.exe` (`SIGKILL`, `5.099 ms`)**; traço pós-fix em `dist/bin.mjs` (`671a75621c`) deu `code=0`, `4.846 ms` (`3.530 ms` pós-`exit`, causa raiz = **hipótese**, `NB3`). `cargo` `BLOCKED`; `schtasks /Create` `NOT_RUN`. | **PARCIAL (`S-A` `FAIL`, `cargo` `BLOCKED`, `schtasks` `NOT_RUN`)** |
| **Frente E — `T12-R06`/`T12-R07` Electron Windows** | Pendente | `01–02` em `eca3b776fc` (`12:56`, diff para `8e554cf57a` é só testes; `01` exibiu Codex do host — `RR-19`); `03–07` em `984127fd63` (`14:10–14:11`, `probe-e-full.txt` `4/4 PASS`, prova visual real em `05`/`07`, restart `taskkill /F /T`). | **PARCIAL** *(`devReplay` e unpackaged; NSIS e LLM externo `NOT_RUN`)* |

---

## 2. Por que a recomendação permanece `RETIDO`

Os defeitos S1 de produto confirmados na T1.2 (`T12-R01`, incluindo `B1` em `storageCleanup.ts` e os bloqueios de disponibilidade `C3`/`D1` em `worktreeGuard.ts`, e `T12-R02` em Windows PowerShell 5.1) foram remediados com prova RED → GREEN e suíte integrada **`7/7` (`73/73` testes) em `793cc84a79`**.

Entretanto, pelos critérios estritos do **Plano de Transição v0.2 §§10 e 12** (*sem dispensa de requisito*):
1. **`R04 S-A` falhou em `t3.exe`** (`SIGKILL` em `5.099 ms`; margem pós-fix de apenas `~154 ms` em `dist/bin.mjs`, causa raiz ainda **hipótese**).
2. **Build nativo/assinado de `native/resource-monitor` está `BLOCKED`** neste host (GNU sem `as.exe`, sem MSVC Build Tools).
3. **`pwsh` 7, `schtasks /Create`, instalador NSIS, turno com provedor externo autenticado e typecheck/lint global do monorepo permanecem `NOT_RUN`.**
4. **Cinco suítes completas R01 tiveram `EXIT=1` em `working-tree-over-40c2f88` (pré-`776b37f209`) sem comparação integral com a baseline `40c2f88`** (1 falha provada no log como regressão R01 → `C2`/`RR-16`), e `CI Windows 2025` pós-remediação não foi executado.
5. **Decisões de contrato abertas para Pedro:** perda da remoção automática de worktrees symlink/junction (`C2` / `RR-16`), semântica `-NoProfile -NonInteractive` (`NB5` / `RR-18`) e política para rename com `index === HEAD` (`RR-01`).

**Recomendação:** manter **T1 `RETIDA`** e **T2 `BLOQUEADA`** até decisão humana e fechamento das pendências acima em CI Windows adequado.

---

## 3. Histórico de auditoria final

- **Rodada 5 (Claude Opus 5.6 sobre `984127fd63` e `50d041c`):** `RETIDO / BLOQUEANTES ENCONTRADOS` (`C1`, `C2`, `C3` + `NB1–NB11`), confirmando a recomendação `RETIDO` para a T1. Disposição integral registrada em independent-review.md (não publicado).
- **Rodada 6 (Claude Opus 5.6 sobre `671a75621c` e `1bacf0f`):** `RETIDO / BLOQUEANTES ENCONTRADOS` (`D1` + `D2–D4`; `C1`, `C2` e `9/11` `NB`s resolvidos; recomendação `RETIDO` para T1 validada). Corrigidos em `152d3cab6d` / `793cc84a79` e neste pacote revisado.
- **Rodada 7 (Claude Opus 5.6 sobre `793cc84a79` e `7ad283f`):** **`APTO COM RESSALVAS` (`0 bloqueantes`; `D1–D4` `RESOLVIDO`; `E1`/`E2` registrados em `RR-20`/`RR-21`; concordância integral com T1 `RETIDO` e T2 `BLOQUEADA`).** Ver independent-review.md (não publicado).

---

> **Cópia publicada e sanitizada.** 3 identificador(es) mascarado(s) e 10 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
