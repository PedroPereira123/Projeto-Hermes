# Auditoria da v0.2 → v0.2.1

Baseline: commit `62598fd`, `npm test` 74/74, Node 26.13.1, árvore limpa, `main` igual a `origin/main`, sem branch de estabilização anterior.

**Origem da evidência:** R = reproduzido por execução antes da correção; I = inspeção de código; H = hipótese não confirmada.

| ID | Ev. | Problema | Módulo | Impacto | Sev. | Correção proposta | Regressão | Situação |
|----|----|----------|--------|---------|------|-------------------|-----------|----------|
| S01 | R | Campo do GitHub chamado `target`, `doc`, `p` etc. faz o estado salvo ser tratado como corrompido | domain/store | Perda aparente de todos os dados ao recarregar | Crítica | Checar identificadores só nas coleções do modelo, não em metadados externos | store | aberto |
| G01 | R | Corpo das Issues e Draft Issues não é importado | provider, sync | Contexto sem requisitos reais | Alta | Importar e exibir corpo com Markdown seguro | github, ui | aberto |
| G02 | I | Só texto, data e seleção única; mapeamento só de status | provider, sync | Perda de informação | Alta | Número, iteração, IDs originais e mapeamento configurável | github | aberto |
| G03 | R | Troca de marco mantém a associação antiga | sync | Marcos incorretos | Alta | Reconciliar membros e estado | sync | aberto |
| G04 | R | Dependência externa concluída nunca é resolvida | sync | Atividade presa para sempre | Alta | Usar o estado da Issue: resolvida, pendente ou desconhecida | sync | aberto |
| G05 | I | Pai fora do Project some sem aviso | provider, sync | Hierarquia parcial parece completa | Média | Guardar referência externa e avisar | sync, ui | aberto |
| G06 | I | Só PR mesclado vira evidência; PR direto no Project vira tarefa comum; sem commits | sync | Rastreabilidade pobre | Média | Estados de PR, tipo preservado, commits com vínculo objetivo | github | aberto |
| G07 | I | Duas chamadas REST por Issue | provider | Consome limite; lento | Alta | Consulta GraphQL consolidada (esquema confirmado por introspecção; custo 2 em teste real) | github | aberto |
| C01 | R | Revisão aprovada continua válida após mudança de título ou descrição | sync | Aceite obsoleto | Alta | Sinalizar e invalidar, preservando histórico | sync | aberto |
| C03 | R | Itens removidos ou arquivados contam no progresso | progress | Percentuais errados | Alta | Excluir do progresso ativo, com contagem à parte | domain | aberto |
| D01 | R | Item removido é recomendado como próxima ação | actions | Recomendação inexecutável | Alta | Excluir removidos e arquivados | domain | aberto |
| C05 | I | `not_found` vira "Erro"; sem distinção entre erro temporário e credencial | sync | Diagnóstico ruim | Média | Estados de sincronização explícitos | sync | aberto |
| C06 | I | Clique repetido pode disparar sincronizações simultâneas | app | Consultas duplicadas | Média | Trava por conexão | autosync | aberto |
| D03 | I | Progresso desconhecido aparece como 0% | progress, ui | Ausência parece zero | Média | Mostrar "desconhecido" quando nada é conhecido | domain, ui | aberto |
| SEC01 | I | Lista de proprietários não restringe repositórios de itens do Project | server | Escopo menor do que aparenta | Média | Lista opcional de repositórios aplicada no servidor | server | aberto |
| SEC02 | I | Em modo demo o `Host` não é validado | server | Baixo (dados fictícios) | Baixa | Validar quando o host for local | server | aberto |
| U01 | I | Minimapa ausente em decisões, linha do tempo, contexto e aprovações | ui | Perda de orientação | Média | Mostrar quando houver etapa | e2e | aberto |
| U02 | I | Último ponto, modo e árvore não persistem | ui | Perda de continuidade | Média | Persistir preferências | e2e | aberto |
| U03 | I | Sem telas para decisão, solicitação e vínculo | ui | Fluxos incompletos | Média | Formulários locais | domain, e2e | aberto |
| U04 | I | Sem recolher painel no desktop nem drawer no celular | ui | Espaço | Baixa | Recolhimento e drawer | e2e | aberto |
| T01 | I | Não há testes de navegador reproduzíveis | tests | Regressões visuais passam | Alta | Playwright com navegador instalado | e2e | aberto |
| H01 | H | `localStorage` pode estourar com muitos corpos de Issue | store | Falha ao salvar | Média | Medir; limitar corpo e avisar | perf | aberto |
