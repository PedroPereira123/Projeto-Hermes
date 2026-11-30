---
id: HANDOFF-CLA-AUDIT-V030
title: Handoff da auditoria cruzada v0.3.0 (Claude)
type: handoff
status: recorded
authors: [claude]
created: 2026-11-30
related_documents: [CLA-AUDIT-V030, CLA-AUDIT-TESTS-V030, CP-CLA-AUDIT, HANDOFF-V021]
---

# Handoff da auditoria cruzada v0.3.0

Branch: `audit/v0.3-claude-memory-branch-intelligence`, a partir de `ab647eb`. Sem merge na `main`, sem alteração de versão.

## Arquivos alterados

| Arquivo | Natureza | Compartilhado com o Codex? |
|---|---|---|
| `server/git/local.mjs` | correção (CLA-AUD-001, 002, 005, contagem `restricted`) | não |
| `server/memory/paths.mjs` | política de nomes sensíveis e `excluded()` | não |
| `server/memory/local.mjs` | exclusões e snapshot commitado | não |
| `server/memory/api.mjs` | exclusões e contagem `restricted` | não |
| `dist/features/v03/branch-view.mjs` | aviso de alterações ocultadas | não |
| `dist/domain/branch-memory.mjs` | `restricted` no resumo/manifesto de exportação | não |
| `scripts/v03-browser-smoke.mjs` | base do smoke pós-merge | não |
| `tests/claude-audit-v030.test.mjs` | novo | não |
| `vault/05`, `06`, `09`, `10` — arquivos `CLAUDE_*` | novos | não |

Não foram alterados `server/app.mjs`, `dist/app.mjs`, `package.json`, lockfile, provedor GitHub, documentos da raiz nem `vault/INDEX.md`.

## Conflitos previsíveis

- `server/app.mjs`: nenhum patch desta frente. Se o Codex alterar o tratamento de erros, confirmar que erros com `status` continuam retornando o código da memória (404/409/413/415/422).
- `safePath` passou a recusar extensões de material de chave. Se o Codex reutilizar `paths.mjs` em outro fluxo, considerar o novo comportamento.
- `vault/INDEX.md`: os novos documentos não foram adicionados ao índice para evitar edição simultânea. Sugestão de linha: `- [[CLA-AUDIT-V030|Auditoria cruzada da v0.3.0]]`.

## Itens para o Codex (núcleo do servidor)

- CLA-AUD-011: limpeza de sessões expiradas e rota de encerramento de sessão.

## Proposta única de consolidação documental

Aplicar em uma só alteração, por um único agente, após as duas auditorias:

1. `.env.example` — acrescentar bloco comentado:

   ```
   # Opcional: memória local (Atlas Memory). JSON com até 20 fontes; só escuta em 127.0.0.1.
   # Exemplo: {"hermes":{"directory":"E:/Projetos/Projeto-Hermes","projects":["atlas"],"roots":["vault"],"exclude":[],"includeUncommitted":false}}
   ATLAS_MEMORY_BINDINGS=
   ```

2. `ROADMAP.md` — substituir "Notion real" como prioridade por: "Local First, Cloud Optional: vault Markdown por projeto como memória técnica primária; Notion restrito a referências estratégicas por link, sem sincronização de conteúdo; API do Notion somente após persistência central e autenticação."
3. `SECURITY.md` e `vault/02 - Architecture/SECURITY_MODEL.md` — registrar: consultas Git neutralizam `log.showSignature`, filtros (relidos a cada status), diff externo e textconv; nomes de material de chave e `*.env` são bloqueados em todos os caminhos, com contagem do que foi ocultado; exclusões não diferenciam caixa; não há redaction de conteúdo.
4. `vault/02 - Architecture/GIT_PROVIDER.md` — compatibilidade com Git anterior a 2.36 na listagem de worktrees.

## Requisitos sugeridos para a v0.4

- Leitor de blobs em lote (`git cat-file --batch`) com orçamento total de tempo e cancelamento (CLA-AUD-008).
- Commits exclusivos por `rev-list base..destino` na API, em vez de janela de 50 (CLA-AUD-009).
- Proveniência explícita no modo commitado: estado do worktree separado e data do commit (CLA-AUD-013).
- Aviso de contribuição indisponível em todas as abas (CLA-AUD-014); 409 na inicialização com pai inexistente (CLA-AUD-010).
- Modo estrito para repositórios não confiáveis, sem leitura do worktree (risco residual de CLA-AUD-002).
- Testes de navegador e de caminhos em Windows real (Edge, junctions, UNC).
