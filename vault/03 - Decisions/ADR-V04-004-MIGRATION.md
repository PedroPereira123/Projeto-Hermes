---
id: ADR-V04-004
title: Migração explícita do localStorage, com prévia e sem apagar a origem
type: architectural-decision
status: accepted
authors: [claude]
created: 2026-11-30
related_documents: [PERSISTENCE-ARCH, ADR-V04-008]
---

# Migração explícita do localStorage

## Problema

Os dados existentes estão em navegadores e em backups exportados.

## Alternativas

Migrar sozinho no primeiro acesso esconderia perdas e misturaria a demonstração com dados do usuário.

## Decisão

- Entrada: o estado deste navegador ou um arquivo de backup (v0.1 a v0.3.2).
- **Prévia obrigatória**: contagens por projeto, registros incompatíveis com o motivo e projetos que já existem.
- Aplicação em uma transação, identificada pelo SHA-256 do conteúdo: repetir não duplica.
- Projeto existente é **mantido** por padrão; substituir exige escolha explícita do proprietário e gera backup do banco antes.
- Registros que quebrariam a integridade referencial vão para a **quarentena**, com o conteúdo original; nada é descartado em silêncio.
- Identificadores são preservados. A fonte original nunca é apagada.
