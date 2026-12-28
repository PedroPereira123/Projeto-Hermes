---
id: DOSSIE-HOMOLOGACAO-T3
title: "Dossiê Terminal de Homologação T3 — Hermes Code"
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
t3_candidate_sha: 29b1bd6f544958485f1417a8aad0f1638c9c7054
ci_run_id: "51993550575"
audit_verdict: APTO_0_BLOCKERS_0_NON_BLOCKERS
related_documents: [DOSSIE-HOMOLOGACAO-T1, DOSSIE-HOMOLOGACAO-T2, DOSSIE-TRANSICAO-T3, DOSSIE-TRANSICAO-T4, ADRS-HC, AUDIT-ARCH-HERMES-T3]
authors: [antigravity-orchestrator-neon, claude-opus-5-6, gpt-6.3-astra]
---

# Dossiê Terminal de Homologação T3 — Hermes Code

26/12/2026 · **`T3 = HOMOLOGADA`** (decisão formal de Pedro em `2026-12-26` sobre o candidato `29b1bd6f544958485f1417a8aad0f1638c9c7054`, CI Run [`51993550575`](https://github.com/PedroPereira123/hermes-code/actions/runs/51993550575), auditoria independente `codex` / `gpt-6.3-astra` **`APTO`** com `0` bloqueantes e `0` não bloqueantes). **`T4 = PREPARADA — BLOQUEADA ATÉ AUTORIZAÇÃO DE INÍCIO`** ([[DOSSIE-TRANSICAO-T4]]).

## 1. Decisão formal de homologação humana (2026-12-26) e mandato ratificado (`T3-D1..T3-D3`)

| Campo | Valor |
| --- | --- |
| Estado atual | **`T3 = HOMOLOGADA` · `T4 = PREPARADA — BLOQUEADA ATÉ AUTORIZAÇÃO DE INÍCIO`** |
| Homologação humana | **Formalizada em `2026-12-26`** por Pedro ([t3-homologation-decision-2026-12-26.md](../../docs/evidence/t3/t3-homologation-decision-2026-12-26.md)) |
| Autorização executiva | `T3-D1`, `T3-D2`, `T3-D3` ratificadas em `2026-12-26` ([[DOSSIE-TRANSICAO-T3]], commit local `d5c7117d67cea694b57c92c19421c3549c763164`) |
| SHA candidato (`github/t3/hermes-ui-context`) | `29b1bd6f544958485f1417a8aad0f1638c9c7054` |
| CI Run vinculante | [`51993550575`](https://github.com/PedroPereira123/hermes-code/actions/runs/51993550575) (attempt `1`, `14/14` jobs ativos `success`, `Refresh lockfile` `skipped`, `"status": "PASS"`, `"problems": []`) |
| Parecer independente final | `codex` / `gpt-6.3-astra` (`reasoningEffort: "high"`) — **`APTO` (`0` bloqueantes, `0` não bloqueantes)** |
| Disposição de limites residuais | **Reconhecidos sem dispensa** para resolução nas etapas correspondentes (`DA-01`, `DA-05`, canais fora do briefing, `BY-11` Electron/`keepalive`/`sendBeacon`/ServiceWorker, `VACUUM INTO` físico, `NB-04` da T3-2, `BY-01`/`BY-02`/`BY-09` em `T4`/`T5`) |
| Regime de execução | `REMOTE-FIRST / HUMAN-ON-EXCEPTION / US$ 0 INCREMENTAL` |
| Transição autorizada | Consolidação documental da T3 e preparação de [[DOSSIE-TRANSICAO-T4]], **sem iniciar código da T4** |
| Atos expressamente não autorizados | Início de implementação da T4, `D4`, `D5`, merge, abertura de PR, tag, release, deploy, alterações no standalone Hermes (`dist/`, `server/`), push de `t1-gov/transition-readiness` e uso de dados ou credenciais reais (`DA-05`) |

## 2. Linhagem de SHAs, escopo e integridade do artefato

| Marco | Branch / Local | SHA | Estado |
| --- | --- | --- | --- |
| Baseline original T1 | `hermes/t1-baseline` (`origin` local proibido) | `40c2f88e9d3b7fdb0d60d64d1825a09b99f99009` | preservada |
| Candidato T1 homologado | `t1/remediation/t1-candidate` | `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2` | preservado ([[DOSSIE-HOMOLOGACAO-T1]]) |
| Candidato T2 homologado | `github/t2/hermes-core` | `a53bbfca77f2790d2afc75dfaa71a4a1087cc5a9` | `HOMOLOGADA` ([[DOSSIE-HOMOLOGACAO-T2]], Run `51900932205`) |
| Governança de transição T3 | `t1-gov/transition-readiness` (local-only) | `d5c7117d67cea694b57c92c19421c3549c763164` | local-only, sem push |
| Onda `T3-0` fechada | `github/t3/hermes-ui-context` | `db59e1f154` | Run `51924135174` (`13/13` `success`) |
| Onda `T3-1` fechada | `github/t3/hermes-ui-context` | `ded171fcdb` | Run `51941186241` (`14/14` `success`) |
| Onda `T3-2` fechada | `github/t3/hermes-ui-context` | `6927a24051f6d0e8ee73d08c30325a31c689bae7` | Run `51972749554` (`14/14` `success`) |
| **Candidato T3 (`T3-3` fechada)** | **`github/t3/hermes-ui-context`** | **`29b1bd6f544958485f1417a8aad0f1638c9c7054`** | **`HOMOLOGADA` (2026-12-26, Run `51993550575`, `14/14` `success`)** |
| Governança final T3 | `t1-gov/transition-readiness` (local-only, **sem push**) | `c277a69323624677a2124214e220f95a4647c7fb` (dossiê pré-homologação) + commit de consolidação T3/transição T4 | estritamente local, sem upstream |

- **Escopo global desde `a53bbfca77`:** `25` commits, `71` arquivos (`30` adicionados, `41` modificados, `+25.051/-201`).
- **Integridade de fronteiras:** **`0` caminhos proibidos tocados** (`auth/**`, `mcp/**`, `orchestration-v2/**`, `Migrations.ts`, `apps/mobile/**`, `apps/desktop/**`, `t1-validation.yml`, `t2-validation.yml`, `t2-mutations.json`, `pnpm-lock.yaml`, `4` suítes golden, standalone `dist/`/`server/` e dossiês T1/T2/transição congelados).
- **Superfície técnica final:** `39` RPCs (`12` leitura `orchestration:read`, `27` escrita `orchestration:operate`), `21` coleções / `274` transições classificadas em `permissionTable.ts` (Default Deny), Migrações V1–V4 (V1–V3 com checksums inalterados e fixados em teste; V4 `t3_links_and_handoffs` com upgrades `1->4`, `2->4`, `3->4` e isolamento lógico `p1`/`p2`).
- **Artefato local verificado:** `<HERMES_T13_ROOT>/artifacts/t3-wave3-run-51993550575`.
- **SHA-256 `SHA256SUMS.txt`:** `5b3e71493d6d71a1af13d68842a1136133f86a1babd09e4881c44aa8ac03daa7` (**`22/22` OK**, `4/4` PNGs válidos, `0` hits de PII/segredo em `19` arquivos de texto com boundary de palavra).

## 3. Resultados consolidados do CI final (Run `51993550575`)

| Suíte / Job | Status | Ubuntu | Windows 2025 |
| --- | --- | --- | --- |
| `checks` (`knip:check`, `i18n:check`, `vpr check`) | `PASS` | `PASS` | — |
| `hermes-core` + `boundary-rule` (`12` arquivos) | `PASS` | `400/400` (`0` falhas, `0` skipped) | `400/400` (`0` falhas, `0` skipped) |
| `contracts-auth` (`32` arquivos) | `PASS` | `747/747` (`0` falhas, `0` skipped) | — |
| `t2-mutations` (`targetsUnchanged: true`) | `PASS` | `22/22` `killed` (`0` erros/sobreviventes) | — |
| `t3-mutations` (`targetsUnchanged: true`) | `PASS` | `49/49` `killed` (`0` erros/sobreviventes) | — |
| `hermes-web` (`3` arquivos) | `PASS` | `103/103` (`0` falhas, `0` skipped) | — |
| `hermes-server` (`8` arquivos, servidor real + Chromium real) | `PASS` | `289/289` (`0` falhas, `0` skipped) | `289/289` (`0` falhas, `0` skipped) |
| Regressão T1 (`4` shards Ubuntu / `42` arquivos Win2025) | `PASS` | `8.114` aprovados / `0` falhas / `72` skipped (`8.186` total) | `500` aprovados / `0` falhas / `312` skipped (`812` total) |
| `evidence` | `PASS` | `"problems": []`, `22/22` SHA-256 OK | — |

### Telemetria de carga (200 escritas sintéticas, alerta analítico `p95 > 50 ms`)

| Ambiente | `p50` (ms) | `p95` (ms) | `max` (ms) | `rss` (MB) | `p95AlertOver50ms` |
| --- | --- | --- | --- | --- | --- |
| `ubuntu-latest` | `13,08` | `16,49` | `39,67` | `369` | `false` |
| `windows-2025` | `6,87` | `8,99` | `107,12` | `364` | `false` |

## 4. Matriz das Ondas `T3-0..T3-3` e trilha de auditorias independentes

| Onda | Entregáveis principais | SHA final | CI Run | Auditoria `gpt-6.3-astra` (final) |
| --- | --- | --- | --- | --- |
| **`T3-0`** | Fechamento de `NB-07..NB-10` + barreira técnica `BY-11` (`previewOriginGuard.ts` + `ServerBrowser.ts`) | `db59e1f154` | `51924135174` (`13/13`) | `APTO COM RESSALVAS` (`0B / 1NB`: `NB-A03` -> `T3-1`) |
| **`T3-1`** | Painel de Gestão Web/Desktop (`/hermes`, `100/25` vs `100/100`, banner `DA-01`, `i18n`, prova empírica `NB-A03`) | `ded171fcdb` | `51941186241` (`14/14`) | `APTO COM RESSALVAS` (`0B / 3NB`: `NB-02`, `NB-07`, `NB-08` -> `T3-3`) |
| **`T3-2`** | Context Builder governado, Migrações V2/V3, `31` RPCs, `BY-06`/`BY-08`/`BY-10`, demo real Codex + Claude Code | `6927a24051` | `51972749554` (`14/14`) | `APTO COM RESSALVAS` (`0B / 1NB`: `R-01` -> `T3-3`/`T4`) |
| **`T3-3`** | Vínculos `BY-03`/`BY-04`, handoffs `BY-07`, reconciliação `BY-12`, fadiga, `R-01`, `NB-02`/`07`/`08`, Migração V4, `39` RPCs, E2E | **`29b1bd6f54`** | **`51993550575` (`14/14`)** | **`APTO` (`0B / 0NB`)** |

Referências sanitizadas da auditoria final da Onda T3-3 (`codex` / `gpt-6.3-astra`, `reasoningEffort: "high"`):
- Rodada 1 (`725232a406`, `BLOQUEADO`, `5B/4NB`): `thread:<ENV_ID>:t3-wave3-astra-audit-01`
- Rodada 2 (`de52d927e4`, `BLOQUEADO`, `2B/2NB`): `thread:<ENV_ID>:t3-wave3-astra-reaudit-01`
- Rodada 3 (`29b1bd6f54`, **`APTO`**, **`0B/0NB`**): `thread:<ENV_ID>:t3-wave3-astra-reaudit-02`

## 5. Demonstração real do briefing em dois provedores (`T3-D2`, `ADR-HC-004` crit. 6)

- **Escopo sintético:** `100%` fictício (`Projeto Sintético Demo T3-2`), segredo sintético redigido (`[segredo removido]`, `redactionCount: 1`), `OMITTED_HISTORY_MARKER_999` e seção `## Histórico` omitidos, aviso obrigatório de risco residual dos outros canais presente e `BY-12` preservado.
- **Manifesto de referência (Rodada 2, invariância byte a byte confirmada em `6927a24051`):**
  - `manifestId`: `brf-901d4c18f45f0f2ce7ff060b` (`1.984` chars / `2.058` bytes UTF-8)
  - `presentedSha256 = authorizedSha256 = sentSha256`: `ccc6bf2d9b2d8b0e9cd394db7cdaa72329b7e6313c753a461b9fe9b343c18410`
  - `receivedStatus`: `unverified`
  - **Codex (`gpt-6.3-astra`, `low`):** `thread local`
  - **Claude Code (`claude-sonnet-5-6`, `low`):** `thread local`
- **Escopo honesto declarado:** compilação e emissão ocorreram via `HermesService` real (`governed_export`) com envio byte a byte explícito aos dois provedores reais; o despacho `t3_thread` foi exercitado em integração com `makeThreadDispatch` + `ws.ts` reais (não contra turno LLM vivo).

## 6. Fechamento de dívidas herdadas, ressalvas e mapa `BY-03..BY-12`

- **Dívidas herdadas da T2 (`NB-07..NB-10`):** todas **`FECHADAS`** na `T3-0` (`db59e1f154`, Run `51924135174`), sem dispensa e preservadas nas ondas seguintes.
- **Ressalva empírica `NB-A03` (`BY-11`):** **`FECHADA`** na `T3-1` (`ded171fcdb`) e reforçada na `T3-3` (`NB-14`, cenários determinísticos `6b`/`6c` em `29b1bd6f54`).
- **Ressalvas internas `T3-1` (`NB-02`, `NB-07`, `NB-08`):** **`FECHADAS`** na `T3-3` (`2a1682a0be`).
- **Ressalva operacional `T3-2` (`R-01`):** **`FECHADA`** na `T3-3` (`B-02`, `B-03`, `B-06`, `NB-12`, `NB-13`).
- **Achados das auditorias da `T3-3` (`B-01..B-06`, `NB-09..NB-14`):** `12/12` **`FECHADOS`** e verificados em `29b1bd6f54`.
- **Mapa de contornos verificado na T3:** `BY-03` (`VERIFICADO_T3_3`), `BY-04` (`VERIFICADO_T3_3`), `BY-05` (`VERIFICADO_T2`), `BY-06` (`VERIFICADO_T3_2`), `BY-07` (`VERIFICADO_T3_3`), `BY-08` (`VERIFICADO_T3_2`), `BY-10` sintético (`VERIFICADO_T3_2`), `BY-11` (`VERIFICADO_T3_3`) e `BY-12` (`VERIFICADO_T3_3`).

## 7. Limites residuais honestos, exclusões e proibições mantidas

- **`DA-01`:** modelo local de confiança por projeto; aviso visual ativo na UI; uso multiusuário ou exposto em rede exige nova decisão arquitetural.
- **`DA-05`:** cifragem em repouso e de backups obrigatória antes de qualquer dado ou credencial real; a T3 utilizou apenas dados sintéticos.
- **Canais fora do Context Builder:** colagem manual, anexos do compositor, terminal, MCP e outros canais permanecem risco residual explicitado no aviso obrigatório.
- **Limites da barreira `BY-11`:** provada com servidor real, UI autenticada e Chromium real em Ubuntu e Windows 2025; especificidades de Electron empacotado, `keepalive` e ServiceWorker não foram exercitadas na automação web.
- **Backup físico:** isolamento lógico `p1` vs `p2` na restauração está provado; o arquivo físico continua gerado via `VACUUM INTO` do banco inteiro (`DA-01`/`DA-05`).
- **Heurística de redação (`NB-04` da T3-2):** atribuições com espaço como `PASSWORD = config.password` são preservadas como acesso comum de propriedade; `PASSWORD=config.password` e `PASSWORD = "config.password"` são redigidas.
- **Controles de fases futuras:** `BY-01` (terminal), `BY-02` (Git nativo) e `BY-09` (vault externo) permanecem `PLANEJADO` para `T4`/`T5`.
- **Atos expressamente NÃO executados (`T3-D3`):** `D4`, `D5`, merge, abertura de PR, tag, release, deploy, alterações no standalone Hermes (`dist/`, `server/`), push em `t1-gov/transition-readiness`, `origin`, `upstream`, `main`, `t1/*` ou `t2/*`, e uso de dados reais.

## 8. Pacote de evidências da T3

- [Decisão formal de homologação T3 (2026-12-26)](../../docs/evidence/t3/t3-homologation-decision-2026-12-26.md)
- [Matriz de prontidão e aceite T4](../../docs/evidence/t4/t4-readiness-and-acceptance-matrix.md)
- [Manifesto de continuidade T3](../../docs/evidence/t3/t3-continuity-manifest.md)
- [Autorização executiva T3](../../docs/evidence/t3/t3-executive-authorization-2026-12-26.md)
- [Onda T3-0 — `BY-11` e fechamento de `NB-07..NB-10`](../../docs/evidence/t3/wave0-by11-and-debt-closure.md)
- [Onda T3-1 — Painel de Gestão e fechamento de `NB-A03`](../../docs/evidence/t3/wave1-management-ui-and-nba03.md)
- [Onda T3-2 — Context Builder e briefing em dois provedores](../../docs/evidence/t3/wave2-context-builder-and-two-provider-briefing.md)
- [Onda T3-3 — Vínculos, handoffs, fadiga e E2E](../../docs/evidence/t3/wave3-continuity-handoff-fatigue-and-e2e.md)
- [Pontos de contato upstream T3](../../docs/evidence/t3/upstream-touchpoints-t3.md)
- [Mapa `BY-01..BY-12`](../../docs/evidence/t1-gov/by-bypass-map.md)
- Documentos relacionados: [[DOSSIE-TRANSICAO-T4]] · [[DOSSIE-TRANSICAO-T3]] · [[DOSSIE-HOMOLOGACAO-T2]] · [[DOSSIE-HOMOLOGACAO-T1]] · [[ADRS-HC]] · [[AUDIT-ARCH-HERMES-T3]]

## 9. Registro da homologação humana concluída (2026-12-26)

- [x] Candidato `29b1bd6f544958485f1417a8aad0f1638c9c7054` em `github/t3/hermes-ui-context` e CI Run [`51993550575`](https://github.com/PedroPereira123/hermes-code/actions/runs/51993550575) (`14/14` jobs ativos `success`, `22/22` + `49/49` mutações `killed`, `22/22` SHA-256 OK) vinculados formalmente.
- [x] Parecer independente final `APTO` (`0` bloqueantes, `0` não bloqueantes) e demonstração do briefing em Codex e Claude Code vinculados formalmente.
- [x] Limites residuais declarados (`DA-01`, `DA-05`, canais externos ao briefing, limites `BY-11` Electron/`keepalive`/`sendBeacon`/ServiceWorker, `VACUUM INTO` físico, `NB-04` da T3-2 e `BY-01`/`BY-02`/`BY-09` para `T4`/`T5`) reconhecidos **sem dispensa** de resolução nas fases correspondentes.
- [x] Decisão formal registrada por Pedro em `2026-12-26`: **`T3 = HOMOLOGADA`** ([t3-homologation-decision-2026-12-26.md](../../docs/evidence/t3/t3-homologation-decision-2026-12-26.md)).
- [x] Transição documental e técnica para `T4` autorizada ([[DOSSIE-TRANSICAO-T4]]), mantendo **início da implementação da T4**, `D4`, `D5`, merge, PR, tag, release, deploy, standalone Hermes e dados/credenciais reais bloqueados até autorização própria.

---

> **Cópia publicada e sanitizada.** 2 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
