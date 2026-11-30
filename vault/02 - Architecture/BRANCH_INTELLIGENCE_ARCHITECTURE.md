---
id: BRANCH-ARCH
title: Arquitetura da comparação Git
type: architecture
related_documents: [ADR-GIT-001, GIT-PROVIDER]
---

# Arquitetura da comparação Git

A interface distingue referências locais, referências remotas conhecidas e tags. Os pais armazenados no commit definem os vínculos da topologia. A listagem exibe a branch atual, HEAD, worktrees e mudanças locais autorizadas.

Snapshots comparam os dois commits resolvidos. Contribuição parte do ancestral comum único. Sem um ancestral comum único, o modo contribuição informa a indisponibilidade. A comparação registra os commits de origem e de destino, contagens, renomeações e estatísticas. Memory Diff analisa frontmatter e seções a partir do texto de cada revisão. A classificação temática inicial também usa convenções de caminho.
