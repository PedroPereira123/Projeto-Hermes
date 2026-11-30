# Relatório de implementação · v0.2

> Registro histórico da v0.2. A situação atual está em [docs/V021_RELEASE_REPORT.md](docs/V021_RELEASE_REPORT.md): vários itens parciais abaixo foram resolvidos.

## Critérios de aceitação

| # | Critério | Situação |
|---|---|---|
| 1–10 | Recursos anteriores, projetos, navegação, minimapa, estados, ações, evidências, documentos e decisões | Atendidos na demonstração, com as ressalvas abaixo |
| 11–13 | Contexto, handoffs e registros de agentes | Atendidos na demonstração |
| 14 | Desktop e celular | Verificado por largura de tela; não em aparelho |
| 15 | Demo sem credenciais | Atendido |
| 16–20 | Conexão, consulta, importação, idempotência e metadados | Validados com fixtures; **homologação real parcial** |
| 21–22 | Falhas visíveis e sem mutações | Atendidos nos testes |

## Problemas da v0.1 corrigidos
Status único; grupo vazio ou cancelado que podia contar como concluído; "primeira pendente" como próxima ação; agentes com estado fixo; handoff só com títulos; documentos genéricos; documentos ligados sempre aos mesmos nós; sincronização que só mudava o horário (agora relata o que verificou); quantidade e arte de projetos fixas no código; link para ZIP inexistente; estado salvo sem validação.

## Decisões
ADR-001 em ARCHITECTURE.md. Além dele: regras compartilhadas em `dist/domain/`; checkpoint registrado, nunca reconstruído; estado operacional do GitHub editado só na origem.

## Estado da integração GitHub
Cliente, provedores real e simulado, servidor, assistente e reconciliação implementados. Cliente, provedor e reconciliação foram executados em parte contra o GitHub real (ver TEST_REPORT.md); servidor e assistente, não. A primeira conexão está descrita em GITHUB_INTEGRATION.md.

## Limitações e itens parciais
- Sem GitHub App, webhooks, escrita, fila de conflitos, autenticação de usuários ou banco.
- Notion simulado, sem rotas no servidor.
- SyncConflict, SyncCheckpoint, ContextPackage e FieldMapping não são entidades próprias.
- Não há tela para criar vínculos, solicitações de aprovação, decisões ou documentos, nem para registrar AgentRun.
- Marcos não têm fluxo de aprovação próprio.
- Diagramas Mermaid aparecem como código.
- O minimapa aparece em visão geral, roadmap, Focus e leitura de documento; não nas telas de decisões e linha do tempo.
- "Voltar ao último ponto" vale só enquanto a página está aberta.
- No Context Builder, o filtro de acesso existe no domínio, mas a interface local não tem usuários. Duplicidade é detectada só entre parágrafos longos idênticos. "Desatualizado" depende de marcação da fonte, que a demonstração não gera.
- No celular há menu lateral e painel recolhível; não há drawers contextuais dedicados. No desktop, a navegação lateral recolhe e o minimapa fecha, mas a coluna contextual permanece.
- Desempenho em árvores grandes não foi medido.

## Arquivos
Alterados: `dist/app.mjs`, `dist/model.mjs`, `dist/index.html`, `test.mjs` e os documentos. Novos: `dist/atlas.css`, `dist/domain/`, `dist/ui/`, `dist/data/`, `server/`, `tests/`, `package.json`, `.env.example`, `.gitignore` e os novos documentos. `tests/fixtures/model-v1.mjs` é uma cópia da semente antiga, usada para garantir IDs estáveis. A lista exata está no Git.

## Próximas etapas
1. Homologar a leitura com um Project de teste e token mínimo.
2. Automatizar os testes de navegador e auditar a acessibilidade.
3. Autenticação e GitHub App antes de qualquer hospedagem.
4. Notion (v0.3).
