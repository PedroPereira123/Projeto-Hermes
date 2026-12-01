---
id: ADR-V04-009
title: Elevar o Node mínimo para 22.13
type: architectural-decision
status: accepted
authors: [claude]
created: 2026-11-30
related_documents: [ADR-V04-001]
---

# Elevar o Node mínimo de 20.6 para 22.13

## Problema

A linha 20 não recebe mais suporte do projeto Node.js, e a persistência escolhida usa `node:sqlite`, disponível sem flag a partir da 22.13.

## Alternativas

Manter 20.6 exigiria `better-sqlite3` (módulo nativo) ou `sql.js`. Exigir só a 24 cortaria a linha 22, ainda em manutenção.

## Decisão

`engines.node` passa a `>=22.13`. O CI testa 22.13.0, 24 e 26 no Linux e 22.13.0 e 24 no Windows.

## Consequências

Quem usa Node 20 precisa atualizar, inclusive para o modo sem persistência. A linha 22 sai de manutenção em abril de 2027, quando o mínimo deve ser revisto. A mudança consta no CHANGELOG e no relatório da versão.
