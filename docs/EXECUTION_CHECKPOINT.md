# Checkpoint de execução · v0.3.1 (em preparação)

- **Branch:** `release/v0.3.1`, a partir de `audit/v0.3-claude-github-operations`. A `main` está em `e833c92` (PR #4).
- **Último commit de código recuperável:** `eea406a`; topo da branch com `git log -1`
- **Objetivo:** homologar e consolidar a 0.3.1. Parecer: apto para integração com ressalvas.
- **Em andamento:** aguardando PR, aprovação humana e merge. Sem tag; versão não publicada.
- **Próximos:** verificação pós-merge, tag `v0.3.1` e decisão sobre HOM-031-003 a 010. A v0.4 não foi iniciada.
- **Testes na branch (Windows, Edge):** `npm test` 136 aprovados e 2 pulados; `npm run test:browser` 22/22; smoke da v0.3 aprovado
- **Bloqueios:** o GitHub CLI não está instalado; Pull Requests são abertos pela interface do GitHub
- **Preservar:** o worktree do Codex tem trabalho não commitado, só local (ver o relatório). Não remover
- **Retomada:** `vault/10 - Checkpoints/CHECKPOINT_V031.md` e `vault/11 - Releases/RELEASE_REPORT_V031.md`
- **Identidade Git:** não há `user.name` configurado nesta máquina; os commits de agente passam a identidade só no comando

O histórico da v0.2.1 está em V021_RELEASE_REPORT.md e V021_BACKLOG.md. O da v0.3 está no vault: relatório, testes, plano de integração e checkpoint.

Há uma conversa de desenho pausada sobre acesso de agentes por MCP (ver HANDOFF_V03.md).

Credenciais ficam só no `.env` (ignorado). Nunca ler, imprimir ou versionar. Para testes reais: `node --env-file=.env <script>`.
