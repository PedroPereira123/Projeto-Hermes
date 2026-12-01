---
id: ADR-LOCAL-FIRST-001
title: Local First, Cloud Optional
type: architectural-decision
status: accepted
authors: [claude]
created: 2026-11-30
related_documents: [STRATEGIC-POLICY, MEMORY-ARCH, SECURITY-V03, HANDOFF-CLA-AUDIT-V030]
---

# Local First, Cloud Optional

## Problema

O roadmap indicava "Notion real" como próximo passo, em conflito com a política do vault, que trata o Notion apenas como referência externa (CLA-AUD-015).

## Alternativas

Sincronizar conteúdo com o Notion exigiria credenciais, resolução de conflitos e persistência central, que não existem. Duplicar a documentação nas duas ferramentas criaria duas fontes da verdade.

## Decisão

- **Memória técnica primária:** Markdown versionado no repositório de cada projeto, compatível com o Obsidian. O Atlas o lê em somente leitura.
- **Memória estratégica:** Notion. O vault registra título, URL e relação em `strategic_references`; o conteúdo não é copiado nem sincronizado.
- **Nuvem opcional:** nenhum serviço externo é necessário para usar o Atlas. A integração com o GitHub continua opcional e somente leitura.
- A API do Notion só será considerada depois de persistência central e autenticação.

## Consequências

A documentação técnica funciona sem rede e acompanha o histórico do Git. A consolidação no Notion é uma atualização manual e autorizada, feita a partir de um resumo exportado e revisado. O Obsidian não é dependência: qualquer editor de Markdown serve.
