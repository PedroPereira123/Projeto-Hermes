# T2 — Modelo de Ameaças (`ADR-HC-002`, crit. 1)

- **Data:** 2026-12-26
- **Escopo:** Hermes Code T2 (`t2/hermes-core`, SHA `a53bbfca77f2790d2afc75dfaa71a4a1087cc5a9`, Run `51900932205`)
- **Base de autoridade:** `ADR-HC-002` (aceito em 2026-12-25, `DA-01` nominal), `ADR-HC-003` (Estratégia C ratificada em 2026-12-25), mapa `BY-01..BY-12`
- **Ambiente previsto:** **instalação local de confiança** (usuário único local, dados sintéticos na T2)

> **Limitação obrigatória (`DA-01`):** no Hermes Code, a confidencialidade por projeto do standalone foi substituída por **integridade por projeto**, exclusivamente para instalação local de confiança. É **proibido** expor esta mesma política em ambientes multiusuário, compartilhados, expostos publicamente ou com usuários de diferentes níveis de confiança sem nova decisão arquitetural de isolamento e confidencialidade. No standalone, a `DA-01` original permanece preservada.

## 1. Ativos e fronteiras de confiança

| Ativo | Localização / Dono | Propriedade protegida |
| --- | --- | --- |
| Estado gerencial Hermes | `<stateDir>/hermes.sqlite` | Integridade por `(project_id, id)`, trilha `hermes_events` append-only, linhagem pós-restore |
| Trava de escritor único | `<stateDir>/hermes-owner.sqlite` | Exclusividade de processo (`RB2-R01`: não libera se fechamento falhar) |
| Backups consistentes | `<stateDir>/hermes-backups/` | Integridade SHA-256, `user_version`, recusa de `-wal`/`-shm` inesperados (`NB-W3-01`) |
| Banco operacional T3 | `<stateDir>/statev2.sqlite` | Isolamento absoluto: zero escrita/FK/migração Hermes |
| Autoridade de sessão | T3 Code (`EnvironmentAuth`, `RpcAuthorization`) | Nenhuma sessão/token/credencial `hag_` própria do Hermes (`R2-A`, `R2-C`) |
| Núcleo puro | `packages/hermes-core/src/` | Sem React, Effect, `node:*`, rede, LLM ou drivers (`BY-08`) |

## 2. Superfícies de ataque e mitigações verificadas

| ID | Ameaça | Controle concreto | Evidência verificada (Run `51900932205`) |
| --- | --- | --- | --- |
| `T-01` | Acesso de sessão `mcp-client` a RPCs Hermes (mesmo portando escopos de orquestração) | Barreira dupla: `rejectMcpClientAudience` no upgrade `/ws` + recusa por `session.subject === "mcp-client"` em `authorizeHermesOperation` | `hermesRpcAuth.test.ts` (`189/189`), `permissionTable.test.ts` (`162/162`), `HermesRealServer.integration.test.ts` (token OAuth `mcp-client` real recusado no `/ws`) |
| `T-02` | Escrita sem escopo ou em coleção/campo/transição não declarada (incl. aprovação direta via `nodesUpdate`) | Default Deny em `permissionTable.ts` (18/18 coleções, 244 transições; `nodes.fields.approval` bloqueia `approved`/`rejected` e saída de `awaiting`/`rejected` para `not_required`), `onExcessProperty: "error"` nos 28 RPCs, `undeclaredPaths` estrutural, rejeição de `__proto__`/`constructor`/`prototype` | `contracts-auth` (`593/593`), `mutations` (`22/22` `killed`), `HermesService.test.ts` (`91/91`) |
| `T-03` | Contaminação cruzada ou enumeração entre projetos (`p1` ↔ `p2`) | Chaves compostas `(project_id, id)`, validação de referências no mesmo projeto, resposta externa uniforme `HermesNotFoundError` para referência ou backup de outro projeto (`NB-01`, `ADR-HC-002` item 8), restauração isolada por `projectId` | `reg-d1-d2-d3.test.ts`, `HermesService.test.ts` (`91/91`), `HermesPersistence.test.ts` (`53/53`: restauração `p1` preserva `p2` intacto) |
| `T-04` | Replay de escrita após restauração, concorrência otimista ou aprovação obsoleta (`B-01`, `B-03`, `B-05`, `B-06`, `NB-06`) | `lineageId` e `expectedRevision` obrigatórios nas 20 escritas; restauração online em **uma única transação** (substituição, rotação de linhagem, revisão, reconciliação de vínculos, eventos `INSERT OR IGNORE`, evento de restauração e idempotência com `linkReport` — `B-03`/`NB-04`); `deliveryRevision` vinculada a `ApprovalRequest`/`ApprovalHistoryEntry` (recusa `HermesConflictError` em revisão ausente/obsoleta, incl. `A → B → A`, movimentação `G → raiz → G` via `previousParent`, e solicitações abertas paralelas zeradas em `invalidateAcceptance`); `criterion.required`/`description` alinhados ao canônico (`B-06`); `updateNode` preserva grupos com filhas e no-ops (`NB-06`); limpeza de carimbos em decisão rejeitada/reaberta (`B-05`) | `HermesPersistence.test.ts` (`53/53`, rollback em falha injetada `onBeforeRestoreAudit`), `HermesService.test.ts` (`91/91`) |
| `T-05` | Restauração de backup adulterado, truncado, versão futura ou com `-wal`/`-shm` lateral/corrompido | Validação pré-troca `R2-B` + `unexpected_side_files` (`NB-W3-01`) + inspeção binária de cabeçalho 100 bytes e WAL com validação de checksum de cabeçalho e checksums encadeados por frame (`NB-02`, big/little-endian) antes de abrir SQLite | `HermesPersistence.test.ts` (`53/53`: 0 bytes alterados no vivo e parada no primeiro frame corrompido) |
| `T-06` | Ressurreição de sessão revogada via restore | Autoridade derivada exclusivamente da sessão T3; nenhuma tabela de sessão/token/grant no `hermes.sqlite` (`R2-A`, `R2-C`) | `HermesPersistence.test.ts` (`R2-A`, `R2-C`) |
| `T-07` | Dois escritores simultâneos após falha ao fechar DB | Trava exclusiva `hermes-owner.sqlite` mantida presa pelo processo quando `db.close()` falha (`RB2-R01`) | `HermesPersistence.test.ts` + segundo processo OS em `HermesRealServer` (`HERMES_WRITER_BUSY`) |
| `T-08` | Vazamento de segredos sintéticos ou divergência de hash/ID pós-redação (`B-04`) | `identifiersIn(input)` recusa identificadores sujeitos a redação (`HermesValidationError`); `redactDeep` (`BY-10`) roda **antes** de `checkState`, cálculo de `deliveryContentHash`/`deliveryRevision` e persistência; `validate` recusa `criterion.id` duplicado e `evidence.criterion` órfão | `HermesService.test.ts` (`91/91`), `HermesWave4E2E.integration.test.ts`, varredura `t2-evidence` (`0` hits) |
| `T-09` | Aceite inferido por ingestão sintética, queda ou ferramenta MCP oculta | `hermes_events` append-only por triggers, ingestão grava apenas eventos/cursor (`BY-12`), zero ferramentas MCP Hermes (`BY-05`), `SIGKILL` pós-`HERMES_INGEST_IN_TX` recuperado sem avanço | `HermesService.test.ts`, `HermesRealServer.integration.test.ts` (Ubuntu e Windows 2025) |
| `T-10` | Ativação acidental de ganchos de teste em produção | `T3CODE_HERMES_TEST_FAIL_MIGRATION` e `T3CODE_HERMES_TEST_INGEST_PAUSE_PATH` exigem `T3CODE_ISOLATED_ENVIRONMENT=1` **e** `T3CODE_HERMES_ALLOW_TEST_HOOKS=1` | `HermesPersistence.test.ts` (negativos para cada flag isolada e nenhuma) |
| `T-11` | Falsos positivos em testes de mutação (`RB2-R11`/`RB2-R12`) ou métricas inválidas na CI (`NB-03`) | `mutation-runner.mjs` exige `ASSERTION_HEADER` em cada `failureMessages`, valida `failureDetails` (incluindo anônimos, `NB-06`), isola overlay por mutante e verifica SHA-256 da árvore-fonte; job `Evidence` valida intervalos, `writes >= 200`, `0 <= p50 <= p95 <= max`, `rssMb > 0` e consistência de `p95AlertOver50ms` (`NB-03`) | `mutation-runner.test.ts` (`51/51`), `mutations` (`22/22` `killed`, `targetsUnchanged: true`), `Evidence` `PASS` |
| `T-12` | Uso de automação de browser/preview para acionar aprovação (`BY-11`) | Sem painel de Gestão na T2 (CRUD exclusivamente por RPC autenticado) | Reavaliar obrigatoriamente antes da T3 (`BY-11` permanece `ABERTO` para UI) |

## 3. Ameaças fora do escopo da T2 / riscos residuais

- **Cifragem em repouso (`DA-05`, `ADR-V05-005` item 3):** obrigatória antes de qualquer dado real; a T2 opera exclusivamente com dados sintéticos.
- **Canais diretos de provedor/LLM (`BY-08`), anexos/composer (`BY-06`), terminal (`BY-01`), Git nativo (`BY-02`), subagentes/worktrees reais (`BY-03`/`BY-04`), browser/preview (`BY-11`):** seguem para T3/T4 conforme `docs/evidence/t1-gov/by-bypass-map.md`.
- **Autoria nominal:** o servidor grava `"decidido pela sessão <subject>, método <method>"` e nunca afirma presença humana.
- **Multiusuário / exposição em rede:** fora do escopo autorizado por `DA-01`.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
