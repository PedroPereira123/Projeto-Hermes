# Registro de alterações

## Não publicado · v0.5 em preparação

### B2/C · modo portátil, trava e backup cifrado (PR-B)
- `ATLAS_DATA_DIR` relativo resolvido contra `ATLAS_INSTANCE_ROOT`; perfis de máquina em `machines.json` (`ATLAS_MACHINE_PROFILE`).
- Trava `hermes.lock` (servidor e CLI), recuperação de trava obsoleta com `--recuperar-trava`, exclusão servidor × CLI, desligamento seguro por sinal, verificação de Node e Git.
- Backup cifrado `HERMES-ENC1` (`backup-cifrado`, `verify-cifrado`, `restore-cifrado`).

### Documentação (B0, branch `docs/v0.5-especificacao`; sem código funcional)
- Especificação auditada da v0.5 no vault:
  - PRD com matriz de rastreabilidade Q01–Q66 e DA-01–DA-10;
  - entrevista original preservada;
  - critérios de aceite, arquitetura, plano definitivo, backlog (uma Issue por bloco, ainda não criadas) e plano de execução do B1;
  - parecer da auditoria, testes de viabilidade e situação de homologação.
- ADR-V05-002 a 005 propostos. Nota de aplicação ao ADR-V05-001, sem alterar a decisão. ADR-LOCAL-FIRST-001 substituído em parte pelo ADR-V05-004.
- Notas de substituição, com o histórico preservado, em: política de memória estratégica, NOTION_INTEGRATION, HANDOFF_V03, HANDOFF_V05, DATA_MODEL, ROADMAP, README e ARCHITECTURE.
- Protocolo de gestão versionado (`hermes-protocol/1`). Classificação dos riscos residuais para agentes (DA-03, DA-10).

## 0.4.0 · 1 de dezembro de 2026

Infraestrutura, persistência e conectividade. Local First, Cloud Optional.

### Mudanças que exigem atenção
- **Node mínimo passa a 22.13** (antes 20.6), por causa do SQLite embutido (ADR-V04-009).
- `npm start` liga a persistência central em `~/.hermes` e pede uma conta; `ATLAS_PERSISTENCE=off` mantém o modo do navegador.
- No modo central, a chave `ATLAS_ACCESS_KEY` deixa de ser usada: `/api/session` responde 410.

### Persistência, concorrência e identidade
- SQLite com migrações versionadas, chaves estrangeiras por projeto, transações e backup verificado.
- Migração do `localStorage` e de backups com prévia, quarentena, idempotência e sem apagar a origem.
- Versão por registro, mesclagem por campo, campos acoplados, conflitos explícitos, identidade do estado e envios idempotentes.
- Contas, sessões revogáveis, papéis por projeto e isolamento; autorização por registro no servidor, com a autoridade do GitHub preservada.

### Ponte, memória e Git
- Hermes Local Bridge: conexão iniciada pelo dispositivo, assinaturas Ed25519, lista fechada de leitura, limites, revogação e registro de atividade.
- Leitura com `git cat-file --batch` (1.000 documentos: de 46 s para 0,4 s na máquina de desenvolvimento), orçamento de tempo e cancelamento.
- Modo estrito para repositórios não confiáveis; ocultação de segredos unificada nas exportações.
- Commits exclusivos por ancestralidade, histórico paginado, proveniência das referências. CLA-AUD-008, 009, 010, 012, 013 e 014 tratados; 002 e 003 só em parte.

### Reauditoria (V04-REMEDIATION)
- Node 22.13 no Windows: o vault no modo worktree não lia nenhuma nota (o `stat` por caminho devolvia `dev 0`). Corrigido.
- Só quem enviou uma alteração reaplica o próprio conflito; antes, outra conta podia reaplicá-lo com a própria autoridade.
- Checkpoints e sessões de agente encerradas passam a exigir papel de aprovação para serem alterados.
- Testes: contrato entre consultas GraphQL e fixtures, testes negativos novos e meta-auditoria por mutação (30/30 detectadas).
- Sincronização do GitHub sem mudança na origem não grava mais nada: nem versão de item, nem histórico, nem revisão (antes, 67 linhas por consulta na sandbox). As horas da conexão (tentativa, última sincronização completa, última leitura recebida) ficam fora do versionamento; o item que deixa de vir guarda a última leitura em que ainda veio. Migração 4 do banco: `sync_state.last_observed`.

### Auditoria independente
- Colaborador não dispensa mais a aprovação de item rejeitado ou aprovado (antes, apagava a rejeição e concluía o item sem aceite).
- Históricos de decisão e de aceite só recebem entradas de quem aprova; o registro de execuções de sincronização só recebe acréscimos.
- REM-001 corrigido: a leitura em lote esperava pouco; o processo Git continuava vivo depois dela e, no Windows, prendia a pasta do repositório.
- 16 testes novos e mutações independentes (35/38 detectadas). Requisito para a v0.5: autorização Default Deny antes de credenciais reais de agentes.

### GitHub e interface
- Sincronização no servidor, sem sobreposição, com último sucesso e falha persistidos.
- Paginação das listas truncadas; transferência de Issue (não homologada); resultados de CI como evidência importada; remoção justificada de bloqueio legado.
- Entrada, primeiro uso, área Infraestrutura (sessões, contas, conflitos, dispositivos, fontes, migração e backup) e indicador de sincronização.

## 0.3.2 · 30 de novembro de 2026

Encerra a estabilização da série 0.3.

### Reconciliação e dados locais
- HOM-031-003: lista truncada torna a consulta parcial; a falta do Status por corte de campos não rebaixa o estado conhecido.
- HOM-031-004: resposta incompleta sem marco não remove o item do marco.
- HOM-031-005: Status sem correspondência é progresso desconhecido; itens sem dados ou desatualizados ficam em "Aguardando dados da origem" e não são recomendados.
- HOM-031-007: leitura completa não conserva percentual removido, inválido ou desmapeado.
- HOM-031-008: dependências locais e do GitHub entre os mesmos itens coexistem.
- HOM-031-009: se a cópia de um estado ilegível não couber, a gravação é suspensa e o original pode ser baixado.

### CI e compatibilidade
- GitHub Actions com testes unitários (Node 20.6.0, 22, 24 e 26 no Linux; 20.6.0 e 24 no Windows), navegador e smoke no Chrome do runner.
- `npm test` passa a funcionar no Windows com Node 20.6.
- Corrigido o processo de teste que não terminava no Node 20.6.

### Já na `main` depois da 0.3.1
- HOM-031-006: a sincronização não substitui nem apaga um bloqueio sem origem no GitHub. A interface não cria esse bloqueio em itens importados, então o caso só ocorre em estados que já o trazem (por exemplo, um backup).
- HOM-031-010: respostas de sincronização pedidas antes de restaurar a demonstração ou importar um backup são descartadas, também quando a restauração acontece em outra aba. O estado ganha o campo opcional `epoch`.

## 0.3.1 · 30 de novembro de 2026

### GitHub e operações (auditoria da Frente A, executada pelo Claude em substituição ao Codex)
- PR mesclado aparece como executado; fechado sem merge, como cancelado. O painel deixou de dizer que um PR fechado sem merge encerra a Issue.
- Pai oculto pelo filtro de repositórios gera aviso de hierarquia parcial.
- A atualização automática tenta todos os Projects mesmo quando um falha.
- Mitigação para várias abas: uma aba não apaga mais, em silêncio, o que outra gravou antes. Continua valendo a última gravação.
- CLA-AUD-011 resolvido: sessões com limpeza, limite de 20 e encerramento por `DELETE /api/session`.

### Memória e Git (auditoria da Frente B)
- Consultas Git deixam de executar verificador de assinatura e filtros declarados depois da inicialização.
- Material de chave e `*.env` bloqueados em todos os caminhos; exclusões sem distinção de caixa.
- Compatibilidade com Git anterior a 2.36; notas removidas só do worktree continuam no snapshot commitado.

### Homologação
- HOM-031-001: manifesto, omissões e avisos exportados passam pela remoção de segredos.
- HOM-031-002: com filtro de repositórios, os diagnósticos não citam repositórios excluídos.

### Documentação
- Estratégia Local First, Cloud Optional formalizada. Defeitos abertos e backlog no relatório da 0.3.1.

## 0.3.0 · 30 de novembro de 2026

### Atlas Memory
- Índice reconstruível de raízes Markdown autorizadas pelo operador e associadas por projeto, com YAML, links, backlinks e vínculos de Issues.
- Biblioteca com pesquisa, navegação entre notas e leitura de revisões históricas sem checkout.

### Branch Intelligence
- Provedor Git somente leitura: estado, referências, worktrees, snapshots e contribuições.
- Comparação entre referências com diffs de código e de documentos.
- Contexto de revisão com proveniência, exportável em Markdown, JSON, manifesto e ZIP.

### Segurança
- Rotas de memória exigem sessão local e só funcionam com o servidor em endereço local.

### Integração
- Incorpora a estabilização 0.2.1. Nova dependência de execução: `yaml`; instale com `npm ci`.
- Testes conjuntos: `npm test` 120/120, `npm run test:browser` 21/21 e `scripts/v03-browser-smoke.mjs` aprovado.

## 0.2.1 · 30 de novembro de 2026

### GitHub (somente leitura)
- Consulta consolidada: descrições, rascunhos, labels, todos os tipos de campo, marcos, pais, bloqueios com estado, PRs e commits vinculados. Mapeamento de campos configurável.
- Dependências externas resolvidas, pendentes ou desconhecidas; avisos de hierarquia parcial; lista opcional de repositórios.

### Correções
- Campo externo chamado `target`, `doc` ou `p` fazia o estado salvo ser tratado como corrompido.
- Marcos antigos permaneciam associados; itens removidos contavam no progresso e eram recomendados; aceite continuava válido após mudança do requisito.
- Contraste no tema claro, área de toque, assistente em 320 px, favicon e descrição duplicada.

### Acréscimos
- Solicitações, decisões e vínculos criados pela interface; atualização automática opcional.
- Minimapa em mais telas, continuidade após recarga, painel recolhível e drawer no celular.
- Context Builder com descrições, estados e vínculos, e remoção de padrões de credenciais.
- Testes de navegador, medição com dados sintéticos e redução de custos quadráticos.

## 0.2.0 · 30 de novembro de 2026

- Quatro eixos de estado e regra explícita de conclusão; execução e conclusão efetiva separadas.
- Motor de próximas ações com grupos e justificativas.
- Minimapa hierárquico, navegação entre irmãos, mapa geral e modo Focus.
- Evidências estruturadas, aprovações com histórico, AgentRun e estados derivados.
- 96 documentos fictícios, leitor Markdown, linhagem de decisões, naturezas de evento e checkpoints.
- Context Builder com quatro perfis, limite, omissões declaradas e exportações.
- Persistência versionada, migração da v0.1, recuperação e backup.
- Servidor local, cliente GitHub somente leitura, importação idempotente e assistente.
- Contrato e simulação do Notion.
- Removido o link quebrado para `project-atlas.zip`, que não existia no pacote.

## 0.1.0 · 30 de novembro de 2026

- Quatro projetos com portfólio pesquisável, filtros, ordenação e visualização em grade ou lista.
- Centro de comando, árvore recursiva, segmentos navegáveis, mapa de relações e edição de peso e execução.
- Biblioteca documental, prévias de origem, decisões relacionadas e histórico de substituição.
- Aprovação humana com justificativa, eventos locais e handoff contextual em Markdown.
- Integrações simuladas, temas claro e escuro, navegação móvel e persistência no navegador.
- Seis testes de modelo verificam hierarquia, pesos, propagação, ciclos, relações e isolamento dos adaptadores.
- Testes de interface em desktop e viewport móvel de 390 px, com revisão de solicitação e conclusão de tarefa.
