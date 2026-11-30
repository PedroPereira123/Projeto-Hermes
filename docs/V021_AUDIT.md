# Auditoria da v0.2 → v0.2.1

Baseline: commit `62598fd`, `npm test` 74/74, Node 26.13.1, árvore limpa, `main` igual a `origin/main`, sem branch de estabilização anterior.

**Origem da evidência:** R = reproduzido por execução antes da correção; I = inspeção de código; H = hipótese não confirmada.

| ID | Ev. | Problema | Módulo | Impacto | Sev. | Correção proposta | Regressão | Situação |
|----|----|----------|--------|---------|------|-------------------|-----------|----------|
| S01 | R | Campo do GitHub chamado `target`, `doc`, `p` etc. faz o estado salvo ser tratado como corrompido | domain/store | Perda aparente de todos os dados ao recarregar | Crítica | Checar identificadores só nas coleções do modelo, não em metadados externos | store | corrigido (`d7a8da9`) |
| G01 | R | Corpo das Issues e Draft Issues não é importado | provider, sync | Contexto sem requisitos reais | Alta | Importar e exibir corpo com Markdown seguro | github, ui | corrigido (`d7a8da9`, exibição em `3f5afca`); sem Issue real com corpo para homologar |
| G02 | I | Só texto, data e seleção única; mapeamento só de status | provider, sync | Perda de informação | Alta | Número, iteração, IDs originais e mapeamento configurável | github | corrigido (`d7a8da9`, `3f5afca`); número e iteração só com fixtures |
| G03 | R | Troca de marco mantém a associação antiga | sync | Marcos incorretos | Alta | Reconciliar membros e estado | sync | corrigido (`d7a8da9`) |
| G04 | R | Dependência externa concluída nunca é resolvida | sync | Atividade presa para sempre | Alta | Usar o estado da Issue: resolvida, pendente ou desconhecida | sync | corrigido (`d7a8da9`); dependência externa só com fixtures |
| G05 | I | Pai fora do Project some sem aviso | provider, sync | Hierarquia parcial parece completa | Média | Guardar referência externa e avisar | sync, ui | corrigido (`d7a8da9`, `3f5afca`); só fixtures |
| G06 | I | Só PR mesclado vira evidência; PR direto no Project vira tarefa comum; sem commits | sync | Rastreabilidade pobre | Média | Estados de PR, tipo preservado, commits com vínculo objetivo | github | corrigido (`d7a8da9`); só fixtures; PR que apenas cita a Issue não é importado |
| G07 | I | Duas chamadas REST por Issue | provider | Consome limite; lento | Alta | Consulta GraphQL consolidada (esquema confirmado por introspecção; custo 2 em teste real) | github | corrigido (`d7a8da9`); custo 2 pontos na leitura real |
| C01 | R | Revisão aprovada continua válida após mudança de título ou descrição | sync | Aceite obsoleto | Alta | Sinalizar e invalidar, preservando histórico | sync | corrigido (`d7a8da9`) |
| C03 | R | Itens removidos ou arquivados contam no progresso | progress | Percentuais errados | Alta | Excluir do progresso ativo, com contagem à parte | domain | corrigido (`d7a8da9`) |
| D01 | R | Item removido é recomendado como próxima ação | actions | Recomendação inexecutável | Alta | Excluir removidos e arquivados | domain | corrigido (`d7a8da9`) |
| C05 | I | `not_found` vira "Erro"; sem distinção entre erro temporário e credencial | sync | Diagnóstico ruim | Média | Estados de sincronização explícitos | sync | corrigido (`d7a8da9`); GitHub não distingue token expirado de revogado |
| C06 | I | Clique repetido pode disparar sincronizações simultâneas | app | Consultas duplicadas | Média | Trava por conexão | autosync | corrigido (`3f5afca`) |
| D03 | I | Progresso desconhecido aparece como 0% | progress, ui | Ausência parece zero | Média | Mostrar "desconhecido" quando nada é conhecido | domain, ui | corrigido (`cb58639`, `3f5afca`) |
| SEC01 | I | Lista de proprietários não restringe repositórios de itens do Project | server | Escopo menor do que aparenta | Média | Lista opcional de repositórios aplicada no servidor | server | corrigido (`d7a8da9`, `8ee817d`); a filtragem ocorre no servidor depois da consulta |
| SEC02 | I | Em modo demo o `Host` não é validado | server | Baixo (dados fictícios) | Baixa | Validar quando o host for local | server | corrigido (`d7a8da9`) |
| U01 | I | Minimapa ausente em decisões, linha do tempo, contexto e aprovações | ui | Perda de orientação | Média | Mostrar quando houver etapa | e2e | corrigido (`3f5afca`) |
| U02 | I | Último ponto, modo e árvore não persistem | ui | Perda de continuidade | Média | Persistir preferências | e2e | corrigido (`3f5afca`) |
| U03 | I | Sem telas para decisão, solicitação e vínculo | ui | Fluxos incompletos | Média | Formulários locais | domain, e2e | corrigido (`cb58639`, `3f5afca`) |
| U04 | I | Sem recolher painel no desktop nem drawer no celular | ui | Espaço | Baixa | Recolhimento e drawer | e2e | corrigido (`3f5afca`) |
| T01 | I | Não há testes de navegador reproduzíveis | tests | Regressões visuais passam | Alta | Playwright com navegador instalado | e2e | corrigido (`3f5afca`): 21 testes |
| H01 | H | `localStorage` pode estourar com muitos corpos de Issue | store | Falha ao salvar | Média | Medir; limitar corpo e avisar | perf | medido, **não resolvido**: 2,3 MB com 1.000 Issues sintéticas; há aviso se não der para salvar |

## Encontrados durante a v0.2.1

| ID | Ev. | Problema | Sev. | Situação | Regressão |
|----|----|----------|------|----------|-----------|
| A01 | R | Tema claro com contraste abaixo de 4,5 (percentual do projeto 1,84; separador 3,58; contadores 4,09) | Média | corrigido (`3f5afca`) | e2e contraste |
| A02 | R | Botão compacto com 26 px de altura em toque | Média | corrigido (`3f5afca`) | e2e drawer |
| U05 | R | Assistente estourava 33 px em 320 px | Média | corrigido (`3f5afca`) | e2e 320 px |
| U06 | R | Favicon ausente gerava erro 404 no console | Baixa | corrigido (`3f5afca`) | todos os e2e |
| U07 | R | Descrição importada aparecia também como Markdown cru (achado em captura de tela) | Média | corrigido (`3f5afca`) | ui |
| P01 | R | Custo quadrático no motor de ações e na árvore (1.000 nós: 184 e 887 ms) | Média | corrigido (`1bd6b19`) | npm run bench |

## Hipóteses não confirmadas
- Transferência de Issue entre repositórios: não se sabe se o identificador se mantém. Se mudar, o Atlas mostrará a antiga como não encontrada e a nova como item novo, sem os metadados locais.
- Comportamento com limite secundário real e acesso revogado real: só simulados.

