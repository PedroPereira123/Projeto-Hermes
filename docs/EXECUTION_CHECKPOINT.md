# Checkpoint de execução · v0.4.0 publicada

- **`main`:** `cdbff56` (merge do PR #10), tag **`v0.4.0`**. CI pós-merge 6/6 ([46689071472](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46689071472))
- **Homologação local:** Windows, Node 26.13.1: `npm test` 303 (301 aprovados, 2 pulados, 0 falhas); navegador 37/37; smoke aprovado
- **Parecer:** apta para uso local com ressalvas; **não** pronta para produção pública. Servidor e ponte só no ambiente local
- **Riscos:** `vault/06 - Audits/RESIDUAL_RISKS_V04.md`. REM-001 corrigido; REM-004 aberto
- **Próximo:** v0.5 **não iniciada**, aguardando especificação. Requisito: `vault/03 - Decisions/ADR-V05-001-DEFAULT-DENY.md` antes de credenciais reais de agentes. Ponto de partida: `vault/09 - Handoffs/HANDOFF_V05.md`
- **Pendência de autorização:** publicar a tag `v0.3.2` (só local, em `9e12b6c`)
- **Branches preservadas:** `feature/v0.4-infrastructure`, `audit/v0.4-independent-review`, `recovery/codex-audit-v030` (não mesclar nem remover)
- **Worktrees:** `Projeto-Hermes-v04` (de outro usuário do Windows, não alterado), `Projeto-Hermes-v04-audit`, `Projeto-Hermes-v04-audit-mut`, `Projeto-Hermes-memory`
- **Ferramentas:** GitHub CLI autenticado; CI em `.github/workflows/ci.yml`
- **Dados locais:** o `npm start` grava em `~/.hermes`; os testes usam pastas temporárias

O histórico da v0.2.1 está em V021_RELEASE_REPORT.md e V021_BACKLOG.md. O da v0.3 está no vault: relatório, testes, plano de integração e checkpoint.

Credenciais ficam só no `.env` (ignorado). Nunca ler, imprimir ou versionar. Para testes reais: `node --env-file=.env <script>`, somente com autorização.
