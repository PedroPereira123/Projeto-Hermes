---
id: PERSISTENCE-ARCH
title: Arquitetura de persistência
type: architecture
status: active
authors: [claude]
created: 2026-11-30
related_documents: [ADR-V04-001, ADR-V04-004, ADR-V04-008, CONCURRENCY-ARCH]
---

# Arquitetura de persistência

## Módulos

| Módulo | Papel |
|---|---|
| `server/persistence/schema.mjs` | migrações numeradas e referências entre coleções |
| `server/persistence/repository.mjs` | único código com SQL das coleções; transações, versões, conflitos, backup |
| `server/persistence/migration.mjs` | prévia, quarentena e importação de estados e backups |
| `dist/domain/changes.mjs` | diferença e mesclagem, puras, usadas por navegador e servidor |

## Modelo

Cada coleção do domínio ([DATA_MODEL.md](../../DATA_MODEL.md)) tem uma tabela `c_<coleção>`: `project_id`, `key`, `version`, `pos`, `body` (JSON), autor e data. A chave primária é `(project_id, key)`. IDs não mudam; dependências usam `origem|destino|fonte` e integrações `projeto|fonte`.

Colunas de referência têm chave estrangeira **composta com o projeto** e verificação no fim da transação: pai do nó, extremos de dependência interna, item e decisão de uma solicitação, item e documento de uma evidência, e item de vínculo, sessão de agente e marco. As demais regras (ciclos, estados, referências em listas) continuam em `validate()`: um envio que **crie** um problema novo é recusado.

Tabelas de apoio: `workspace` (identidade e revisão), `changes`, `operations`, `conflicts`, `imports`, `quarantine`, `users`, `sessions`, `memberships`, `security_log`, `devices`, `bridge_activity`, `keys`, `sync_state`.

## Esquema e recuperação

`PRAGMA user_version` guarda a versão (hoje 3: estado, identidade, ponte e sincronização). Cada migração roda em transação; um banco existente é copiado antes; um banco mais novo é recusado. WAL com `synchronous = FULL`. Cópias com `VACUUM INTO`, conferidas com `integrity_check`.

## Migração dos dados existentes

Prévia → quarentena do que quebraria a integridade (com propagação) → aplicação em uma transação identificada pelo SHA-256. Projeto existente é mantido; substituir é explícito e gera cópia. O que o leitor do Atlas já recusava (ciclo hierárquico, ID repetido, relação entre projetos, identificador inseguro, versão desconhecida) continua recusando o arquivo inteiro.

## Limites

- Um processo escritor. A validação de cada envio relê os projetos afetados: o custo cresce com o tamanho deles (medidas em [[TEST-V04]]).
- `security_log`, `changes`, `operations` e conflitos resolvidos não têm expurgo. `bridge_activity` guarda as últimas 2.000 linhas.
- O arquivo não é cifrado; inclui os dados importados e a chave privada do núcleo usada pela ponte.
- PostgreSQL não foi implementado.
