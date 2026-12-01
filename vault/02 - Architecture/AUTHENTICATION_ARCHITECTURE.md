---
id: AUTH-ARCH
title: Autenticação e autorização
type: architecture
status: active
authors: [claude]
created: 2026-11-30
related_documents: [ADR-V04-002, ADR-V04-007, SEC-REVIEW-V04]
---

# Autenticação e autorização

## Sessões

`scrypt` (N=32768, r=8, p=1) com sal por usuário. Token de 256 bits; o banco guarda o SHA-256. Cookie `hermes_session`: `HttpOnly`, `SameSite=Strict`, `Path=/api`. Expira em 12 h ou após 2 h sem uso; no máximo 20 por conta. **Sem `Secure`**, porque o servidor só fala HTTP em endereço local. Limite: 5 falhas por usuário em 5 minutos e 30 por minuto no total, em memória.

## Papéis por projeto

| Ação | Proprietário | Administrador | Colaborador | Observador | Agente |
|---|---|---|---|---|---|
| Ler o projeto e a memória | sim | sim | sim | sim | sim |
| Operar registros | sim | sim | sim | não | não |
| Declarar evidência, evento e sessão de agente | sim | sim | sim | não | sim |
| Aprovar, decidir, verificar; alterar ou excluir o que foi aceito | sim | sim | não | não | não |
| Gerir membros | sim | sim | não | não | não |
| Sincronizar projeto conectado e importar CI | sim | sim | sim | não | não |
| Exportar | sim | sim | sim | sim | não |
| Criar contas, importar Project novo, migrar, substituir, backup, ponte | só o proprietário da instância |

**Desde o B1 da v0.5, a autorização é Default Deny** ([[ADR-V05-001]]):
- a tabela única `server/auth/permission-table.mjs` lista, por coleção, quem cria, altera cada campo, faz cada transição de estado (par a par, incluindo a criação) e exclui, com as travas condicionais (selos, dados do GitHub, propriedade da sessão de agente);
- o verificador `server/auth/permissions.mjs` interpreta a tabela;
- o esquema declarado `dist/domain/schema.mjs` define campos e campos aninhados;
- o que não consta da tabela é negado a todos, inclusive ao proprietário;
- nenhuma origem informada dispensa a checagem: só o código interno do servidor (sincronização, importação, restauração, semente) grava sem o verificador, com `SERVER_AUTHORITY`.

A tabela acima resume a regra; a fonte é a tabela única. Ver [[PLAN-V05-B1]] e [[CP-V05-B1]].

Sem associação, o projeto responde 404. Para qualquer papel: solicitações e decisões não são excluídas, históricos só crescem, eventos só recebem acréscimos e dados do GitHub não são editáveis. Evidência `imported` só nasce de importação feita pelo servidor.

## Agentes

A conta de agente existe e tem regras próprias, mas **não há credencial nem rota de entrada para agentes**. Credenciais reais seguem bloqueadas até o G1 integral; as rotas `agents/v1` são do B3.

Desde o B1, o agente:
- declara evidência (não verificada, não importada), eventos `agent_claim` e `operation`, e sessões;
- só altera a sessão que ele mesmo abriu (`ownerAccount`, gravado pelo servidor; R-13).

## Limites

- Sem segundo fator, política de senhas além do tamanho ou recuperação remota.
- ~~Campos de autoria dentro dos registros (`by`, `approver`) ainda são preenchidos pela interface, em geral como "Diretor". A autoria verificável é a do registro `changes`, que guarda a conta.~~

  **Resolvido no B1 (R-03):** o servidor descarta a autoria enviada pelo cliente e grava nome, conta e hora da sessão autenticada nos seguintes campos:
  - `by` e `account` dos eventos;
  - entradas novas de `approvals.history`;
  - `decisions.proposer`, `approver` e `approverAccount`;
  - `evidence.verifiedBy`, `verifiedAt` e `verifiedAccount`;
  - `links.createdBy`;
  - `agentRuns.ownerAccount`.

  Registros anteriores ao B1 mantêm o que tinham.
- A associação `memberships` é a única fronteira: quem lê o arquivo do banco lê tudo.
