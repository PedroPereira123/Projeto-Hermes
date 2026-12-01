---
id: PLAN-V04
title: Plano de implementação da v0.4
type: plan
status: active
authors: [claude]
created: 2026-11-30
base_commit: 9e12b6c1f6457e5ec421bd9621f477561fa2370a
branch: feature/v0.4-infrastructure
related_documents: [ADR-V04-001, ADR-V04-003, ADR-V04-005, CP-HERMES-V04]
---

# Plano da v0.4

Base: `main` homologada (`9e12b6c`) mais o commit que registra a homologação da 0.3.2. Cada incremento termina com testes, commit, checkpoint e push. Teste antes do código.

| Incremento | Entregas | Módulos | Testes |
|---|---|---|---|
| A · Foundation | esquema, migrações, repositório, conjunto de alterações, controle otimista, importação, backup | `dist/domain/changes.mjs`, `server/persistence/` | `tests/v04-persistence`, `v04-concurrency`, `v04-migration` |
| B · Identity | usuários, sessões, papéis, isolamento, rotas `/api/hermes/*` | `server/auth/`, `server/hermes/` | `tests/v04-auth` |
| C · Local Bridge | pareamento, assinaturas, consulta longa, lista fechada, revogação | `server/bridge/`, `bridge/` | `tests/v04-bridge` |
| D · Memory e Git | `cat-file --batch`, orçamento e cancelamento, modo estrito, redaction, proveniência, `rev-list`, paginação | `server/git/`, `server/memory/`, `dist/domain/redact.mjs` | `tests/v04-memory-git`, benchmark |
| E · Integração | sincronização no servidor, paginação do GitHub, evidências do CI, transferência de Issue, interface, documentação | `server/hermes/`, `server/github/`, `dist/ui/` | `tests/v04-github`, `e2e/hermes.spec.mjs` |

Regras: IDs e rotas preservados; regras de negócio em `dist/domain/`; GitHub somente leitura; nenhuma dependência de execução nova; `main` intocada.
