---
id: PLAN-V05-B1
title: "Plano de execução do B1: Default Deny e remediação local"
type: plan
status: proposed
authors: [claude]
created: 2026-12-01
base_commit: 9d497f214b5290acc2c28be9ddb04dbf2ad0e9d3
related_documents: [PLAN-V05, ADR-V05-001, ACCEPT-V05, SPIKES-V05, AUTH-ARCH, RISKS-V04, IND-AUDIT-V04, BACKLOG-V05]
---

# Plano de execução do B1 — Default Deny e remediação local

**Situação:** proposto, com decisões do proprietário registradas (ver "Decisões do proprietário"). **O B1 ainda depende de autorização de início e do G0** (B0 mesclado). Nada deste plano habilita credenciais reais, cria rotas de agentes ou muda a forma do estado sem migração.

**Branch:** `feature/v0.5-agent-integration`, a partir da `main` com o B0 mesclado. **Saída:** gate G1 ([[ACCEPT-V05]], itens 1 a 9).

## Ponto de partida (verificado no código em `9d497f2`)

| Fato | Local |
|---|---|
| Regras por bloqueio, permissivas para quem escreve | `server/auth/permissions.mjs` (`requiresApproval`, `guardExternal`, `guardHistory`, `SEALED`) |
| `if (origin !== 'ui') return` libera qualquer outra origem. Hoje os dois chamadores passam `'ui'` (`server/hermes/api.mjs:28`, `:97`, `:114`): o desvio está latente, não explorável | `authorizeChange` |
| Selo de `agentRuns` em todo estado diferente de `started`; `guardAgent` aceita qualquer `agentRuns` | `SEALED.agentRuns`, `guardAgent` |
| O agente é um índice do catálogo estático; não há dono autenticado do registro | `dist/model.mjs`, `agentRuns.agent` |
| Autor, aprovador e históricos vêm do cliente (R-03) | `approvals.history`, `nodes.acceptanceHistory`, `decisions.approver`, `events.by`/`nature` |
| Dimensão (S3): 16 coleções, 149 campos de primeiro nível na semente, 71 sem regra, 3 coleções vazias na semente | [[SPIKES-V05]] |
| Testes de autorização existentes | `tests/v04-auth.test.mjs`, `tests/v04-independent-defenses.test.mjs` |
| Ferramenta de mutação (tempo esgotado à parte) | `scripts/meta-audit/mutate.mjs` + `mutations*.json` |

## Desenho

1. **Esquema declarado** em `dist/domain/schema.mjs` (domínio, sem DOM nem rede). Para cada coleção de `COLLECTIONS`:
   - campos, tipo, obrigatoriedade e enum quando houver;
   - campos aninhados relevantes (`external.*`, `criteria[]`, `sync.*`).

   Fonte dos enums: `dist/domain/states.mjs` e equivalentes.
2. **Tabela única e declarativa** em `server/auth/permission-table.mjs` (só dados). Linhas (coleção, campo | transição) → papel mínimo, condição de selo, condição de dono ou supervisão, autoridade externa (GitHub).
   - Linha ausente = negado para todos os papéis.
   - A autoridade do servidor não passa pela tabela porque não usa o verificador.
3. **Verificador** em `server/auth/permissions.mjs`:
   - interpreta a tabela;
   - mantém `guardHistory` (só acréscimo) e `guardExternal` como linhas ou condições da tabela;
   - a mensagem de erro segue a atual (403, `forbidden`; 404 para projeto oculto).
4. **Origem (DA-03):** remover o parâmetro `origin` como critério de dispensa. As escritas do servidor (sincronização, importação, restauração, semente) já não chamam o verificador e continuam assim. Um teste garante que qualquer `origin` passado ao verificador é ignorado como dispensa.
5. **Autoria do servidor (R-03):**
   - entradas de `history` e `acceptanceHistory`, `approver` e `by` de eventos derivam da conta autenticada no ato;
   - valores enviados pelo cliente são ignorados ou recusados;
   - eventos de natureza do servidor (`sync`, `external_change`, `evidence_import`) só são criados pelo servidor.
6. **AgentRun (R-13):**
   - campo opcional `ownerAccount`, gravado pelo servidor na criação. Segue o precedente dos campos opcionais da v0.4; se a revisão entender que é mudança de forma, entra a migração em `dist/domain/store.mjs` (AGENTS.md, regra 1). Registros antigos ficam sem dono e só papéis com aprovação os alteram;
   - o papel `agent` só altera o registro em que `ownerAccount` é a própria conta;
   - selo só quando encerrado (`finished` ou `end` preenchido);
   - os seis estados ficam para o B2, e a regra de selo já nasce compatível com eles.
7. **Fluxos legítimos que dependiam do padrão permissivo:** `docs`, `links`, `presets`, verificação simulada e `integrations` são declarados explicitamente na tabela, com teste.

## Ordem de execução (teste antes da correção)

1. **Testes vermelhos.** Arquivo novo `tests/v05-default-deny.test.mjs`:
   - completude: esquema × semente × tabela, falhando em campo ou coleção sem linha, inclusive as coleções vazias;
   - pares gerados da tabela: um permitido e um negado por linha e papel (owner, admin, collaborator, observer, agent);
   - origem: chamar o verificador com `origin` diferente de `ui` não dispensa nada;
   - autoria forjada: `history`, `acceptanceHistory`, `approver`, `by` e natureza de servidor;
   - AgentRun: alheio negado, próprio permitido, encerrado selado.
2. Esquema declarado.
3. Tabela e verificador. Rodar toda a regressão v0.4 (`npm test`: 303); qualquer diferença de comportamento humano é registrada e justificada.
4. Origem.
5. Autoria do servidor.
6. AgentRun.
7. **Mutações:**
   - gerador `scripts/meta-audit/table-mutations.mjs` que cria uma mutação por linha da tabela (remover a linha) e a mutação da lista de origens;
   - execução por `mutate.mjs` com `MUTATIONS`;
   - resultado em `docs/evidence/v05-b1/`;
   - tempo esgotado registrado à parte, nunca como morte.
8. **CI:** job separado de mutações, obrigatório no gate e não em todo PR. Proposta a aprovar: rodar no PR do B1 e antes do G1.
9. **Documentação:**
   - AGENTS.md regra 1 passa a citar a tabela (cópia em `dist/manual/`);
   - AUTH-ARCH;
   - RISKS-V04 com R-01, R-03 e R-13 marcados como tratados, com evidência;
   - checkpoint e handoff de revisão.
10. **Pacote para revisão independente** (preferência: Codex ou humano), com tabela, testes, resultado das mutações e limites. Correção e reauditoria dos achados.

## Fora do B1
- identidade persistida e credenciais;
- rotas `agents/v1` e adaptador;
- seis estados de sessão e migração v3;
- R-02, R-10, R-11 e R-12;
- interface.

## Critérios de saída (G1)

| Item do G1 | Evidência |
|---|---|
| 1 Tabela única | `permission-table.mjs` revisado |
| 2 Sem desvio por origem | teste + mutação da lista |
| 3 Completude por esquema | teste de completude, incluindo coleções vazias |
| 4 Pares, selos, autoria, AgentRun, isolamento | testes gerados e específicos; CI completo nas plataformas da matriz |
| 5 Mutações | relatório: todas mortas, sem tempo esgotado contado |
| 6 Agentes sem `changes` livre ou estado integral | no B1, limitado às regras do papel `agent`; o teste da rota fica no B3 (**pendente de B3**) |
| 7 R-01, R-03, R-13 | linhas atualizadas no registro de riscos com evidência |
| 8 Revisão independente | parecer anexado |
| 9 Sem dispensa por agente | regra e teste |

## Riscos de execução

| Risco | Mitigação |
|---|---|
| Regressão em fluxos humanos legítimos | Regressão completa a cada etapa; diferenças só com justificativa registrada |
| Tabela grande (~175 + 60 a 90 linhas) | Geração dos casos a partir da tabela; revisão por coleção |
| Mutações lentas | Job separado; execução por coleção em paralelo, se necessário |
| Desvio de escopo para o B2 | A lista "Fora do B1" é critério de revisão do PR |
| Mesmo fornecedor na revisão | Revisão do G1 por outro fornecedor ou humano |

## Decisões do proprietário (2026-12-01)
1. **Implementação:** Claude Opus.
2. **Revisor independente do G1:** Codex.
3. **Mutações:** executadas no PR do B1 e antes da aprovação do G1.
4. **Credenciais reais de agentes:** permanecem bloqueadas.

## Exigências adicionais do proprietário (2026-12-01)

### E1 · Testes de comportamento com expectativas independentes da tabela
Os testes gerados a partir da tabela não bastam, porque uma tabela errada gera testes que confirmam o erro. Um arquivo próprio (`tests/v05-authorization-behavior.test.mjs`) escreve **à mão** as expectativas dos cenários críticos, derivadas do ADR-V05-001, das decisões humanas e dos achados da v0.4, sem importar a tabela:
- observador nunca escreve;
- colaborador não aprova, não decide, não verifica e não remove exigência de aceite (IND-V04-001);
- ninguém reescreve históricos (IND-V04-002);
- agente não altera a sessão alheia (R-13) nem cria evento de natureza do servidor (R-03);
- dado do GitHub não muda pela interface;
- projeto não autorizado responde como inexistente.

Se a tabela e esses testes divergirem, prevalece a decisão documentada, e a divergência é registrada.

### E2 · Mutações semânticas, além da remoção de linhas
O conjunto de mutações inclui, para as regras obrigatórias:
- **ampliação de privilégio:** papel mínimo rebaixado (por exemplo, `admin` → `collaborator` ou `observer`) e papel `agent` incluído onde não cabe;
- **alteração de papel mínimo** em transições de aprovação, decisão e verificação;
- **eliminação da condição de propriedade** do AgentRun;
- **remoção de selos** (registro aprovado, decidido, verificado ou sessão encerrada);
- **transições indevidas** permitidas (por exemplo, `not_required` a partir de `rejected`, `verified` por quem escreve);
- **remoção de linhas** e da lista fechada de origens.

Cada mutação precisa ser detectada por pelo menos um teste. Tempo esgotado não conta. O relatório separa as mutações detectadas pelos testes gerados das detectadas pelos testes independentes de E1.

### E3 · Fronteira entre clientes autenticados e operações internas do servidor
Verificação explícita, com testes, de que:
- toda operação que chega por HTTP de cliente (cookie hoje; Bearer no B3) passa pelo verificador e pela tabela, qualquer que seja o `origin` informado;
- as operações internas confiáveis (sincronização, importação, restauração, semente) só são alcançáveis por código do servidor, nunca por parâmetro, rota ou corpo de requisição, e ficam listadas com o ponto de entrada de cada uma;
- a resolução de conflitos reaplica as alterações do cliente com a autorização do cliente.

A lista de pontos de entrada fica no checkpoint do B1 e entra na revisão do Codex.

### E4 · Controles implementados no B1 × controles que só o B3 permite homologar
O checkpoint e o parecer do B1 trazem a tabela abaixo, atualizada com evidência. **O G1 não é considerado integralmente aprovado enquanto houver critério cuja comprovação dependa de funcionalidade ainda não implementada.** A aprovação possível ao fim do B1 é **"G1 parcial: núcleo"**, que não libera credenciais reais.

| Item do G1 | Comprovável no B1 | Depende do B3 |
|---|---|---|
| 1 Tabela única | sim | — |
| 2 Sem desvio por origem | sim, no verificador e nas rotas atuais | teste nas rotas `agents/v1` |
| 3 Completude por esquema | sim | revalidar com as coleções e campos novos do B2/B3 |
| 4 Pares, selos, autoria, AgentRun, isolamento | sim, com o papel `agent` atual | propriedade por credencial e identidade persistida (B2/B3) |
| 5 Mutações | sim, para as regras do B1 | mutações das regras novas do B2/B3 |
| 6 Agentes sem `changes` livre ou estado integral | só as regras do papel | testes das rotas de agentes |
| 7 R-01, R-03, R-13 | R-01, R-03; R-13 no modelo atual | R-13 com credencial real de agente |
| 8 Revisão independente (Codex) | sim, do núcleo | revisão complementar das rotas |
| 9 Sem dispensa por agente | sim | — |

### E5 · Estado dos ADRs ao serem aceitos
Quando o proprietário mesclar o B0 (G0), o **primeiro commit do B1** atualiza os ADR-V05-002 a 005:
- `status: proposed` → `accepted`;
- `previous_status: proposed`;
- `accepted_at: <data do merge>`;
- `accepted_by: proprietário (merge do PR do B0)`;
- uma linha de histórico no corpo.

O texto da decisão não muda. As partes condicionadas à homologação (transporte no 002, tecnologia de cifragem no 005) continuam marcadas como pendentes até a evidência. O índice [[ADRS-V05]] é atualizado no mesmo commit. A aceitação nunca é presumida antes do merge.
