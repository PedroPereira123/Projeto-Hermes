---
id: CP-HERMES-V03
title: Checkpoint de execução da v0.3
type: checkpoint
status: recorded
authors: [codex, claude]
created: 2026-11-30
recoverable_commit: ff67e13641966d3455a6ad115bfcbcdc0d4f2547
related_documents: [HANDOFF-V021, REPORT-V03, TEST-V03]
---

# Checkpoint de execução da v0.3

**Projeto:** Hermes. **Agente:** Codex. **Objetivo:** entregar memória Markdown e comparação Git e integrá-las à estabilização 0.2.1. Concluído na versão 0.3.0.

## Evidência recuperável

O commit acima é o merge da v0.3 na `main` (PR #2). Ele contém a estabilização 0.2.1, o índice local, a biblioteca, o provedor Git, as telas de comparação e o vault. O primeiro incremento isolado da v0.3 é `d0fc109`, e a junção com a 0.2.1, com os conflitos resolvidos, é `a9fe19f`. Verifique as referências que contêm o commit pelo painel da nota ou com `git branch --contains ff67e13`. Uma referência remota local é evidência da última atualização conhecida.

## Retomada

Atualize a `main`, instale as dependências com `npm ci`, rode `npm test` e `npm run test:browser` e configure o vínculo indicado em [[ATLAS-MEMORY-V03]]. Novas etapas começam em uma branch própria a partir da `main`.

## Estado de execução

A integração seguiu [[INTEGRATION-V03]]: a v0.2.1 foi mesclada na branch da v0.3, os testes conjuntos passaram e as duas PRs foram aprovadas e mescladas pelo responsável humano. Não há trabalho em andamento. As evidências observadas ficam em [[TEST-V03]].
