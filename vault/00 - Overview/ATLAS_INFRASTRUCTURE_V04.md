---
id: ATLAS-INFRA-V04
title: Infraestrutura da v0.4 · persistência, identidade e ponte local
type: overview
status: active
authors: [claude]
created: 2026-11-30
related_documents: [PERSISTENCE-ARCH, AUTH-ARCH, CONCURRENCY-ARCH, BRIDGE-ARCH, PLAN-V04, REPORT-V04]
---

# Infraestrutura da v0.4

Local First, Cloud Optional: tudo roda no computador do usuário, sem serviço externo obrigatório.

```
navegador ── sessão (cookie) ──▶ servidor Hermes ── SQLite (~/.hermes/hermes.db)
                                      │  ├─ GitHub (somente leitura)
                                      │  └─ vault e Git deste computador
ponte local ── conexão que ela abre ──┘  (vault e Git de onde a ponte roda)
```

## Fontes da verdade

| Informação | Autoridade |
|---|---|
| Dados operacionais externos | GitHub |
| Memória técnica | Git e Markdown ([[ADR-LOCAL-FIRST-001]]) |
| Memória estratégica | Notion, só por referência |
| Estado operacional do Hermes, contas, permissões, histórico de alterações | banco do Hermes |
| Índice documental | derivado e reconstruível; não é gravado no banco |

Nota de 2026-12-01: na v0.5, o Notion passa a ser a fonte primária da documentação formal dos projetos, e o vault a memória operacional ([[ADR-V05-004]]). Esta tabela descreve a v0.4.

## Os dois modos

| | Central (padrão do `npm start`) | Navegador (`ATLAS_PERSISTENCE=off` ou servidor estático) |
|---|---|---|
| Onde fica o estado | SQLite no servidor | `localStorage` |
| Identidade | contas e sessões | nenhuma (chave local em GitHub real ou memória) |
| Concorrência | versão por registro e conflitos | vale a última gravação |
| Ponte local | disponível | indisponível |

No modo central o navegador guarda apenas preferências visuais e a associação de fonte documental. Os dados antigos do `localStorage` não são apagados nem sobrescritos.

## Configuração

| Variável | Uso |
|---|---|
| `ATLAS_DATA_DIR` | pasta do banco; padrão `~/.hermes` no `npm start` |
| `ATLAS_PERSISTENCE` | `off` volta ao modo do navegador |
| `ATLAS_MEMORY_BINDINGS` | repositórios autorizados no servidor ou na ponte; `trust: "strict"` para repositórios não confiáveis |
| `HERMES_BRIDGE_DIR` | identidade e log da ponte; padrão `~/.hermes-bridge` |

Comandos: `npm start`, `npm run bridge -- pair <url> <código>`, `npm run bridge -- run`, `npm run hermes -- backup | restore <arquivo> | reset-password <usuário>`.

## O que não está implantado

Acesso por outros aparelhos, hospedagem, TLS, adaptador PostgreSQL, GitHub App, webhooks e qualquer escrita externa.
