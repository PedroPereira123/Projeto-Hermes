---
id: HANDOFF-COD-AUDIT-V030
title: Handoff da auditoria cruzada v0.3.0 — Frente A
type: handoff
status: recorded
authors: [claude]
created: 2026-11-30
related_documents: [COD-AUDIT-V030, COD-AUDIT-TESTS-V030, CP-COD-AUDIT, HANDOFF-CLA-AUDIT-V030]
---

# Handoff da auditoria cruzada v0.3.0 — Frente A

Branch `audit/v0.3-claude-github-operations`, a partir de `e833c92`. Sem merge, sem alteração de versão, sem início da v0.4.

## Arquivos alterados

| Arquivo | Mudança | Compartilhado |
|---|---|---|
| `server/app.mjs` | sessões: limpeza, limite de 20, `DELETE /api/session`, relógio injetável | **sim** — núcleo do servidor, mudança mínima e isolada nas funções de sessão |
| `dist/app.mjs` | `syncAll` na atualização automática; escuta do evento `storage` | **sim** — duas inserções pontuais |
| `server/github/provider.mjs` | `parentHidden` em `restrictRepositories` | não |
| `dist/domain/sync.mjs` | estados de PR; pai oculto | não |
| `dist/domain/autosync.mjs` | `syncAll` | não |
| `dist/ui/panel.mjs` | aviso de pai oculto; texto de PRs | não |
| `e2e/atlas.spec.mjs` | teste de duas abas (acrescentado ao final) | sim (arquivo de testes comum) |
| `tests/claude-github-audit-v030.test.mjs`, `tests/claude-github-audit-ui.test.mjs` | novos | não |
| `vault/05`, `06`, `09`, `10` — arquivos `CODEX_*` | novos | não |

Não foram alterados `package.json`, lockfile, documentos da raiz, `vault/INDEX.md` nem os documentos da auditoria da Frente B.

## Conflitos previsíveis

- Branch criada depois do merge do PR #4: não há sobreposição com `audit/v0.3-claude-memory-branch-intelligence`.
- Uma branch futura que mexa em `createApp` deve preservar a assinatura `createApp(config, {fetch, now})`.
- A interface ainda não tem botão de encerrar sessão; a rota existe e está testada.

## Trabalho do Codex

A branch local `audit/v0.3-codex-github-operations` não tem commits além de `ab647eb` e não está no GitHub. O worktree em `C:\Users\Pichau\.codex\worktrees\hermes-audit-codex\Projeto-Hermes` não pôde ser lido (acesso negado nesta sessão). Antes de remover esse worktree, verifique `git status` nele. Se houver alterações, preserve-as em um commit ou stash e compare com esta branch.

## Testes conjuntos necessários antes do merge

1. `npm ci && npm test` (134), `npm run test:browser` (22) e `node scripts/v03-browser-smoke.mjs` no Windows com Edge.
2. Servidor com `ATLAS_GITHUB_MODE=readonly` e `ATLAS_MEMORY_BINDINGS` ao mesmo tempo, com o Project pessoal de teste e PAT `read:project`, só leitura: importar, ressincronizar, abrir a memória, encerrar a sessão pela rota.
3. Duas abas abertas durante uma sincronização automática.

## Consolidação documental

Somar à proposta única de [[HANDOFF-CLA-AUDIT-V030]], aplicada por um só agente:

- `SECURITY.md`: sessões locais limitadas a 20, expiração em 8 h com limpeza e encerramento por `DELETE /api/session`; filtro de repositórios aplicado depois da consulta (a restrição na origem depende do escopo do token); rascunhos não são filtrados por repositório.
- `GITHUB_INTEGRATION.md` e `DATA_MODEL.md`: estados de PR (mesclado = executada; fechado sem merge = cancelada) e a tabela de fonte da verdade por campo de [[COD-AUDIT-V030]].
- `docs/V021_RELEASE_REPORT.md` ou o relatório da v0.3: a sobrescrita entre abas passou a ser mitigada; continua valendo a última gravação.
- Marcar CLA-AUD-011 como resolvido nesta branch, sem editar o relatório da Frente B.

## Recomendações para a v0.4 (sem implementar agora)

- Persistência central com controle de versão por registro, que resolve COD-AUD-004 e COD-AUD-007.
- Botão de encerrar sessão na interface e expiração por inatividade.
- Códigos HTTP explícitos para `cancelled` e `bad_response` (COD-AUD-005).
- Homologação real dos casos pendentes da v0.2.1, com PAT fine-grained restrito aos repositórios, que autoriza na origem (COD-AUD-006).
- Verificar o efeito de transferência de Issue sobre o `node_id` e o vínculo local.
- Execução da suíte em Node 20.6 no CI.
