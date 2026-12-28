# T2 — Matriz de Paridade e Critérios de Aceite (`A1–A10`)

- **Data:** 2026-12-26
- **Código validado:** `t2/hermes-core` @ `a53bbfca77f2790d2afc75dfaa71a4a1087cc5a9`
- **CI final:** Run `51900932205` (`13/13` jobs ativos `success`, `"problems": []`, `Refresh lockfile` skipped)
- **Artefato verificado:** `<HERMES_T13_ROOT>/artifacts/t2-final-run-51900932205` (`16/16` `SHA256SUMS.txt` OK, SHA-256 de `SHA256SUMS.txt`: `96fa36bddf5661a15372c53b6cf0ccc8bb5e45e11fb1e2a670f2701ecc7e83f8`, `0` hits de PII/tokens/caminhos de runner)

## 1. Critérios de aceite (`A1–A10`, plano executável §7)

| # | Critério | Evidência objetiva (Run `51900932205`) | Status |
| --- | --- | --- | --- |
| `A1` | Regressões dos 64 casos preservadas | `packages/hermes-core/test/golden-parity-map.json` (`64` entradas `PRES`: `domain` `23`, `operations-v021` `12`, `sync-v021` `26`, `v03-context` `3`); `golden-parity.test.ts` confere correspondência exata; `hermes-core` `149/149` (`171/171` com `boundary-rule`) em Ubuntu e Windows 2025 | `ATENDE` |
| `A2` | Evoluções documentadas (`D1–D3`) | `REG-D1-01..05`, `REG-D2-01..05` (incl. `seed`), `REG-D3-01..03` executados **RED** (Onda 1A, `090a7d1d3f`: 11 falhas esperadas) → **GREEN** (`149/149` no Run `51900932205`) | `ATENDE` |
| `A3` | `100/25` e `100/100` + `formalState` separado | `fixtures-100-25.test.ts` (incl. `validate(s, ["x"]) === []` após aprovação formal de grupo) e `HermesWave4E2E.integration.test.ts` (Ubuntu e Windows 2025, `0` skipped) | `ATENDE` |
| `A4` | Negativos de ciclos, pesos e IDs | `REG-D2-01..04`, `reg-d1-d2-d3.test.ts` (cross-project, duplicidade/órfão de critério, `B-06`, `NB-06`), `HermesService.test.ts` (`91/91`) | `ATENDE` |
| `A5` | Negativos de concorrência | `expectedRevision` obsoleta → `HermesConflictError`; idempotência (replay igual / divergente / cross-subject / pós-`locked_by_origin`); trava exclusiva `HERMES_WRITER_BUSY` entre processos OS + `RB2-R01`; `HermesRealServer` concorrência real com stack T3 | `ATENDE` |
| `A6` | Negativos de integridade (§7.4) | `HermesService.test.ts` (`91/91`), `hermesRpcAuth.test.ts` (`189/189`), `permissionTable.test.ts` (`162/162`, 18/18 coleções, 244 transições), token OAuth `mcp-client` real recusado no `/ws` (`HermesRealServer`) | `ATENDE` |
| `A7` | Migração e restauração (`R2-A..D`) | `HermesPersistence.test.ts` (`53/53` em Ubuntu e Windows 2025): `HC3-E1/E2/E3` (incl. WAL checksums `NB-02`), `R2-A/B/C/D`, `RB2-R01`, restore atômico em transação única (`B-03`), `linkReport` (`NB-04`), restore isolado por `projectId` (`p1` vs `p2`), reconciliação de vínculos (`unavailable` preservado), recusa de `-wal`/`-shm` em backup (`NB-W3-01`) | `ATENDE` |
| `A8` | CRUD humano validado (28 RPCs) | `HermesWave4E2E.integration.test.ts` (Ubuntu e Windows 2025, servidor real `dist/bin.mjs`, `--bootstrap-fd 3` → `/oauth/token` → `/ws`, afirma que todos os `28` métodos RPC foram chamados) | `ATENDE` |
| `A9` | Primeira leitura sintética após reinício | `HermesWave4E2E.integration.test.ts` (segundo processo real `dist/bin.mjs` no mesmo `baseDir`, lê `p-e2e` com os 7 métodos de leitura, valida `hermes.sqlite` e `statev2.sqlite` `integrity_check = ok`, zero tabelas Hermes no T3, `backupRestore` via `/ws`, saída IPC `code === 0`) | `ATENDE` |
| `A10` | Sem integração de modelos / MCP Hermes | `no-hermes-core-runtime-imports` (`22/22`), `boundary.test.ts`, `BY-05` (0 ferramentas MCP Hermes), `BY-08` (sem rede/modelos/drivers em `hermes-core` e `apps/server/src/hermes`) | `ATENDE` |

## 2. Paridade dos 64 casos de referência (mapa completo em `packages/hermes-core/test/golden-parity-map.json`)

| Suíte original (standalone) | Suíte portada (`packages/hermes-core/test/`) | Casos | Categoria | Resultado CI |
| --- | --- | --- | --- | --- |
| `tests/domain.test.mjs` | `domain.test.ts` | `23` | `PRES` | `23/23 PASS` (Ubuntu e Windows 2025) |
| `tests/operations-v021.test.mjs` | `operations-v021.test.ts` | `12` | `PRES` | `12/12 PASS` (Ubuntu e Windows 2025) |
| `tests/sync-v021.test.mjs` | `sync-v021.test.ts` | `26` | `PRES` | `26/26 PASS` (Ubuntu e Windows 2025) |
| `tests/v03-context.test.mjs` | `v03-context.test.ts` | `3` | `PRES` | `3/3 PASS` (Ubuntu e Windows 2025) |
| **Total** | — | **`64`** | `PRES` | **`64/64 PASS`** |

## 3. Controles `BY` exigidos na T2 e requisitos `R2-A..D`

| ID | Exigência | Prova | Status |
| --- | --- | --- | --- |
| `BY-05` | Sem ferramenta MCP Hermes; `mcp-client` recusado | Inspeção de `McpHttpServer.ts`, `hermesRpcAuth`, upgrade `/ws` real | `ATENDE` |
| `BY-08` | Sem integração de modelos/rede/drivers | Regra oxlint `22/22`, `boundary.test.ts`, varredura em `apps/server/src/hermes` | `ATENDE` |
| `BY-10` | Segredo sintético ausente de log/evidência/export/erro | `redactDeep`, testes `HermesService`/`HermesWave4E2E`, varredura `t2-evidence` (`0` hits) | `ATENDE` |
| `BY-12` | Nenhum aceite inferido; ingestão idempotente | `ingestSyntheticEvents` só grava eventos/cursor, `hermes_events` append-only, `SIGKILL` pós-`HERMES_INGEST_IN_TX` | `ATENDE` |
| `R2-A` | Autoridade vem do T3; restore não ressuscita sessão | `HermesPersistence.test.ts` (zero tabelas de sessão/token/grant) | `ATENDE` |
| `R2-B` | Backup adulterado/truncado/futuro/com side-files recusado | `HermesPersistence.test.ts` (`53/53`, 0 bytes alterados no vivo) | `ATENDE` |
| `R2-C` | Zero `hag_` / autenticação paralela | Varredura estática em `apps/server/src/hermes` | `ATENDE` |
| `R2-D` | Replay pós-restore recusado com 0 eventos | `HermesPersistence.test.ts` + `HermesWave4E2E.integration.test.ts` | `ATENDE` |

## 4. Fechamento das ressalvas herdadas (Etapa 0, Onda 2 e Onda 3)

| Origem / ID | Descrição | Fechamento |
| --- | --- | --- |
| Etapa 0 `NB-01` | Subir servidor HTTP/WS real empacotado (`dist/bin.mjs`) | Fechado em `HermesRealServer` + `HermesWave4E2E` (Ubuntu e Win2025) |
| Etapa 0 `NB-02` | `SIGKILL` do servidor real durante ingestão | Fechado em `HermesRealServer` (`HERMES_INGEST_IN_TX`, recuperação WAL) |
| Etapa 0 `NB-03` | Concorrência real com stack T3 + 2º processo na trava | Fechado em `HermesRealServer` (200 escritas + `HERMES_WRITER_BUSY`) |
| Etapa 0 `NB-04` | Asserção Win32 estrita (rejeita exit `0` e queda precoce) | Fechado em `HermesRealServer` (exige marcador + não-zero) |
| Etapa 0 `NB-05` | Higiene de artefatos CI (caminhos/e-mails/tokens) | Fechado (`SUMMARIZE_VITEST` sanitiza + scan em `Evidence` = `0` hits) |
| Etapa 0 `NB-07` | Telemetria `p50`/`p95`/`max`/`rss` persistida | Fechado em `t2-evidence/hermes-load-metrics-{ubuntu-latest,windows-2025}.json` |
| Onda 2 `NB-04` | Upgrade `/ws` real recusando `mcp-client` | Fechado em `HermesRealServer` com token OAuth real |
| Onda 2 `NB-06` | `failureDetails` anônimo não-asserção em `mutation-runner.mjs` | Fechado em `a511dc9f3b` (`mutation-runner` `51/51`) |
| Onda 3 `NB-W3-01` | `-wal`/`-shm` ao lado de backup + check WAL em `contentProblems` | Fechado em `e3416260e8` (`HermesPersistence` `53/53`) |
| Auditoria final `B-01` | Aprovação desvinculada de `deliveryRevision` (incl. `A → B → A`, `G → raiz → G` e solicitações paralelas) | Fechado em `f995cf6049` + `a53bbfca77` (`deliveryContentHash`/`deliveryRevision`, `isSubmitted(state, node)`, `previousParent` em `touched` e `invalidateAcceptance` zerando solicitações abertas paralelas) |
| Auditoria final `B-02` | Aprovação prematura de grupo e patch direto `nodesUpdate` | Fechado em `f995cf6049` + `e09b2076f8` (`canApproveDelivery`, `validate` alinhado, `approval` restrito a criação/retorno para `awaiting`, `vp fmt` OK) |
| Auditoria final `B-03` | Restore online não atômico entre estado e evento | Fechado em `f995cf6049` (transação única `inTransaction` com rollback testado via `onBeforeRestoreAudit`) |
| Auditoria final `B-04` | Redação posterior a validação/hash e critérios duplicados/órfãos | Fechado em `f995cf6049` (`identifiersIn`, `redactDeep` antes de `checkState`/hash, `validate`) |
| Auditoria final `B-05` | Rejeição/reabertura mantinha carimbos anteriores na decisão | Fechado em `f995cf6049` (`applyDecisionApprovalStamps` / `applyVerdictToDecision` compartilhados) |
| Reauditoria `B-06` | Divergência `materialChange` vs `canonical.ts` (`criterion.required`/`description`) | Fechado em `a53bbfca77` (`old.required !== now.required` e `before.description !== after.description` em `ops.ts`) |
| Reauditoria `NB-06` | `updateNode` aplicava regra de folha a grupos e redefinia no-ops | Fechado em `a53bbfca77` (`hasChildren` + `stateChanged` em `ops.ts`) |
| Auditoria final `NB-01` | `cross_project` distinguido de inexistência (`ADR-HC-002` item 8) | Fechado em `f995cf6049` (`HermesNotFoundError` uniforme para referência/backup cruzado) |
| Auditoria final `NB-02` | Leitor WAL sem validação de checksums encadeados | Fechado em `f995cf6049` (`walChecksum` + `holdsChecksum` no cabeçalho e por frame) |
| Auditoria final `NB-03` | Validação de métricas na CI sem faixas/ordenação | Fechado em `f995cf6049` (`writes >= 200`, `0 <= p50 <= p95 <= max`, `rssMb > 0`, `p95AlertOver50ms === (p95Ms > 50)`) |
| Auditoria final `NB-04` | Relatório de restore sem contagens de órfãos/indisponíveis | Fechado em `f995cf6049` (`linkReport` em `HermesRestoreReport`; integrações indisponíveis preservam estado anterior por padrão) |
| Auditoria final `NB-05` | Inexatidões em `upstream-touchpoints`, `delivery-revision-contract` e `t2-readiness-matrix` | Fechado em `93bef35` e atualizado neste commit documental local |

## 5. Telemetria de carga (Run `51900932205`, alerta analítico `p95 > 50 ms`)

| Ambiente | Escritas | `p50` (ms) | `p95` (ms) | `max` (ms) | `rss` (MB) | `p95AlertOver50ms` |
| --- | --- | --- | --- | --- | --- | --- |
| `ubuntu-latest` | `200` | `9.26` | `13.98` | `17.22` | `362` | `false` |
| `windows-2025` | `200` | `6.32` | `11.49` | `138.36` | `362` | `false` |

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
