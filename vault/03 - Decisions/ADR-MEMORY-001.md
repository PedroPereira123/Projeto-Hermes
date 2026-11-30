---
id: ADR-MEMORY-001
title: Vault Markdown com índice reconstruível
type: architectural-decision
status: accepted
authors: [codex]
created: 2026-11-30
related_documents: [MEMORY-ARCH, SECURITY-V03]
---

# Vault Markdown com índice reconstruível

## Problema

A documentação técnica precisa funcionar em arquivos locais já usados no Obsidian e permanecer portátil.

## Alternativas

Um banco central de documentos simplificaria algumas consultas, mas exigiria sincronização e duplicaria o conteúdo. A leitura integral em toda consulta seria simples e aumentaria a latência.

## Decisão

Usar Markdown como fonte de verdade, YAML para metadados e índice reconstruível no processo do servidor. Validar o caminho antes de ler e permitir reconciliação explícita.

## Consequências

O primeiro acesso pode ser mais lento. Um reinício perde o cache, preservando os arquivos. O formato suporta uso direto pelo Obsidian.
