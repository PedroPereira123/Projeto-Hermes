---
id: ADR-GIT-001
title: Ler objetos Git preservando o worktree
type: architectural-decision
status: accepted
authors: [codex]
created: 2026-11-30
related_documents: [BRANCH-ARCH, GIT-PROVIDER]
---

# Ler objetos Git preservando o worktree

## Problema

A consulta histórica precisa coexistir com alterações locais e outros worktrees.

## Alternativas

Checkouts temporários acrescentariam trabalho de disco e riscos de concorrência. Uma API remota perderia o funcionamento offline e exigiria credenciais.

## Decisão

Resolver referências com Git local e consultar árvores e blobs pelo hash completo. Usar duas operações distintas de comparação: snapshots e contribuição desde o ancestral comum.

## Consequências

O resultado é verificável pelo hash. Referências remotas refletem a cópia local. A contribuição sinaliza indisponibilidade quando há zero ou múltiplos ancestrais comuns.
