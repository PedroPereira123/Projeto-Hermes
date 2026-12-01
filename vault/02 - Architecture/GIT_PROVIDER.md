---
id: GIT-PROVIDER
title: Contrato do provedor Git local
type: architecture
---

# Contrato do provedor Git local

`resolve` resolve uma referência para o hash completo de um commit. `overview` reúne referência atual, referências disponíveis, grafo, worktrees e status. `tree` lista blobs normais. `read` recupera Markdown por caminho exato. `history` limita a consulta a 50 commits. `compare` fixa as revisões e `patch` lê o diff de caminhos explícitos.

As operações são de leitura e executam o binário Git com argumentos separados. O contrato local é a base para futuros provedores remotos. Referências remotas presentes na cópia local refletem o último fetch conhecido.

## Compatibilidade

A listagem de worktrees tenta `git worktree list --porcelain -z` (Git 2.36 ou posterior) e, em falha, usa o formato por linhas.
