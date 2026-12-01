---
id: ADR-V04-003
title: Controle otimista por registro, com mesclagem por campo
type: architectural-decision
status: accepted
authors: [claude]
created: 2026-11-30
related_documents: [CONCURRENCY-ARCH, ADR-V04-001]
---

# Controle otimista por registro, com mesclagem por campo

## Problema

Entre abas e sessões vale a última gravação.

## Alternativas

Bloqueio pessimista exige liberar travas abandonadas. Rejeitar qualquer versão antiga gera conflito entre campos independentes. CRDT e Event Sourcing integral excedem a necessidade comprovada.

## Decisão

O cliente envia um **conjunto de alterações**: por registro, a versão lida e, por campo, o valor anterior e o novo. O servidor aplica tudo em uma transação:

1. versão igual: aplica;
2. versão diferente: aplica o campo cujo valor atual ainda é o anterior; ignora o que já tem o valor novo; o resto é conflito;
3. **campos acoplados** (texto, execução, revisão e aceite de um nó; status e decisão de uma solicitação) formam um grupo: mudança concorrente em qualquer um deles conflita, para que um aceite nunca se aplique a um trabalho que o autor não viu;
4. qualquer conflito desfaz a transação inteira e grava um registro de conflito com os três valores.

Cada estado tem uma identidade (`epoch`); alterações pedidas a um estado substituído são recusadas. Cada envio tem um `opId`; repetir não duplica. O histórico de eventos é só de acréscimo. O registro de alterações guarda autor, origem, versões, campos e data; não é Event Sourcing.

## Consequências

A resolução é manual: descartar a própria alteração ou reaplicá-la sobre a versão atual.
