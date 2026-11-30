# Relatório de testes · 30/11/2026

Ambiente: Windows 10, Node 26.13.1. O mínimo declarado (20.6) **não** foi testado.

## Baseline (v0.1, antes de alterar)
`node --test test.mjs`: 6 de 6 aprovados.

## Automatizados (`npm test`): 73 de 73 aprovados

| Arquivo | Testes | Cobertura |
|---|---|---|
| test.mjs | 6 | invariantes da v0.1 |
| tests/domain.test.mjs | 23 | progresso, estados, ações, validação, aprovações, evidências, agentes, migração, backup, recarga |
| tests/memory.test.mjs | 9 | documentos, linhagem, contexto, Markdown, ZIP |
| tests/github.test.mjs | 16 | REST e GraphQL com fixtures, paginação, erros, limites, parcial, idempotência |
| tests/server.test.mjs | 8 | modos, sessão, host, origem, rotas, arquivos, limite de tentativas |
| tests/notion.test.mjs | 3 | contrato e simulação |
| tests/ui.test.mjs | 8 | renderização das telas em Node, minimapa, escape |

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

## Não executado
- **Nenhuma chamada autenticada ao GitHub** (homologação pendente de credenciais autorizadas).
- Modo `readonly` pela interface (as rotas são testadas por HTTP com fixtures).
- Playwright ou outra automação de navegador versionada.
- Aparelhos físicos, toque real, outros navegadores, leitor de tela e contraste.
- Downloads e área de transferência pela interface (um ZIP gerado em Node passou em `unzip -t`).
- Importação e restauração de backup pela interface (a lógica tem teste).
- Migração com um `atlas-v1` real de navegador (testada com dados construídos).
- Carga e desempenho.
