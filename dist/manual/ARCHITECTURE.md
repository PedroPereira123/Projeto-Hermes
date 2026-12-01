# Arquitetura

## Camadas

| Camada | Local |
|---|---|
| Apresentação (Navigation, Memory) | `dist/app.mjs`, `dist/ui/` |
| Domínio e aplicação puros (Core, Operations, Context) | `dist/domain/` |
| Dados demonstrativos | `dist/model.mjs`, `dist/data/` |
| Servidor protegido | `server/app.mjs` |
| Persistência, identidade e rotas centrais (v0.4) | `server/persistence/`, `server/auth/`, `server/hermes/` |
| Ponte local: núcleo e dispositivo (v0.4) | `server/bridge/`, `bridge/` |
| Interface do modo central (v0.4) | `dist/features/hermes/` |
| Integrações (Connect) | `server/github/`, `server/notion/` |
| Memória local e Git (somente leitura) | `server/memory/`, `server/git/`, `dist/features/v03/` |

As regras ficam em `dist/domain/` porque navegador e servidor podem importar os mesmos módulos. Elas não usam DOM nem rede.

- `states.mjs`: quatro eixos de estado e regra de conclusão.
- `progress.mjs`: agregação ponderada, sempre derivada.
- `actions.mjs`: motor de próximas ações.
- `ops.mjs`: aprovações, evidências, checkpoints, eventos e estado dos agentes.
- `memory.mjs`, `context.mjs`: documentos contextuais, linhagem e compilador.
- `validate.mjs`, `store.mjs`: integridade, versão, migração e backup.
- `sync.mjs`: normalização e reconciliação do GitHub.
- `autosync.mjs`: agendador opcional, com uma execução por vez e recuo após falha.
- `changes.mjs`: diferença por registro e mesclagem por campo.
- `redact.mjs`: ocultação de padrões de segredo nas exportações.

Na interface, `ui/panel.mjs` reúne painel contextual, dados do GitHub, vínculos e formulários locais.

## ADR-001 · Evoluir sem trocar de stack (aceita em 30/11/2026)

**Contexto.** A v0.1 usa módulos ES, DOM, SVG e Web Storage. A especificação pede avaliar TypeScript, React, Vite ou Next.js, Octokit, Zod, SQLite, React Flow e Playwright.

**Decisão.** Manter módulos ES, sem build e sem dependências (desde a 0.3.0, `yaml` é a única dependência de execução). No servidor, usar `http`, `fetch` e `node:test` do próprio Node.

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

## ADR-002 · Uma consulta GraphQL em vez de chamadas por Issue (aceita em 30/11/2026)

**Contexto.** A v0.2 fazia duas chamadas REST por Issue. **Evidência.** A introspecção do esquema oficial mostrou `parent`, `blockedBy`, `subIssuesSummary` e `timelineItems` em `Issue`, e uma consulta real com `read:project` respondeu sem erros, com custo 2.

**Decisão.** Trazer tudo na consulta paginada de itens (50 por página, em série). REST só quando uma Issue tem mais de 20 bloqueadores. Outras listas que passam do limite são sinalizadas como incompletas, sem paginação própria.

**Consequências.** Menos requisições e relações com estado. Campos novos do esquema podem exigir ajuste da consulta inteira.

## ADR-003 · Playwright com navegador instalado

`@playwright/test` como única dependência de desenvolvimento, usando Edge ou Chrome já presentes. Evita baixar navegadores; em contrapartida, a versão do navegador não é fixada.

## ADR-004 · Local First, Cloud Optional (aceita na consolidação 0.3.1)

O vault Markdown de cada projeto é a memória técnica primária, e o Notion é a memória estratégica, ligado por referências. Registro completo em `vault/03 - Decisions/ADR-LOCAL-FIRST-001.md`.

**Substituída em parte em 2026-12-01** por `vault/03 - Decisions/ADR-V05-004-SOURCES-OF-TRUTH.md`:
- o Notion passa a ser a fonte primária da documentação formal;
- o vault passa a ser a memória operacional;
- o Hermes não terá cliente Notion.

O Local First do núcleo continua vigente.

## ADR-005 · CI econômico no GitHub Actions (aceita na 0.3.2)

Unitários em matriz de Node e um único job de navegador, que só roda se eles passarem. Usa o Chrome já instalado no runner, sem baixar navegador nem publicar artefatos, e cancela execuções superadas. Roda em Pull Requests e na `main`.

## Rotas

`#/projeto/area/id`. As áreas da v0.1 permanecem; foram acrescentadas `context` e `focus`. Há teste de estabilidade dos IDs da v0.1.

## Estados e conclusão

Uma tarefa está concluída somente se: a execução é `executed`; não há bloqueio; a revisão está aprovada, ou não foi solicitada e não é exigida; a aprovação está `approved` ou não é exigida; e os critérios obrigatórios foram atendidos. Um grupo está concluído se tem tarefas, todas concluídas, e não está bloqueado. Árvore vazia ou toda cancelada não é concluída.

A execução pondera os filhos ativos pelo peso. A conclusão efetiva usa os mesmos pesos e conta apenas tarefas concluídas. Peso inválido vale 1 e é sinalizado. Progresso desconhecido conta como 0 e é informado à parte.

## ADR-006 · Infraestrutura da v0.4

As decisões estão no vault: ADR-V04-001 (SQLite), 002 (contas e sessões), 003 (concorrência), 004 (migração), 005 (ponte), 006 (implantação), 007 (isolamento), 008 (backup) e 009 (Node 22.13). Visão geral em `vault/00 - Overview/ATLAS_INFRASTRUCTURE_V04.md`. O ADR-001 continua valendo: módulos ES sem build; a v0.4 não acrescentou dependências.

## Persistência

**Modo central** (padrão do `npm start`): o estado fica em SQLite; a interface envia diferenças por registro e o servidor decide. Veja `vault/02 - Architecture/PERSISTENCE_ARCHITECTURE.md` e `CONCURRENCY_MODEL.md`. O que segue vale para o **modo do navegador**.

Chave `atlas-v2`; preferências em `atlas-ui`. Ao receber o evento `storage`, a aba adota o estado gravado por outra aba; não há controle de versão por registro, então vale a última gravação. A chave `atlas-v1` é migrada e mantida. Estado ilegível é copiado para `atlas-corrupt-backup` antes de carregar a demonstração. Se a cópia não couber, `save` fica suspenso, com o erro `unrecovered`, até restaurar a demonstração ou importar um backup; o original pode ser baixado em Integrações, e o que for feito nesse intervalo se perde na recarga. `createStore` aceita qualquer objeto com `getItem`, `setItem` e `removeItem`.

## Desempenho

O progresso é recalculado a cada tela. Medições com 100, 500 e 1.000 nós sintéticos estão em docs/V021_RELEASE_REPORT.md; as da persistência central e da leitura Git, em `vault/05 - Tests/TEST_REPORT_V04.md`. No modo do navegador o limite mais próximo é o espaço do `localStorage`; no central, o estado ainda é transferido inteiro.
