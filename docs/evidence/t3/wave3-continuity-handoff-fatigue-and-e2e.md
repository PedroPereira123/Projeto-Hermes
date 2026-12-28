# Onda T3-3 — Vínculos observacionais, handoffs governados, fadiga de reaprovação e E2E

- **Data de fechamento:** `2026-12-26`
- **Branch de código:** `t3/hermes-ui-context` (push exclusivo para `github`: `PedroPereira123/hermes-code`)
- **Faixa de commits:** `6927a24051f6d0e8ee73d08c30325a31c689bae7..29b1bd6f544958485f1417a8aad0f1638c9c7054` (`6` commits)
- **HEAD final da Onda T3-3 (candidato T3):** `29b1bd6f544958485f1417a8aad0f1638c9c7054`
- **CI remoto final:** Run [`51993550575`](https://github.com/PedroPereira123/hermes-code/actions/runs/51993550575) (`14/14` jobs ativos `success`, `Refresh lockfile` `skipped`, `"status": "PASS"`, `"problems": []`)
- **Auditoria independente cross-provider final:** `codex` / `gpt-6.3-astra` (`reasoningEffort: "high"`, somente leitura) — **`APTO`** (`0` bloqueantes, `0` não bloqueantes)

## 1. Escopo e integridade do diff

- **Arquivos alterados na onda:** `52` arquivos (`+6.316/-122`). Detalhes dos arquivos upstream em [upstream-touchpoints-t3.md](upstream-touchpoints-t3.md).
- **Delta global da T3 (`a53bbfca77..29b1bd6f544958485f1417a8aad0f1638c9c7054`):** `25` commits, `71` arquivos (`30` adicionados, `41` modificados, `+25.051/-201`).
- **Caminhos proibidos tocados (`a53bbfca77..29b1bd6f544958485f1417a8aad0f1638c9c7054`):** `0` (`auth/**`, `mcp/**`, `orchestration-v2/**`, `Migrations.ts`, `apps/mobile/**`, `apps/desktop/**`, `t1-validation.yml`, `t2-validation.yml`, `t2-mutations.json`, standalone `dist/`/`server/`, dossiês T1/T2/transição congelados).
- **Suítes golden tocadas:** `0` (`domain.test.ts`, `operations-v021.test.ts`, `sync-v021.test.ts`, `v03-context.test.ts`).
- **`pnpm-lock.yaml` (`NB-04`):** intocado em toda a T3.
- **Migrações publicadas V1–V4:**
  - V1 (`initial`): `0e92adde1a159187c65f866fd20923ce2e69ff21ab026ab9b37beeb736d9e9d6` (intocada, checksum fixado em teste)
  - V2 (`briefing_manifests`): `da41dcb652f4c1a20f3e53d4bfbd5147cabe564ced150c9f33f422f571030dfe` (intocada, checksum fixado em teste)
  - V3 (`briefing_dispatches`): `d2701ca0359a372fb692949870435a53b3fa91530f0405bf1e944d31f5994321` (intocada, checksum fixado em teste)
  - V4 (`t3_links_and_handoffs`): tabelas `hermes_t3_links` e `hermes_handoff_checkpoints`, com testes de upgrade `1 -> 4`, `2 -> 4`, `3 -> 4` e isolamento lógico de restore `p1` vs `p2`.
- **Superfície RPC e autorização:** `39` RPCs (`12` leitura `orchestration:read`, `27` escrita `orchestration:operate`; `+8` novos métodos: `linksList`, `handoffsList`, `fatigueGet`, `linksCreate`, `linksDelete`, `linksReconcile`, `handoffsCreate`, `linksCaptureEvidence`), `21` coleções / `274` transições classificadas em `permissionTable.ts`, `39` recusas `mcp-client` e `27` recusas read-only.
- **Interface web:** aba `HermesContinuityTab.tsx` e `82` chaves i18n em `11` catálogos (`pt-BR` traduzido, `gt generate --check` limpo).
- **Trilha de commits da Onda T3-3 em `t3/hermes-ui-context`:**
  1. `2a1682a0be` — vínculos observacionais (`BY-03`/`BY-04`), handoffs governados (`BY-07`), reconciliação idempotente (`BY-12`), métricas de fadiga de reaprovação, reconciliação `R-01`, fechamento de `NB-02`/`NB-07`/`NB-08` da T3-1, Migração V4, `39` RPCs, `HermesContinuityTab.tsx` e `t3-mutations.json` (`33 -> 41`).
  2. `725232a406` — ajuste de lint `shadcn(no-restyle)` em `TableCell` (`HermesContinuityTab.tsx`) e regra `effecttsgo/global-fetch` em `HermesWave4E2E.integration.test.ts` (Run `51982710681`, `14/14` verde).
  3. `4c13d1a709` — remediação da Rodada 1 (`B-01..B-05`, `NB-09..NB-12`): validação de caminho local por plataforma (`isLocalPath` + `HostProcess.Platform`), guarda terminal `__hermesReconciledAccepted`, `dispatchGeneration` + `stillPending`, `observedHandoffId` server-only e vínculo não retroativo em `HandoffCheckpoint`, isolamento por filha em `childRunsOf`, deduplicação pré-matching `uniqueHandoffs`, separação `material_edit` vs `criterion_regression`, limite compartilhado `BRIEFING_MAX_DISPATCH_ATTEMPTS = 100` e `t3-mutations.json` (`41 -> 46`).
  4. `de52d927e4` — alinhamento do teste `BY-07` em `HermesContinuity.integration.test.ts` com vínculo não retroativo + governança prospectiva de `h-3`, e espera de URL inicial no popup em `HermesUiBy11.integration.test.ts` (Run `51989097318`, `14/14` verde).
  5. `ff7bef9722` — remediação da Rodada 2 (`B-05`, `B-06`, `NB-13`, `NB-14`): `isLinked` exclusivo para `targetKind === "child_run"` + `parentThreadId` + `externalId === runId` (`state !== "orphan"`), preservação da reserva em `recordUnconfirmedSend` e em falha transitória na retomada (`B-06`), ciclo de vida limitado de `dispatchGeneration` via `activeReconciliations` + `Effect.acquireUseRelease` (`NB-13`), cobertura determinística de popups `6b`/`6c` (`NB-14`), alinhamento de `HermesContextBriefing.integration.test.ts` e `t3-mutations.json` (`46 -> 49`).
  6. `29b1bd6f54` — troca de `waitForURL("about:blank")` por `expect.poll(() => evicted.url(), { timeout: 10_000 }).toBe("about:blank")` no cenário `6c` para eliminar corrida `ERR_ABORTED` no Ubuntu (Run `51993550575`, `14/14` verde).

## 2. Evidência de CI remoto (Run `51993550575`)

- **Artifact local verificado:** `<HERMES_T13_ROOT>/artifacts/t3-wave3-run-51993550575`
- **`SHA256SUMS.txt`:** `22/22` entradas íntegras, SHA-256 = `5b3e71493d6d71a1af13d68842a1136133f86a1babd09e4881c44aa8ac03daa7`
- **Varredura de integridade e privacidade:** `4/4` PNGs com assinatura válida (`89 50 4e 47 0d 0a 1a 0a`) e `0` ocorrências de PII, segredos ou caminhos locais em `19` arquivos de texto (varredura com boundary de palavra).

| Suíte / Job | Sistema | Estado | Resultado |
| --- | --- | --- | --- |
| `checks` | Ubuntu | `PASS` | `knip:check: PASS`, `i18n:check: PASS`, `vpr check: PASS` |
| `hermes-core` | Ubuntu | `PASS` | `400/400` (`12` arquivos, `0` falhas, `0` skipped) |
| `hermes-core` | Windows 2025 | `PASS` | `400/400` (`12` arquivos, `0` falhas, `0` skipped) |
| `contracts-auth` | Ubuntu | `PASS` | `747/747` (`32` arquivos, `0` falhas, `0` skipped) |
| `t2-mutations` | Ubuntu | `PASS` | `22/22` `killed`, `0` sobreviventes/timeouts/crashes/compile_error/missing_report, `targetsUnchanged: true` |
| `t3-mutations` | Ubuntu | `PASS` | `49/49` `killed`, `0` sobreviventes/timeouts/crashes/compile_error/missing_report, `targetsUnchanged: true` |
| `hermes-web` | Ubuntu | `PASS` | `103/103` (`3` arquivos, `0` falhas, `0` skipped) |
| `hermes-server` | Ubuntu | `PASS` | `289/289` (`8` arquivos, `0` falhas, `0` skipped) |
| `hermes-server` | Windows 2025 | `PASS` | `289/289` (`8` arquivos, `0` falhas, `0` skipped) |
| `t1-ubuntu-regression` (`4/4` shards) | Ubuntu | `PASS` | `8.114` aprovados, `0` falhas, `72` skipped (`8.186` total) |
| `t1-windows-regression` | Windows 2025 | `PASS` | `500` aprovados, `0` falhas, `312` skipped (`812` total) |

Mutantes específicos adicionados nas remediações da Onda T3-3 (todos `killed`):
- `t3-b01-allow-mixed-unc-path` (`7` falhas)
- `t3-b02-skip-reconciled-idempotency` (`2` falhas)
- `t3-b03-ignore-dispatch-generation` (`1` falha)
- `t3-b04-unbind-checkpoint-handoff` (`3` falhas)
- `t3-b05-orphan-hides-external-child` (`1` falha)
- `t3-b05-generic-link-hides-child-run` (`1` falha)
- `t3-b06-abandon-releases-pending-dispatch` (`2` falhas)
- `t3-b06-resumed-failure-releases-dispatch` (`2` falhas)

## 3. Fechamento de controles e ressalvas

| Item | Estado | Prova objetiva |
| --- | --- | --- |
| `BY-03` (child runs externos / órfãos) | `FECHADO` (`VERIFICADO_T3_3`) | `isLinked` exige exclusivamente `targetKind === "child_run"`, `parentThreadId === run.parentThreadId`, `externalId === run.runId`, `environment === run.environment` e `state !== "orphan"`; `NB-09` isola erros por thread filha. |
| `BY-04` (worktrees órfãs vs indisponíveis) | `FECHADO` (`VERIFICADO_T3_3`) | `isLocalPath` por plataforma (`HostProcess.Platform` em `ws.ts`) recusa UNC misto, dispositivos, NUL e caminhos de outra plataforma; `unreachable` vira `unavailable`, nunca `orphan`. |
| `BY-07` (handoff governado vs não governado) | `FECHADO` (`VERIFICADO_T3_3`) | `observedHandoffId` server-only persistido, vínculo não retroativo (`!knownKeys.has(handoffKey(handoff))`), `uniqueHandoffs` pré-matching (`NB-10`) e SHA-256 de `handoffEvidence` imutável antes/depois do vínculo. |
| `BY-12` (reconciliação idempotente sem inferir aceite) | `FECHADO` (`VERIFICADO_T3_3`) | Reconciliação idempotente não altera nós, revisões nem aceites; zero transcrições armazenadas; evidência candidata preserva referência após desaparecimento da fonte. |
| `R-01` (reservas `hermes_briefing_dispatches`) | `FECHADO` (`B-02`/`B-03`/`B-06`/`NB-12`/`NB-13`) | Guarda terminal `__hermesReconciledAccepted` após `accepted`, proteção de corrida via `dispatchGeneration` + `stillPending`, preservação da reserva em `recordUnconfirmedSend` e falha transitória na retomada, reutilização somente após `not_found`, limite compartilhado de `100` tentativas e limpeza de `dispatchGeneration` via `activeReconciliations` + `Effect.acquireUseRelease`. |
| `NB-02`, `NB-07`, `NB-08` (ressalvas `T3-1`) | `FECHADO` | Fechadas em `2a1682a0be`, confirmadas na auditoria da Rodada 1 sem regressões posteriores. |
| Fadiga de reaprovação | `FECHADO` | `fatigueGet` / `computeReapprovalFatigue` com distinção `material_edit` vs `criterion_regression` (`NB-11`) e exibição em `HermesContinuityTab.tsx`. |
| `NB-14` (cobertura de popups `BY-11`) | `FECHADO` | Cenários determinísticos `6b` (`about:blank`) e `6c` (despejo de `/hermes` com `expect.poll`) em `HermesUiBy11.integration.test.ts`; `ServerBrowser.ts` e `previewOriginGuard.ts` inalterados. |

## 4. Trilha de auditoria cross-provider (`codex` / `gpt-6.3-astra`, `reasoningEffort: "high"`)

| Rodada | Commit | Veredito | Contagem | Resultado |
| --- | --- | --- | --- | --- |
| 1 | `725232a406` | `BLOQUEADO` | `5B / 4NB` | Aprovou V4, `39` RPCs, `BY-12`, `NB-02`/`07`/`08` e UI; apontou `B-01..B-05` e `NB-09..NB-12`. |
| 2 | `de52d927e4` | `BLOQUEADO` | `2B / 2NB` | Confirmou `B-01`, `B-03`, `B-04`, `NB-09..NB-12` e ajuste `BY-07`; apontou `B-05`, `B-06`, `NB-13` e `NB-14`. |
| **3 (Final)** | **`29b1bd6f54`** | **`APTO`** | **`0B / 0NB`** | **`B-05`, `B-06`, `NB-13` e `NB-14` resolvidos e reproduzidos em Node `v26.15.1` (incluindo controle negativo contra `de52d927e4` e `51/51` casos dirigidos); `22/22` + `49/49` mutações; `0` novos achados.** |

Referências de thread sanitizadas (sem identificador real de ambiente):
- Rodada 1: `thread:<ENV_ID>:t3-wave3-astra-audit-01`
- Rodada 2: `thread:<ENV_ID>:t3-wave3-astra-reaudit-01`
- Rodada 3: `thread:<ENV_ID>:t3-wave3-astra-reaudit-02`

## 5. Histórico completo de latência de escrita sintética (`200` escritas)

| Marco / Run | Ubuntu `p50 / p95 / max / rss` | Windows 2025 `p50 / p95 / max / rss` | Alerta `p95 > 50 ms` |
| --- | --- | --- | --- |
| Baseline T2 (`51900932205`) | `9.26 / 13.98 / 17.22 ms / 362 MB` | `6.32 / 11.49 / 138.36 ms / 362 MB` | `false` / `false` |
| T3-0 final (`51924135174`, `db59e1f154`) | `7.03 / 9.69 / 21.59 ms / 362 MB` | `8.15 / 13.22 / 143.24 ms / 361 MB` | `false` / `false` |
| T3-1 final (`51941186241`, `ded171fcdb`) | `7.14 / 12.32 / 59.72 ms / 358 MB` | `7.93 / 12.82 / 123.05 ms / 365 MB` | `false` / `false` |
| T3-2 final (`51972749554`, `6927a24051`) | `9.62 / 11.96 / 12.63 ms / 373 MB` | `9.36 / 12.75 / 108.19 ms / 364 MB` | `false` / `false` |
| T3-3 (`51982710681`, `725232a406`) | `14.62 / 18.89 / 37.22 ms / 371 MB` | `7.28 / 10.82 / 93.09 ms / 366 MB` | `false` / `false` |
| T3-3 (`51989097318`, `de52d927e4`) | `7.39 / 9.86 / 51.06 ms / 370 MB` | `11.99 / 20.36 / 92.84 ms / 364 MB` | `false` / `false` |
| **T3-3 final (`51993550575`, `29b1bd6f54`)** | **`13.08 / 16.49 / 39.67 ms / 369 MB`** | **`6.87 / 8.99 / 107.12 ms / 364 MB`** | **`false` / `false`** |

## 6. Limites honestos e exclusões mantidas

- **`DA-01`:** modelo de integridade por projeto para instalação local de confiança; aviso visual permanente no painel; exposição multiusuário/rede permanece fora de escopo.
- **`DA-05`:** cifragem em repouso e de backups obrigatória antes de dados ou credenciais reais; toda a T3 usou apenas dados `100%` sintéticos.
- **Canais externos ao briefing:** colagem manual, anexos do compositor, terminal, MCP e outros canais fora do Context Builder permanecem risco residual explicitado no aviso obrigatório.
- **Escopo da barreira `BY-11`:** provada com servidor real, UI autenticada e Chromium real em Ubuntu e Windows 2025; comportamentos específicos de Electron empacotado, `keepalive` e ServiceWorker permanecem fora da prova automatizada web.
- **Escopo físico de backup:** isolamento lógico `p1` vs `p2` na restauração está verificado; o arquivo físico de backup continua sendo gerado via `VACUUM INTO` do banco inteiro (contexto `DA-01`/`DA-05`).
- **Itens de fases futuras:** `BY-01` (terminal), `BY-02` (Git nativo) e `BY-09` (vault externo) permanecem `PLANEJADO` para `T4`/`T5`.
- **Atos não executados (`T3-D3`):** `D4`, `D5`, merge, abertura de PR, tag, release, deploy, alterações no standalone Hermes e uso de dados reais permanecem expressamente não autorizados.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
