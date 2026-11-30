---
id: CLA-AUDIT-TESTS-V030
title: Testes da auditoria cruzada da v0.3.0 (Claude)
type: test-report
status: recorded
authors: [claude]
created: 2026-11-30
base_commit: ab647ebfd939f529785102eae58eacf20ea2ed5f
related_documents: [CLA-AUDIT-V030, TEST-V03, CP-CLA-AUDIT]
---

# Testes da auditoria cruzada da v0.3.0

Resultados **observados nesta auditoria**. Os números do relatório anterior ([[TEST-V03]]) não foram reaproveitados.

## Ambientes

| Ambiente | Node | npm | Git | Navegador |
|---|---|---|---|---|
| A — VM Linux na máquina do usuário (clone independente) | 22.23.5 | 10.9.9 | 2.34.1 | indisponível (download bloqueado pela allowlist) |
| B — ambiente Linux de nuvem (clone independente) | 22.23.5 | — | 2.43.0 | Chromium (Chrome for Testing 158) |

Os dois clones partiram do GitHub em `ab647ebfd939f529785102eae58eacf20ea2ed5f`. Nenhum `.env` foi copiado; nenhum token foi usado.

## Baseline (antes de qualquer alteração)

| Comando | A (Git 2.34) | B (Git 2.43) |
|---|---|---|
| `npm ci` | ok | ok |
| `npm test` | 119/120 — falha `Git resolve referências e compara contribuições sem checkout` (CLA-AUD-005) | 120/120 |
| `npm run test:browser` (`ATLAS_BROWSER=chrome`) | não executado | 21/21 |
| `node scripts/v03-browser-smoke.mjs` | não executado | **falha**: `A · vault/INDEX.md` não aparece (CLA-AUD-007) |

O smoke exige `ATLAS_PLAYWRIGHT_MODULE=node_modules/playwright/index.mjs` e `ATLAS_BROWSER_EXECUTABLE` quando o pacote `playwright` não está resolvível pelo nome; no ambiente B foi usado `/opt/pw-browsers/chromium`.

## Regressões novas

`tests/claude-audit-v030.test.mjs` — 6 testes com repositórios temporários e marcadores sintéticos:

| Teste | Base `ab647eb` (A) | Após correção (A e B) |
|---|---|---|
| CLA-AUD-001 showSignature/gpg.program | falha | passa |
| CLA-AUD-002 filtro tardio no status | falha | passa |
| CLA-AUD-003 chave/.env fora do vault | falha | passa |
| CLA-AUD-004 exclusão sem distinção de caixa | falha | passa |
| CLA-AUD-005 worktree list sem `-z` | falha (só reproduz em Git < 2.36) | passa |
| CLA-AUD-006 nota removida no snapshot commitado | falha | passa |

## Resultado final (branch de auditoria)

| Comando | A (Git 2.34) | B (Git 2.43) |
|---|---|---|
| `npm test` | 126/126 | 126/126 |
| `npm run test:browser` | não executado | 21/21 |
| `node scripts/v03-browser-smoke.mjs` | não executado | passa |

## Sondagens exploratórias (não versionadas)

Executadas com scripts temporários fora do repositório:

- **Fronteira HTTP:** sem cabeçalho → 403; origem divergente → 403; cookie forjado → 401; `initialize` via GET → 404; projeto alheio → 404; corpo de 20 KB → 413; 11 chaves erradas → a 11ª recebe 429.
- **Caminhos em `document` e `history`:** `../`, `vault/../`, `vault\..\`, `/etc/passwd`, `C:/…`, UNC com `\\` e `//`, `vault/./`, `vault//`, `VAULT/`, espaço ou ponto final, `con.md`, `.obsidian` → 404. `vault/%2e%2e/top.md` → tratado como caminho literal inexistente.
- **Referências:** `main~1`, `main^`, `@{-1}`, `HEAD:arquivo`, `-n`, `main..HEAD`, `*.lock`, 300 caracteres → 400.
- **Estado do repositório:** HEAD, status e bytes do índice idênticos antes e depois de catálogo, comparação e visão Git. Observação de método: o `git status` do próprio oráculo pode reescrever o índice (entradas "racy" ou configuração global diferente); por isso a verificação compara bytes sem chamadas do oráculo no intervalo.
- **Comparações (oráculo Git):** snapshot e contribuição em ambos os sentidos coincidem com `git diff --name-status -z --find-renames`; ahead/behind coincidem com `rev-list --left-right --count`; criss-cross com 2 merge-bases e histórico órfão → `from: null`; binário com estatística nula; conteúdo Unicode igual a `git show`.
- **Symlinks:** arquivo e diretório apontando para fora do repositório não aparecem no catálogo nos modos commitado e worktree; conteúdo externo não aparece na resposta.
- **Volume** (ambiente B, uma execução):

| Notas | Worktree 1ª / 2ª | Commitado 1ª / 2ª | Revisão histórica | Truncado |
|---|---|---|---|---|
| 100 | 80 / 17 ms | 368 / 21 ms | 297 ms | não |
| 500 | 264 / 60 ms | 1.738 / 65 ms | 1.513 ms | não |
| 1.000 | 384 / 100 ms | 3.667 / 122 ms | 3.225 ms | não |
| 1.200 | 349 / 100 ms | 3.856 / 141 ms | 3.455 ms | sim (1.000) |

- **YAML:** bomba de aliases e `__proto__` → aviso de frontmatter inválido, sem poluição de protótipo.
- **Inicialização:** pasta vazia → cria; não vazia, symlink, pai com symlink → recusa; pai inexistente → 500 genérico (CLA-AUD-010).

## Não executado

- Edge e testes de navegador na máquina do usuário (download de navegador bloqueado).
- Junctions, letras de drive e UNC em sistema de arquivos Windows real.
- Cancelamento de requisição em meio a consulta Git, Git ausente e repositório corrompido (avaliados apenas por inspeção: erros viram 422 genérico).
- Acessibilidade física e WCAG integral.
