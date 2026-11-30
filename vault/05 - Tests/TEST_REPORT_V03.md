---
id: TEST-V03
title: Relatório de testes da v0.3
type: test-report
related_documents: [AUDIT-V03, EXP-GIT-001]
---

# Relatório de testes da v0.3

A base de desenvolvimento `62598fd` passou nos 74 testes da suíte original. Os primeiros testes da v0.3 foram executados antes dos novos provedores e falharam por ausência da implementação. O teste de configuração local também foi executado antes das rotas.

A suíte do incremento cobre a autenticação local, resolução de referências, snapshots, contribuição, Git status, leitura sem checkout, YAML, busca, backlinks, exclusões e proveniência do contexto. As fixtures Git são temporárias e sintéticas.

Para repetir, execute `npm ci` e `npm test`. O teste de interface reproduzível está em `scripts/v03-browser-smoke.mjs` e usa Playwright com Chromium ou Edge. Em ambiente Windows, a conta que executa o servidor precisa ter acesso normal de Git ao worktree.

## Resultados observados

- Base da main: 74 testes, zero falhas.
- Suíte da v0.3: 80 testes, zero falhas. A fixture excluiu a junction de diretório e registrou que o symlink de arquivo exigia uma permissão indisponível na conta Windows.
- Edge headless: sessão, prévia, associação, links, pesquisa histórica, download de contexto, diffs, percurso profundo, aprovação com recarga, troca de projeto, tema e menu móvel.

## Testes conjuntos com a v0.2.1

Executados depois de mesclar a v0.2.1 na branch da v0.3 (`a9fe19f`) e repetidos na `main` depois das duas PRs.

- `npm test`: 120 testes, zero falhas.
- `npm run test:browser`: 21 testes de navegador da v0.2.1, zero falhas.
- `scripts/v03-browser-smoke.mjs` com Edge: percurso completo aprovado. A memória lê documentos de commits; numa junção ainda não commitada, as notas novas do vault não aparecem.
