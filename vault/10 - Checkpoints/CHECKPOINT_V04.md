---
id: CP-HERMES-V04
title: Checkpoint da v0.4
type: checkpoint
status: recorded
authors: [claude]
created: 2026-11-30
base_commit: 9e12b6c1f6457e5ec421bd9621f477561fa2370a
recoverable_commit: 062fe01
related_documents: [PLAN-V04, REPORT-V04, HANDOFF-V05, CP-V04-REMEDIATION]
---

# Checkpoint da v0.4

> **Estado final (2026-12-01): v0.4 publicada.** PR #10 integrado à `main` em `cdbff56`; tag `v0.4.0`; CI pós-merge 6/6; homologação local aprovada. Histórico: [[CP-V04-REMEDIATION]], [[REAUDIT-V04]], [[CP-IND-AUDIT-V04]] e [[IND-AUDIT-V04]]. Próxima versão: [[HANDOFF-V05]], aguardando especificação.

**Branch:** `feature/v0.4-infrastructure`, criada a partir da `main` homologada (`9e12b6c`) mais o commit `67ae15e`, que registra a homologação da 0.3.2. **Worktree local:** `Projeto-Hermes-v04`, ao lado do repositório principal.

**Estado:** implementação concluída nos cinco incrementos; aguardando revisão, CI do Pull Request e merge humano. A `main` não foi alterada.

## Commits recuperáveis

| Commit | Conteúdo |
|---|---|
| `67ae15e` | homologação pós-merge da 0.3.2 (também na branch local `docs/v0.3.2-publicacao`) |
| `8eaadbf` | ADRs e plano |
| v0.4-A a v0.4-D | persistência; identidade (`54ffe52`); ponte (`73f6496`); memória e Git (`3b280ca`) |
| `2e3ba07`, `30cf379` | GitHub; interface |
| `062fe01` | último commit de **código** verificado localmente; os seguintes trazem documentação |

Os checkpoints deste arquivo foram escritos ao final. Durante o desenvolvimento, a recuperação se apoiou nos commits publicados a cada bloco e no plano.

## Retomada

1. `git fetch origin` e `git switch feature/v0.4-infrastructure` (ou um worktree novo; não remova os existentes).
2. Node 22.13 ou superior; `npm ci`; `npm test` (no Windows: 259 aprovados e 2 pulados) e `npm run test:browser` (37).
3. `node scripts/v03-browser-smoke.mjs` com `ATLAS_BROWSER_EXECUTABLE` apontando para o navegador instalado.
4. Ler [[REPORT-V04]], [[SEC-REVIEW-V04]] e [[HANDOFF-V05]].

## Próximo passo

Conferir o CI do Pull Request; revisão independente; com autorização, validar a leitura real do GitHub; merge humano; verificar a `main`; só então criar a tag.

## Pendências de autorização

- Publicar a tag `v0.3.2` (existe só localmente, em `9e12b6c`).
- Usar a credencial real do GitHub para validar as consultas novas.

## Preservação

`recovery/codex-audit-v030` e os worktrees de outros agentes não foram alterados. O worktree `F:/Projetos/Projeto-Hermes-memory` continua listado como `prunable` e não foi removido.
