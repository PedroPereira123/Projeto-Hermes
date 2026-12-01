# Checkpoint de execução · v0.3.2 (em preparação)

- **Branch:** `release/v0.3.2-stabilization-ci`, a partir da `main` em `b40472a`. A última versão publicada é a 0.3.1 (tag `v0.3.1`).
- **Último commit recuperável:** topo da branch (`git log -1`); o código verificado pela primeira CI completa é `eb97029`
- **Objetivo:** encerrar a estabilização da série 0.3 (HOM-031-003, 004, 005, 007, 008 e 009; CI; versões de Node)
- **Em andamento:** aguardando PR, aprovação humana e merge. Sem tag
- **Próximos:** verificar a `main` após o merge e só então criar a tag `v0.3.2`. A v0.4 não foi iniciada
- **Testes:** ver `vault/11 - Releases/RELEASE_REPORT_V032.md`
- **Ferramentas:** GitHub CLI instalado e autenticado (`C:\Program Files\GitHub CLI`); CI em `.github/workflows/ci.yml`
- **Codex:** trabalho preservado em `recovery/codex-audit-v030` (não mesclar). O worktree original não foi alterado; os logs de `.audit/` continuam só locais
- **Retomada:** `vault/10 - Checkpoints/CHECKPOINT_V032.md`
- **Identidade Git:** não há `user.name` configurado nesta máquina; os commits de agente passam a identidade só no comando

O histórico da v0.2.1 está em V021_RELEASE_REPORT.md e V021_BACKLOG.md. O da v0.3 está no vault: relatório, testes, plano de integração e checkpoint.

Há uma conversa de desenho pausada sobre acesso de agentes por MCP (ver HANDOFF_V03.md).

Credenciais ficam só no `.env` (ignorado). Nunca ler, imprimir ou versionar. Para testes reais: `node --env-file=.env <script>`.
