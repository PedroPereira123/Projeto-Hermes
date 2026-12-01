---
id: HANDOFF-IND-AUDIT-V04
title: Handoff da auditoria independente da v0.4
type: handoff
status: ready
authors: [claude-independent-review]
created: 2026-12-01
related_documents: [IND-AUDIT-V04, IND-AUDIT-TESTS-V04, CP-IND-AUDIT-V04, HANDOFF-V05]
---

# Handoff da auditoria independente da v0.4

## Parecer

**Apto para integração local com ressalvas** ([[IND-AUDIT-V04]]). Não há prontidão para produção pública.

## O que mudou nesta branch

| Commit | Conteúdo |
|---|---|
| `a7479ef` | `server/auth/permissions.mjs`: IND-V04-001 (dispensar aprovação exige quem aprova), IND-V04-002 (histórico de decisão e de aceite só por quem aprova), IND-V04-003 (`syncRuns` só recebe acréscimos); `tests/v04-independent-audit.test.mjs` (4 testes, inclusive migração 3 → 4) |
| `f229d88` | `scripts/meta-audit/mutate.mjs` (tempo esgotado à parte; `MUTATIONS`/`MUTATION_TESTS`), `scripts/meta-audit/mutations-independent.json`, evidência `docs/evidence/v04-independent-audit/rem014-writes-independent.json` |
| seguintes | `tests/v04-independent-defenses.test.mjs` (IND-V04-006), evidências das mutações; documentação (estas quatro notas, índice) e resultados das mutações |

Nenhuma rota, ID, forma persistida ou migração foi alterada.

## Para integrar

1. Levar os commits ao PR #10 (por exemplo `git cherry-pick a7479ef f229d88` e os de documentação na `feature/v0.4-infrastructure`), ou abrir um PR da branch de auditoria contra a branch da v0.4.
2. Confirmar o CI completo (Ubuntu 22.13/24/26, Windows 22.13/24, Chrome). Aqui só rodou Windows · Node 26.
3. Decidir REM-001 e REM-004 como riscos aceitos ou repetir o CI do Windows.
4. Aprovação explícita do responsável (GATE 6). Sem merge automático, sem tag.

## Para a v0.5 (não iniciado)

- Inverter a autorização de "permitir para quem escreve" para lista de permissões por campo em `nodes`, `approvals`, `decisions`, `evidence`, `milestones`, com teste que acuse campo novo não classificado.
- Credencial de agente: amarrar `agentRuns` à identidade que criou a sessão (IND-V04-005).
- `nlink > 1` no modo `local` (IND-V04-008); confirmação na reativação por `reset-password` (IND-V04-009); conflito em vez de 403 ao alterar registro excluído (IND-V04-011).
- Ponte: nonces e jobs vistos persistentes, chave do núcleo fora do banco e dos backups, limite por dispositivo em `poll`/`result`.

## Ambiente deixado

- `F:/Projetos/Projeto-Hermes-v04-audit`: worktree da branch `audit/v0.4-independent-review`.
- `F:/Projetos/Projeto-Hermes-v04-audit-mut`: worktree destacado auxiliar, descartável (`git worktree remove`).
- Logs locais fora do repositório: `F:/Projetos/audit-*.log`, `F:/Projetos/audit-mut-*.tsv`.
