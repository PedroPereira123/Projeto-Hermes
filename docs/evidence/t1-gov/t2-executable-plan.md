# T1-GOV — Plano técnico executável da T2

- **Data:** 2026-12-25
- **Estado:** proposta. **T2 = `BLOQUEADA`.** Este plano não autoriza código, push, ensaio nem aceite de ADR.
- **Base do código:** `hermes-code` em `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2`, branch `t2/hermes-core` (sem commits próprios).
- **Fontes:** [inventário de governança](governance-inventory-and-reconciliation.md), [mapa BY](by-bypass-map.md), ensaios HC3 (`hc3-persistence-trials-plan.md`, não publicado), [matriz de prontidão](t2-readiness-matrix.md), ADRs `HC-001..005`, auditoria de arquitetura §4, §7 e §10–11, Plano v0.2 (página privada do Notion) §5–§8 e §12.
- **Placeholders:** `<HOME>`, `<WORKSPACE_ROOT>`, `<HERMES_T13_ROOT>`, `<LOCAL_HOST>`.

## 1. Objetivo e entregáveis

Levar o domínio de gestão do Hermes para dentro do Hermes Code como núcleo puro, com persistência própria em sandbox e CRUD humano por RPC, sem integrar modelos.

| Entregável | Local em `hermes-code` | Onda |
|---|---|---|
| Relatório dos ensaios e parecer sobre C ou B | artefatos da Etapa 0 | 0 |
| Núcleo de domínio e suíte de referência | `packages/hermes-core` | 1 |
| Regra de fronteira e seu teste | `oxlint-plugin-t3code/rules`, `packages/hermes-core` | 1 |
| Contratos RPC | `packages/contracts/src/hermes*.ts` | 2 |
| Tabela Default Deny e executor de mutações | `apps/server/src/hermes` | 2 |
| Persistência, serviço e métodos RPC | `apps/server/src/hermes` | 3 |
| CRUD humano, primeira leitura e CI | `apps/server/src/hermes`, `.github/workflows/t2-validation.yml` | 1 a 4 |
| Dossiê da T2: resultados, logs com SHA-256, pontos tocados no upstream, auditoria | este repositório | 4 |

## 2. Escopo

**Incluído:** projetos, nós, dependências, pesos, critérios, progresso, revisão, aprovação, decisões, evidências, checkpoints e eventos; banco sandbox; operações humanas por RPC; primeira leitura com dados sintéticos.

**Excluído:**

| Fora da T2 | Onde volta |
|---|---|
| Modelos ou LLMs, Context Builder ligado ao compositor, vínculo com threads e runs reais | T3 |
| Painel de Gestão (interface web/desktop) | T3 |
| Ferramenta MCP do Hermes e escrita de agente | gate e ADR próprios |
| Git, CI e GitHub Projects V2 com rede; escrita externa | T4 e T5 |
| RBAC multiusuário, login próprio, credenciais `hag_` | sem fase; ADR próprio |
| Mobile, acesso remoto, dados reais, credenciais, importador do standalone | T5 e T6, com autorização |

**Leitura adotada:** "CRUD humano validado" significa operações completas por RPC autenticado, exercidas por testes. O Plano v0.2 coloca o painel de Gestão na T3. Se Pedro quiser alguma tela na T2, isso muda o escopo e deve ser dito em `D3`.

## 3. Arquitetura aplicável

```text
cliente RPC ──> packages/contracts/src/hermes*.ts ──> apps/server/src/hermes ──> packages/hermes-core
                                                          │  autorização, transação, relógio, IDs
                                                          └──> hermes.sqlite        (statev2.sqlite: só T3)
```

### 3.1 `packages/hermes-core`

- TypeScript puro. Nenhum import de React, Effect, drivers, `apps/server`, rede, `node:fs`, `node:sqlite` ou outro módulo `node:*` em `src/`.
- Portas: `ClockPort`, `IdPort`, `HermesRepositoryPort`. **Quarta porta proposta, `DigestPort`:** o hash da entrega é SHA-256 e o núcleo não pode importar `node:crypto`. O `canonicalJsonDigest` de `packages/contracts` tem a ordenação desejada, mas usa FNV-1a de 64 bits; serve para reconciliar cache, não para identificar um aceite.
- O `uid` atual tem 32 bits e o relógio é lido direto (`dist/domain/ops.mjs`). Ambos passam às portas.
- Exportação por subcaminhos explícitos, como os demais pacotes.
- Fronteira protegida duas vezes: regra nova em `oxlint-plugin-t3code` com teste próprio, e um teste que percorre os imports de `src/`. O teste inclui um caso proibido, para provar que detecta. O nome da regra deve evitar confusão com `no-hermes-unsupported-apis`, que trata do motor JavaScript Hermes do React Native.

### 3.2 `packages/contracts/src/hermes*.ts`

- Arquivos por assunto (candidatos: `hermesDomain.ts`, `hermesRpc.ts`), cada um com subcaminho em `packages/contracts/package.json`.
- Importar sempre `@t3tools/contracts/<subcaminho>`. `RESTRICTED_IMPORT_PATHS`, em `vite.config.ts`, proíbe a raiz `@t3tools/contracts`, que não existe como export.
- Os métodos entram em `WS_METHODS` e no `WsRpcGroup`, em `rpc.ts`.

### 3.3 `apps/server/src/hermes`

| Peça | Regra |
|---|---|
| `HermesSqlite` | `hermes.sqlite` na pasta de estado da sandbox; caminho derivado no próprio módulo |
| Migrador | Tabela de controle própria, uma transação por migração, checksum, recusa de versão nova **sem escrita** |
| Trava | Escritor único em arquivo próprio, liberada pelo sistema quando o processo morre |
| Serviço | Autoriza, valida, grava estado e evento na mesma transação |
| Falha | Hermes fica indisponível de forma explícita; o T3 segue |
| Default Deny | O que não está na tabela é negado; completude de 100% testada |

**Escopos:** leitura com `orchestration:read`, escrita com `orchestration:operate`. Declarar cada método em `CLIENT_GUARDED_RPC_SCOPES`; `RPC_REQUIRED_SCOPES` o inclui por composição (`...CLIENT_GUARDED_RPC_SCOPES`), e a suíte existente `RpcAuthorization.test.ts` exige igualdade com o `WsRpcGroup`. Não repetir a entrada nos dois lugares.

**Sessão `mcp-client`:** ela **pode ter** `orchestration:read` e `orchestration:operate` (`mcpClientScopes`), portanto o escopo não a barra. Hoje quem barra é a recusa do `subject` no upgrade do WebSocket (`rejectMcpClientAudience`, em `EnvironmentAuth.ts`). A T2 testa essa barreira com métodos Hermes e repete a recusa no serviço, pelo `subject`.

**Pontos do upstream que a T2 toca** (lista a manter, `ADR-HC-005`): `packages/contracts/package.json`, `rpc.ts`, `clientRpcPermissions.ts`; registro dos handlers em `ws.ts` e da camada no servidor; `oxlint-plugin-t3code/index.ts` e `vite.config.ts`; `pnpm-lock.yaml` e, se preciso, `knip.jsonc`. **Zero alteração** em `Migrations.ts`, `orchestration-v2`, OAuth e drivers globais.

### 3.4 Tabela Default Deny adaptada

O standalone tem 18 coleções, 36 regras de CRUD, 268 campos, 244 transições, 23 travas, 8 coleções de autoria e 5 papéis. A adaptação troca papéis por um decisor e mantém completude. Proposta de destino:

| Destino na T2 | Coleções |
|---|---|
| Operações humanas | `projects`, `nodes`, `dependencies`, `milestones`, `approvals`, `decisions`, `evidence`, `snapshots` |
| Escrita só pelo servidor; leitura humana | `events` |
| Declaradas e **negadas** no RPC | `agentRuns`, `syncRuns`, `links`, `docs`, `integrations`, `connections`, `presets`, `supervision`, `learningLog` |

"Negada" é uma classificação explícita e testada, não ausência. As funções puras dessas coleções ainda podem existir no núcleo quando um caso de referência precisar delas.

Regras de fronteira (auditoria §7.2, ajustadas pela §11.2): `projectId` explícito; entidade por `(projectId, id)`; chaves compostas; autoria e hora do servidor; revisão esperada; idempotência por `(projectId, subject, operação)` com hash do conteúdo; campo desconhecido recusado. O registro diz "decidido pela sessão `<subject>`, método `<method>`" e não afirma presença humana.

### 3.5 Regras de domínio

| Tema | Regra na T2 | Prova |
|---|---|---|
| Referência | 64 casos do standalone: `domain` 23, `operations-v021` 12, `sync-v021` 26, `v03-context` 3 | mesmos nomes e resultados; diferença deliberada exige ADR |
| `100/25` | Filhas de pesos 3 e 1 executadas, só a menor aprovada: execução 100%, conclusão ponderada 25% | fixture nova |
| `100/100` | As duas aprovadas: 100% e 100% | fixture nova |
| Estado formal | Categoria separada da métrica ponderada: 100% com aprovação do grupo pendente ou rejeitada **não** é concluído | grupo pendente, rejeitado, aprovado e não exigido, com dependentes |
| Revisão da entrega | `deliveryContentHash` e `deliveryRevision` | vetores fixos nos dois sistemas |
| `D1` | Mudança material em folha local aprovada invalida o aceite e preserva o histórico | `REG-D1-01..05` |
| `D2` | Ciclo entre atividade e grupo ancestral, direto ou indireto, é recusado | `REG-D2-01..05` |
| `D3` | Decisão sobre grupo tem efeito coerente no estado formal | `REG-D3-01..03` |

**`D1`, `D2` e `D3` desta seção são achados da auditoria**, não as decisões `D1..D5` da matriz. Cada um começa por um teste que falha. `D2` ainda não tem categoria de paridade: se o teste não reproduzir o problema, parar e registrar. A semente sintética precisa passar na validação nova antes de `D2` entrar.

**Forma canônica** (inventário §8.2, a confirmar por Pedro em `D1` da matriz):

- Chaves ordenadas por **unidade de código UTF-16**, como em `Array.prototype.sort` e na RFC 8785. Não usar `localeCompare` nem ordem por ponto de código: elas divergem entre `U+E000..U+FFFF` e caracteres acima de `U+FFFF`.
- `trim` e fim de linha em LF. São normalizações do Hermes, aplicadas **antes** da serialização; a RFC 8785 não as faz.
- Sem campos voláteis; critérios na ordem do domínio; evidências submetidas e filhas por ID.
- `deliveryContentHash` = SHA-256 (UTF-8) do conteúdo material; `deliveryRevision` = SHA-256 de `{projectId, nodeId, sequence, deliveryContentHash}`.
- Vetores: chaves com emoji e com `U+FF5E`, CRLF contra LF, espaços nas pontas, acento composto contra decomposto, campo ausente contra nulo, substituto UTF-16 isolado. Ponto aberto: a proposta não aplica normalização Unicode (NFC), então acentos compostos e decompostos geram hashes diferentes. Manter assim salvo decisão contrária.

**Dependências da suíte de referência.** `sync-v021` importa `server/github/client.mjs` e `provider.mjs`; os três outros arquivos não usam rede, mas dois dependem da semente em `dist/model.mjs`. Esse apoio fica em pasta de teste, com cliente simulado, e nunca em `hermes-core/src`. Os 26 casos provam a função pura; a equivalência do GitHub Projects V2 continua sendo da T5.

### 3.6 Riscos herdados

`RR-01..RR-21`, `T14-R1..R3` e `RB2-R01..R15` seguem com a situação descrita no inventário §4. A T2 não os encerra. O que muda o trabalho está na §12.

## 4. Dependências e pré-requisitos

| Pré-requisito | Situação | Libera |
|---|---|---|
| T0 aceita; T1 homologada em `b7bcf3bfe4` | atendido | — |
| PR #19 avaliado | atendido; merge é decisão à parte | — |
| Aceite de `HC-001`, `HC-002` com DA-01, `HC-004` com as regras do inventário §8.2, `HC-005` | decisão `D1` | Ondas 1 e 2 |
| Autorização dos ensaios e do critério de ratificação | decisão `D2` | Etapa 0 |
| Ratificação do `ADR-HC-003` com base nos resultados | depende da Etapa 0 | toda a T2 formal e, em especial, a Onda 3 |
| Desbloqueio da T2, com donos BY e push nas branches da T2 | decisão `D3` | Onda 1 em diante |

O Plano v0.2 §12 pede o `ADR-HC-003` ratificado **antes** da entrada na T2. Por isso a Etapa 0 é preparatória, em branch descartável, e nenhuma onda começa antes da ratificação. Adiantar a Onda 1, que não persiste nada, seria uma exceção que só Pedro pode conceder.

## 5. Sequência de implementação

| Etapa | Passos, em ordem | Porta de saída |
|---|---|---|
| **0. Ensaios** | 1. Registrar `D2`. 2. Branch descartável a partir de `b7bcf3bfe4`. 3. Harness `--run` (parte A). 4. Protótipo e suítes de integração (parte B). 5. Medições e relatório. 6. Revisão independente. 7. Ratificação ou retorno a B | `ADR-HC-003` ratificado; protótipo descartado |
| **1. Núcleo** | 1. CI mínimo da branch. 2. Pacote e portas. 3. Teste e regra de fronteira. 4. Portar as 64 referências e vê-las falhar por falta de código. 5. Portar o domínio até passarem. 6. Fixtures `100/25` e `100/100`. 7. `D1`, `D2`, `D3`: teste vermelho, depois verde. 8. Forma canônica e vetores | 64/64, fixtures novas, fronteira ativa |
| **2. Contratos e autorização** | 1. Contratos e subcaminhos. 2. Tabela com completude. 3. Negativos da tabela. 4. Executor de mutações corrigido, com testes próprios. 5. Campanha dirigida | 100% classificado; nenhum sobrevivente sem justificativa |
| **3. Persistência e RPC** | 1. `HermesSqlite`, migrador e trava. 2. Repositório atrás da porta. 3. Serviço transacional. 4. Métodos RPC e escopos. 5. Negativos §7.4. 6. `R2-A..D`. 7. Backup e restauração | suítes verdes nos dois sistemas; T3 sobe com o Hermes ausente, quebrado ou mais novo |
| **4. Fechamento** | 1. CRUD humano ponta a ponta. 2. Primeira leitura sintética. 3. CI completo. 4. Auditoria adversarial independente. 5. Correções e dossiê | critérios da §7; aceite de Pedro |

**Executor de mutações (`RB2-R11`, `RB2-R12`).** Escrever um novo, sem copiar o padrão antigo:

1. A suíte passa sem mutação antes de começar; senão, a campanha aborta.
2. Resultado lido do relatório estruturado do teste. Só **asserção que falhou** conta como detecção.
3. `timeout`, falha de processo, erro de compilação e relatório ausente são categorias próprias, nunca detecção, em qualquer grupo de testes.
4. Filtro sem correspondência ou zero mutações executadas encerra com erro.
5. Cada mutação roda em cópia descartável; a árvore original é conferida por hash no fim.
6. O executor tem testes para sobrevivente, detecção, timeout, queda e filtro vazio.

**Negativos §7.4:** nó de A pedido em B; pai ou dependência de outro projeto; projeto inexistente ou excluído; sessão só de leitura escrevendo; sessão `mcp-client`; chave repetida com conteúdo diferente; revisão antiga; autoria ou hora forjada; assinatura sem vazamento.

| Item | Prova na T2 |
|---|---|
| `R2-A` redução de autoridade persiste | Após restaurar cópia antiga, sessão revogada ou sem escopo segue recusada: a autoridade vem do T3, não do `hermes.sqlite` |
| `R2-B` recuperação inválida | Cópia adulterada, truncada ou de versão nova é recusada sem alterar o banco vivo |
| `R2-C` credencial antiga | Nenhum caminho de autenticação do Hermes; credencial `hag_` não é aceita em lugar algum |
| `R2-D` repetição após rollback | Pedido de linhagem anterior é recusado e não gera evento |

Controles BY da T2: `BY-12` (nenhum aceite inferido), `BY-05` (inventário MCP sem entrada Hermes), `BY-08` (fronteira do núcleo) e `BY-10` (segredo sintético ausente de log, evidência, exportação e erro).

## 6. Distribuição entre agentes

Modelos são propostos; Pedro ou o coordenador podem trocar. A regra fixa é que **quem implementa não audita**.

| Papel | Modelo proposto | Tarefa |
|---|---|---|
| Coordenador | agente orquestrador da missão | Sequência, checkpoints, dossiê; não aceita por Pedro |
| Implementador do núcleo | Claude Opus | Onda 1 |
| Implementador de contratos e autorização | Claude Opus | Onda 2 |
| Implementador de persistência | Claude Opus | Etapa 0, parte B, e Onda 3 |
| Tarefas mecânicas: fixtures, CI, tabelas | Claude Sonnet | apoio às ondas |
| Auditor adversarial | Grok 4.7 ou Codex | Etapa 0 e Onda 4 (`RB2-R15`: de outro fornecedor) |
| Decisor | Pedro | `D1..D5`, ratificação e aceite |

- **No CI:** jobs independentes em paralelo.
- **No notebook (4 GiB):** um agente de escrita por vez, sem `pnpm install`, typecheck, lint geral ou suíte completa. Só edição, `node --check` e testes pequenos.
- As ondas são seriais. Na Onda 2, tabela e executor podem andar em paralelo se forem arquivos distintos e worktrees separadas.

## 7. Critérios de aceite

| # | Saída da T2 no Plano v0.2 §12 | Prova exigida | ADR |
|---|---|---|---|
| A1 | Regressões dos 64 casos preservadas | 64/64 no CI, com mapa caso antigo → novo | `HC-001` |
| A2 | Evoluções documentadas | `D1..D3` com registro do vermelho e do verde; ADR para cada resultado mudado | `HC-004` |
| A3 | `100/25` e `100/100` | Fixtures e estado formal separado | `HC-004` crit. 2 e 3 |
| A4 | Negativos de ciclos, pesos e IDs | Suíte do núcleo e do serviço | `HC-002`, `HC-004` |
| A5 | Negativos de concorrência | Revisão antiga, idempotência e segundo escritor | `HC-002`, `HC-003` |
| A6 | Negativos de integridade | §7.4 completo, inclusive `mcp-client` | `HC-002` crit. 3 |
| A7 | Migração e restauração | Migrador, `R2-A..D`, backup verificado | `HC-003` ratificado |
| A8 | CRUD humano validado | Criar, ler, alterar, excluir e decidir por RPC autenticado | `HC-002` |
| A9 | Primeira leitura com sintéticos | Projeto sintético lido por RPC após reinício | `HC-003` |
| A10 | Sem integração de modelos | Fronteira ativa; inventário MCP sem Hermes | `HC-001` crit. 1, `HC-002` |

Também obrigatórios: tabela 100% classificada e sem mutante sobrevivente injustificado; modelo de ameaça escrito (`HC-002` crit. 1); contrato da revisão (`HC-004` crit. 1); lista de pontos do upstream; jobs da T1 sem regressão; auditoria independente sem bloqueador. O aviso do limite de segurança na interface fica para a T3, junto com o painel. `HC-004` crit. 6 (briefing com dois provedores) também é da T3.

Teste obrigatório `NOT_RUN` não vira aprovação.

## 8. Testes e CI

**Blueprint de `.github/workflows/t2-validation.yml`. O arquivo não foi criado.** Gatilho por push em `t2/hermes-core`; `contents: read`; ações fixadas pelos SHAs de `t1-validation.yml`; `bash` com `pipefail`.

| Job | Runner | Conteúdo | Desde |
|---|---|---|---|
| `checks` | Ubuntu | `vp run knip:check`, `vp run i18n:check`, `vpr check` | Onda 1 |
| `hermes-core` | Ubuntu e Windows 2025 | Unidade, 64 referências, fixtures, vetores de hash, fronteira | Onda 1 |
| `contracts-auth` | Ubuntu | Contratos, `RpcAuthorization.test.ts`, completude e negativos | Onda 2 |
| `mutations` | Ubuntu | Campanha dirigida, em partes paralelas | Onda 2 |
| `hermes-server` | Ubuntu e Windows 2025 | `apps/server/src/hermes`: persistência, RPC, restauração, queda | Onda 3 |
| `t1-regression` | Ubuntu (4 partes) e Windows 2025 | `apps/server` completo no Ubuntu e as suítes obrigatórias da T1 no Windows | Onda 1 |
| `evidence` | Ubuntu | Junta resumos, gera `SHA256SUMS` e varre dados pessoais e segredos | Onda 1 |

- `t1-validation.yml` só dispara em `t1/remediation/t1-candidate`; por isso a regressão da T1 é repetida no workflow novo, sem editar o antigo.
- Cada job publica totais de arquivos, testes, falhas e ignorados. **Zero testes encontrados é falha.**
- Comparar falhas do Windows com os 85 `FAIL_BOTH` conhecidos. Falha fora dessa lista é regressão até prova contrária.
- Regras já ativas afetam os testes: sem laço de testes, sem relógio real, sem espera por polling, sem aumento de timeout sem motivo.
- Ordem de custo: suíte do pacote, depois servidor, depois regressão completa por onda.

## 9. Checkpoints

- `b7bcf3bfe4` é imutável. Conferir no começo e no fim de cada onda que a branch descende dele.
- Commits atômicos em `t2/hermes-core`, com teste e código do mesmo comportamento. Sem `--no-verify`, rebase, squash ou force-push.
- Fim de onda: SHA, run do CI, resumo, `SHA256SUMS`, pontos tocados no upstream, `NOT_RUN` e riscos novos. Registrar neste repositório.
- Push só nas branches autorizadas em `D2` e `D3`. Tag, PR e merge exigem autorização própria.
- Retomada: ler o último registro, conferir o SHA e a árvore limpa e repetir a verificação da onda antes de seguir.

## 10. Rollback

| Situação | Ação |
|---|---|
| Onda reprovada | Reverter com commits de `revert` até a última onda aceita |
| T2 abandonada | Preservar `t2/hermes-core` como histórico; retomar de `b7bcf3bfe4` em branch nova. Sem reset nem force-push |
| Dados da sandbox | Parar o servidor, guardar cópia se houver diagnóstico pendente e mover `hermes.sqlite`, `-wal`, `-shm` e a trava. Nunca tocar `statev2.sqlite` |
| Hermes defeituoso | Desativar o módulo; o T3 tem de subir sem ele (`HC3-E7`) |
| Etapa 0 falha | Corrigir uma vez e repetir. Persistindo, levar a estratégia B a Pedro com ensaios próprios |
| Fork inviável | Standalone preservado em `2c7aa63`, sem data de desligamento |

Um clone limpo de `b7bcf3bfe4` deve reproduzir a T1 em qualquer momento; esse é o teste do rollback.

## 11. Custo e consumo

- **US$ 0** adicional: só runners públicos padrão. Parar se surgir cobrança, runner maior ou serviço pago.
- Regime informado na ordem da missão: `REMOTE-FIRST, HUMAN-ON-EXCEPTION` até 05/01/2027. Ele não substitui `D1..D3`, push, merge nem release.
- Notebook com cerca de 386 MiB livres de 3.974 MiB na Onda 0: trabalho em série e nada pesado local.
- Uma execução de CI por versão de branch; cancelar a anterior. Não disparar workflows herdados.
- Auditorias dirigidas ao delta; não repetir campanhas amplas.

## 12. Riscos técnicos

| Risco | Efeito na T2 | Tratamento |
|---|---|---|
| Upstream em movimento | Conflito em `rpc.ts`, `ws.ts` e contratos | Diferença mínima e localizada; sem atualizar a base durante a T2 |
| Bloqueio de arquivo SQLite no Windows (`RB2-R02`, `RB2-R07`) | Falha intermitente ao restaurar | Fechar handles, recusar em vez de forçar, testar no Windows 2025 |
| C não é atômica com o T3 | Vínculo pode sumir entre leitura e gravação | Reconciliação; na T2 não há vínculo com o runtime real |
| Restauração reativa autoridade (`RB2-R08`) | Reabre aceite ou pedido antigo | Linhagem nova após restauração; `R2-A` e `R2-D` |
| Trava liberada com fechamento falho (`RB2-R01`) | Dois escritores | Não liberar sem fechamento confirmado; teste de falha |
| Resíduos em claro (`RB2-R03`) | Cópias intermediárias expostas | Só dados sintéticos; tratar antes de dado real |
| `effect-tsgo`, `knip`, `oxlint` rígidos | Atraso por export sem uso ou padrão proibido | CI desde o primeiro commit da Onda 1; exportar só o que tem consumidor; não suprimir regra sem motivo |
| Hash canônico | UTF-16 contra ponto de código, NFC, CRLF | Vetores fixos nos dois sistemas |
| Executor de mutações (`RB2-R11`, `RB2-R12`) | Evidência falsa de detecção | Executor novo com testes, §5 |
| Prova só em Linux (`RB2-R05`) | Diferença de Windows passa | Persistência e hash rodam nos dois |
| Suíte Windows parcial e 85 falhas prévias (`RR-12`) | Regressão confundida com falha antiga | Comparação nominal |
| `mcp-client` com escopos de orquestração | Escopo sozinho não barra | Recusa pelo `subject`, §3.3 |
| `RR-01`, `RR-16`, `RR-17`, `RR-20`, `RR-21` (worktrees) | Limpeza ou recusa em worktree da T2 | Remoção manual e conferida; sem limpeza automática |
| `RR-13` (`yaml` ausente na worktree documental) | `npm test` local pode falhar | Rodar os arquivos necessários; suíte completa no CI |
| Demais `RR`: `02`–`11`, `14`, `15`, `18`, `19` e `T14-R1..R3` | Sem mudança prevista pela T2 | Preservar na regressão da T1; reabrir se a T2 tocar a área |
| `RB2-R04`, `R06`, `R09`, `R10`, `R13`, `R14`, `R15` | Do standalone ou de processo | Mantidos no inventário; `R15` define auditor de outro fornecedor |
| Harness HC3 nunca executado | Erro do próprio script na Etapa 0 | Separar defeito do harness de falha da estratégia |

## 13. Condições de interrupção

Parar, preservar o estado e avisar Pedro, com SHA, log e opção recomendada, se ocorrer qualquer item:

1. `HC3-E*` em `FAIL` após uma correção, ou exigência de atomicidade com o T3.
2. Escrita do Hermes em `statev2.sqlite`, `state.sqlite` ou `migrationEntries`, em qualquer ambiente.
3. Necessidade de alterar `Migrations.ts`, `orchestration-v2`, OAuth ou driver global.
4. Dado real, credencial, perfil vivo ou segredo em teste, log ou commit.
5. Regressão da T1 confirmada, ou caso de referência que só passa mudando o resultado esperado sem ADR.
6. `D2` da §3.5 não reproduzido, ou semente recusada pela validação nova.
7. Método Hermes alcançável por `mcp-client`, por sessão sem escopo ou por projeto cruzado.
8. Mutante sobrevivente sem justificativa em regra de aceite, autoria ou isolamento.
9. A mesma falha de CI três vezes sem causa identificada.
10. Cobrança prevista, ação remota não autorizada, ou necessidade de merge, release, tag ou force-push.
11. Divergência entre este plano e um ADR aceito.
12. Notebook sem memória para operar com segurança, ou alteração inesperada em worktree preservada.

"Avisar Pedro" não autoriza a alternativa: a missão espera a decisão.

---

> **Cópia publicada e sanitizada.** 1 identificador(es) mascarado(s) e 1 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
