---
id: CONCURRENCY-ARCH
title: Modelo de concorrência
type: architecture
status: active
authors: [claude]
created: 2026-11-30
related_documents: [ADR-V04-003, PERSISTENCE-ARCH]
---

# Modelo de concorrência

## Envio

`POST /api/hermes/changes` recebe `{opId, epoch, ops}`. Cada operação é `create`, `update` (versão lida e `{antes, depois}` por campo) ou `delete`. A origem é definida pelo servidor.

| Resposta | Quando | O que a interface faz |
|---|---|---|
| `applied` | tudo aplicado | atualiza versões; relê se houve gravação alheia |
| `duplicate` | `opId` já aplicado | relê |
| `conflict` (409) | mesmo campo ou grupo acoplado mudou, ou registro excluído | volta ao servidor; o conflito fica registrado |
| `stale` (409) | o estado foi substituído (`epoch`) | volta ao servidor e avisa |
| `invalid` (422) | quebraria integridade ou formato | volta ao servidor e mostra o motivo |
| 403 ou 404 | papel insuficiente ou projeto sem acesso | volta ao servidor e mostra o motivo |

## Grupos acoplados

| Coleção | Campos |
|---|---|
| nodes | título, descrição, execução, progresso, revisão, aprovação, exigência de revisão, critérios, bloqueio, aviso e histórico de aceite |
| approvals | título, proposta, justificativa, item, decisão, status, motivo, histórico |
| decisions | título, justificativa, status, motivo, data, aprovador, vigência, substituta |
| evidence | título, referência, critério, verificação |

A versão de cada registro só cresce, mesmo após exclusão e recriação. O registro `changes` informa quais campos mudaram desde a versão lida.

## Resolução

"Manter o servidor" encerra o conflito. "Aplicar a minha" refaz **o envio inteiro** sobre as versões atuais, com as mesmas regras de permissão; se um registro foi excluído, não há reaplicação.

## Sincronização

Feita no servidor: uma consulta por Project (pedidos simultâneos compartilham a mesma), cancelada quando ninguém a espera. O `epoch` é lido antes da consulta externa; se o estado for substituído no meio, a resposta é descartada. A aplicação é uma única transação sobre o estado atual.

## Interface

Alterações feitas durante um envio seguem no próximo. Sem conexão, o envio é repetido com o mesmo `opId`, e fechar a aba pede confirmação. A atualização a cada 5 s nunca sobrescreve o que está pendente.

## Limites

- Pendências ficam só na memória da aba: fechá-la sem conexão as perde.
- Depois de um conflito, alterações feitas enquanto o envio recusado estava em trânsito também são descartadas da tela; só o envio recusado fica guardado.
- Não é Event Sourcing: o registro de alterações não reconstrói o estado.
