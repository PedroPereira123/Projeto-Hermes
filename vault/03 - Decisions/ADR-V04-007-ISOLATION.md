---
id: ADR-V04-007
title: Isolamento por projeto no banco e na autorização
type: architectural-decision
status: accepted
authors: [claude]
created: 2026-11-30
related_documents: [ADR-V04-001, ADR-V04-002]
---

# Isolamento por projeto

## Problema

Registros de projetos diferentes compartilham um mesmo estado em memória.

## Alternativas

Um banco por projeto complicaria o portfólio, o backup e a identidade. Filtrar só na interface não protege as rotas.

## Decisão

- Chaves primárias e estrangeiras **compostas por projeto**: o banco recusa relação entre projetos.
- Leitura, escrita, exportação, conflitos e consultas de memória são filtrados pela associação do usuário. Sem associação, o projeto responde como inexistente.
- A autorização é decidida no servidor; a interface só reflete.

## Consequências

Não é multiempresa: há uma instância, com um proprietário. Quem acessa o arquivo do banco vê tudo.
