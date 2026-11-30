# Arquitetura

## Camadas

| Camada | Local |
|---|---|
| Apresentação (Navigation, Memory) | `dist/app.mjs`, `dist/ui/` |
| Domínio e aplicação puros (Core, Operations, Context) | `dist/domain/` |
| Dados demonstrativos | `dist/model.mjs`, `dist/data/` |
| Servidor protegido | `server/app.mjs` |
| Integrações (Connect) | `server/github/`, `server/notion/` |

As regras ficam em `dist/domain/` porque navegador e servidor podem importar os mesmos módulos. Elas não usam DOM nem rede.

- `states.mjs`: quatro eixos de estado e regra de conclusão.
- `progress.mjs`: agregação ponderada, sempre derivada.
- `actions.mjs`: motor de próximas ações.
- `ops.mjs`: aprovações, evidências, checkpoints, eventos e estado dos agentes.
- `memory.mjs`, `context.mjs`: documentos contextuais, linhagem e compilador.
- `validate.mjs`, `store.mjs`: integridade, versão, migração e backup.
- `sync.mjs`: normalização e reconciliação do GitHub.

## ADR-001 · Evoluir sem trocar de stack (aceita em 30/11/2026)

**Contexto.** A v0.1 usa módulos ES, DOM, SVG e Web Storage. A especificação pede avaliar TypeScript, React, Vite ou Next.js, Octokit, Zod, SQLite, React Flow e Playwright.

**Decisão.** Manter módulos ES, sem build e sem dependências. No servidor, usar `http`, `fetch` e `node:test` do próprio Node.

| Alternativa | Por que não agora | Quando reavaliar |
|---|---|---|
| React com Vite ou Next.js | Migrar tudo de uma vez arriscaria os recursos existentes. O redesenho por tela atende ao tamanho atual. | Estado concorrente ou milhares de nós visíveis. |
| TypeScript | Exige build ou etapa extra. | Junto com React, começando por `domain/`. |
| Octokit | A leitura usa poucas consultas; o cliente próprio é testável. | Ao adotar GitHub App. |
| Zod | `validate.mjs` cobre regras relacionais que um schema não cobre. | Ao receber webhooks. |
| React Flow | O mapa em SVG atende à expansão progressiva. | Se houver edição gráfica. |
| SQLite ou PostgreSQL | Não há usuários nem persistência no servidor. | v0.4. |
| Playwright | Exige baixar dependências e navegadores. | Antes da v0.4. |

**Consequências.** Sem verificação estática de tipos. A interface monta HTML como texto, então todo valor externo precisa passar por `esc`. A estrutura de monorepo não foi adotada.

## Rotas

`#/projeto/area/id`. As áreas da v0.1 permanecem; foram acrescentadas `context` e `focus`. Há teste de estabilidade dos IDs da v0.1.

## Estados e conclusão

Uma tarefa está concluída somente se: a execução é `executed`; não há bloqueio; a revisão está aprovada, ou não foi solicitada e não é exigida; a aprovação está `approved` ou não é exigida; e os critérios obrigatórios foram atendidos. Um grupo está concluído se tem tarefas, todas concluídas, e não está bloqueado. Árvore vazia ou toda cancelada não é concluída.

A execução pondera os filhos ativos pelo peso. A conclusão efetiva usa os mesmos pesos e conta apenas tarefas concluídas. Peso inválido vale 1 e é sinalizado. Progresso desconhecido conta como 0 e é informado à parte.

## Persistência

Chave `atlas-v2`; preferências em `atlas-ui`. A chave `atlas-v1` é migrada e mantida. Estado ilegível é copiado para `atlas-corrupt-backup` antes de carregar a demonstração. `createStore` aceita qualquer objeto com `getItem`, `setItem` e `removeItem`.

## Desempenho

O progresso é recalculado a cada tela. Não houve medição com árvores grandes.
