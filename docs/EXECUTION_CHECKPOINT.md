# Checkpoint de execução · v0.3.2 (homologada)

- **Estado:** integrada pelo PR #9 (`9e12b6c`) e homologada na `main`. CI do commit integrado aprovada
- **Tag:** `v0.3.2` criada **apenas localmente** em `9e12b6c`. Publicar (`git push origin v0.3.2`) depende de autorização
- **Último commit recuperável:** `9e12b6c`
- **Testes:** `npm test` 167 aprovados e 2 pulados; navegador 28; smoke aprovado (Windows, Edge). Ver `vault/11 - Releases/RELEASE_REPORT_V032.md`
- **Próximos:** v0.4 na branch `feature/v0.4-infrastructure`
- **Ferramentas:** GitHub CLI instalado e autenticado; CI em `.github/workflows/ci.yml`
- **Codex:** trabalho preservado em `recovery/codex-audit-v030` (não mesclar nem remover). O worktree original não foi alterado; os logs de `.audit/` continuam só locais
- **Identidade Git:** não há `user.name` configurado nesta máquina; os commits de agente passam a identidade só no comando

O histórico da v0.2.1 está em V021_RELEASE_REPORT.md e V021_BACKLOG.md. O da v0.3 está no vault: relatório, testes, plano de integração e checkpoint.

Há uma conversa de desenho pausada sobre acesso de agentes por MCP (ver HANDOFF_V03.md).

Credenciais ficam só no `.env` (ignorado). Nunca ler, imprimir ou versionar. Para testes reais: `node --env-file=.env <script>`.
