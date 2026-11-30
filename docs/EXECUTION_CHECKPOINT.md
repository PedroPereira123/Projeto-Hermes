# Checkpoint de execução · v0.2.1

- **Branch:** `release/v0.2.1-stabilization` (criada de `main` em `62598fd`)
- **Último commit recuperável:** use `git log -1`; baseline `62598fd`
- **Objetivo:** estabilizar a v0.2 conforme a especificação v0.2.1, sem escrita no GitHub, sem Notion real e sem merge na main
- **Concluído:** bloco A
- **Em andamento:** bloco B
- **Próximos:** C → H (ver V021_BACKLOG.md)
- **Testes:** baseline 74/74
- **Bloqueios:** nenhum
- **Retomada:** ler V021_AUDIT.md (coluna Situação) e V021_BACKLOG.md; rodar `npm test`
- **Não consolidado:** nada além do que `git status` mostrar

Credenciais ficam só no `.env` (ignorado). Nunca ler, imprimir ou versionar. Para testes reais: `node --env-file=.env <script>`.
