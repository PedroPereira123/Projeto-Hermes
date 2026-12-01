# Checkpoint de execução · v0.3.1

- **Branch:** `main`. A 0.3.1 entrou pelo PR #5 (`fd1f18f`), commit marcado com a tag `v0.3.1`.
- **Último commit recuperável:** topo da `main` (`git log -1`)
- **Objetivo cumprido:** homologar, consolidar e publicar a 0.3.1, com ressalvas.
- **Em andamento:** PR #6 (HOM-031-006 e 010), a integrar na `main`.
- **Próximos:** decisão sobre HOM-031-003, 004, 005, 007, 008 e 009. A v0.4 não foi iniciada.
- **Testes na `main` em `fd1f18f` (Windows, Edge):** `npm test` 136 aprovados e 2 pulados; `npm run test:browser` 22/22; smoke da v0.3 aprovado
- **Ferramentas:** o GitHub CLI está instalado e autenticado (`C:\Program Files\GitHub CLI`). O repositório não tem CI
- **Preservar:** o worktree do Codex tem trabalho não commitado, só local (ver o relatório). Não remover
- **Retomada:** `git switch main`, `git pull`, `npm ci`; ler `vault/10 - Checkpoints/CHECKPOINT_V031.md` e `vault/11 - Releases/RELEASE_REPORT_V031.md`
- **Identidade Git:** não há `user.name` configurado nesta máquina; os commits de agente passam a identidade só no comando

O histórico da v0.2.1 está em V021_RELEASE_REPORT.md e V021_BACKLOG.md. O da v0.3 está no vault: relatório, testes, plano de integração e checkpoint.

Há uma conversa de desenho pausada sobre acesso de agentes por MCP (ver HANDOFF_V03.md).

Credenciais ficam só no `.env` (ignorado). Nunca ler, imprimir ou versionar. Para testes reais: `node --env-file=.env <script>`.
