---
id: ADR-V04-005
title: Ponte local iniciada pelo dispositivo, com assinaturas Ed25519
type: architectural-decision
status: accepted
authors: [claude]
created: 2026-11-30
related_documents: [BRIDGE-ARCH, ADR-V04-006]
---

# Ponte local iniciada pelo dispositivo

## Problema

Um núcleo hospedado fora da máquina não alcança o disco nem os worktrees do usuário.

## Alternativas

Expor o servidor local por túnel abriria uma entrada para a máquina. Enviar os repositórios à nuvem contraria o Local First. WebSocket exigiria dependência ou uma implementação própria do protocolo.

## Decisão

- A ponte **abre a conexão** (consulta longa por HTTP) e nunca escuta porta.
- Pareamento por código de uso único emitido pelo proprietário. A ponte gera um par Ed25519 e fixa a chave pública do núcleo; o núcleo guarda a chave pública do dispositivo.
- Cada requisição da ponte é assinada (método, caminho, horário, nonce e hash do corpo), com proteção contra repetição. Cada pedido do núcleo é assinado, e a ponte confere antes de executar.
- Operações são uma **lista fechada de leitura**: as rotas da memória, sem `initialize`. O pedido leva o identificador da fonte, nunca um caminho absoluto nem um comando.
- Raízes autorizadas ficam **na configuração da ponte**. O núcleo não as amplia.
- Limites de tamanho, taxa, concorrência e tempo; registro de atividade dos dois lados; a revogação vale na requisição seguinte.
- Fora do endereço local, a ponte só aceita HTTPS.

## Consequências

Funciona e é testada em conexão local. O uso com um núcleo remoto está **preparado, não implantado**: depende de hospedagem com TLS, não autorizada.
