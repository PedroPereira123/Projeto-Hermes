---
id: CP-V04-REMEDIATION
title: Checkpoint da operação V04-REMEDIATION
type: checkpoint
status: in-progress
authors: [claude]
created: 2026-11-30
base_commit: 9e12b6c1f6457e5ec421bd9621f477561fa2370a
related_documents: [CP-HERMES-V04, REPORT-V04, TEST-V04, SEC-REVIEW-V04]
---

# Checkpoint da operação V04-REMEDIATION

Reauditoria e estabilização da v0.4 (PR #10). Este arquivo é atualizado **a cada bloco**, antes do commit do bloco. Cada bloco registra estado inicial, objetivo, achados, correções, testes, pendências e próximo passo.

Restrições permanentes da operação: não fazer merge, não publicar tags, não alterar a `main`, não iniciar a v0.5, não ativar o Auto-fix, não usar credenciais reais do GitHub sem autorização, não tocar no `~/.hermes` real.

## Bloco 0 · Reconstrução do contexto (2026-11-30)

**Estado inicial (verificado com `git` e `gh`):**

- `main` local e remota em `9e12b6c`; tags locais `v0.3.1`, `v0.3.2`.
- PR #10 aberto, `feature/v0.4-infrastructure`, HEAD `4424c6d` (11 commits sobre `9e12b6c`). Worktree `E:/Projetos/Projeto-Hermes-v04`, limpo.
- Worktrees de outros agentes preservados: `~/.codex/worktrees/hermes-audit-codex` (`audit/v0.3-codex-github-operations`), `F:/Projetos/Projeto-Hermes-memory` (`prunable`, não removido). Branch `recovery/codex-audit-v030` preservada.
- CI do commit `4424c6d` (run 46559650542):

| Job | Resultado |
|---|---|
| Ubuntu · Node 22.13.0 / 24 / 26 | aprovado |
| Windows · Node 22.13.0 | **cancelado** pelo `timeout-minutes: 10`; antes disso, `not ok` em CLA-AUD-004 (`[]` em vez de `['vault/a.md']`) |
| Windows · Node 24 | **cancelado** pelo timeout; CLA-AUD-004 passou |
| Chrome e smoke | **pulado** (depende de `unit`) |

Nos dois jobs Windows o último teste concluído é `COD-AUD-002` em `tests/claude-audit-v030.test.mjs`; depois disso a saída para por ~9,5 min até o cancelamento.

**Objetivo do bloco:** inventário consolidado antes de qualquer correção.

**Inventário inicial de falhas e pendências:**

| ID | Origem | Descrição | Situação inicial |
|---|---|---|---|
| REM-001 | CI | travamento no Windows depois de COD-AUD-002 (Node 22.13.0 e 24) | aberto, bloqueante |
| REM-002 | CI | CLA-AUD-004 falha no Windows · Node 22.13.0 (passa no Node 24) | aberto, bloqueante |
| REM-003 | CI | job do Chrome nunca executou na v0.4 | dependente de REM-001/002 |
| REM-004 | relatório | falha intermitente do "primeiro acesso" do modo central, sem causa | aberto |
| REM-005 | relatório | consultas de continuação, check-runs, PR e transferência sem API real | dependente de autorização |
| REM-006 | relatório | revisão de segurança feita pelo próprio autor | dependente de revisão independente |
| REM-007 | relatório | CLA-AUD-002, 003, 006, 009, 013, 014, COD-AUD-006, transferência: reabrir | a reclassificar |
| REM-008 | protocolo | checkpoints da v0.4 escritos só ao final | corrigido nesta operação pelo registro por bloco |

**Próximo passo:** bloco 1, reproduzir REM-001 e REM-002 no Windows local com Node 22.13.0 e 24.
