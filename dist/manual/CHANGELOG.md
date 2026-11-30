# Registro de alterações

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
