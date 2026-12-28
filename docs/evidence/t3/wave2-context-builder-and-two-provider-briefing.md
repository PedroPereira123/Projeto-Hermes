# Onda T3-2 — Context Builder governado e briefing real em dois provedores

- **Data de fechamento:** `2026-12-26`
- **Branch de código:** `t3/hermes-ui-context` (push exclusivo para `github`: `PedroPereira123/hermes-code`)
- **Faixa de commits:** `ded171fcdb8ac3a06986dfcd722dca4e04520465..6927a24051f6d0e8ee73d08c30325a31c689bae7` (`8` commits)
- **HEAD final da Onda T3-2:** `6927a24051f6d0e8ee73d08c30325a31c689bae7`
- **CI remoto final:** Run [`51972749554`](https://github.com/PedroPereira123/hermes-code/actions/runs/51972749554) (`14/14` jobs ativos `success`, `Refresh lockfile` `skipped`, `"status": "PASS"`, `"problems": []`)
- **Auditoria independente cross-provider final:** `codex` / `gpt-6.3-astra` (`reasoningEffort: "high"`, somente leitura) — **`APTO COM RESSALVAS`** (`0` bloqueantes, `1` não bloqueante controlado para `T3-3`/`T4`: `R-01`)

## 1. Escopo e integridade do diff

- **Arquivos alterados na onda:** `49` arquivos (`+5890/-144`). Detalhes dos arquivos upstream em [upstream-touchpoints-t3.md](upstream-touchpoints-t3.md).
- **Caminhos proibidos tocados (`a53bbfca77..6927a24051`):** `0` de `66` arquivos totais desde a base homologada T2 (`auth/**`, `mcp/**`, `orchestration-v2/**`, `Migrations.ts`, `apps/mobile/**`, `apps/desktop/**`, `t1-validation.yml`, `t2-validation.yml`, `t2-mutations.json`, standalone `dist/`/`server/`, dossiês T1/T2 congelados).
- **Suítes golden tocadas:** `0` (`domain.test.ts`, `operations-v021.test.ts`, `sync-v021.test.ts`, `v03-context.test.ts`).
- **`pnpm-lock.yaml` (`NB-04`):** intocado.
- **Migrações publicadas preservadas (checksums fixados em teste):**
  - V1 (`initial`): `0e92adde1a159187c65f866fd20923ce2e69ff21ab026ab9b37beeb736d9e9d6`
  - V2 (`briefing_manifests`): `da41dcb652f4c1a20f3e53d4bfbd5147cabe564ced150c9f33f422f571030dfe`
  - V3 (`briefing_dispatches`): `d2701ca0359a372fb692949870435a53b3fa91530f0405bf1e944d31f5994321`
- **Superfície RPC:** `31` RPCs (`9` leitura `orchestration:read`, `22` escrita `orchestration:operate`; adicionados `hermes.context.preview`, `hermes.context.manifests` e `hermes.context.send`).
- **Trilha de commits em `t3/hermes-ui-context`:**
  1. `92caffbb0c` — Context Builder governado (`packages/hermes-core/src/briefing.ts`), Migração V2 (`hermes_briefing_manifests`), `31` RPCs (`contextPreview`, `contextManifests`, `contextSend`), `HermesContextTab.tsx`, `hermesThreadDispatch.ts` e `t3-mutations.json` (`18 -> 24`).
  2. `e82ee59420` — formatação dos `11` catálogos i18n (`printWidth: 320, objectWrap: "collapse"`) e cobertura dos `31` RPCs em `HermesWave4E2E.integration.test.ts`.
  3. `5b4e9d24b3` — tipagem de `HermesThreadDispatchError`, conformidade `effect-tsgo` e perfil `full` no E2E.
  4. `7a2573c7f8` — `Schema.TaggedError` + `Schema.is` em `HermesThreadDispatchError` (Run `51954507850`, `14/14` verde).
  5. `a0e059536e` — remediação da Rodada 1 (`B-01..B-06`, `NB-01..NB-05`): Migração V3 (`hermes_briefing_dispatches` sem `ON DELETE CASCADE`), redação linear `O(n)`, `4` formatos de cookie `t3_session`, `\p{Cf}` e checagem profunda em identificadores, `governed_export` em transação única, reserva pendente durável, recusa de `projectsDelete`/`backupRestore` durante despacho, cabeçalho neutro, alerta read-only na UI, correção gramatical em `DATA_NOTICE` e `t3-mutations.json` (`24 -> 29`) (Run `51964247552`, `14/14` verde).
  6. `93ab808863` — fechamento de isolamento de categorias `B-03` (aprovações vinculadas a decisão e histórico pós-restore fail-closed) e `B-07` (`neutralNodeTitles` em `overview` e `references`), matriz `1.536` combinações e `t3-mutations.json` (`29 -> 31`).
  7. `198c37d0c0` — correções de tipos estritos, `kind: "Decisão arquitetural"` e expectativa da matriz `B-03`/`B-07` (Run `51968884542`, `14/14` verde).
  8. `6927a24051` — fechamento do residual de `B-07` (`issueTitle(node)` em `issueBlock`, `addItem`/`## Conteúdo omitido`/`omittedItems` e `json.issues`), matriz ampliada `4 × 4 × 128 = 2.048` combinações (incluindo issue importada e `5` superfícies), teste de orçamento apertado (`1.800` chars) e `t3-mutations.json` (`31 -> 33`) (Run `51972749554`, `14/14` verde).

## 2. Evidência de CI remoto (Run `51972749554`)

- **Artifact local verificado:** `t3-wave2-run-51972749554`
- **`SHA256SUMS.txt`:** `22/22` entradas íntegras, SHA-256 = `fa5939d38320ff832392da15fd0e85f4719f65f6f63f66ce52c9f39c6a9154f2`
- **Varredura de integridade e privacidade:** `19` arquivos de texto varridos (`0` ocorrências de PII, tokens ou caminhos locais) e `4/4` PNGs com magic header válido (`89 50 4e 47 0d 0a 1a 0a`).

| Suíte / Job | Sistema | Estado | Resultado |
| --- | --- | --- | --- |
| `checks` | Ubuntu | `PASS` | `knip:check: PASS`, `i18n:check: PASS`, `vpr check: PASS` |
| `hermes-core` | Ubuntu | `PASS` | `371/371` (`11` arquivos, `0` falhas, `0` skipped) |
| `hermes-core` | Windows 2025 | `PASS` | `371/371` (`11` arquivos, `0` falhas, `0` skipped) |
| `contracts-auth` | Ubuntu | `PASS` | `666/666` (`32` arquivos, `0` falhas, `0` skipped) |
| `t2-mutations` | Ubuntu | `PASS` | `22/22` `killed`, `survived: 0`, `targetsUnchanged: true` |
| `t3-mutations` | Ubuntu | `PASS` | `33/33` `killed`, `survived: 0`, `targetsUnchanged: true` (inclui `t3-b03-decision-approval-unmasked`, `t3-b07-leak-node-title-in-overview`, `t3-b07-leak-issue-heading-title` e `t3-b07-leak-omitted-issue-title`) |
| `hermes-web` | Ubuntu | `PASS` | `84/84` (`3` arquivos, `0` falhas, `0` skipped) |
| `hermes-server` | Ubuntu | `PASS` | `213/213` (`7` arquivos, `0` falhas, `0` skipped) |
| `hermes-server` | Windows 2025 | `PASS` | `213/213` (`7` arquivos, `0` falhas, `0` skipped) |
| `t1-ubuntu-regression` (`4/4` shards) | Ubuntu | `PASS` | `7.957` aprovados, `0` falhas, `72` skipped (`8.029` total) |
| `t1-windows-regression` | Windows 2025 | `PASS` | `500` aprovados, `0` falhas, `312` skipped (`812` total) |

## 3. Demonstração real do briefing em dois provedores (`T3-D2`, `ADR-HC-004` crit. 6)

- **Escopo sintético:** `100%` dados fictícios (`Projeto Sintético Demo T3-2`), segredo sintético redigido (`[segredo removido]`, `redactionCount: 1`), `OMITTED_HISTORY_MARKER_999` e seção `## Histórico` omitidos, aviso obrigatório de risco residual dos canais externos presente, `19/19` verificações aprovadas e `BY-12` preservado (nenhuma mutação em nós ou aceites).
- **Rodada 1 (`7a2573c7f8`, pré-ajuste de `DATA_NOTICE`):**
  - `manifestId`: `brf-18d139419888cb7d68b19e3b` (`1.958` chars)
  - `presentedSha256 = authorizedSha256 = sentSha256`: `5687af5c2f0fb623d53861885b4d6c8034d342a577365dd043d8185f93878dfb`
  - Codex: `thread local` (confirmado)
  - Claude Code: `thread local` (confirmado; apontou ajuste gramatical em `DATA_NOTICE`, corrigido em `a0e059536e`)
- **Rodada 2 (`a0e059536e`, invariância byte a byte confirmada em `6927a24051`):**
  - `manifestId`: `brf-901d4c18f45f0f2ce7ff060b` (`1.984` chars / `2.058` bytes UTF-8; `constructedChars: 2.006`)
  - `constructedSha256`: `06eeb2881e6d0c37afeca29adce4fe75a5c8f61ae8ba6c256b45c63029b8a85f`
  - `presentedSha256 = authorizedSha256 = sentSha256`: `ccc6bf2d9b2d8b0e9cd394db7cdaa72329b7e6313c753a461b9fe9b343c18410`
  - `receivedStatus`: `unverified`
  - Codex (`gpt-6.3-astra`, `low`): `thread local`
  - Claude Code (`claude-sonnet-5-6`, `low`): `thread local`
  - Revalidação pós-`6927a24051`: execução regenerada (`manifestId: brf-5ac44871c74cee8354e9d97f`, `1.984` chars, `439ab516d30cd2ec4522096a7f2aaec72719da378656a2c0b3fbbd999eccdf27`) coincide byte a byte com `ccc6bf2d9b2d8b0e9cd394db7cdaa72329b7e6313c753a461b9fe9b343c18410` ao substituir apenas os dois IDs aleatórios de nó/decisão — confirmado independentemente pelo auditor.
- **Escopo honesto declarado:** compilação e emissão ocorreram via `HermesService` real (`governed_export`) com envio byte a byte explícito aos dois provedores reais; o despacho `t3_thread` foi exercitado em integração com `makeThreadDispatch` + `ws.ts` reais (não contra turno LLM vivo); `receivedStatus: "unverified"` permanece até existir recibo verificável; colagem manual, anexos do compositor, terminal, MCP e outros canais fora do briefing permanecem risco residual explicitado no aviso obrigatório.

## 4. Trilha de auditoria cross-provider (`codex` / `gpt-6.3-astra`, `reasoningEffort: "high"`)

| Rodada | Commit | Veredito | Contagem | Resultado |
| --- | --- | --- | --- | --- |
| 1 | `7a2573c7f8` | `BLOQUEADO` | `6B / 5NB` | `B-01..B-06` e `NB-01..NB-05` (`requestHash` no `dispatchKey`, recusa de delete/restore durante despacho, isolamento de categorias, 4 formatos de cookie, `\p{Cf}` em identificadores, ReDoS, transação única de exportação, `DATA_NOTICE`). |
| 2 | `a0e059536e` | `BLOQUEADO` | `2B / 1NB` | `10/11` achados anteriores resolvidos; remanescentes `B-03` residual (aprovações vinculadas a decisão e histórico pós-restore), `B-07` (título de nó em `overview` sem `progress`) e `R-01`. |
| 3 | `198c37d0c0` | `BLOQUEADO` | `1B / 1NB` | `B-03` resolvido e `10/11` preservados; `B-07` residual em `issueBlock` / `addItem` / `## Conteúdo omitido` para nós importados; `R-01` mantido. |
| **4 (Final)** | **`6927a24051`** | **`APTO COM RESSALVAS`** | **`0B / 1NB`** | **`B-07` resolvido** (`0` vazamentos em `1.024` combinações independentes e `2.048` na matriz publicada; `174/174` sondagens locais + `33/33` mutações T3). **`R-01` mantido para `T3-3`/`T4`.** |

Referências de thread sanitizadas (sem identificador real de ambiente):

- Rodada 1: `thread local`
- Rodada 2: `thread local`
- Rodada 3: `thread:<ENV_ID>:t3-wave2-astra-reaudit-02`
- Rodada 4: `thread:<ENV_ID>:t3-wave2-astra-reaudit-03`

### Ressalva e limites controlados

- **`R-01` (não bloqueante, `T3-3`/`T4`):** uma linha pendente em `hermes_briefing_dispatches` após queda seguida de perda de `idempotencyKey` mantém exclusão e restauração do projeto bloqueadas fail-closed até existir reconciliação auditável com o recibo do orquestrador (planejada na Onda `T3-3`).
- **Limite heurístico controlado (`NB-04`):** atribuições com espaço do tipo `PASSWORD = config.password` são preservadas como acesso comum de propriedade; `PASSWORD=config.password` e `PASSWORD = "config.password"` são redigidas.
- **Escopo físico de backup:** o isolamento lógico `p1` vs `p2` na restauração está verificado; o arquivo físico de backup continua sendo gerado via `VACUUM INTO` do banco inteiro (contexto `DA-01`/`DA-05`).

## 5. Histórico de latência de escrita sintética (`200` escritas)

| Marco / Run | Ubuntu `p50 / p95 / max / rss` | Windows 2025 `p50 / p95 / max / rss` | Alerta `p95 > 50 ms` |
| --- | --- | --- | --- |
| Baseline T2 (`51900932205`) | `9.26 / 13.98 / 17.22 ms / 362 MB` | `6.32 / 11.49 / 138.36 ms / 362 MB` | `false` / `false` |
| T3-0 final (`51924135174`, `db59e1f154`) | `7.03 / 9.69 / 21.59 ms / 362 MB` | `8.15 / 13.22 / 143.24 ms / 361 MB` | `false` / `false` |
| T3-1 final (`51941186241`, `ded171fcdb`) | `7.14 / 12.32 / 59.72 ms / 358 MB` | `7.93 / 12.82 / 123.05 ms / 365 MB` | `false` / `false` |
| T3-2 (`51954507850`, `7a2573c7f8`) | `5.88 / 9.03 / 14.58 ms / 372 MB` | `8.45 / 14.20 / 90.40 ms / 345 MB` | `false` / `false` |
| T3-2 (`51964247552`, `a0e059536e`) | `10.63 / 14.02 / 25.35 ms / 358 MB` | `11.03 / 18.20 / 67.94 ms / 362 MB` | `false` / `false` |
| T3-2 (`51968884542`, `198c37d0c0`) | `12.77 / 16.90 / 17.96 ms / 371 MB` | `13.63 / 20.97 / 226.67 ms / 362 MB` | `false` / `false` |
| **T3-2 final (`51972749554`, `6927a24051`)** | **`9.62 / 11.96 / 12.63 ms / 373 MB`** | **`9.36 / 12.75 / 108.19 ms / 364 MB`** | **`false` / `false`** |

---

> **Cópia publicada e sanitizada.** 6 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
