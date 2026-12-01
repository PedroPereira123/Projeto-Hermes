---
id: REVIEW-PACKAGE-V04
title: Pacote para auditoria independente da v0.4
type: audit
status: ready-for-review
authors: [claude]
created: 2026-12-01
related_documents: [REAUDIT-V04, CP-V04-REMEDIATION, SEC-REVIEW-V04, TEST-V04, GH-HOMOLOG-V04, AUTH-ARCH, BRIDGE-ARCH, CONCURRENCY-ARCH]
---

# Pacote para auditoria independente da v0.4

Destinado a quem **não** participou da implementação. Tudo o que está aqui foi produzido pelo Claude, autor da v0.4 e da reauditoria; trate como declarado até conferir.

## Escopo

- PR #10, branch `feature/v0.4-infrastructure`, base homologada `9e12b6c` (`main`, v0.3.2).
- Commits relevantes: v0.4 de `67ae15e` a `4424c6d` (ver `git log 9e12b6c..4424c6d`); operação V04-REMEDIATION de `c4c61c6` a `5432f79` (código) e o commit de documentação seguinte (um commit por bloco do checkpoint). **Commit a auditar: o topo da branch no momento da revisão; o último CI integralmente aprovado de código é o de `5432f79`.**
- Fora do escopo: v0.5, implantação pública, PostgreSQL, escrita no GitHub.

## Alterações arquiteturais a revisar

ADR-V04-001 a 009 em `vault/03 - Decisions/`. Em resumo: SQLite embutido (`node:sqlite`), Node ≥ 22.13, persistência e contas ligadas no `npm start`, autorização por registro no servidor, concorrência otimista por campo, ponte local por consulta longa assinada (Ed25519), leitura Git por `cat-file --batch`.

## Superfícies de ataque, por prioridade

1. **Autorização de alterações** · `server/auth/permissions.mjs`, `server/persistence/repository.mjs` (`applyChanges`, `resolveConflict`), `server/hermes/api.mjs`. É uma lista de regras por coleção e o padrão para quem escreve é permitir. Duas brechas novas apareceram na reauditoria (REM-009 e REM-010). Sugestão: procurar outros campos e coleções não classificados e outros caminhos em que a autorização vê um registro diferente do que é gravado.
2. **Ponte local** · `server/bridge/hub.mjs`, `server/bridge/protocol.mjs`, `bridge/agent.mjs`, rotas `/api/bridge/*` em `server/app.mjs`. Conferir assinatura, repetição, revogação, limites e a lista fechada de operações.
3. **Sessões e contas** · `server/auth/auth.mjs`: limites de tentativa em memória, código de configuração, troca e redefinição de senha.
4. **Leitura de repositórios** · `server/git/local.mjs`, `server/memory/local.mjs`, `paths.mjs`: filtros Git (CLA-AUD-002 parcial), troca de arquivo entre verificação e abertura, segredos (CLA-AUD-003 parcial), modo estrito.
5. **GitHub** · `server/github/*`: consultas e listas longas exercitadas com dados reais na sandbox; conferir a separação entre metadados de observação e versionamento (REM-014: `applyImport`, `isSyncBookkeeping`, `commit` em `server/hermes/sync.mjs`); filtro de repositórios depois da consulta (COD-AUD-006).
6. **Interface** · escape de texto em `dist/features/hermes/view.mjs` e afins; CSP em `server/app.mjs`.

## Achados anteriores e correções

- v0.3: [[CLA-AUDIT-V030]], [[COD-AUDIT-V030]].
- v0.4 (revisão do autor): [[SEC-REVIEW-V04]].
- Reauditoria: [[REAUDIT-V04]], com o inventário REM-001 a REM-014 e a classificação de cada pendência anterior.

## Evidências

| Evidência | Onde | Natureza |
|---|---|---|
| Registro por bloco | [[CP-V04-REMEDIATION]] | declarado pelo autor |
| Execuções do CI | runs 46559650542, 46563931373, 46566130879 (duas tentativas) e as seguintes do PR #10; **falhas relevantes:** 46655231942 (`undefined` no SQLite em Node 22/24) e 46657705002 (REM-001 com EBUSY visível); **aprovado:** 46661136797 (`5432f79`, duas tentativas, 6/6) | **remoto, verificável** |
| Mutações antes e depois | `docs/evidence/v04-remediation/*.tsv` | local, reproduzível |
| Testes de ataque | `tests/v04-security.test.mjs`, `tests/v04-remediation.test.mjs`, `tests/v04-bridge.test.mjs` | local e CI |
| Contrato GraphQL | `tests/helpers/graphql-contract.mjs` | simulado; **não** é validação de esquema |
| Homologação com a API real (somente leitura) | `docs/evidence/v04-remediation/github-real-*.json`, [[GH-HOMOLOG-V04]] | **real**, 2026-12-01; reproduzível com `scripts/github-homologation*.mjs` e uma credencial de leitura |
| Gravações por consulta, antes e depois de REM-014 | `docs/evidence/v04-remediation/rem014-writes-before.json`, `rem014-writes-after.json` | **real**, sandbox; `scripts/sandbox/write-amplification.mjs` (somente leitura, banco temporário) |
| Sandbox real (20 cenários) | `docs/evidence/v04-remediation/sandbox-*.json`, repositórios públicos `hermes-sandbox-a` e `hermes-sandbox-b`, Project privado "Hermes Sandbox — Integration Testing" | **real**; preparação por `scripts/sandbox/prepare.mjs` (credencial administrativa), homologação por `scripts/sandbox/homologate.mjs` (credencial de leitura do Hermes) |

## Instruções de reprodução

Em pastas temporárias. Não use o `~/.hermes` real: a suíte não o usa.

```powershell
git fetch origin; git switch feature/v0.4-infrastructure
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run test:browser
node scripts/meta-audit/mutate.mjs $env:TEMP\mutacoes.tsv
node scripts/meta-audit/vault-links.mjs vault
```

- `npm test` com `CI=1` acrescenta o reporter de progresso e o diagnóstico de processo vivo.
- No Windows, CLA-AUD-001 e 002 são pulados; rode também em Linux.
- Para o Node mínimo: instale 22.13.0 (por exemplo com `fnm`, ou o zip oficial de nodejs.org) e rode `node scripts/test.mjs` com esse executável. Rode também o 24: o Node 26 aceita parâmetros que o 22 e o 24 recusam (run 46655231942).
- Gravações por consulta (REM-014), com uma credencial de leitura: `node --env-file=.env scripts/sandbox/write-amplification.mjs --repeat 3 --out <arquivo>`; para comparar com a versão anterior, `--root <árvore extraída de 5bff398>`.
- O harness de mutação reescreve e restaura arquivos de `server/` e `dist/`: rode com o worktree limpo.

## Pendências que o auditor deve conhecer

- REM-001: travamento intermitente do CI no Windows. Causa provável identificada em 2026-12-01 (hook de limpeza do teste de coexistência removia a pasta antes de fechar o servidor; EBUSY no Windows deixava o servidor escutando) e corrigida no teste; **aberto** até o CI do Windows passar em execuções repetidas. O processo que mantém a pasta em uso por alguns segundos depois do fechamento não foi identificado.
- REM-004: falha intermitente do primeiro acesso, sem causa identificada.
- REM-005: verificado com dados reais na sandbox; não cobertos: responsáveis > 20, campos > 50, iteração, Project de organização, token fine-grained em repositório privado.
- REM-013: item arquivado no Project não vem da API e aparece como "não encontrado".
- REM-014: **corrigido** (consulta sem mudança não grava; sandbox real 67 → 0 linhas por execução). Limites: execuções sem mudança não aparecem no histórico de execuções do modo central; outras sessões abertas veem a hora da conexão da última gravação até recarregar.
- Riscos aceitos e documentados: sem TLS, segundo fator nem cifragem em repouso; limites de tentativa em memória; chaves da ponte em claro no disco.
