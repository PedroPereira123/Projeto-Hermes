---
id: CP-HERMES-V032
title: Checkpoint da v0.3.2
type: checkpoint
status: recorded
authors: [claude]
created: 2026-11-30
base_commit: b40472a25a02516c698c380b188c2e8b65cc4ae1
recoverable_commit: eb97029
related_documents: [REPORT-V032, REVIEW-CODEX-V032]
---

# Checkpoint da v0.3.2

**Branch:** `release/v0.3.2-stabilization-ci`, a partir de `b40472a`. **Commit verificado pela primeira CI completa:** `eb97029`; os seguintes trazem documentação, a versão e o ajuste do gatilho do workflow.

**Estado:** integrada pelo PR #9 (`9e12b6c`) e homologada na `main`, com as ressalvas de [[REPORT-V032]]. Tag `v0.3.2` local, aguardando autorização para publicação. A retomada abaixo é histórica.

**Trabalho do Codex:** `recovery/codex-audit-v030` (`929000e`), só para consulta. O worktree original está intacto; os logs de `.audit/` são apenas locais.

## Retomada

1. `git fetch origin` e `git switch release/v0.3.2-stabilization-ci`.
2. `npm ci`, `npm test` (no Windows: 167 aprovados e 2 pulados) e `npm run test:browser` (28).
3. `node scripts/v03-browser-smoke.mjs` com `ATLAS_BROWSER_EXECUTABLE` apontando para o navegador instalado.
4. Seguir "Depois do merge" no relatório.
