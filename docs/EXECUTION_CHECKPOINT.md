# Checkpoint de execução · v0.3.0

- **Branch:** `main`. A v0.2.1 entrou pela PR #1 (`13aee55`) e a v0.3 pela PR #2 (`ff67e13`). Antes da PR, a v0.3 recebeu a v0.2.1 em `a9fe19f`, onde os conflitos foram resolvidos.
- **Último commit recuperável:** topo da `main` (`git log -1`)
- **Objetivo cumprido:** estabilização 0.2.1 e Atlas Memory com Branch Intelligence (0.3.0), integrados e testados juntos
- **Em andamento:** nada
- **Próximos:** escolher a próxima etapa no ROADMAP.md (pendências da v0.2.1 e do plano original da v0.3). Cada etapa começa numa branch nova a partir da `main` atualizada.
- **Testes na `main`:** `npm test` 120/120; `npm run test:browser` 21/21; `scripts/v03-browser-smoke.mjs` aprovado (Edge, via `ATLAS_BROWSER_EXECUTABLE` e `ATLAS_PLAYWRIGHT_MODULE`)
- **Bloqueios:** o GitHub CLI não está instalado; Pull Requests são abertos pela interface do GitHub. A homologação real completa ainda depende de dados que o Project de teste não tem.
- **Retomada:** `git switch main`, `git pull`, `npm ci`, rodar os testes; ler CHANGELOG.md, ROADMAP.md e `vault/INDEX.md`
- **Não consolidado:** nada além do que `git status` mostrar

O histórico da v0.2.1 está em V021_RELEASE_REPORT.md e V021_BACKLOG.md. O da v0.3 está no vault: relatório, testes, plano de integração e checkpoint.

Há uma conversa de desenho pausada sobre acesso de agentes por MCP (ver HANDOFF_V03.md).

Credenciais ficam só no `.env` (ignorado). Nunca ler, imprimir ou versionar. Para testes reais: `node --env-file=.env <script>`.
