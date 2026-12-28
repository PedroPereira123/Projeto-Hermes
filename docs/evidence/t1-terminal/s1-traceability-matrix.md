# T1 Terminal — Matriz de rastreabilidade S1 e checklist §11

- **Data:** 2026-12-25
- **Baseline:** `40c2f88e9d3b7fdb0d60d64d1825a09b99f99009`
- **Candidato:** `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2`
- **CI final:** [`51794547435`](https://github.com/PedroPereira123/hermes-code/actions/runs/51794547435), 11/11 `success`
- **Estado:** T1 = HOMOLOGADA (decisão formal de Pedro em 25/12/2026 sobre `b7bcf3bfe4` / dossiê `86f409f5d8`; Grok 4.7 `0 bloqueantes`; 12/12 §11 atendidos); T2 permanece `BLOQUEADA` até autorização específica.

Detalhes em exec-validation-report.md (não publicado); IDs `T1T-*` em results.csv (não publicado). "Demonstrado" não significa homologado.

## 1. Critérios S1

| Critério | Correção | Evidência | Situação | Residual |
|---|---|---|---|---|
| `T12-R01`: `prune` global apagava registro e `index` de worktrees offline | `worktreeGuard.ts` | `T1T-R01`, `T1T-P2-AB`, `T1T-UB-SERVER` | **Demonstrado** | Falhas upstream `FAIL_BOTH` no Windows |
| `T12-R02`: `exit N` fechava o shell antes do sentinela | `ProjectSetupScriptRunner.ts` | `T1T-R02-PS51`, `T1T-R02-PWSH7` | **Demonstrado** em PS 5.1 e 7 | `A3=a` |
| `RR-01`: desregistro destrutivo | `A1=c` | `T1T-A1C` | **Implementado** | Confirmação dada continua destrutiva |
| `RR-16`: junction/symlink | `A2=a`, fail-closed | `T1T-A2` | **Aceito e documentado** | Limpeza manual |
| `RR-02`: escritas durante `SIGKILL` | Prova, sem mudança de produto | `T1T-RR02-SIGKILL` | **Demonstrado** (3/3 CI e 3/3 local) | Não é corte exato de syscall |

## 2. Checklist do §11 da Ordem Executiva v0.0.6

| # | Critério | Situação | Base |
|---|---|---|---|
| 1 | Políticas A1, A2, A3 implementadas ou confirmadas | **Atendido** | `T1T-A1C`, `T1T-A2`, `T1T-R02-*` |
| 2 | Requisitos obrigatórios S1 demonstrados | **Atendido** | §1 |
| 3 | CI Windows e verificações obrigatórias | **Atendido** | 17/17 obrigatórias e `vpr check` |
| 4 | Build nativo e empacotamento | **Atendido** | `T1T-NATIVE-MONITOR`, `T1T-NSIS`; sem assinatura, sem compile cache |
| 5 | PowerShell 5.1 e 7 | **Atendido** | `pwsh` 7.6.11 e 5.1.26100 |
| 6 | VM descartável | **Atendido, sem reboot** | `T1T-R04-SCHTASKS` |
| 7 | E2E autenticado | **Atendido em `b7bcf3bfe4`, sem Electron** | `T1T-E2E-LLM` |
| 8 | Inspeção visual | **Atendido em `b7bcf3bfe4`** | `T1T-VISUAL` |
| 9 | Ausência de regressões bloqueantes | **Atendido** | 17/17 arquivos A/B, 0 regressões, 0 inconclusivos; não é a suíte inteira do Windows (§6) |
| 10 | Riscos residuais classificados | **Atendido** | §6 |
| 11 | Auditoria independente sobre o SHA final exato | **Atendido** | `T1T-AUDIT`: Grok 4.7 somente leitura sobre `b7bcf3bfe4` / `34f16eed68`, `0 bloqueantes` |
| 12 | Dossiê consistente com código e evidências | **Atendido com limite declarado** | consistência validada em `34f16eed68` + 4 notas editoriais aplicadas neste fechamento (ver `DOSSIE_HOMOLOGACAO_T1.md` §8.3) |

Os 12 critérios do §11 estão atendidos, com os limites declarados nas seções 1 e 6; nenhuma dispensa S1 foi concedida. Em 25/12/2026, Pedro concedeu aceite formal à T1 (`T1 = HOMOLOGADA`, ver [DOSSIE_HOMOLOGACAO_T1.md](../../../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T1.md) §9), preservando todas as ressalvas e riscos residuais. **T2 permanece `BLOQUEADA`**, sem autorização para merge, push do dossiê, publicação, release, alterações no PR #19 ou Issue #15, aprovação de ADRs ou início da T2.

## 3. Jobs do run final e hashes

| Job | Link |
|---|---|
| Ubuntu checks | [160123402383](https://github.com/PedroPereira123/hermes-code/actions/runs/51794547435/job/160123402383) |
| Ubuntu server 1/4 | [160123402559](https://github.com/PedroPereira123/hermes-code/actions/runs/51794547435/job/160123402559) |
| Ubuntu server 2/4 | [160123402304](https://github.com/PedroPereira123/hermes-code/actions/runs/51794547435/job/160123402304) |
| Ubuntu server 3/4 | [160123402488](https://github.com/PedroPereira123/hermes-code/actions/runs/51794547435/job/160123402488) |
| Ubuntu server 4/4 | [160123402375](https://github.com/PedroPereira123/hermes-code/actions/runs/51794547435/job/160123402375) |
| Windows 2025 tests | [160123402424](https://github.com/PedroPereira123/hermes-code/actions/runs/51794547435/job/160123402424) |
| A/B 9 pendentes + desktop/os-jank | [160123402367](https://github.com/PedroPereira123/hermes-code/actions/runs/51794547435/job/160123402367) |
| A/B R01 1/2 | [160123402507](https://github.com/PedroPereira123/hermes-code/actions/runs/51794547435/job/160123402507) |
| A/B R01 2/2 | [160123402101](https://github.com/PedroPereira123/hermes-code/actions/runs/51794547435/job/160123402101) |
| Monitor nativo e NSIS (B2) | [160123402335](https://github.com/PedroPereira123/hermes-code/actions/runs/51794547435/job/160123402335) |
| Tarefa agendada em VM (B3) | [160123402496](https://github.com/PedroPereira123/hermes-code/actions/runs/51794547435/job/160123402496) |

| Artefato | Origem | SHA-256 |
|---|---|---|
| `t3-resource-monitor.exe` | CI B2 (fonte == instalado) | `8a0ecf569ae2afe0e73d3ed531fbe2978bba428ee0f1c6265e3b848ed26be1d1` |
| `T3-Code-0.1.17-x64.exe` | CI B2 | `518e8a079e9711cbbb90854b4aff047cca163daead1c9680dade30a785d6eae0` |
| CLI `.zip` | CI B3 | `fe2c74a1b5141c838ceb206d06e8c2d36b2ac1b958ce278b149ca22a100612cb` |
| `dist/bin.mjs` | local | `55d05bebec5279ce0392e6a2d42d4a631dc544eed81f6926931b4419d35ae68a` |
| `dist-electron/main.cjs` | local | `91f1738afe7a2b49ded5858d4764bbb83d727cc42717396888875bf350300c15` |
| `t3.exe` | local | `beb5dd77a240316731ffa9bb1c9a035638b1e373de94c19cbc739612e504c7d5` |
| CLI `.zip` | local | `16bd674ec2dcfe3bf809a3951c80394803c117024ffd7dbcbce363b631a7f6e6` |
| `t3-resource-monitor.exe` | local | `0ca624e0cb429ab7ca95a4dc84a0133863b072fd3153ec454e7a58d9bc56b956` |

B4: `claudeAgent` / `claude-haiku-5-5`, 1 prompt, `PASS`. `RR-19`: fechado em `b7bcf3bfe4` (`executablePath: null`, `host_codex_binary_leaked: false`).

## 4. `git worktree prune` e o método `pruneWorktrees`

O comando literal `git worktree prune` tem 0 ocorrências em `apps/server/src`. `scripts/prove-scenario.ts:228` usa `["worktree", "prune"]` e não mudou desde a baseline. O método protegido `pruneWorktrees` age só sobre o caminho nomeado e **é chamado em produção**:

| Chamada (`apps/server/src/`) | Linha |
|---|---|
| `git/GitManager.ts` | 4733 |
| `git/GitWorkflowService.ts` (repasse) | 619 |
| `orchestration-v2/CheckpointRollbackService.ts` | 340, 370, 393 |
| `storageCleanup.ts` | 1548 |
| `workspace/restoreMissingWorktree.ts` | 241 |
| `workspace/TaskFolders.ts` | 1163 |

`fs.remove(adminDir` em produção: único, em `storageCleanup.ts:1566`.

## 5. Procedimento manual seguro para `A2=a` (`RR-16`)

1. Feche threads e terminais do worktree.
2. `Get-Item -LiteralPath "<alias>" -Force | Format-List LinkType,Target`.
3. `git -C "<checkout real>" status --porcelain --ignored`; salve o que importar; crie branch se o `HEAD` estiver destacado; verifique rebase/merge e submódulos.
4. `cmd /c rmdir "<alias>"`, **sem `/s`** (Linux/macOS: `unlink`). Nunca exclusão recursiva sobre o alias.
5. No repositório principal: `git worktree remove -- "<checkout real>"`, **sem `--force`**.
6. Confira com `git worktree list --porcelain`. Não use `git worktree prune`.

## 6. Riscos residuais classificados

| ID | Classe | Situação |
|---|---|---|
| `T14-R1` | Meta experimental | `FAIL`: 2554–3570 ms, abaixo do limite de 5 s |
| `T14-R2` | Residual | Prazo de 5 s sem teste próprio |
| `T14-R3` | Residual | `CreateProcess` > 500 ms pode escapar |
| `RR-02` | Demonstrado, com limite | Kill com requisições em fila; não é corte exato de syscall |
| `RR-19` | Fechado, modo opt-in | Suíte desktop: só `DesktopShellEnvironment` no A/B |
| `RR-20` | Residual, fail-closed | UNC inacessível; não retestado |
| `RR-21` | Residual, fail-closed | Metadado parcial sem `gitdir` |
| `A3=a` | Risco aceito | Prompts nativos externos; entrypoints PR/MCP sem isolamento |
| Falhas upstream no Windows | Preexistente | 85 `FAIL_BOTH`, inclusive barras mistas em task folders |
| Alcance do Windows | Ressalva de validação | 17 arquivos em A/B e 17 entradas obrigatórias; não a suíte inteira |
| `ProviderRegistry` | Ressalva de validação | 1 timeout de 120 s no run `51787802036`, sem causa determinada; 5/5 isolado no run final |
| `windows-tests` checksums | Ressalva de evidência | 17 JSON sem checksum |
| Authenticode | S2 / release (T6) | Não assinado |
| B3 / B4 / visual | Limites de evidência | Sem reboot; B4 sem Electron e sem ferramenta; visual não empacotado; PNGs só locais |

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 3 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
