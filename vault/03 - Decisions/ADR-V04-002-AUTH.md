---
id: ADR-V04-002
title: Contas locais com sessões revogáveis no servidor
type: architectural-decision
status: accepted
authors: [claude]
created: 2026-11-30
related_documents: [ADR-V04-007, AUTH-ARCH]
---

# Contas locais com sessões revogáveis no servidor

## Problema

A chave local é compartilhada, não identifica quem agiu e não permite revogar um acesso específico.

## Alternativas

OAuth do GitHub exigiria registrar um aplicativo e depender de rede. Um provedor externo contraria o Local First. JWT sem estado não é revogável sem uma lista no servidor.

## Decisão

- Usuários locais; senha com `scrypt` (sal por usuário, parâmetros gravados junto ao hash) e mínimo de 12 caracteres.
- Primeiro acesso por **código de configuração** impresso no terminal: sem ler o terminal do servidor não se cria o proprietário.
- Sessão opaca de 256 bits; o banco guarda só o SHA-256. Cookie `HttpOnly`, `SameSite=Strict`, `Path=/api`. Expiração absoluta de 12 h e por inatividade de 2 h; revogação individual e global.
- CSRF: cabeçalho próprio obrigatório, conferência de `Origin`, `Host` e `Sec-Fetch-Site`, sem CORS.
- Tentativas limitadas por usuário e no total.
- Papéis por projeto: proprietário, administrador, colaborador, observador e agente. Conta de agente não tem login por senha e, nesta versão, não recebe credencial.

## Consequências

Sem recuperação por e-mail: há um comando local (`npm run hermes -- reset-password`). Sem segundo fator. Publicar o sistema na internet continua **não autorizado**.
