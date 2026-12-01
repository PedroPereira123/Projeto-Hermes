---
id: ADR-V04-001
title: SQLite embutido como persistência central da v0.4
type: architectural-decision
status: accepted
authors: [claude]
created: 2026-11-30
related_documents: [ADR-V04-003, ADR-V04-008, ADR-V04-009, PERSISTENCE-ARCH, ADR-LOCAL-FIRST-001]
---

# SQLite embutido como persistência central da v0.4

## Problema

O estado operacional vive no `localStorage`: um navegador, sem transações, sem controle de versão e com espaço limitado (COD-AUD-004 e COD-AUD-007).

## Alternativas

| Critério | SQLite via `node:sqlite` | PostgreSQL próprio | Supabase (PostgreSQL e Auth) |
|---|---|---|---|
| Custo | zero | zero local; pago se hospedado | plano gratuito limitado; depois pago |
| Portabilidade | um arquivo | dump e restore | autenticação presa ao fornecedor |
| Segurança | sem porta de rede; protegido pelo sistema de arquivos | serviço, senha e porta a administrar | dados fora da máquina |
| Complexidade e manutenção | nenhuma dependência nova | instalar e atualizar um servidor | conta, chaves e rede |
| Ambiente existente | funciona nesta máquina e no CI | não há PostgreSQL nem Docker nesta máquina | exige internet |
| Vários dispositivos | pelo servidor Hermes, um escritor | nativo | nativo |

`better-sqlite3` e `sql.js` evitariam elevar o Node, mas trariam compilação nativa ou um banco inteiro em memória.

## Decisão

SQLite embutido (`node:sqlite`), atrás do módulo `server/persistence/`. O restante do sistema não escreve SQL. PostgreSQL continua sendo a opção preferida para uma implantação central, **que não existe nesta versão**; o adaptador PostgreSQL **não foi implementado**. Supabase não é dependência.

O banco guarda estado operacional, usuários, permissões, registro de alterações e metadados de sincronização. Não substitui Git nem o vault: o índice documental continua reconstruível.

## Consequências

- Exige Node 22.13 ou superior ([[ADR-V04-009]]). No Node 22 o módulo emite `ExperimentalWarning`.
- Um processo escritor. Para um núcleo central com várias instâncias será preciso o adaptador PostgreSQL.
- O arquivo não é cifrado pelo Hermes.
