# Onda T3-0 — Fechamento de dívida T2 (`NB-07..NB-10`) e barreira `BY-11`

- **Data de fechamento:** `2026-12-26`
- **Branch de código:** `t3/hermes-ui-context` (push exclusivo para `github`: `PedroPereira123/hermes-code`)
- **Faixa de commits:** `a53bbfca77f2790d2afc75dfaa71a4a1087cc5a9..db59e1f154389ce99a510181e6d55dec7ed359ad` (`7` commits)
- **HEAD final da Onda T3-0:** `db59e1f154389ce99a510181e6d55dec7ed359ad`
- **CI remoto final:** Run [`51924135174`](https://github.com/PedroPereira123/hermes-code/actions/runs/51924135174) (`13/13` jobs ativos `success`, `Refresh lockfile` `skipped`, `"problems": []`)
- **Auditoria independente cross-provider final:** `codex` / `gpt-6.3-astra` (`reasoningEffort: "high"`, somente leitura) — **`APTO COM RESSALVAS`** (`0` bloqueantes, `1` não bloqueante controlado: `NB-A03`, destinado à Onda `T3-1`)

## 1. Escopo e integridade do diff

- **Arquivos tocados:** `15` arquivos (`+3462/-55`), sendo apenas `1` arquivo upstream existente: `apps/server/src/preview/ServerBrowser.ts` (`+33/-5`). Detalhes em [upstream-touchpoints-t3.md](upstream-touchpoints-t3.md).
- **Caminhos proibidos tocados:** `0` (`auth/**`, `mcp/**`, `orchestration-v2/**`, `Migrations.ts`, `t1-validation.yml`, `t2-validation.yml`, standalone `dist/`/`server/`, dossiês T1/T2 congelados).
- **Suítes golden tocadas:** `0` (`domain.test.ts`, `operations-v021.test.ts`, `sync-v021.test.ts`, `v03-context.test.ts`).
- **`pnpm-lock.yaml` (`NB-04`):** intocado.
- **Trilha de commits em `t3/hermes-ui-context`:**
  1. `cf2759d78d` — implementação inicial Onda T3-0 (`NB-07..NB-10`, `BY-11`, `t3-mutations.json` 5, `t3-validation.yml`).
  2. `d0321e8616` — diretiva `effecttsgo/global-fetch` e ajuste inicial do tipo `wording`.
  3. `f164ec6044` — retorno de `wording` tipado como `{ criteria: Array<Criterion> }` para `exactOptionalPropertyTypes`.
  4. `81a166288a` — remediação da Rodada 1 da auditoria (`B-01`, `B-02`, `NB-A01`, `NB-A02`; `t3-mutations.json` `5 -> 8`).
  5. `5631dcd695` — remediação da Rodada 2 (`R-B01`, `R-B02`, `R-B03`, `R-NB01`, `R-NB02`; `t3-mutations.json` `8 -> 11`).
  6. `0837edde84` — remediação da Rodada 3 (`RC-B01`, `RC-B02`, `RC-NB01`; `t3-mutations.json` `11 -> 14`).
  7. `db59e1f154` — estreitamento de `savedFields` com `must()` para `exactOptionalPropertyTypes` (`TS2412`).

## 2. Evidência de CI remoto (Run `51924135174`)

- **Artifact local verificado:** `t3-wave0-run-51924135174`
- **`SHA256SUMS.txt`:** `17/17` entradas íntegras, SHA-256 = `e1ef91ef68148521fc0ef14a457c5d6844489bd68624cedc0e7d08fac84f5d0a`
- **Varredura PII / segredos / caminhos:** `18` arquivos verificados, `0` ocorrências

| Suíte / Job | Sistema | Estado | Resultado |
| --- | --- | --- | --- |
| `checks` | Ubuntu | `PASS` | `knip:check: PASS`, `i18n:check: PASS`, `vpr check: PASS` |
| `hermes-core` | Ubuntu | `PASS` | `255/255` (`10` arquivos, `0` falhas, `0` skipped) |
| `hermes-core` | Windows 2025 | `PASS` | `255/255` (`10` arquivos, `0` falhas, `0` skipped) |
| `contracts-auth` | Ubuntu | `PASS` | `612/612` (`31` arquivos, `0` falhas, `0` skipped) |
| `t2-mutations` | Ubuntu | `PASS` | `22/22` `killed`, `targetsUnchanged: true` |
| `t3-mutations` | Ubuntu | `PASS` | `14/14` `killed`, `targetsUnchanged: true` |
| `hermes-server` | Ubuntu | `PASS` | `164/164` (`5` arquivos, inclui `HermesBy11Barrier.integration.test.ts` com servidor compilado + Chromium real) |
| `hermes-server` | Windows 2025 | `PASS` | `164/164` (`5` arquivos, inclui `HermesBy11Barrier.integration.test.ts` com servidor compilado + Chromium real) |
| `t1-ubuntu-regression` (`4/4` shards) | Ubuntu | `PASS` | `7.866` aprovados, `0` falhas, `71` skipped (`592` arquivos, `7.937` total) |
| `t1-windows-regression` | Windows 2025 | `PASS` | `489` aprovados, `0` falhas, `312` skipped (`41` arquivos, `801` total) |

## 3. Fechamento RED -> GREEN (`NB-07..NB-10` e `BY-11`)

| Item | Situação final | Evidência / Correção aplicada |
| --- | --- | --- |
| `NB-07` (P1) | `FECHADO` | `recordDeliveries` em `HermesService.ts` considera linhagem prévia e preserva sequências intermediárias (inclusive A -> B -> A) para grupos com revisão técnica sem aprovação prévia. |
| `NB-08` (P1) | `FECHADO` | Comparação textual em `ops.ts` alinhada com a normalização canônica (`canonical.ts`), preservando a distinção entre ausente e string vazia. |
| `NB-09` (P0) | `FECHADO` | Mudança material reinicia `rejected`, `in_review`, `changes_requested` e `awaiting` independentemente do retorno histórico antecipado, inclusive em itens importados. |
| `NB-10` (P0) | `FECHADO` | Regressão de `criterion.met` invalida solicitações abertas paralelas de entrega, mesmo após reabertura prévia de execução em patches separados e em itens importados. |
| `BY-11` | `VERIFICADO_T3_0` | Barreira em `apps/server/src/hermes/previewOriginGuard.ts` + `apps/server/src/preview/ServerBrowser.ts` (sessão CDP `Fetch` dedicada, `page.routeWebSocket`, `Network.setBlockedURLs` em `/ws*`, `/api/auth/*`, `/api/hermes*`, rebote `framenavigated`, checagens síncronas em abertura/navegação/popup/abas). Provada com servidor real e Chromium real em Ubuntu e Windows 2025 (`HermesBy11Barrier.integration.test.ts`). Complemento empírico sobre a UI autenticada real reservado em `NB-A03` para a Onda `T3-1`. |

## 4. Trilha das 4 rodadas de auditoria cross-provider (`codex` / `gpt-6.3-astra`)

| Rodada | Commit | Veredito | Contagem | Achados tratados |
| --- | --- | --- | --- | --- |
| 1 | `f164ec6044` | `BLOQUEADO` | `2B / 3NB` | `B-01`, `B-02` (guarda de importados em `ops.ts` e propagação hierárquica em `sync.ts`), `NB-A01` (mudança direta para revisão), `NB-A02` (normalização de fingerprint), `NB-A03` (mantido para `T3-1`). |
| 2 | `81a166288a` | `BLOQUEADO` | `3B / 3NB` | `R-B01` (fingerprint UTF-16 e registro legado sem fingerprint), `R-B02` (limite `BODY_LIMIT` 20.000 vs descrição), `R-B03` (unificação `isSubmittedEvidence` em `approvalsCreate`, `evidenceDelete` e hash), `R-NB01` (`targetOf` em remapeamento), `R-NB02` (primeira sincronização legada), `NB-A03` (mantido para `T3-1`). |
| 3 | `5631dcd695` | `BLOQUEADO` | `2B / 2NB` | `RC-B01` (`truncateBody` seguro para pares UTF-16), `RC-B02` (preservação de `submitted: false` em `verifyEvidence`), `RC-NB01` (`nodes.external.mappedReview` server-only para sobreviver a leitura truncada), `NB-A03` (mantido para `T3-1`). |
| **4 (Final)** | **`db59e1f154`** | **`APTO COM RESSALVAS`** | **`0B / 1NB`** | Todos os achados anteriores confirmados `CORRIGIDO` / `ÍNTEGRO`. Única ressalva: `NB-A03` (complemento empírico sobre a UI autenticada real na Onda `T3-1`). |

Referências de thread sanitizadas (sem identificador real de ambiente):

- Rodada 1: `thread local`
- Rodada 2: `thread local`
- Rodada 3: `thread local`
- Rodada 4: `thread local`

## 5. Decisões técnicas e notas registradas para fases futuras

1. **Exceção `BY-11` na origem de controle:** apenas `GET`/`HEAD` em `/api/assets/*.pdf` (sem travessia ou pontos/barras codificados) é permitido. Arquivos `.html` de workspace e o visualizador EPUB permanecem intencionalmente bloqueados.
2. **Nota obrigatória para futura integração de sincronização (T4/T5):** como `sync.ts` compara texto recebido do GitHub com texto armazenado e o servidor redige segredos ao gravar, qualquer integração futura que ligue `applyImport` à persistência do servidor **deve** aplicar a redação no snapshot recebido **antes** de chamar `applyImport`, evitando invalidações espúrias por `rewritten`.
3. **Acompanhamento de `NB-04`:** `pnpm-lock.yaml` permaneceu inalterado na Onda `T3-0` sem regressão observada.
4. **Complemento obrigatório `NB-A03` na Onda `T3-1`:** provar no servidor compilado + UI web compilada + Chromium real que o usuário autenticado consegue acionar o botão real "Aprovar", enquanto o navegador de preview protegido com o mesmo cookie `t3_session` é bloqueado por navegação direta, redirecionamento HTTP `302`, `meta-refresh`, `window.location.href`, `iframe`, popup (`window.open`), Web Worker e WebSocket/HTTP direto.

## 6. Histórico de latência de escrita sintética (`200` escritas)

| Marco / Run | Ubuntu `p50 / p95 / max / rss` | Windows 2025 `p50 / p95 / max / rss` | Alerta `p95 > 50 ms` |
| --- | --- | --- | --- |
| Baseline T2 (`51900932205`) | `9.26 / 13.98 / 17.22 ms / 362 MB` | `6.32 / 11.49 / 138.36 ms / 362 MB` | `false` / `false` |
| T3-0 (`51912628639`, `f164ec6044`) | `6.82 / 10.14 / 11.54 ms / 365 MB` | `8.72 / 14.91 / 76.88 ms / 344 MB` | `false` / `false` |
| T3-0 (`51916599886`, `81a166288a`) | `6.76 / 8.77 / 10.26 ms / 362 MB` | `7.52 / 18.99 / 94.57 ms / 364 MB` | `false` / `false` |
| T3-0 (`51920271125`, `5631dcd695`) | `8.96 / 13.01 / 15.12 ms / 360 MB` | `6.21 / 11.48 / 325.1 ms / 362 MB` | `false` / `false` |
| **T3-0 final (`51924135174`, `db59e1f154`)** | **`7.03 / 9.69 / 21.59 ms / 362 MB`** | **`8.15 / 13.22 / 143.24 ms / 361 MB`** | **`false` / `false`** |

> O pico isolado de `325.1 ms` observado no Windows 2025 em `51920271125` ficou registrado para acompanhamento contínuo; o `p95` permaneceu estável abaixo de `19 ms` em todas as execuções.

---

> **Cópia publicada e sanitizada.** 4 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
