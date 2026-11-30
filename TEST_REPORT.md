# Relatório de testes · 30/11/2026

Ambiente: Windows 10, Node 26.13.1. O mínimo declarado (20.6) **não** foi testado.

## Baseline (v0.1, antes de alterar)
`node --test test.mjs`: 6 de 6 aprovados.

## Automatizados (`npm test`): 74 de 74 aprovados

| Arquivo | Testes | Cobertura |
|---|---|---|
| test.mjs | 6 | invariantes da v0.1 |
| tests/domain.test.mjs | 23 | progresso, estados, ações, validação, aprovações, evidências, agentes, migração, backup, recarga |
| tests/memory.test.mjs | 9 | documentos, linhagem, contexto, Markdown, ZIP |
| tests/github.test.mjs | 16 | REST e GraphQL com fixtures, paginação, erros, limites, parcial, idempotência |
| tests/server.test.mjs | 8 | modos, sessão, host, origem, rotas, arquivos, limite de tentativas |
| tests/notion.test.mjs | 3 | contrato e simulação |
| tests/ui.test.mjs | 9 | renderização das telas em Node, minimapa, escape |

**Mudança em teste antigo:** em `test.mjs`, "propagação profunda" passou a alterar `execution` em vez de `status`, porque o modelo mudou. As asserções são as mesmas.

**TDD:** os testes de domínio, memória, GitHub, servidor e Notion foram vistos falhar antes dos módulos existirem. A maior parte de `ui.test.mjs` foi escrita depois da interface.

## Verificação no navegador do aplicativo (por script e capturas; não é suíte repetível)

- Larguras de 1366, 768 e 390 px. Sem rolagem horizontal da página em 16 rotas a 390 px e em 12 a 768 px, estas nos temas claro e escuro. Nenhum erro de console observado.
- Rejeição de aprovação, edição de tarefa, evidência declarada, retorno pelo navegador, mapa (expandir, ajustar, centralizar, ampliar), modo de leitura e Context Builder.
- Importação demonstrativa duas vezes e ressincronização sem duplicar (5 projetos, 61 nós).
- Formulário de item do GitHub sem execução e bloqueio.
- Assistente consultando o servidor em modo demo.

## Defeitos encontrados na verificação e corrigidos
- Recarregar após decidir uma aprovação tratava o estado como corrompido (a checagem de identificadores confundia `history.from/to`). Reproduzido em teste, corrigido e conferido no navegador.
- Grupos em andamento apareciam como "Não iniciada".

Rodada final com o código fechado: 16 rotas com conteúdo, vínculos entre fontes visíveis, manuais servidos e nenhum erro de console.

## Leitura real do GitHub (parcial)

Executada por script que usa o cliente, o provedor e a reconciliação do projeto, com PAT clássico (`read:project` apenas), Project de usuário e repositório público de teste. Não passou pelo servidor HTTP nem pela interface.

- **Confirmado:** capacidades e escopos; listagem dos Projects; 6 Issues em consulta completa e sem erros; campos GraphQL de Issue usados; valores do campo Status; hierarquia por sub-issues; um milestone registrado como marco, sem virar pai; status sem correspondência; segunda sincronização sem duplicar; modelo sem problemas de integridade. Títulos, estado, pai e ausência de dependências conferidos contra a resposta REST pública.
- **Segunda rodada, com os dados ajustados:** Issue fechada como concluída (executada, aguardando revisão, não concluída); fechada como não planejada (cancelada); Draft Issue (item preliminar); dependência `blocked_by` (a bloqueada ficou aguardando dependência). 6 itens, sem erros nem problemas de integridade.
- **Interface:** a pessoa usuária informou ter feito a importação em modo `readonly`. O resultado na tela não foi observado por quem escreveu este relatório.
- **Não coberto:** PR relacionado, vários repositórios, paginação com mais de uma página, item oculto ou arquivado, falhas reais de acesso e limites.

## Defeitos encontrados no teste manual com o GitHub real e corrigidos
A pessoa usuária observou na interface que a espera por dependência não aparecia no item, e que o rascunho e o status do GitHub não eram exibidos. Os dados estavam corretos; a interface não os usava. Também informou que o restante que conferiu estava certo. A correção foi reproduzida em teste e conferida no navegador com a importação demonstrativa; Com os dados reais, a pessoa usuária confirmou que, após aprovar a revisão do contrato, a Tela de Resumo passou para "Prontas para execução".

## Não executado
- Homologação real dos casos listados acima como não cobertos, de Projects de organização e de token fine-grained.
- Verificação observada do modo `readonly` na interface (as rotas são testadas por HTTP com fixtures).
- Playwright ou outra automação de navegador versionada.
- Aparelhos físicos, toque real, outros navegadores, leitor de tela e contraste.
- Downloads e área de transferência pela interface (um ZIP gerado em Node passou em `unzip -t`).
- Importação e restauração de backup pela interface (a lógica tem teste).
- Migração com um `atlas-v1` real de navegador (testada com dados construídos).
- Carga e desempenho.
