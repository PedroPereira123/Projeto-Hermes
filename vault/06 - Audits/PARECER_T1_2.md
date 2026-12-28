---
id: PARECER-T1-2
title: "T1.2 — Parecer de validação direcionada Windows (CI + sondas locais)"
type: audit
status: revised-after-review
created: 2026-12-24
baseline_sha: 40c2f88e9d3b7fdb0d60d64d1825a09b99f99009
related_documents: []
authors: [antigravity-orchestrator-neon, grok-4.7-adversarial]
---

# T1.2 — Parecer de validação direcionada Windows

24/12/2026 · **Veredito recomendado para decisão humana: `RETIDO`.**  
**T1 não está homologada. T2 permanece bloqueada.** Nenhum código de `40c2f88` foi alterado; `1d8d18a`, `45ec281e72` e `eb9dca952c` não foram promovidos nem aplicados; `main` (`2c7aa63`), PR #19 (`96e80ec`), Issue #15 e `docs/EXECUTION_CHECKPOINT.md` foram preservados intactos.

**Referências externas (fora deste vault versionado):**
- Parecer T1.1: `<USER_HOME>\hermes-t1\audit11\PARECER.md`
- ADR proposto de continuidade upstream (ainda não versionado na `main`): `<PROJETO_HERMES>\vault\03 - Decisions\ADR-HC-005-UPSTREAM-CONTINUITY.md` (`status: proposed`)
- Plano de Transição v0.2 (Notion): `[Notion privado: Plano de Transição v0.2]`

*(Esta versão incorpora as correções B1–B4 e NB1–NB12 apontadas na revisão independente do Claude sobre o commit `a81010cc87055951464df16a366114b17b8628f4`; ver seção `## Revisão independente (Claude)` ao final.)*

## Legenda de evidência

| Marca | Significado |
|---|---|
| **VERIFICADO (CI Windows 2025)** | Resultado coletado via `collect.ps1` dos workflows públicos `t12-*.yml` em `PedroPereira123/hermes-code-ci` sobre `40c2f88`. |
| **VERIFICADO (sonda local Windows 10)** | Executado localmente nesta sessão em Windows 10 (`[build oculta B]`, 4 GiB RAM), Node `v26.15.1`, Git `2.56.x`, Windows PowerShell `5.1.x`, com dados sintéticos em `os.tmpdir()`. |
| **VERIFICADO (inspeção estática)** | Leitura direta do código-fonte congelado em `<USER_HOME>\hermes-t1\repo` (`40c2f88`) e commits citados. |
| **NÃO REPRODUZIDO / PENDENTE** | Comportamento ou cenário não exercitado com prova válida nesta rodada. |

---

## 1. Matriz consolidada (9 runs CI + 4 sondas locais)

Evidências detalhadas em results.csv (não publicado), ci-filtered-summary.md (não publicado) e local-probes-summary.md (não publicado).

| Frente | CI Windows 2025 (`40c2f88`) | Sonda local Windows 10 (`40c2f88`) | Classificação final |
|---|---|---|---|
| **Worktree offline / prune** | `51498096695` (`worktree`), `51498807323` (`index`), `51499314341` (`clean`) — `failure` exercitando o driver Effect real `GitVcsDriver` | `local-worktree.mjs` (`EXIT=0`, relato do operador): espelha **apenas os comandos Git** de `GitVcsDriverCore.ts` (`git worktree remove` + `git worktree prune`), sem chamar `GitVcsDriver` | **Defeito real S1 reproduzido** (perda de registro e índice/stage em worktree desconectada; arquivos e ref sobrevivem) |
| **PowerShell ConPTY** | `51498273842` (`powershell`), `51499099211` (`exit`) — `failure` só em `exit N` explícito | `local-powershell.mjs` (`powershell.exe` `5.1.x`): 6/6 aprovados; `explicit0`, `explicit5`, `explicit5_multi` fecham o shell (`closed-code-*`) | **Defeito real S1 circunscrito a `exit N` explícito** (falso alarme de `native 7/3` da T1.1 não se reproduziu em ConPTY real) |
| **Serviço persistente / SQLite** | `51498370363` (t1: sonda inválida), `51499179282` (t2: `added=false`, sem `stderr`/exit code) | `local-service.mjs` (`dist/bin.mjs`): `runtimeStateExists=false` com `ready()` prematuro; `liveAdd` falhou com `exit 1` (`ServerOwnsDatabaseError`); `offlineAdd=0`; registro prévio sobreviveu com `integrity_check=ok` a Ctrl-C e `SIGKILL`; `liveAddFlagAfter` falhou com `exit 78` (`ServerAlreadyRunningError`) | **Causa provável no CI, compatível com a sonda local**; sobrevivência de registro previamente gravado offline com `integrity_check=ok` observada; **ativação completa nos reinícios, crash sob escrita ativa e RPC HTTP `project add` pós-`server-runtime.json` seguem pendentes** |
| **Service Launcher Windows** | `51498686139` (`launcherError=Error`, `nativeReady=false`) | `local-launcher.mjs` (`EXIT=0`, relato do operador; runtime sintético): Cenários A, B e C aprovados | **Divergência latente sonda × contrato** (`supervisorRestart` não foi executado no CI por `nativeReady=false`, mas contradiz `serviceLauncher.ts:2170` + `bootService.ts:263-280`); causa de `nativeReady=false` compatível com layout incompleto sem `build-cli-archive.ts`; **binário SEA `t3.exe` real completo ainda pendente** |
| **Desktop Electron** | `51498420231` (`desktopBuild=true`, `Desktop launch check passed`, `smokeExit=0`) | Não executado localmente (limite de 4 GiB RAM) | **PASS de smoke unpackaged** em Windows 2025; não homologa instalador, atualização, serviço ou provedores reais |

---

## 2. Análise por frente

### 2.1 Worktree offline / volume desconectado — **S1 comprovado**

- **Evidência:** **VERIFICADO (CI Windows 2025)** em `51498096695`, `51498807323` e `51499314341` (`HermesAudit.test.ts:9792`, `:9802` e `:9788`, exercitando o driver real `GitVcsDriver`), **VERIFICADO (sonda local Windows 10)** em `local-worktree.mjs` (espelhando apenas os comandos Git em repositório sintético), e **VERIFICADO (inspeção estática)** em `apps/server/src/vcs/GitVcsDriverCore.ts:11711-11740`.
- **Mecanismo:** ao chamar `removeWorktree` para um caminho ausente/nunca registrado, `alreadyGone` (`apps/server/src/vcs/GitVcsDriverCore.ts:11711-11716`) chama `pruneWorktrees({ cwd: input.cwd })`, que executa `git worktree prune` global (`apps/server/src/vcs/GitVcsDriverCore.ts:11734-11740`). Isso remove `.git/worktrees/<name>` (inclusive o `index`) de qualquer outra worktree momentaneamente inacessível.
- **Outros chamadores de `pruneWorktrees` (VERIFICADO — inspeção estática, não reproduzido):**
  - `apps/server/src/workspace/restoreMissingWorktree.ts:267` (acionado por `apps/server/src/orchestration-v2/ProviderTurnStartService.ts:1435` no início de um turno);
  - `apps/server/src/orchestration-v2/CheckpointRollbackService.ts:329,354`;
  - `apps/server/src/workspace/TaskFolders.ts:1133,1643`.
  Pela leitura estática, até iniciar um turno numa thread cuja worktree sumiu pode podar outras worktrees offline do mesmo repositório.
- **O que foi preservado:** worktree suja **conectada** foi recusada sem `--force` (`dirtyRejected=true`, `dirtyIntact=true`); worktree `live` permaneceu idêntica; controle de `rename` sem prune manteve o estado (`controlIdentical=true`); arquivos de trabalho no disco (`edit`, `stage`, `untracked`) e ref `feature/away` sobreviveram.
- **O que foi perdido:** registro em `git worktree list`, arquivo `index` (incluindo estado staged distinto do disco `changed-stage` vs `disk-only` no run `51498807323`), e usabilidade Git da worktree após reconexão (`away-usable=false`, `cleanReconnected=false`, `awayGitUsable=false`). Por isso **S1**, não S0.
- **Avaliação de `45ec281e72` (não aplicado):** segundo inspeção estática, `45ec281e72` altera 8 arquivos (`144+/42-`), muda a assinatura de `pruneWorktrees` para exigir `path`/`branch?`, torna `alreadyGone` no-op e substitui o prune global por `git worktree remove` pontual + remoção recursiva de `adminDir` via `forgetEmptied`. **Não é patch trivial nem foi retestado em Windows 2025.** Riscos residuais apontados pelo Grok incluem matching textual de stderr (`/.git' does not exist`), dependência de `-c status.showUntrackedFiles=refuse` e remoção recursiva fora do Git.
- **Mitigação operacional imediata:** **não operar o repositório no Hermes Code** (inclusive iniciar turnos, executar rollback, restauração ou limpeza de worktrees) enquanto houver outra worktree do mesmo repositório em volume desconectado ou pasta renomeada. "Apenas evitar cleanup" não protege contra os chamadores acima.

### 2.2 PowerShell em ConPTY real — **S1 circunscrito a `exit N` explícito**

- **Evidência:** **VERIFICADO (CI Windows 2025)** em `51498273842` e `51499099211` (`pwsh.exe` e `powershell.exe`), **VERIFICADO (sonda local Windows 10)** em `local-powershell.mjs` (`powershell.exe` `5.1.x`; `pwsh.exe` ausente localmente), e **VERIFICADO (inspeção estática)** em `apps/server/src/project/ProjectSetupScriptRunner.ts:42,253-259,384-386` e `apps/server/src/orchestration-v2/ThreadLaunchService.ts:1284-1292`.
- **Correção sobre a T1.1:** na T1.1, o teste não interativo (`ChildProcess` `pwsh -Command`) reportou códigos nativos `7` e `3` como `1`. Em **ConPTY real**, tanto no CI Windows 2025 quanto no Windows 10 local (PowerShell `5.1.x`), passaram integralmente: `success` (`0`), `multi` (`0` + `value42`), `native7` (`7`), `native3` (`3`), `throw` (`1`) e `cmdlet` (`1`).
- **Defeito real restante:** `wrapCommandForCompletion` (`apps/server/src/project/ProjectSetupScriptRunner.ts:253-259`) executa o script no mesmo shell antes de emitir `Write-Host "${sentinel}$__t3c"`. Com `exit N` explícito, o shell encerra antes do sentinela (**VERIFICADO (CI + sonda local)**: `closed-code-0`, `closed-code-5`). As sondas extraíram o wrapper sem executar o `ProjectSetupScriptRunner` completo; pela **inspeção estática** (`apps/server/src/project/ProjectSetupScriptRunner.ts:384-386`), os eventos `exited`/`closed` traduzem para `exitCode: null`. Também por **inspeção estática** (`apps/server/src/orchestration-v2/ThreadLaunchService.ts:1284-1292`), a etapa `setup-script` é marcada como `failed` para `exitCode !== 0`, e o lançamento falha de forma síncrona apenas quando `!setup.async` (no modo assíncrono, apenas a etapa fica `failed`). Não há falso sucesso; há falso fracasso e perda de código.
- **Avaliação de `eb9dca952c` (não aplicado):** isola `exit` via processo filho com `EncodedCommand` até limite de 10.000 caracteres. Na T1.1 (`<USER_HOME>\hermes-t1\audit11\PARECER.md`), os 3 novos testes de `eb9dca952c` falharam em B=`1d8d18a`. Não foi revalidado em ConPTY na T1.2. **Não promover.**
- **Detalhe de ambiente observado:** no ConPTY do Windows 10 (`[build oculta B]`), o prompt de `powershell.exe` `5.1.x` emite `>\u001b[1C` (cursor-right) em vez de espaço ASCII, exigindo regex `/PS [^\r\n>]+>/` na sonda local (não é defeito confirmado do `ProjectSetupScriptRunner`).

### 2.3 Serviço persistente e SQLite — **Causa provável de `added=false` no CI; sobrevivência de registro prévio observada**

- **Tentativa 1 CI (`51498370363`, `ERR_SQLITE_ERROR`):** **sonda inválida** (confirmado por inspeção estática do workflow `a3549a3`): subia `src/bin.ts` sem `serve`/`--base-dir` e executava `CREATE TABLE audit_marker` em escrita concorrente enquanto o servidor estava vivo. Não comprova defeito de produto.
- **Tentativa 2 CI (`51499179282`, `added=false`) e Sonda local (`local-service.mjs`, `dist/bin.mjs`):**
  - **VERIFICADO (inspeção estática):**
    1. `apps/server/src/server.ts:431-436` envolve o servidor HTTP com `rejectRequestsUntilServing(...)` (`apps/server/src/httpResponseErrorGuard.ts:117`, que fixa HTTP `503`) antes do fim de ativação/migrações. Portanto, `fetch("http://127.0.0.1:<port>/")` já retorna HTTP (`r.status > 0`) antes de `awaitActivation` terminar. **Nem o CI nem a sonda local registraram o código numérico HTTP exato devolvido no `ready()`.**
    2. `apps/server/src/server.ts:1178-1205` (`layerRuntimeState`) aguarda `yield* awaitActivation;` e só depois executa `ownership.publish(next)` (gravação de `userdata/server-runtime.json`).
  - **VERIFICADO (sonda local Windows 10):** dois caminhos de falha **distintos** foram observados quando `ready()` aceitou qualquer `r.status > 0` (`runtimeStateExists=false` verificado na primeira subida; não relido após o primeiro reinício):
    1. **`liveAdd` (`exit 1`, `ServerOwnsDatabaseError`):** ocorreu **antes** de `RunningServer.changeState`, durante a construção da camada `EnvironmentAuth.layerRuntime` (`apps/server/src/cli/project.ts:443` → `apps/server/src/auth/EnvironmentAuth.ts:1944` → `layerCliConfig` → `Sqlite.setup` → `SqlitePersistence.runMigrationsAsOwner`; disputa de lock documentada em `apps/server/src/cli/projectOffline.ts:32`).
    2. **`liveAddFlagAfter` (`exit 78`, `ServerAlreadyRunningError`):** após o reinício com banco já migrado (`startLatencySec=3`), passou por `RunningServer.changeState` (`apps/server/src/cli/runningServer.ts:113-114`), que não encontrou runtime vivo publicado e caiu no caminho local/lock (`apps/server/src/serverOwnership.ts`).
  - **Relação com o CI `51499179282` (causa provável, não comprovada diretamente):** o workflow `a94a6c1` também usava `r.status > 0`, executou `src/bin.ts` com timeout de 90 s e descartou `stderr`, código de saída e estado de `server-runtime.json`. Assim, a corrida de `ready()` é **causa provável, compatível com a sonda local**, mas não diretamente provada no log do CI.
  - **Sobrevivência de registro SQLite na sonda local (`local-service.mjs`):**
    - `offlineAddStatus=0` aplicou as migrações restantes e gravou `audit-fixture` (`PRAGMA integrity_check = ok`, `projectCount=1`). A saída capturada em `local-service.txt` registra os 14 primeiros passos (`90_AuthConnectDevices`..`103_IssueTrackerAdditionalScopes`, de 92 passos restantes); o término em `181` é **inferência estática** sustentada pelo total de 92 IDs (90 a 181) e por `offlineAddStatus=0`.
    - O registro previamente gravado pela CLI offline (já após um encerramento normal) sobreviveu, com `PRAGMA integrity_check=ok` e `projectCount=1`, a um ciclo de Ctrl-C (`normalShutdown=true`) e a um `SIGKILL` (`interrupted=true`, `noSupervisor=true`, esperado sem Task Scheduler), seguido de shutdown final limpo (`finalShutdown=true`, `cleanup=true`).
    - **Ressalva crítica:** todos os reinícios usaram o mesmo `ready()` com `r.status > 0` (no primeiro reinício de 3 s, o `exit 78` indica que `server-runtime.json` ainda não estava visível). **A ativação completa do servidor nos reinícios não foi confirmada**, e o `SIGKILL` pode ter atingido um servidor ainda em inicialização, sem escrita ativa em andamento.
- **NÃO REPRODUZIDO / PENDENTE:**
  - `project add` via HTTP autenticado contra servidor vivo **após** `userdata/server-runtime.json` estar publicado (com `ready()` validando `r.status === 200` + existência de `server-runtime.json`).
  - Crash (`SIGKILL`) com servidor completamente ativado e sob escrita ativa no SQLite.
  - Medição do status HTTP exato (`503` vs `200`) na janela de startup.

### 2.4 Service Launcher Windows — **Divergência latente sonda × contrato; locks e IPC `stop` validados com runtime sintético**

- **Evidência:** **VERIFICADO (CI Windows 2025)** em `51498686139`, **VERIFICADO (sonda local Windows 10)** em `local-launcher.mjs` (runtime sintético, **sem `build:exe`**), e **VERIFICADO (inspeção estática)** em `apps/server/src/serviceLauncher.ts`, `apps/server/src/cloud/bootService.ts`, `apps/server/scripts/cli.ts`, `apps/server/vite.config.ts` e `scripts/build-cli-archive.ts`.
- **Causa provável de `nativeReady=false` em `51498686139` (não comprovada por log privado):** `t12-launcher.yml` copiou apenas `dist-exe/t3.exe`, criou uma junction de `node_modules` (store virtual do pnpm) e gravou `.install-complete`, omitindo `client/`, `resource-monitor/` e os externals hoisted montados por `scripts/build-cli-archive.ts` (avisado explicitamente em `apps/server/scripts/cli.ts:164-166` e referenciado em `apps/server/vite.config.ts:127`). Como `private.log` não foi exposto no log público do job, a causa exata de saída do `t3.exe` permanece compatível com empacotamento incompleto, sem confirmação direta pelo erro interno do processo.
- **Divergência latente sonda × contrato real (comprovada estaticamente e na sonda local):**
  - No CI `51498686139`, o ramo `supervisorRestart` **nunca foi executado** porque `nativeReady=false` encerrou antes; portanto essa divergência é **latente** e não causou a falha daquele run.
  - Ainda assim, o contrato real da baseline difere da expectativa da sonda: `apps/server/src/serviceLauncher.ts:2170` rejeita saída inesperada do child ativo com `Error("Active child exited unexpectedly (...)")` (**sem** reiniciar internamente).
  - No Windows, `apps/server/src/cloud/bootService.ts:263-280` documenta que `conhost --headless` retorna `0` independentemente do código de saída do launcher, portanto a recuperação depende de `TimeTrigger` `PT1M` + `MultipleInstancesPolicy=IgnoreNew` do Task Scheduler.
- **Validação local em Windows 10 com runtime sintético (`local-launcher.mjs`, `EXIT=0` por relato do operador):**
  - **Cenário A (`graceful`):** contexto IPC `{protocol:4, childVersion:"0.1.17"}` recebido; HTTP 200; locks `service-launcher.lock` e `service-serving.lock` adquiridos; segundo `Launcher` bloqueado (`secondLauncherBlocked=true`); `launcher.stop("SIGINT")` entrega `{type:"stop"}` via IPC (`ipcStopExitCode=0`); locks liberados após parada.
  - **Cenário B (`crash` / `SIGKILL`):** `childrenCount=1`, `launcherExited=true`, `rejectedUnexpectedExit=true` (`Active child exited unexpectedly (SIGKILL).`), lock liberado (`lockReleasedAfterCrash=true`).
  - **Cenário C (`exit 78` / `STATE_DIR_OWNED_EXIT_CODE`):** `staysAliveIdle=true`, `lockRunningDuringIdle=true`, `lockServingDuringIdle=false` (libera serving lock), encerramento limpo em `stop("SIGINT")` e lock liberado.
- **NÃO REPRODUZIDO / PENDENTE:** execução real do binário empacotado `t3.exe` montado por `scripts/build-cli-archive.ts` (com `client/`, `resource-monitor/` e `node_modules` hoisted) e registro/reinício real via Task Scheduler (`schtasks.exe` + `TimeTrigger PT1M`).

### 2.5 Desktop Electron — **PASS de smoke unpackaged**

- **Evidência:** **VERIFICADO (CI Windows 2025)** em `51498420231` (`219s`, `success`): `T12 desktopBuild=true`, `Desktop launch check passed`, `T12 smokeExit=0`.
- **O que comprova:** `pnpm run build:desktop` concluiu e `scripts/smoke-desktop-app.ts --app apps/desktop` subiu o Electron unpackaged, migrou o fixture `statev2.sqlite` e exibiu a thread semeada.
- **O que NÃO comprova:** instalador/atualização/assinatura, serviço Windows/Task Scheduler/`t3.exe` empacotado, worktrees offline, PowerShell `exit N`, pareamento/provedores reais ou execução sem `--no-sandbox`/DevTools de CI.

---

## 3. Síntese da análise adversarial (Grok)

- **Thread:** T1.2 Análise adversarial e parecer de risco Windows (Grok) (thread local, não pública) (`cursor` / `grok-4.7`, `reasoning_effort: high`, somente leitura).
- **Veredito independente do Grok (antes das sondas locais):** **`RETIDO`**.
- **Principais achados incorporados:**
  1. Classificação de worktree offline/prune global e PowerShell `exit N` explícito como **S1 comprovados** (não S0, pois arquivos no disco/refs sobrevivem e não há falso sucesso em `exit N`).
  2. Alerta de que `45ec281e72` não é trivial (`8` arquivos, `144+/42-`, mudança de API e delete recursivo fora do Git) e `eb9dca952c` já falhou 3 testes novos na T1.1.
  3. Correção metodológica sobre `native 7/3` (T1.1 não interativo ≠ T1.2 ConPTY real) e sobre a invalidade de `t12-service` t1 (`51498370363`) e a divergência contratual latente de `supervisorRestart` em `t12-launcher` (`51498686139`).
  4. Alerta contra usar o PASS do Electron (`51498420231`) para mascarar lacunas de serviço, worktree ou PowerShell.
- **O que as sondas locais acrescentaram (com alcance exato):** evidenciaram uma corrida plausível de `ready()` antes de `server-runtime.json` (compatível com `added=false` no CI, sem comprová-la diretamente no log do job), confirmaram dois caminhos distintos de falha (`exit 1` em `EnvironmentAuth.layerRuntime` e `exit 78` em `RunningServer.changeState`), mostraram sobrevivência de um registro offline previamente gravado com `integrity_check=ok` após Ctrl-C e `SIGKILL` (sem confirmar ativação completa ou escrita ativa no crash), reproduziram no Windows 10 (`powershell.exe` `5.1.x`) o mesmo padrão ConPTY do CI, espelharam localmente o efeito de `git worktree prune` em worktree desconectada e validaram os contratos A/B/C do `Launcher` com runtime sintético.

---

## 4. Riscos residuais e encaminhamento para Pedro

| ID | Risco / lacuna | Severidade | Estado |
|---|---|---|---|
| **T12-R01** | `removeWorktree` e outros chamadores (`restoreMissingWorktree.ts:267`, `CheckpointRollbackService.ts:329,354`, `TaskFolders.ts:1133,1643`) acionam `git worktree prune` global em `40c2f88`, perdendo registro e `index` de worktrees offline | **S1** | Reproduzido via `removeWorktree` (CI) e sequência Git (local); demais chamadores verificados só estaticamente |
| **T12-R02** | `ProjectSetupScriptRunner` fecha terminal com `exit N` explícito em PowerShell (`closed-code-0`/`closed-code-5` reproduzidos; tradução para `exitCode: null` em `:384-386` por inspeção estática) | **S1** | Reproduzido (CI + local) |
| **T12-R03** | Fluxo `project add` HTTP autenticado contra servidor vivo **após** `server-runtime.json` publicado, e crash (`SIGKILL`) com servidor ativado sob escrita ativa, ainda não foram testados | **S2 / lacuna de prova** | Pendente |
| **T12-R04** | Binário SEA empacotado `t3.exe` (`scripts/build-cli-archive.ts`) e supervisão real via Task Scheduler `PT1M` não foram executados ponta a ponta | **S2 / lacuna de prova** | Pendente |
| **T12-R05** | `1d8d18a`, `45ec281e72` e `eb9dca952c` não foram validados na T1.2 (`eb9dca952c` falhou 3 testes novos na T1.1) | **S2** | Não promovidos |
| **T12-R06** | Desktop Electron validado apenas em smoke unpackaged de CI (`--no-sandbox`), sem instalador/assinatura/provedores reais | **S2 / ressalva** | Parcialmente coberto |
| **T12-R07** | Inspeção visual exigida pelo Plano v0.2 §12 e critério 1 do `ADR-HC-005` (`proposed`) segue incompleta (T1.1 cobriu apenas onboarding e workspace vazio em Chromium Ubuntu; falta Electron Windows e turno completo) | **S2 / requisito obrigatório pendente** | Pendente |

### Encaminhamento compatível com o Plano de Transição v0.2 (este parecer não aprova gate)

1. **Via vigente — Manter T1 `RETIDA` até fechar bloqueadores e pendências obrigatórias:**
   - **S1 (`T12-R01`, `T12-R02`):** decidir se serão remediados em branch derivada de trabalho (sem alterar `40c2f88` sem autorização nem promover cegamente `1d8d18a`, `45ec281e72` ou `eb9dca952c`), revalidando ambos em Windows 2025.
   - **Lacunas de prova (`T12-R03`, `T12-R04`, `T12-R07`):** atualizar e reexecutar `t12-service` (aguardando HTTP `200` + `server-runtime.json`, testando crash sob escrita ativa), `t12-launcher` (montando árvore completa via `scripts/build-cli-archive.ts` + contrato real sem `supervisorRestart` in-process) e completar a inspeção visual exigida (além do smoke unpackaged de `T12-R06`).
2. **Via excepcional (indisponível sob o Plano v0.2 vigente):**
   - O Plano de Transição v0.2 §10 proíbe homologar T1 com "S0/S1 confirmado sem remediação", e o §12 exige "Windows caracterizado e sem bloqueio crítico". O `ADR-HC-005` está em estado `proposed` e não autoriza aceitar S1.
   - Portanto, dispensar `T12-R01` ou `T12-R02` com restrições operacionais **não é uma opção disponível hoje**; exigiria alteração prévia e expressa do Plano de Transição v0.2 por Pedro, fora da alçada deste parecer. **T2 permanece bloqueada.**

---

## Revisão independente (Claude)

- **Thread:** T1.2 Revisão independente de PARECER\_T1\_2.md e evidências (Claude) (thread local, não pública) (`claudeAgent` / `claude-opus-5-6`, `effort: medium`, somente leitura).
- **Alvo revisado:** commit `a81010cc87055951464df16a366114b17b8628f4` (pacote `PARECER_T1_2.md` + `docs/evidence/t1-2/*`).
- **Veredito da revisão:** **`APTO COM RESSALVAS`** (referente à qualidade do parecer e pacote de evidências; confirma `RETIDO` para a T1).
- **Conferência de integridade confirmada pelo revisor:** diff `main..a81010c` com 4 arquivos novos / 419 inserções; `40c2f88`, `main` (`2c7aa63`), PR #19 (`96e80ec`), Issue #15, `docs/EXECUTION_CHECKPOINT.md`, `dist/manual/`, B3 suspenso e bloqueio da T2 intactos; nenhum segredo/token/URL de pareamento encontrado.
- **Disposição dos achados:**

| ID | Tipo | Resumo do achado | Disposição nesta revisão |
|---|---|---|---|
| **B1** | Bloqueante | Opção B contrariava Plano v0.2 §10/§12 e `ADR-HC-005` (`proposed`) | Corrigido (§4 reescrito: Opção B removida como via disponível; exceção explicitamente condicionada a alteração prévia do Plano por Pedro) |
| **B2** | Bloqueante | Mitigação de R01 omitia outros chamadores de `pruneWorktrees` | Corrigido (§2.1 e §4 listam `restoreMissingWorktree.ts:267` / `ProviderTurnStartService.ts:1435`, `CheckpointRollbackService.ts:329,354`, `TaskFolders.ts:1133,1643` e ampliam a mitigação operacional) |
| **B3** | Bloqueante | Mecanismo de `exit 1` atribuído a `changeState` e causa no CI extrapolada | Corrigido (§1, §2.3, §3 e `local-probes-summary.md` separam `exit 1` em `EnvironmentAuth.layerRuntime` de `exit 78` em `RunningServer.changeState` e rebaixam CI `51499179282` para causa provável) |
| **B4** | Bloqueante | "Recuperação normal/crash aprovadas" extrapolava a sonda | Corrigido (§1, §2.3, §3, §4 e `local-probes-summary.md` limitam à sobrevivência de registro prévio offline com `integrity_check=ok`, sem ativação confirmada nem escrita ativa no crash) |
| **NB1** | Não bloqueante | Inspeção visual ausente em §4 | Corrigido (`T12-R07` incluído em §4 e no encaminhamento) |
| **NB2** | Não bloqueante | Build do Windows incorreta (`[build oculta A]` vs `[build oculta B]`) | Corrigido na legenda, §2.2 e `local-probes-summary.md` |
| **NB3** | Não bloqueante | `exitCode: null` não observado diretamente nas sondas | Corrigido (§2.2 e `T12-R02` separam fechamento observado de tradução `null` estática) |
| **NB4** | Não bloqueante | `ThreadLaunchService.ts:1284-1292` atribuído ao Grok e sem `!setup.async` | Corrigido (§2.2 cita inspeção estática e diferencia síncrono vs assíncrono) |
| **NB5** | Não bloqueante | Fim das migrações em `181` sem marca de inferência estática | Corrigido (§2.3) |
| **NB6** | Não bloqueante | HTTP `503` sem citação de `httpResponseErrorGuard.ts:117` nem nota sobre sonda local | Corrigido (§2.3) |
| **NB7** | Não bloqueante | `supervisorRestart` não marcado como divergência latente | Corrigido (§1, §2.4 e §3) |
| **NB8** | Não bloqueante | Escopo de `local-worktree.mjs` (espelho Git) vs CI (`GitVcsDriver`) | Corrigido (§1 e §2.1) |
| **NB9** | Não bloqueante | `EXIT`, `FREE_RAM_MB` e tentativas 1 sem artefato `.txt` | Corrigido (`local-probes-summary.md` marca como relato do operador) |
| **NB10** | Não bloqueante | `ci-filtered-summary.md` omitia repetições `AssertionError` e `##[error]` | Corrigido (nota explícita adicionada em `ci-filtered-summary.md`) |
| **NB11** | Não bloqueante | `vault-links.mjs` acusava 2 vínculos quebrados (`PARECER-T1-1`, `ADR-HC-005`) | Corrigido (removidos de `related_documents` e listados em texto com caminhos reais) |
| **NB12** | Não bloqueante | Caminho abreviado `runningServer.ts:113` | Corrigido (`apps/server/src/cli/runningServer.ts:113-114`) |

*Nota:* esta revisão corrigida ainda **não passou por segunda rodada** de verificação pelo Claude.

---

> **Cópia publicada e sanitizada.** 18 identificador(es) mascarado(s) e 3 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
