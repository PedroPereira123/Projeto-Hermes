---
id: CP-IND-AUDIT-V04
title: Checkpoint da auditoria independente da v0.4
type: checkpoint
status: done
authors: [claude-independent-review]
created: 2026-12-01
base_commit: 9e12b6c1f6457e5ec421bd9621f477561fa2370a
audited_commit: 5a43d5a
related_documents: [IND-AUDIT-V04, IND-AUDIT-TESTS-V04, HANDOFF-IND-AUDIT-V04, REVIEW-PACKAGE-V04]
---

# Checkpoint da auditoria independente da v0.4

Restrições respeitadas: sem merge, sem tag, sem alteração da `main`, sem v0.5, sem escrita no GitHub, sem `~/.hermes` real, sem afrouxar ou desativar testes.

## Estado inicial

- `main` em `9e12b6c`, limpa. `origin/feature/v0.4-infrastructure` em `5a43d5a` (= commit do pedido); `merge-base` com a `main` = `9e12b6c`.
- Worktree novo `F:/Projetos/Projeto-Hermes-v04-audit`, branch `audit/v0.4-independent-review` criada em `5a43d5a`. Worktrees existentes (`Projeto-Hermes-v04`, `Projeto-Hermes-memory`, o do Codex) não foram tocados.
- Worktree auxiliar destacado `F:/Projetos/Projeto-Hermes-v04-audit-mut` (sem branch), só para rodar as mutações do autor em paralelo sem colidir com outras execuções. Pode ser removido.
- Ambiente: Windows 10, Node 26.13.1. Sem Node 22.13/24 nem Linux locais.

## Blocos

| # | Bloco | Resultado | Commit |
|---|---|---|---|
| 0 | Preparação e leitura do pacote | commit confirmado; pareceres lidos como hipóteses | — |
| 1 | Suíte de referência em `5a43d5a` | `npm test` 287: 285 aprovados, 2 pulados (CLA-AUD-001/002 só fora do Windows), 0 falhas | — |
| 2 | Autorização: leitura e sondas HTTP | IND-V04-001 (alta), 002 (média), 003 (baixa) confirmados com servidor temporário e dados fictícios | — |
| 3 | Persistência e migração 4 | IND-V04-004 (teste novo, aprovado); leitura de transações, epoch, conflitos, backup, restauração | — |
| 4 | Testes antes da correção | 3 testes vermelhos (IND-V04-001/002/003), 1 verde (004) | — |
| 5 | Correção mínima em `permissions.mjs` | 4 verdes; suíte completa 291: 289 aprovados, 2 pulados | `a7479ef` |
| 6 | Ponte, autenticação, documentos | sem defeito impeditivo; IND-V04-005, 008, 009, 010, 011 registrados | — |
| 7 | REM-014 na sandbox real (somente leitura) | 0 linhas, 0 nós, 0 eventos, revisão +0 em 3 consultas | `f229d88` |
| 8 | Harness de mutação e conjunto próprio | IND-V04-007 corrigido; 38 mutações novas | `f229d88` |
| 9 | Navegador | 37/37 aprovados | — |
| 10 | Mutações (autor e independentes) | autor 31/31; independentes 21/38 → 35/38 com 11 testes novos (IND-V04-006) | documentação |
| 11 | CI do PR (leitura) e REM-001/004 | classificados abertos | documentação |
| 12 | Documentação e publicação da branch | quatro notas, índice | `411aa21` |
| 13 | Integração autorizada ao PR #10 | ancestralidade confirmada; fast-forward `5a43d5a..411aa21` publicado direto no remoto (o worktree `Projeto-Hermes-v04` pertence a outro usuário do Windows e não foi tocado) | `411aa21` |
| 14 | CI [46678414268](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46678414268) | **falhou** só em Windows · Node 22.13.0: `EBUSY` na limpeza da coexistência (REM-001); demais 4 jobs aprovados, Chrome pulado | — |
| 15 | Investigação do REM-001 (Node 22.13.0 oficial, SHA-256 conferido) | `rmSync` ignora `maxRetries` em `EBUSY` no 22.13; sob carga 13/25 ocupadas, controle sem servidor 0/25; causa: `git cat-file --batch` vivo depois de `readBlobs` (IND-V04-012); com a correção 0/25; coexistência 20/20 isolada e 20/20 sob carga; suítes completas 22.13.0 e 26: 303, 301 aprovados, 0 falhas | `631874e` |
| 16 | CI [46684534610](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46684534610), tentativas 1, 2, 3 | **6/6 nas três**, Chrome incluído; 16 testes novos em todos os jobs; Windows sem `EBUSY` nem limpeza acima de 1 s | `631874e` |
| 17 | Default Deny e riscos residuais | [[ADR-V05-001]], [[RISKS-V04]], requisitos no [[HANDOFF-V05]] | `631874e` |
| 18 | Consolidação | parecer definitivo, checkpoint, testes, handoff | `3889fd5` |
| 19 | Encerramento da v0.4 | merge pelo responsável (`cdbff56`); CI pós-merge 6/6; homologação local aprovada; tag `v0.4.0` publicada | `docs/v0.4.0-publicacao` |

## Pendências

- GATE 6: cumprido (merge pelo responsável em 2026-12-01).
- REM-004 aberto (sem causa; não reproduzido).
- REM-001: corrigido com causa confirmada (IND-V04-012); acompanhamento pela limpeza instrumentada.

## Próximo passo

Decisão do responsável sobre o merge do PR #10. Nenhum merge, tag ou alteração da `main` foi feito; a v0.5 não foi iniciada; branches e worktrees preservados.
