# Roadmap

## Pendências após a v0.2.1
- Homologar com dados reais: corpo de Issue, PRs, commits, campos numéricos e de iteração, vários repositórios, mais de 50 itens, organização e token fine-grained.
- Aparelhos físicos, leitor de tela e auditoria de acessibilidade.
- Persistência fora do `localStorage` (necessária antes do Notion e dos agentes).

## Estratégia: Local First, Cloud Optional
Vault Markdown por projeto (compatível com o Obsidian) como memória técnica primária. Notion como memória estratégica, restrito a referências por link, sem sincronização de conteúdo. A API do Notion só entra depois de persistência central e autenticação.

**Atualizada pela especificação da v0.5 (2026-12-01, [ADR-V05-004](vault/03%20-%20Decisions/ADR-V05-004-SOURCES-OF-TRUTH.md)):**
- Notion: documentação formal;
- vault: memória operacional;
- repositório: código e contratos;
- Hermes: estado e referências.

O Hermes não terá cliente Notion. O Local First do núcleo continua.

## v0.3.1 — entregue
Consolidação das duas auditorias da v0.3.0 e duas correções de homologação. Integrada pelo PR #5, verificada na `main` e marcada com a tag `v0.3.1`.

## v0.3.2 — entregue (encerra a estabilização da série 0.3)
HOM-031-003 a 010 corrigidos (006 e 010 já estavam na `main`), CI no GitHub Actions e compatibilidade verificada com as versões de Node declaradas. Integrada pelo PR #9 e verificada na `main`; a tag `v0.3.2` aguarda autorização para publicação. As limitações que permanecem estão no [relatório da 0.3.2](vault/11%20-%20Releases/RELEASE_REPORT_V032.md).

## v0.3.0 — entregue
Atlas Memory (vault Markdown local) e Branch Intelligence (comparação Git somente leitura), integrados à estabilização 0.2.1.

## Plano original da v0.3 (Knowledge Integration)
Substituído pela estratégia acima: sincronização documental com o Notion deixa de ser prioridade. Seguem em aberto os vínculos reais entre Issues e documentos e o Context Builder com outras fontes locais.

## v0.4 — Infrastructure, Persistence & Connectivity — entregue
Substitui o plano anterior "Operational Integration": persistência central, migração, concorrência, contas e papéis, Hermes Local Bridge, otimização de memória e Git, e integração do GitHub **somente leitura**. Integrada pelo PR #10, verificada na `main` e marcada com a tag `v0.4.0`. Apta para uso local com ressalvas; não pronta para produção pública. Estado e riscos no [relatório da 0.4](vault/11%20-%20Releases/RELEASE_REPORT_V04.md) e nos [riscos residuais](vault/06%20-%20Audits/RESIDUAL_RISKS_V04.md).

Ficaram fora, para versões futuras: escrita controlada no GitHub, aprovações vinculadas a operações externas, webhooks, GitHub App, acesso remoto (TLS, segundo fator, implantação) e adaptador PostgreSQL.

## v0.5 — Agent Integration
Especificação recebida, auditada e revisada em 2026-12-01:
- [PRD](vault/01%20-%20Requirements/PRD_V05.md);
- [critérios de aceite](vault/01%20-%20Requirements/V05_ACCEPTANCE_CRITERIA.md);
- [plano definitivo](vault/04%20-%20Development/V05_IMPLEMENTATION_PLAN.md), com os blocos B0 a B7 e os gates G0 a G4;
- [parecer da auditoria](vault/06%20-%20Audits/PARECER_AUDITORIA_V05.md).

O B0 (documental) está em revisão. Os demais blocos aguardam autorização.

Requisito obrigatório antes de credenciais reais de agentes: [autorização Default Deny](vault/03%20-%20Decisions/ADR-V05-001-DEFAULT-DENY.md).

O ponto de partida anterior, [HANDOFF_V05](vault/09%20-%20Handoffs/HANDOFF_V05.md), foi preservado como registro.
Servidores MCP; sessões e eventos reais de agentes; handoffs automatizados; protocolos de execução; supervisão operacional.

## v1.0 — Production
Autenticação completa; persistência segura; colaboração; monitoramento; recuperação de dados; projeto piloto real; auditoria de segurança.

Recuperação semântica no Context Builder pode vir depois da determinística.
