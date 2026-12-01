# Checkpoint de execução · v0.4 (em reauditoria: V04-REMEDIATION)

> **Retome por `vault/10 - Checkpoints/CHECKPOINT_V04_REMEDIATION.md`** (estado por bloco) e `vault/06 - Audits/REAUDIT_V04.md` (parecer e gates). As linhas abaixo descrevem a v0.4 até `4424c6d`, antes da reauditoria.

- **Branch:** `feature/v0.4-infrastructure`, a partir da `main` homologada (`9e12b6c`) mais o registro da homologação da 0.3.2 (`67ae15e`). A `main` não foi alterada
- **Último commit de código verificado localmente:** `062fe01`; o topo da branch traz a documentação (`git log -1`)
- **Testes:** `npm test` 259 aprovados e 2 pulados; navegador 37; smoke aprovado (Windows 11, Node 26.13.1, Edge). Ver `vault/05 - Tests/TEST_REPORT_V04.md`
- **Próximos:** homologação no GitHub real e na sandbox **feita** (2026-12-01); REM-014 **corrigido** e REM-001 com causa provável corrigida, ainda aberto (bloco 9 do checkpoint da reauditoria; CI aprovado em `5432f79`); auditoria independente (`vault/06 - Audits/INDEPENDENT_REVIEW_PACKAGE_V04.md`), causa de REM-001, merge humano, verificar a `main` e só então criar a tag
- **Pendências de autorização:** publicar a tag `v0.3.2` (só local, em `9e12b6c`; `git push origin v0.3.2`); usar a credencial real do GitHub
- **Retomada:** `vault/10 - Checkpoints/CHECKPOINT_V04.md`; relatório em `vault/11 - Releases/RELEASE_REPORT_V04.md`
- **Ferramentas:** GitHub CLI instalado e autenticado; CI em `.github/workflows/ci.yml`
- **Codex:** trabalho preservado em `recovery/codex-audit-v030` (não mesclar nem remover)
- **Identidade Git:** não há `user.name` configurado nesta máquina; os commits de agente passam a identidade só no comando
- **Dados locais:** o `npm start` grava em `~/.hermes`; os testes usam pastas temporárias

O histórico da v0.2.1 está em V021_RELEASE_REPORT.md e V021_BACKLOG.md. O da v0.3 está no vault: relatório, testes, plano de integração e checkpoint.

Credenciais ficam só no `.env` (ignorado). Nunca ler, imprimir ou versionar. Para testes reais: `node --env-file=.env <script>`, somente com autorização.
