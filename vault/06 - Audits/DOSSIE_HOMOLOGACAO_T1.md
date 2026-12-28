---
id: DOSSIE-HOMOLOGACAO-T1
title: "Dossiê Terminal de Homologação T1 — Hermes Code"
type: audit
status: final-reviewed
gate_status: HOMOLOGADA
homologation_date: 2026-12-25
homologation_authority: Pedro
homologation_dossier_ref: 86f409f5d8b286ebb736685e665267a0396b0359
created: 2026-12-24
updated: 2026-12-25
baseline_sha: 40c2f88e9d3b7fdb0d60d64d1825a09b99f99009
candidate_sha: b7bcf3bfe49a65ffe81bc584407fe367c1a036b2
ci_run_id: "51794547435"
t13_integrated_sha: 793cc84a79f143f241fe16b0f918c8a9331ca8c8
t14_integrated_sha: 90d218f8a7eedf141cf1dce6e50ea66591424030
related_documents: [PARECER-T1-3, PARECER-T1-4]
authors: [antigravity-orchestrator-neon, claude-opus-5-6, claude-sonnet-5-6, claude-haiku-5-5]
---

# Dossiê Terminal de Homologação T1

25/12/2026 · **T1 = HOMOLOGADA** (decisão formal do proprietário Pedro em 25/12/2026, com as ressalvas e riscos residuais documentados). **T2 permanece `BLOQUEADA`** até autorização específica. Nenhuma dispensa de requisito S1 foi concedida.

## 1. Resumo executivo

O candidato `b7bcf3bfe4` passou nos 11 jobs do run [`51794547435`](https://github.com/PedroPereira123/hermes-code/actions/runs/51794547435): suíte completa de `apps/server` no Ubuntu (7340 passaram, 0 falhas, 63 pulados), 17/17 entradas obrigatórias no Windows 2025 e comparação A/B com a baseline em 17 arquivos (1252 testes), com 0 regressões e 0 inconclusivos. De `20706d6826` para este SHA só mudou o workflow de validação.

As lacunas que mantinham o item 9 do §11 parcial e `RR-02` sem prova foram tratadas com evidência sobre este SHA. A auditoria independente final Grok 4.7 (Onda 5, §8.3) concluiu sobre este SHA com veredito `APTO COM RESSALVAS` (`0 bloqueantes`) e recomendação **`T1 PRONTA PARA ACEITE`** (12/12 critérios do §11 atendidos; 4/4 requisitos da ordem de 25/12/2026 atendidos). Em 25/12/2026, Pedro aprovou formalmente a **homologação da T1** (`T1 = HOMOLOGADA`, §9), vinculada ao código `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2` e ao dossiê auditado `86f409f5d8b286ebb736685e665267a0396b0359`, mantendo integralmente as ressalvas e riscos residuais documentados. **T2 permanece `BLOQUEADA`**; esta homologação não autoriza merge, push do dossiê, publicação, release, alterações no PR #19 ou Issue #15, aprovação de ADRs nem início da T2.

## 2. Pacote de evidências

- Relatório de execução e validação (`exec-validation-report.md`, não publicado)
- results.csv (não publicado)
- [Matriz S1 e checklist §11](../../docs/evidence/t1-terminal/s1-traceability-matrix.md)
- [Decisões de política](../../docs/evidence/t1-terminal/policy-decisions-rr01-rr16-rr18.md)
- Estado das autorizações (`authorization-request.md`, não publicado)
- Proveniência (`execution-provenance.md`, não publicado)
- Relatório de shutdown da rodada anterior (`shutdown-and-validation-report.md`, não publicado)

As capturas versionadas em `docs/evidence/t1-terminal/screenshots/` são da rodada de `06b98575c9`. As de `b7bcf3bfe4` ficam só locais.

## 3. Provas sobre `b7bcf3bfe4`

| Item | Resultado |
|---|---|
| `A1=c` | Desregistro destrutivo exige confirmação (servidor, RPC, web) |
| `A2=a` | Junction/symlink recusada; procedimento manual (`exec-validation-report.md`, não publicado) |
| `A3=a` | PowerShell isolado validado em 5.1.26100 e `pwsh` 7.6.11 |
| A/B Windows | 1131 `PASS_BOTH`, 13 `NEW_PASS`, 3 `FIXED`, 85 `FAIL_BOTH`, 20 `SKIP_BOTH`, 0 `REGRESSION_INTRODUCED`, 0 `INCONCLUSIVE` |
| `RR-02` | 3/3 no CI e 3/3 local: 57 requisições em voo no kill, 0 commits confirmados perdidos, `integrity_check=ok` |
| B2 | `cargo test` 22/22; NSIS instalado, aberto e desinstalado |
| B3 | Ciclo completo de `schtasks` em runner descartável |
| B4 | 1 turno real `claude-haiku-5-5`, com persistência |
| `RR-19` | Fechado: `executablePath: null`, sem vazamento |
| Visual e sondas | Visual `01–07`, `R04`, `R03`, Fake-Claude e `Listening on` sobre o build local de `b7bcf3bfe4` |

## 4. Ressalvas e limites

- O A/B cobre 17 arquivos, não a suíte inteira do Windows. A varredura ampla anterior estourou 20 minutos antes de terminar `apps/server`.
- 85 testes falham nos dois SHAs no Windows, inclusive um defeito upstream de barras mistas em task folders.
- `ProviderRegistry`: um timeout de 120 s no run `51787802036`, marcado lá como regressão e sem causa determinada; no run final o teste é `PASS_BOTH` e passou 5/5 isolado.
- `RR-02`: o kill pega requisições em fila, algumas talvez não iniciadas; não é corte exato de syscall.
- `T14-R1`: stop abaixo de 2 s não atingido (2554–3570 ms; meta experimental). O contrato de 5 s é atendido.
- B3 sem reboot; B4 sem Electron, ferramenta ou terminal; visual não empacotado.
- Binários não assinados (S2 / release T6); hashes não reprodutíveis entre máquinas e runs.
- 17 JSON do artefato `windows-tests` sem checksum.
- Falso verde em runs anteriores a `648da904d6` (sem `pipefail`); `--no-verify` em `109c90aac1`, compensado pelo `vpr check` do CI.
- Residuais: `T14-R2/R3`, `RR-20/21`, prompts nativos externos (`A3=a`).

## 5. Próximos passos

1. ~~Auditoria independente Grok 4.7 sobre `b7bcf3bfe4` (Onda 5).~~ Concluída: `APTO COM RESSALVAS`, `0 bloqueantes`, recomendação `T1 PRONTA PARA ACEITE` (§8.3).
2. ~~Deliberação de aceite por Pedro~~ — **APROVADA** em 25/12/2026 (§9). T1 = `HOMOLOGADA`; T2 permanece `BLOQUEADA`.
3. Aguardar autorização específica para governança separada: push/publicação do dossiê, PR #19, Issue #15, ADRs `HC-001`–`HC-005`, ensaios pré-T2 e eventual liberação da T2.

## 6. Incidente de evidência

`artifacts\t1-4\probe-r04-launcher-t14.txt` foi sobrescrito por engano numa rodada anterior e restaurado das transcrições. Sem hash anterior, a identidade byte a byte não pode ser provada. Ver relatório, §5 (`shutdown-and-validation-report.md`, não publicado).

## 7. Privacidade

As capturas já versionadas `05` e `07` mostram o caminho do perfil do usuário, e `02–07` mostram o nome da máquina. Decida antes de qualquer push deste repositório. As capturas novas têm o mesmo conteúdo sensível e ficam só locais. Nenhum PNG novo foi adicionado.

## 8. Auditorias independentes

### 8.1 Auditoria Grok 4.7 sobre `06b98575c9` (histórica)

**Escopo: somente o candidato `06b98575c9`. Não se estende a `20706d6826`.**

**Status: final-reviewed — APTO COM RESSALVAS (0 bloqueantes).**

| Campo | Valor |
|---|---|
| Thread | Act as the review sub-agent for this task. Realize uma auditoria adv... (thread local, não pública) |
| Veredito | `APTO COM RESSALVAS` (integridade do pacote; não homologa T1). Concorda com `AGUARDANDO_AUTORIZACAO` (T1 `RETIDO`, T2 `BLOQUEADA`, sem dispensa S1). |
| Bloqueantes | `0` |
| Ressalvas | riscos residuais já declarados (`T14-R1/R2/R3`, `RR-19/20/21`, `RR-01/16/18`); janela adicional em `SpawnWorker.ts:360` (`terminateLate` sem checar `unref` sem pipes); lacunas de ambiente/CI; incidente `probe-r04-launcher-t14.txt`; notas documentais menores (`shutdown-unit-green.log` com cabeçalho `385e135c83`, blobs idênticos e reexecução em `06b98575c9` no log integrado; API de runners retornou 401 sem credencial). |

### 8.2 Auditoria independente final Grok 4.7 sobre `20706d6826`

**Status: final-reviewed — APTO COM RESSALVAS (0 bloqueantes). Recomendação §11–§12: RETIDA.**

| Campo | Valor |
|---|---|
| Thread | Act as the review sub-agent for this task. Realize a \*\*auditoria adv... (thread local, não pública) |
| Veredito do pacote | `APTO COM RESSALVAS` (`0 bloqueantes` de código, invariantes `A1=c`/`A2=a`/`A3=a`/`T14-R3`/`RR-19` ou evidências do Run `51778668221`; não homologa T1). |
| Bloqueantes | `0` |
| Recomendação §11–§12 | **`RETIDA`**: item 9 `PARTIAL` — varredura ampla Windows incompleta (20 min) e 5 arquivos de `apps/server` + 4 de `packages/shared` sem A/B de baseline no Windows. Pela regra estrita do §11, não há base para `APTO` sem decisão executiva. |
| Ressalvas de evidência | `Listening on` em `EBF70E26`; B4/visual em `11ea1308f6`; `RR-02` parcial; B3 sem reboot; `apps/desktop` fora do CI; hashes PE não bit-idênticos entre runs; Authenticode (S2) pendente. |
| Riscos residuais | `T14-R1` (stop abaixo de 2 s não atingido), `T14-R2/R3`, `RR-02/19/20/21`, prompts nativos externos (`A3=a`), `--no-verify` em `109c90aac1` (compensado pelo `vpr check` do CI). |
| Escopo | Somente o SHA exato `20706d68268b42c297d29e4e4febf00d5bc8392b`. Auditoria estritamente somente leitura. |

### 8.3 Auditoria independente final Grok 4.7 sobre `b7bcf3bfe4`

**Status: final-reviewed — APTO COM RESSALVAS (0 bloqueantes). Recomendação §11–§12: `T1 PRONTA PARA ACEITE`.**

| Campo | Valor |
|---|---|
| Thread | Act as the review sub-agent for this task. Realize a \*\*auditoria adv... (thread local, não pública) (`MT3-GROK-AUD`, `grok-4.7`, `reasoning_effort: medium`, `review`) |
| Veredito do pacote | `APTO COM RESSALVAS` (`0 bloqueantes`); não homologa T1. |
| Bloqueantes | `0` |
| Recomendação §11–§12 | **`T1 PRONTA PARA ACEITE`**: 12/12 critérios do §11 atendidos; 4/4 requisitos da ordem de 25/12/2026 atendidos. Auditoria estritamente somente leitura. A homologação permanece decisão formal de Pedro. |
| Escopo | SHA exato `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2` (`hermes-code`, run `51794547435`, 11/11 `success`) e dossiê `34f16eed68`. |

**Julgamentos adversariais da auditoria:**

- **`ProviderRegistry` (re-probe ao mudar `binaryPath` do codex):** timeout único de 120 s no run `51787802036`, contra `PASS_BOTH` (1013/1010 ms) e 5/5 isolado (552–628 ms) no run `51794547435`. `apps/server/src/provider/` inalterado desde `40c2f88e9d`. Não é regressão da T1; a causa do timeout único permanece indeterminada.
- **`storageCleanup`:** `removes a task folder whose pull reques…` (baseline `branch_already_exists`; candidato `TypeError … worktreePath` após `Cannot safely access or release worktree`) e `…clean worktrees…` (mesma asserção, log interno diferente). `mergeProjectFolders` inalterado desde `40c2f88e9d`; 39 `FAIL_BOTH` no Windows e 0 falhas no Ubuntu shard 4. Sem regressão oculta.
- **`DesktopShellEnvironment`:** 15 `FAIL_BOTH` (`undefined\temp/`, pois o teste troca `process.env` sem `TEMP`) e 1 `NEW_PASS` (`RR-19`).
- **Item 9 do §11 / item 1 da ordem de 25/12:** 17 arquivos A/B (1.252 testes: 1.131 `PASS_BOTH`, 13 `NEW_PASS`, 3 `FIXED`, 85 `FAIL_BOTH`, 20 `SKIP_BOTH`, 0 regressões, 0 inconclusivos), 17/17 no Windows 2025 e 7.340/0/63 no Ubuntu. Atende ao requisito; a suíte Windows inteira sem A/B fica como limite declarado.
- **`RR-02`:** 3/3 no CI e 3/3 local (`wal`, `inFlightAtKill=57`, `walBytes` 6,38–7,45 MB, 27/27 intactos, `integrity_check=ok`, `fk=0`, `IPC stop exitCode=0`). Encerrado com limite declarado, sem dispensa implícita.

**Ressalvas e notas editoriais aplicadas neste fechamento:**

- `T1T-PH-CHECKS.commit_tested` passou de `597ea513c5+MT3-DOSSIER` para `34f16eed68+fechamento` em `results.csv`.
- `execution-provenance.md` foi atualizado para `2026-12-24 a 2026-12-25`, com links, `target.options` e `role` de todos os `MT3-*`.
- `T1T-AUDIT` foi registrado como `PASS` com esta auditoria; itens 11 e 12 do §11 estão atendidos (o 12 com limite declarado) na matriz S1.
- Ressalvas residuais inalteradas: `T14-R1` (stop abaixo de 2 s não atingido; contrato de 5 s atendido), `T14-R2/R3`, `RR-02` com limite de fila, `RR-19/20/21`, prompts nativos externos (`A3=a`), binários não assinados (S2 / release T6), B3 sem reboot e B4 sem Electron, `ProviderRegistry` com timeout único indeterminado e 85 `FAIL_BOTH` preexistentes no Windows.

Os vereditos de §8.1 e §8.2 valem só para os SHAs que citam e não se estendem a `b7bcf3bfe4`.

## 9. Registro formal de aceite humano (T1)

| Campo | Valor |
|---|---|
| Decisão | `APROVADA — T1 = HOMOLOGADA` |
| Autoridade | Pedro (proprietário do projeto) |
| Data | `2026-12-25` |
| SHA vinculante do código (`hermes-code`) | `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2` (Run CI [`51794547435`](https://github.com/PedroPereira123/hermes-code/actions/runs/51794547435), 11/11 `success`) |
| SHA vinculante do dossiê auditado (`Projeto-Hermes`) | `86f409f5d8b286ebb736685e665267a0396b0359` |
| Auditoria vinculante | Grok 4.7 — `APTO COM RESSALVAS` (`0 bloqueantes`, §8.3) |
| Critérios §11 | `12/12 atendidos` (com todas as ressalvas, limitações experimentais e riscos residuais preservados integralmente em §4 e na [matriz §6](../../docs/evidence/t1-terminal/s1-traceability-matrix.md)) |
| Escopo e restrições mantidas | T2 permanece `BLOQUEADA`. Sem autorização para merge, push do dossiê, publicação, release, alterações no PR #19 ou Issue #15, aprovação de ADRs ou início da T2. Política `REMOTE-FIRST, HUMAN-ON-EXCEPTION` vigente até `05/01/2027`. |

---

> **Cópia publicada e sanitizada.** 3 identificador(es) mascarado(s) e 7 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
