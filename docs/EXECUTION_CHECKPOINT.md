# Checkpoint de execução · v0.2.1

- **Branch:** `release/v0.2.1-stabilization` (de `main` em `62598fd`)
- **Último commit recuperável:** topo da branch (`git log -1`); o último de código é `8ee817d`
- **Objetivo:** estabilizar a v0.2, sem escrita no GitHub, sem Notion real e sem merge na main
- **Concluído:** blocos A a H
- **Em andamento:** nada
- **Próximos:** revisão humana e Pull Request (descrição em PR_V021.md); depois HANDOFF_V03.md
- **Testes:** `npm test` 114/114; `npm run test:browser` 21/21; leitura real 16/16 verificações
- **Bloqueios:** o GitHub CLI não está instalado, então o Pull Request não foi aberto automaticamente. Homologação real completa depende de dados que o Project de teste não tem.
- **Retomada:** ler V021_RELEASE_REPORT.md e V021_BACKLOG.md; `npm install`; rodar os testes
- **Não consolidado:** nada além do que `git status` mostrar

Há uma conversa de desenho pausada sobre acesso de agentes por MCP (ver HANDOFF_V03.md).

Credenciais ficam só no `.env` (ignorado). Nunca ler, imprimir ou versionar. Para testes reais: `node --env-file=.env <script>`.
