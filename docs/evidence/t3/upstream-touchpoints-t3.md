# Pontos de contato upstream — Hermes Code T3

- **Branch de código:** `t3/hermes-ui-context`
- **Base homologada T2:** `a53bbfca77f2790d2afc75dfaa71a4a1087cc5a9`
- **Referência histórica congelada:** os pontos de contato da T2 permanecem congelados em `docs/evidence/t1-gov/`.

## Onda T3-0 (`a53bbfca77..db59e1f154`)

| Arquivo upstream existente | Linhas (`+/-`) | Motivo técnico | Cobertura / Prova |
| --- | --- | --- | --- |
| `apps/server/src/preview/ServerBrowser.ts` | `+33/-5` | Instalar e aplicar a barreira `BY-11` (`previewOriginGuard.ts`) em abertura, navegação, navegação de viewer, adoção de popup e operações de abas que não sejam `navigate`. | `previewOriginGuard.test.ts` (`13`), `previewOriginGuardServerBrowser.test.ts` (`6`), `HermesBy11Barrier.integration.test.ts` (`1`, Ubuntu e Windows 2025, Run `51924135174`). |

- Nenhum arquivo em `apps/server/src/auth/**`, `apps/server/src/mcp/**`, `apps/server/src/orchestration-v2/**`, `apps/server/src/persistence/Migrations.ts`, `.github/workflows/t1-validation.yml`, `.github/workflows/t2-validation.yml` ou `pnpm-lock.yaml` foi alterado.

## Onda T3-1 (`db59e1f154..ded171fcdb`)

| Arquivo upstream existente | Linhas (`+/-`) | Motivo técnico | Cobertura / Prova |
| --- | --- | --- | --- |
| `apps/web/src/routes/_chat.hermes.tsx` | `+7/-0` | Registrar a rota do Painel de Gestão Hermes com code-splitting automático. | `hermes-web` (`64/64`, inclui `verify-eager-chunks` e `verify-built-boot`), Run `51941186241`. |
| `apps/web/src/routeTree.gen.ts` | `+21/-0` | Árvore de rotas gerada incluindo `/hermes`. | `hermes-web` (`64/64`) e `vpr check`, Run `51941186241`. |
| `apps/web/src/components/sidebar/mainAppLocation.ts` | `+2/-1` | Reconhecer a rota `/hermes` como localização principal do app. | `hermes-web` (`64/64`) e `HermesUiBy11.integration.test.ts`, Run `51941186241`. |
| `apps/web/src/components/sidebar/SidebarChrome.tsx` | `+17/-1` | Expor atalho de navegação acessível para o Painel de Gestão Hermes. | `hermes-web` (`64/64`) e capturas `screenshots/01..04`, Run `51941186241`. |
| `apps/web/src/i18n/translations/*.json` (`11` catálogos) | `+325/-0` cada | Chaves do Painel de Gestão (`pt-BR` traduzido, demais sincronizados por `gt generate`). | `i18n:check: PASS` (`gt generate --check` exit 0), Run `51941186241`. |

- Nenhum arquivo em `apps/server/src/auth/**`, `apps/server/src/mcp/**`, `apps/server/src/orchestration-v2/**`, `apps/server/src/persistence/Migrations.ts`, `apps/mobile/**`, `apps/desktop/**`, `.github/workflows/t1-validation.yml`, `.github/workflows/t2-validation.yml`, `scripts/hermes/t2-mutations.json` ou `pnpm-lock.yaml` foi alterado.

## Onda T3-2 (`ded171fcdb..6927a24051`)

| Arquivo upstream existente | Linhas (`+/-`) | Motivo técnico | Cobertura / Prova |
| --- | --- | --- | --- |
| `apps/server/src/ws.ts` | `+28/-1` | Injetar `dispatchToThread` via `ThreadMessageIntake.dispatchCommand` em `layerHermesWsRpc` (zero alterações em `orchestration-v2/**` ou `auth/**`). | `HermesContextBriefing.integration.test.ts` (`41`), `hermes-server` (`213/213`, Ubuntu e Windows 2025), Run `51972749554`. |
| `apps/server/src/observability/RpcInstrumentation.ts` | `+3/-0` | Registrar os `3` novos RPCs de contexto (`hermes.context.preview`, `hermes.context.manifests`, `hermes.context.send`). | `contracts-auth` (`666/666`) e `vpr check`, Run `51972749554`. |
| `packages/contracts/src/clientRpcPermissions.ts` | `+3/-0` | Declarar escopos `orchestration:read`/`orchestration:operate` para os `3` novos RPCs. | `hermesRpcAuth.test.ts` e `contracts-auth` (`666/666`), Run `51972749554`. |
| `apps/web/src/i18n/translations/*.json` (`11` catálogos) | `+61/-0` cada | Chaves da aba Contexto (`pt-BR` traduzido, demais sincronizados por `gt generate`). | `i18n:check: PASS` e `hermes-web` (`84/84`), Run `51972749554`. |

- Nenhum arquivo em `apps/server/src/auth/**`, `apps/server/src/mcp/**`, `apps/server/src/orchestration-v2/**`, `apps/server/src/persistence/Migrations.ts`, `apps/mobile/**`, `apps/desktop/**`, `.github/workflows/t1-validation.yml`, `.github/workflows/t2-validation.yml`, `scripts/hermes/t2-mutations.json` ou `pnpm-lock.yaml` foi alterado.

## Onda T3-3 (`6927a24051..29b1bd6f54`)

| Arquivo upstream existente | Linhas (`+/-`) | Motivo técnico | Cobertura / Prova |
| --- | --- | --- | --- |
| `apps/server/src/ws.ts` | `+46/-1` | Ligar `ObserveT3` somente leitura (incluindo `HostProcess.Platform` para validação de caminho local `B-01`) à rota `linksReconcile` em `layerHermesWsRpc`, sem alterar `orchestration-v2/**` nem `auth/**`. | `HermesContinuity.integration.test.ts` (`75`), `hermes-server` (`289/289`, Ubuntu e Windows 2025), Run `51993550575`. |
| `apps/server/src/observability/RpcInstrumentation.ts` | `+8/-0` | Registrar os `8` novos RPCs de continuidade, handoff e fadiga (`linksList`, `handoffsList`, `fatigueGet`, `linksCreate`, `linksDelete`, `linksReconcile`, `handoffsCreate`, `linksCaptureEvidence`). | `contracts-auth` (`747/747`) e `vpr check`, Run `51993550575`. |
| `packages/contracts/src/clientRpcPermissions.ts` | `+8/-0` | Declarar escopos `orchestration:read`/`orchestration:operate` para os `8` novos RPCs (`39` RPCs no total). | `hermesRpcAuth.test.ts` e `contracts-auth` (`747/747`), Run `51993550575`. |
| `apps/web/src/i18n/translations/*.json` (`11` catálogos) | `+82/-0` cada | Chaves da aba Continuidade (`pt-BR` traduzido, demais sincronizados por `gt generate`). | `i18n:check: PASS` e `hermes-web` (`103/103`), Run `51993550575`. |

- **Resumo global da T3 (`a53bbfca77..29b1bd6f544958485f1417a8aad0f1638c9c7054`):** `71` arquivos (`30` adicionados, `41` modificados, `+25.051/-201`); **`0` alterações em caminhos proibidos** (`auth/**`, `mcp/**`, `orchestration-v2/**`, `Migrations.ts`, `apps/mobile/**`, `apps/desktop/**`, `t1-validation.yml`, `t2-validation.yml`, `t2-mutations.json`, `pnpm-lock.yaml`, suítes golden, standalone `dist/`/`server/` ou dossiês congelados).

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
