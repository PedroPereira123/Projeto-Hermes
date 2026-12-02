---
id: PLAN-V05-B2
title: "Plano executivo do B2 da v0.5: Agent Core e modo portátil"
type: plan
status: active
related_documents: [PLAN-V05, PRD-V05, ACCEPT-V05, AGENT-INT-ARCH, ADR-V05-003, ADR-V05-005, BACKLOG-V05, CLOSE-V05-B1, HOMOLOG-V05]
authors: [claude]
created: 2026-12-02
---

# Plano executivo do B2 · Agent Core e modo portátil

**Estado: autorizado em 2026-12-02.** O proprietário autorizou o B2 e aprovou as decisões D-B2-1 a D-B2-8 (seção 8). Os contratos da execução (T0) ficam em `vault/04 - Development/V05_B2_CONTRACTS.md`, nas branches de implementação.

**Base:** `main` = `5bfad90` (árvore idêntica a `e8ace83`), B1 encerrado e G1 parcial: núcleo aprovado em 2026-12-02 ([[CLOSE-V05-B1]]). **G1 integral não aprovado; credenciais reais seguem proibidas.** No B2 só existem identidades e credenciais de **sandbox** (`ATLAS_DATA_DIR` isolado, dados sintéticos, tokens descartáveis).

## 1. Resumo executivo

O B2 transforma "agente" de um catálogo estático da interface em **identidade persistente com credenciais revogáveis, associação por projeto, supervisão e sessões (AgentRun) com seis estados**, e deixa o Hermes **portátil** (SSD entre máquinas, trava de instância, backup cifrado). Fecha também R-02, R-11 e R-12.

Ele **não** cria a API `agents/v1`, o adaptador MCP nem nenhum acesso HTTP de agente: isso é o B3. O B2 entrega o **núcleo** (serviços, banco, regras, CLI do proprietário) e o prova com testes e sandbox. O B3 só conecta esse núcleo ao HTTP e ao MCP.

Esforço relativo (P/M/G): identidade e credenciais M · associação e supervisão M · AgentRun e migrações **G** · modo portátil M · R-02 P · backup cifrado M · R-11/R-12 P · extensão da tabela e mutações M.

## 2. Resultado da revisão (PRD, arquitetura, ADRs, plano, critérios)

A leitura cruzada dos documentos com o código de `5bfad90` encontrou pontos que o plano de implementação não torna explícitos. Eles viram decisões ou etapas abaixo.

| # | Achado | Consequência no plano |
|---|---|---|
| **RB2-01** | `server/persistence/schema.mjs`: a migração 1 é **gerada** de `RECORD_COLLECTIONS`, que deriva de `COLLECTIONS` (`dist/domain/changes.mjs`). Acrescentar uma coleção nova (supervisão, Learning Log, etc.) **reescreveria a migração 1 publicada**: bancos já em v1+ não ganhariam a tabela e bancos novos teriam outra forma. Viola a regra "não edite as publicadas" | Etapa T1 congela a lista da migração 1 (`COLLECTIONS_V1`) e cria as tabelas novas em migração 5+ com `recordTable`. Teste compara esquema de banco novo × banco migrado a partir do v0.4. `inspect.mjs` (`REQUIRED_COLUMNS`) e `migration.mjs` também derivam da lista viva: revisar |
| **RB2-02** | O plano diz que o B2 emite, expira e revoga credenciais, mas a **verificação** do Bearer é HTTP (B3). D04 exige "emissão, expiração e revogação por credencial, com outra intacta" | O B2 entrega um **serviço de credenciais no núcleo** (emitir, verificar, renovar, revogar, último uso), testado sem HTTP. O B3 só o liga ao Bearer. Canal do proprietário no B2: CLI e rotas de proprietário com cookie; a interface é B5 |
| **RB2-03** | Hoje `users.kind = 'agent'` já existe sem login HTTP (`auth.mjs`: `usable` só para `human`), e `memberships.role = 'agent'` existe. Perfil e supervisor não têm coluna | Reaproveitar `users` como identidade e `memberships` como associação (ALTER para perfil e supervisor), em vez de criar tabela paralela. Evita um segundo conceito de "agente" |
| **RB2-04** | `nodes.agent` e `agentRuns.agent` são **índices numéricos** do catálogo `dist/model.mjs` (usado também pela interface estática em `dist/ui` e `dist/app.mjs`). O estado do navegador (`dist/domain/store.mjs`, `VERSION = 2`) e o banco guardam esses índices | Duas migrações coordenadas: estado v2 → v3 (navegador) e migração de dados no banco. IDs estáveis: o catálogo vira **identidades demonstrativas** com mapeamento fixo por índice, marcadas `demo`, isoladas de identidades reais |
| **RB2-05** | A matriz de estados do AgentRun está na arquitetura, mas o enum atual é `started/interrupted/finished` e a tabela Default Deny já declara `pairs(RUN, …)` e o selo `runClosed` "compatível com os seis estados" | O B2 troca o enum e regenera os pares permitido/negado; a regra de selo não muda. A matriz 6×6 por ator vira teste gerado |
| **RB2-06** | A **exclusão operacional servidor × CLI** (ressalva dependente do B2 no parecer do B1) só se resolve com a trava de instância escritora. `verify`/`restore` (DA-V05-B1-02) assumem "banco parado" sem poder confirmar | A trava (T6) deve ser consultada por `backup`, `verify`, `restore` e pelo backup cifrado. Fecha a ressalva |
| **RB2-07** | R-05 (chaves da ponte em claro) está ligado a "antes de qualquer uso da ponte por agentes", mas **nenhum bloco o recebe** no plano. Agentes usam o adaptador stdio, não a ponte | Registrar como **fora do B2**; permanece condicionado a exposição remota ou uso da ponte por agentes. Confirmar na decisão D-B2-6 |
| **RB2-08** | Critérios G1 3, 4 e 5 (completude, propriedade por credencial, mutações) exigem **revalidação** com as coleções e regras novas ([[PLAN-V05-B1]], E4). O job de mutações roda só em Pull Request (até 150 min) | A extensão da tabela e das mutações é etapa própria (T9), com campanha no CI do PR. Sem isso, o G1 integral nunca fecha |
| **RB2-09** | Backup cifrado e o escopo SQLite do B1 (DA-V05-B1-02): só banco parado ou cópia autocontida; instalação por cópia validada com SHA-256 | O backup cifrado cifra **a cópia autocontida** produzida pelo `backup` existente e restaura pelo `restore` do B1, sem manipular WAL. A frase de recuperação nunca passa por argumento de linha de comando (aparece na lista de processos) |
| **RB2-10** | Os documentos de arquitetura ainda dizem "proposto" e "ainda não implementado"; ADR-002 e 005 têm partes condicionadas | Atualizar no encerramento do B2 (T10), sem alterar o texto das decisões; tecnologia de cifragem de volume e transporte continuam condicionadas |

Consistência verificada sem divergência: ADR-V05-003 (identidade/credenciais), matriz de estados, DA-04 (várias credenciais), DA-01 (fronteira = projeto; inexistente e não autorizado respondem igual), 17 critérios D01–D17 (B2 toca D04 e D05, e prepara D09/D10).

## 3. Escopo

**Dentro:** credenciais e identidade (RF-02) · associação e supervisão · AgentRun de seis estados, presença, predecessor, Learning Log preliminar (RF-06) · migrações (estado v3, banco 5+) · `agentState` para N sessões e alerta em `nextActions` · R-11, R-12 · modo portátil, trava, verificação de Node/Git, desligamento seguro (RF-01) · R-02 · backup cifrado · extensão do Default Deny e das mutações.

**Fora:** rotas `agents/v1`, Bearer HTTP, adaptador MCP, fila, DPAPI, categorias de saída, R-10 (B3) · Context Builder, Learning Log completo, skills, retenção (B4) · Agent Center e UI nova (B5) · cifragem de volume e duas máquinas físicas (B6/D09) · credenciais reais, dados reais, exposição remota, escrita em GitHub ou Notion.

## 4. Dependências

```mermaid
flowchart TD
 G1p[G1 parcial: núcleo ✔] --> AUT[Autorização do B2 + decisões D-B2]
 AUT --> T0[T0 Contratos e esquema]
 T0 --> T1[T1 Migrações e fixtures]
 T1 --> T2[T2 Identidade e credenciais]
 T2 --> T3[T3 Associação e supervisão]
 T1 --> T4[T4 AgentRun, 6 estados, N sessões]
 T0 --> T6[T6 Modo portátil e trava]
 T0 --> T7[T7 R-02 nlink]
 T6 --> T8[T8 Backup cifrado]
 T1 --> T5[T5 R-11 e R-12]
 T3 --> T9[T9 Tabela, esquema e mutações]
 T4 --> T9
 T5 --> T9
 T9 --> T10[T10 Sandbox, evidências, revisão e encerramento]
 T7 --> T10
 T8 --> T10
 T6 --> T10
```

**Caminho crítico:** T0 → T1 → T2 → T3 → T9 → T10. T4 é o maior bloco e corre ao lado de T2/T3. T6, T7, T8 e T5 não dependem da identidade.

**Gate de saída do B2 (não é G1):** D04 e D05 com evidência em sandbox; migrações testadas sobre banco v0.4; G1 integral continua dependendo do B3.

## 5. Etapas

Regra comum a todas: **o teste vem antes** (vermelho registrado); declarar coleção/campo novo em `dist/domain/schema.mjs` e classificar em `server/auth/permission-table.mjs`; migração só acrescentada; `.md` da raiz alterado é copiado para `dist/manual/`; texto editável escapado.

### T0 · Contratos e esquema (curta, serial, antes de tudo)
- Documento de desenho com: tabelas e colunas novas, nomes dos seis estados no domínio, formato da credencial, erros tipados, linhas planejadas na tabela Default Deny, numeração das migrações **reservada por trilha** (5 identidade e associação · 6 coleções novas · 7 transformação de dados de agentRuns e `agent`).
- ADRs só se uma decisão D-B2 mudar uma decisão aceita.
- **Aceite:** revisão do proprietário das decisões da seção 8; contratos congelados.

### T1 · Migrações e fixtures (serial, curta)
- `COLLECTIONS_V1` congelada (RB2-01); `recordTable` reutilizado nas migrações novas; `inspect.mjs`/`migration.mjs` atualizados.
- Fixtures de banco geradas **das tags reais**: v0.4.0 (esquema 4) e `main` atual; teste de migração sobre cada uma (lição IND-V04-004) e comparação de esquema novo × migrado.
- **Aceite:** esquema de banco novo ≡ banco migrado; `npm test` 560 + novos verdes; migração idempotente; rollback por restauração do backup testado.

### T2 · Identidade e credenciais
- Tabela `agent_credentials` (só no banco): id, agente, rótulo da máquina, hash, criada, expira, revogada, último uso. Segredo `hag_` opaco, ≥ 256 bits, exibido **uma vez**, hash no servidor, comparação em tempo constante.
- Serviço: emitir, verificar (`unauthenticated`/`revoked`/`expired`), renovar, revogar, último uso. Só o proprietário emite, renova e revoga.
- CLI do proprietário (`npm run hermes -- agent …`) e rotas de proprietário por cookie; sem UI (B5).
- **Aceite:** AC-01 a AC-06 (seção 6).

### T3 · Associação e supervisão
- Perfil e supervisor opcional na associação (ALTER em `memberships`); sem ciclos (próprio, direto, indireto); supervisor deve estar no mesmo projeto.
- Registros de supervisão como coleção própria (migração 6); o supervisor nunca edita o alvo.
- **Aceite:** AC-07 a AC-10.

### T4 · AgentRun, seis estados, N sessões (maior bloco)
- Enum e transições conforme a arquitetura; presença separada do estado; `predecessor`; Learning Log preliminar (coleção, migração 6).
- `agentState` agrega N sessões; `nextActions`: alerta de sobreposição em vez de penalidade.
- Migração de dados: `started`→em execução, `interrupted`→interrompida, `finished`→encerrada, **sem inventar histórico**; `agent` índice → identidade demonstrativa (RB2-04); estado do navegador v2 → v3.
- **Aceite:** AC-11 a AC-17.

### T5 · R-11 e R-12
- R-11: `reset-password` em conta desativada exige confirmação explícita; sem ela, recusa e a conta permanece desativada.
- R-12: alteração de registro excluído em paralelo devolve **conflito** (não 403) **antes** da autorização, sem revelar existência a quem não é do projeto (DA-01).
- **Aceite:** AC-18 e AC-19. R-12 toca `permissions.mjs`/repositório: coordenar com T9.

### T6 · Modo portátil e trava
- `ATLAS_DATA_DIR` e raízes de memória relativos à raiz da instância ou resolvidos por **perfil de máquina** (hoje `ATLAS_MEMORY_BINDINGS` exige absoluto).
- Trava de instância escritora (arquivo com host e PID; trava obsoleta recuperável só no mesmo host com PID morto e confirmação); consultada por servidor e CLI (RB2-06).
- Verificação de Node ≥ 22.13 e Git; desligamento seguro (checkpoint do WAL, fechar, liberar trava).
- **Aceite:** AC-20 a AC-24. A prova em duas máquinas físicas e letras diferentes é D09/B6, não B2.

### T7 · R-02 (`nlink > 1`)
- `server/memory/local.mjs` recusa arquivo com mais de um hardlink e reconfere o caminho real **sobre o descritor aberto** (evita TOCTOU).
- **Aceite:** AC-25.

### T8 · Backup cifrado
- AES-256-GCM, scrypt, `node:crypto`, formato versionado com cabeçalho autenticado; cifra a cópia autocontida do `backup` e restaura pelo `restore` do B1 (RB2-09).
- **Aceite:** AC-26 a AC-29.

### T9 · Default Deny estendido e mutações (fecha as revalidações do G1)
- Completude 100% das coleções/campos/caminhos novos; pares permitido/negado gerados; propriedade de AgentRun **por identidade da credencial** no nível do serviço; autoria do servidor nos registros novos.
- Mutações das regras novas no job de CI do PR; tempo esgotado não conta.
- **Aceite:** AC-30 a AC-33. Atualiza a tabela E4 com o que ficou comprovado e o que ainda depende do B3.

### T10 · Sandbox, evidências, revisão e encerramento
- Roteiro de sandbox: instância isolada, dados sintéticos, emitir/expirar/revogar, hierarquia, sessões concorrentes, migração do banco v0.4, backup cifrado e restauração, trava.
- Evidências em `docs/evidence/v05-b2/`; checkpoint, riscos, handoff; HOMOLOG-V05 (D04/D05: de VT para implementado em sandbox); atualização dos documentos que dizem "não implementado" (RB2-10).
- Revisão independente **das linhas novas da tabela e das migrações** (Codex, decisão do proprietário). CI integral Linux/Windows, Node 22.13/24/26.
- **Aceite:** AC-34 a AC-36.

## 6. Critérios de aceite do B2

**Credenciais (D04, RF-02)**
- **AC-01** Só o proprietário emite, renova e revoga; colaborador, administrador, observador e agente recebem negativa.
- **AC-02** O segredo aparece uma única vez; o banco, o WAL, `security_log`, `changes`, backups e logs **não** o contêm (teste que varre os arquivos).
- **AC-03** Expiração padrão de 30 dias, configurável dentro de limites; expirada → `expired`; revogada → `revoked`; desconhecida → `unauthenticated`.
- **AC-04** Revogar uma credencial **não** afeta outra do mesmo agente (DA-04).
- **AC-05** Várias credenciais por agente, com rótulo de máquina; último uso registrado.
- **AC-06** A conta de agente continua sem senha e sem sessão por cookie.

**Associação e supervisão (D04)**
- **AC-07** Credencial de agente associado ao projeto A não alcança B; inexistente e não autorizado respondem igual (DA-01).
- **AC-08** Ciclos de supervisão recusados (próprio, direto, indireto); supervisor de outro projeto recusado.
- **AC-09** O supervisor cria registros próprios e **nunca** altera a sessão ou o registro do alvo.
- **AC-10** Autoria do servidor nos registros de supervisão; `by`/`author` do cliente ignorados.

**AgentRun (D05, RF-06)**
- **AC-11** Seis estados; matriz 6×6 testada por ator (dono, humano com `canApprove`, supervisor, outro agente): permitidas e negadas conforme a arquitetura.
- **AC-12** Só "encerrada" sela; sessão alheia nunca é alterada por agente (R-13 por identidade).
- **AC-13** Presença independente do estado; sem heartbeat, a presença vira "desconhecida" sem encerrar (limiar configurável, padrão 5 min). O sinal de heartbeat em si vem no B3.
- **AC-14** Retomada = novo AgentRun com `predecessor` válido (mesmo projeto e agente).
- **AC-15** N sessões simultâneas por agente e projeto; `agentState` agrega; `nextActions` alerta sem penalizar.
- **AC-16** Migração dos estados antigos sem inventar histórico, **sobre banco v0.4 real**, idempotente, com restauração de backup como rollback; estado do navegador v2 → v3.
- **AC-17** Catálogo estático vira identidades demonstrativas isoladas, IDs estáveis; nenhuma identidade demonstrativa recebe credencial.

**R-11 e R-12**
- **AC-18** R-11: sem confirmação explícita, conta desativada permanece desativada.
- **AC-19** R-12: conflito explícito em vez de 403, sem vazar existência fora do projeto.

**Portátil (RF-01)**
- **AC-20** `ATLAS_DATA_DIR` e raízes de memória funcionam por caminho relativo e por perfil de máquina; caminhos absolutos antigos continuam válidos.
- **AC-21** Segunda instância escritora recusada com diagnóstico; trava obsoleta só recuperada no mesmo host com PID morto.
- **AC-22** `backup`/`verify`/`restore` consultam a trava e recusam com servidor ativo (fecha RB2-06).
- **AC-23** Verificação de Node ≥ 22.13 e Git com mensagem clara.
- **AC-24** Desligamento seguro: WAL consolidado, banco fechado, trava liberada.

**R-02**
- **AC-25** Hardlink (`nlink > 1`) recusado; caminho real reconferido no descritor; teste com hardlink real.

**Backup cifrado**
- **AC-26** AES-256-GCM + scrypt; salt e nonce aleatórios; formato versionado.
- **AC-27** Adulteração do cabeçalho, do corpo e truncamento detectadas; frase errada recusada.
- **AC-28** Restauração só com servidor parado e pelo caminho validado do B1; `integrity_check = ok`.
- **AC-29** A frase nunca vai por argumento, log, evidência ou repositório.

**Default Deny e mutações (G1, revalidação parcial)**
- **AC-30** Completude 100% contra o esquema declarado, incluindo tudo que o B2 cria.
- **AC-31** Pares permitido/negado gerados da tabela para as regras novas.
- **AC-32** Mutações das regras novas detectadas; zero sobreviventes; tempo esgotado não conta.
- **AC-33** Sem desvio por origem nos novos caminhos de comando e de migração.

**Encerramento**
- **AC-34** `npm test`, `npm run test:browser` e smoke verdes; CI integral (Linux e Windows, Node 22.13/24/26) verde no SHA final; regressão v0.4/B1 intacta.
- **AC-35** Evidências, checkpoint, riscos, handoff e HOMOLOG-V05 atualizados; nada promovido além do provado.
- **AC-36** Revisão independente das linhas novas e das migrações concluída ou explicitamente adiada pelo proprietário.

## 7. Paralelização

**Princípio:** trilhas com arquivos disjuntos, cada uma em seu worktree e sub-branch, integradas por um responsável único. Contratos congelados em T0 evitam retrabalho.

| Onda | Em paralelo | Pré-requisito | Observação |
|---|---|---|---|
| 0 | T0 | autorização | Serial; decide formas e números de migração |
| 1 | T1 | T0 | Serial e curta; destrava as demais |
| 2 | **T2→T3** · **T4** · **T6→T8** · **T7** · **T5** | T1 (T6, T7 só T0) | Cinco frentes simultâneas. T2→T3 e T6→T8 são sequenciais dentro de cada frente |
| 3 | T9 | T3, T4, T5 | Consolida a tabela, o esquema e as mutações |
| 4 | T10 | tudo | Sandbox integrada, revisão independente, encerramento |

**Pontos de conflito** (arquivos compartilhados; um dono por vez):
- `server/persistence/schema.mjs` (lista de migrações): numeração reservada em T0, uma migração por trilha.
- `dist/domain/changes.mjs`, `dist/domain/schema.mjs`, `server/auth/permission-table.mjs`: cada trilha acrescenta **só seu bloco**; T9 consolida e remove duplicidade.
- `dist/domain/ops.mjs`, `store.mjs`, `actions.mjs`: só T4.
- `server/auth/auth.mjs`, `server/cli.mjs`: T2 e T5 (coordenar); `server/memory/*`: T6 e T7.
- Testes que contam coleções, linhas da tabela ou versão do esquema quebrarão para todos: T1 os torna derivados, não numéricos fixos.

**Revisão:** duas fatias de PR sugeridas, conforme a regra "dividir se não couber em um PR revisável": **PR-A** identidade, associação, AgentRun e migrações (T1–T5, T9); **PR-B** portabilidade, R-02 e backup cifrado (T6–T8). T10 fecha ambos.

## 8. Decisões do proprietário antes de começar

| # | Decisão | Recomendação |
|---|---|---|
| D-B2-1 | Autorizar o B2 e a branch `feature/v0.5-b2-agent-core` a partir de `5bfad90` (a branch do B1 já foi mesclada) | Autorizar |
| D-B2-2 | Canal de emissão de credenciais no B2: CLI e rotas de proprietário, sem UI | Sim; a interface fica no B5 |
| D-B2-3 | O B2 inclui serviço de verificação de credencial no núcleo, sem HTTP (RB2-02) | Sim |
| D-B2-4 | Divisão em dois PRs (PR-A e PR-B) | Sim |
| D-B2-5 | Revisor independente das linhas novas e migrações (Codex) e se a campanha de mutações roda no CI do PR | Codex; mutações no CI do PR |
| D-B2-6 | R-05 fora do B2 (RB2-07) | Confirmar |
| D-B2-7 | Criar a Issue real do B2 no GitHub (hoje só redigida) | A critério do proprietário |
| D-B2-8 | Incorporar à `main` o parecer final do B1, hoje só na branch `audit/v0.5-g1-core-b1-closure` | A critério do proprietário |

Pendência que **não** bloqueia o B2: guarda da frase de recuperação do backup e tecnologia de cifragem de volume (G3/B6). O B2 usa só frases de teste.

## 9. Riscos de execução

| Risco | Mitigação |
|---|---|
| Migração de dados corrompe histórico de AgentRun | Fixtures das tags reais; teste de idempotência; restauração de backup como rollback; nenhum histórico inventado |
| Reescrita acidental da migração 1 (RB2-01) | `COLLECTIONS_V1` congelada e teste de esquema novo × migrado |
| Contagens fixas em testes quebram com coleções novas | T1 deriva as contagens do esquema |
| Tabela e mutações crescem e a campanha estoura o tempo | Gerar casos da tabela; campanha no job do PR; blocos por coleção |
| Conflito de merge nos arquivos centrais | Dono por arquivo, números de migração reservados, integrador único |
| Trava de instância falha em disco removível ou PID reaproveitado | Recuperação só com host igual, PID morto e confirmação; teste em diretórios simulando troca de máquina |
| Backup cifrado carrega arquivo grande em memória | Limite documentado e teste de tamanho; formato versionado permite trocar por blocos depois |
| Aparência de "pronto para agentes" sem o B3 | O B2 não expõe HTTP de agente; credenciais só de sandbox; HOMOLOG-V05 mantém D02/D03/D10 em não atendido |

## 10. O que este plano não faz

Não inicia o B2, não aprova o G1 integral, não habilita credenciais reais, não cria Issues, branches de implementação nem PR.
