---
id: EXP-GIT-001
title: Consulta de outra branch com edição local
type: experiment
related_documents: [ADR-GIT-001, TEST-V03]
---

# Consulta de outra branch com edição local

A fixture cria dois commits divergentes e deixa uma edição no worktree ativo. O teste recupera a nota pelo objeto Git da tag, compara snapshots e contribuição e confirma que a branch atual continua sendo main. O diff do histórico usa os commits fixados e o status local continua refletindo a edição não commitada.
