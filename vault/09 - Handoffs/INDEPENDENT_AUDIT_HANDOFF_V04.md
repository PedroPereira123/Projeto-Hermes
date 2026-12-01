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
| `3d23a93` | `tests/v04-independent-defenses.test.mjs` (IND-V04-006) e evidências das mutações |
| `411aa21` | documentação da auditoria e índice |
| `631874e` | IND-V04-012 (REM-001): `readBlobs` espera o processo Git sair; limpeza assíncrona instrumentada na coexistência; ADR-V05-001 (Default Deny) e RISKS-V04 |
| seguinte | consolidação do parecer definitivo |

Nenhuma rota, ID, forma persistida ou migração foi alterada. A única mudança de comportamento fora da autorização é IND-V04-012: a leitura em lote só termina depois que o processo Git sai.

## Estado da integração

Integrado ao PR #10 por fast-forward (autorizado em 2026-12-01). CI completo aprovado 6/6 em três execuções de `631874e`. Falta só a aprovação explícita do merge (GATE 6); sem merge automático, sem tag.

## Para a v0.5 (não iniciado)

- Inverter a autorização de "permitir para quem escreve" para lista de permissões por campo em `nodes`, `approvals`, `decisions`, `evidence`, `milestones`, com teste que acuse campo novo não classificado.
- Credencial de agente: amarrar `agentRuns` à identidade que criou a sessão (IND-V04-005).
- `nlink > 1` no modo `local` (IND-V04-008); confirmação na reativação por `reset-password` (IND-V04-009); conflito em vez de 403 ao alterar registro excluído (IND-V04-011).
- Ponte: nonces e jobs vistos persistentes, chave do núcleo fora do banco e dos backups, limite por dispositivo em `poll`/`result`.

## Ambiente deixado

- `F:/Projetos/Projeto-Hermes-v04-audit`: worktree da branch `audit/v0.4-independent-review`.
- `F:/Projetos/Projeto-Hermes-v04-audit-mut`: worktree destacado auxiliar, descartável (preservado nesta operação).
- `F:/Projetos/Projeto-Hermes-v04`: worktree da `feature/v0.4-infrastructure` de outro usuário do Windows; a ref local dele continua em `5a43d5a` até um `git pull` nele.
- Logs locais fora do repositório: `F:/Projetos/audit-*.log`, `F:/Projetos/audit-mut-*.tsv`.
