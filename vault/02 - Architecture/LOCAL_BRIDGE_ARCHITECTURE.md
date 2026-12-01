---
id: BRIDGE-ARCH
title: Hermes Local Bridge
type: architecture
status: active
authors: [claude]
created: 2026-11-30
related_documents: [ADR-V04-005, ADR-V04-006, SECURITY-V03]
---

# Hermes Local Bridge

## Implementado e preparado

| | Situação |
|---|---|
| Pareamento, assinaturas, consulta longa, lista fechada, revogação, limites, logs | **implementado** e testado em conexão local, no Windows |
| Linha de comando `npm run bridge` | **implementada** e executada com este repositório em modo estrito |
| Ponte e núcleo em máquinas diferentes | **preparado**: a ponte aceita só HTTPS fora do local, mas o núcleo não escuta na rede e não há TLS. **Não testado** |
| Serviço do sistema, atualização automática, instalador | não implementados |

## Fluxo

1. O proprietário gera um código (uso único, 10 minutos).
2. `pair` cria o par Ed25519, envia a chave pública e recebe o ID e a chave pública do núcleo.
3. `run` faz `POST /api/bridge/poll`, anunciando fontes (sem diretórios), e espera até 25 s.
4. O núcleo responde com um pedido assinado; a ponte confere assinatura, dispositivo, validade, repetição, operação, parâmetros e fonte.
5. A ponte executa com a mesma API de memória do servidor e devolve em `POST /api/bridge/result`.

Assinatura das requisições da ponte: método, caminho, horário (±60 s), nonce e SHA-256 do corpo.

## Operações aceitas

`git`, `commits`, `compare`, `change`, `checkpoint`, `catalog`, `document`, `history`. Não existem `initialize`, escrita ou comando. As raízes, exclusões e o modo de confiança vêm **só** da configuração da ponte.

## Limites

| Limite | Valor |
|---|---|
| Corpo do pedido | 16 KiB |
| Resposta | 4 MiB |
| Pedidos pendentes por dispositivo | 8 |
| Pedidos por minuto | 120 (dos dois lados) |
| Execuções simultâneas na ponte | 4 |
| Prazo do pedido | 30 s |

## Riscos e limites

- Um núcleo comprometido pode ler **tudo o que estiver nas raízes autorizadas** e o código das comparações (a comparação cobre o repositório inteiro, menos nomes bloqueados e exclusões), mas não escrever nem executar.
- Os documentos trafegam sem redaction; a ocultação vale para exportações.
- Um cancelamento no núcleo retira o pedido da fila, mas não interrompe o que a ponte já está executando.
- A identidade fica em `identity.json`. Em Unix com modo 600; no Windows vale a permissão da pasta do usuário.
- Dois dispositivos com a mesma fonte: vale o conectado.
