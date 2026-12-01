---
id: CP-HERMES-V031
title: Checkpoint da homologação e consolidação v0.3.1
type: checkpoint
status: recorded
authors: [claude]
created: 2026-11-30
base_commit: e833c92052ca8039f344b82042ff3809436ba23a
recoverable_commit: eea406a
related_documents: [REPORT-V031]
---

# Checkpoint da v0.3.1

**Branch:** `release/v0.3.1`, a partir de `audit/v0.3-claude-github-operations` (`f52b9bc`). **Último commit de código:** `eea406a`; os seguintes trazem documentação e a versão.

**Estado:** publicada, com ressalvas ([[REPORT-V031]]). PR #5 mesclado em `fd1f18f`, verificado na `main` e marcado com a tag `v0.3.1`. A v0.4 não foi iniciada.

**Pendente:** integrar a correção de HOM-031-006 e 010 (PR #6); decidir sobre os demais HOM-031 e sobre o trabalho não commitado do worktree do Codex (preservado, apenas local).

## Retomada

1. `git fetch origin --tags`, `git switch main` e `git pull`.
2. `npm ci`, `npm test` (136 aprovados e 2 pulados no Windows) e `npm run test:browser` (22).
3. `node scripts/v03-browser-smoke.mjs` com `ATLAS_BROWSER_EXECUTABLE` apontando para o navegador instalado.
4. Ler "Verificação pós-merge" no relatório.
