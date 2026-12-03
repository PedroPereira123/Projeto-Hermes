---
id: CONTRACTS-V05-B3
title: "Contratos técnicos propostos do B3 (agents/v1, hermes-mcp/1, saneamento e continuidade)"
type: plan
status: proposed
authors: [claude]
created: 2026-12-03
related_documents: [PLAN-V05-B3, INTERVIEW-V05-B3, CONTRACTS-V05-B2, CONTRACTS-V05-B2-REM, AGENT-INT-ARCH, ADR-V05-001, ADR-V05-002, ADR-V05-003, ADR-V05-005, ACCEPT-V05-B3]
---

# Contratos técnicos propostos do B3

> **Revisão 1 (2026-12-03):** C-B3-02 e C-B3-14 foram **substituídos** por C-B3-02R e C-B3-14R. C-B3-03/04/05/06/07/09/11/12/13/16/17 foram **complementados**. Os textos estão na [[PLAN-V05-B3-R1|revisão 1]], §2. C-B3-02R, 14R e 06R foram corrigidos pela [[PLAN-V05-B3-R2|revisão 2]].

**Estado: proposta para revisão independente.** São congelados em T-A0 somente depois da autorização do B3. Depois de congelado, quem precisar mudar um contrato **para** e pede ao integrador, como no B2. Os nomes de rota, campo e erro são normativos; os valores numéricos de limite são propostas ajustáveis em T-A0, com justificativa.

## C-B3-00 · Regras invioláveis

1. **Nenhuma decisão existente da tabela Default Deny muda.** A fotografia de autorização do B2 (`tests/fixtures/v05-authorization-golden*.json`) mantém a mesma decisão em todos os casos. O B3 **só acrescenta** casos e um teste compara as fotografias caso a caso (extensão do C0 do B2).
2. Testes independentes do Codex (`docs/evidence/independent-*`) não são editados; os de premissa superada continuam registrados como tal (RB2-R10).
3. Migrações 1 a 6 não mudam. O B3 reserva **7** (`capabilities`) e **8** (`agent_operations`).
4. Teste antes da implementação, com o vermelho registrado; Windows desde o início.
5. Agentes nunca alcançam `POST /api/hermes/changes`, `GET /api/hermes/state`, `export`, `migration`, `replace`, `backup`, `bridge` nem rotas de proprietário. A API de agentes não reaproveita o despachante de cookie.
6. Credenciais e dados só de sandbox até os gates. Escrita de agente desligada por padrão (C-B3-14).
7. O adaptador não acessa banco, `dataDir` nem arquivos protegidos do servidor.

## C-B3-01 · RB2-R01 e RB2-R02 (fechamento confirmado)

- `withInstanceLock(dir, opts, work)`: `work` devolve, ou anexa ao erro, o estado de persistência (`STORAGE` de `closing.mjs`) de **toda** conexão que abriu.
  - A trava só é liberada quando todos os estados são `not-opened` ou `closed`.
  - Com `close-failed`, a trava é **mantida**, o processo sai com código ≠ 0 e o stderr conserva a falha primária, a falha de fechamento e a instrução `--recuperar-trava`.
  - Os chamadores da CLI (`backup`, `verify`, `restore`, cifrados, `reset-password`, `agent`) deixam de ignorar `repo.close()`.
- `verifyFile` e a abertura de cópia em `inspect.mjs`: `new DatabaseSync(file, {open: false, readOnly: true})`, depois `db.open()` dentro do bloco que confirma o fechamento (`closing.mjs`).
  - A falha de remoção da cópia temporária na inspeção é **reportada** (aviso com o caminho), nunca silenciada.
  - No Windows, a remoção segue a política de `EPERM` já aceita (RB2-R07).

## C-B3-02 · Barreira de restauração (RB2-R08, B3-Q03)

**Arquivo:** `<dataDir>/security-barrier.json`, fora do banco e fora dos backups (que copiam só o `.db`). Gravação atômica (temporário e renomeação). Formato:

```
{format: 'hermes-security-barrier/1', generation: <inteiro ≥ 0>, notBefore: <ISO | null>,
 disabledAccounts: [<userId>…], updatedAt: <ISO>}
```

**Banco:** a tabela `workspace` ganha o valor `security_generation` na própria linha. Isso é feito por migração **8**, junto de `agent_operations` (C-B3-06), porque uma coluna nova exige migração.

**Regras:**
1. **Restore** (em claro e cifrado):
   - incrementa `generation` e define `notBefore = agora` na barreira **antes** de instalar a cópia;
   - instala a cópia;
   - abre a cópia sob a trava e aplica a invalidação: credenciais de agente com `created_at < notBefore` são revogadas no banco, com motivo `restore_barrier`; `sessions` por cookie são revogadas; as contas listadas em `disabledAccounts` voltam a ficar desativadas;
   - grava `security_generation = generation`.

   A falha em qualquer passo deixa o sistema **fechado**: a barreira já avançou, então as credenciais antigas falham na verificação.
2. **Abertura do servidor e da CLI:**
   - `security_generation` do banco menor que `generation` da barreira (cópia de arquivo feita fora da CLI, ou restore interrompido): a mesma invalidação é aplicada antes de servir;
   - barreira ausente com `security_generation > 0` no banco: abertura **recusada** com diagnóstico (recuperação explícita do proprietário);
   - barreira ilegível: recusa.
3. **`credentials.verify`:** além das regras do B2, `created_at < notBefore` resulta em `401 restore_barrier`. A verificação lê a barreira em cache invalidado por `mtime` e tamanho, sem custo por requisição.
4. **Desativação** (`auth.disable`) acrescenta o id a `disabledAccounts` **antes** de gravar no banco. `reset-password --reativar` remove o id depois da reativação confirmada.
5. **Reemissão** só pelo proprietário (B3-Q03). A revogação individual de credenciais emitidas **depois** do restore continua valendo.
6. Eventos em `security_log`: `restore_barrier_advanced`, `credentials_invalidated_by_restore` (contagem, sem segredo), `barrier_mismatch_applied`.

**Testes obrigatórios (AC-B3-01 a 08):** restaurar cópia anterior à revogação, à desativação e à emissão, nos dois formatos; falha injetada após avançar a barreira, durante a instalação e durante a invalidação; cópia manual do `.db`; barreira apagada; verificação pelo Bearer HTTP e pelo adaptador MCP; revogação individual preservada.

## C-B3-03 · Versões, descoberta e compatibilidade (B3-Q14, Q22 do PRD)

- Identificadores: API `agents/v1` (na rota), MCP `hermes-mcp/1`, protocolo `hermes-protocol/1`, skill `hermes-workflow` SemVer.
- `GET /api/agents/v1/discovery` (Bearer obrigatório) devolve:

```
{api: 'agents/v1', apiRevision: <inteiro>, mcp: {supported: ['hermes-mcp/1']}, protocol: 'hermes-protocol/1',
 skill: {name: 'hermes-workflow', recommended: '1.x.y', accepted: '>=1.0.0 <2.0.0'},
 agent: {id, displayName}, credential: {id, label, expiresAt},
 capabilities: {read: true, write: <bool: habilitada na instância>, queue: <informativo>, categories: [...]},
 limits: {...C-B3-04}, serverTime}
```

- `X-Hermes-Client: hermes-mcp/<versão>` é **informativo**. Com versão MCP fora de `supported`, a resposta é `409 incompatible_version` e a orientação de atualização. Uma revisão aditiva incrementa `apiRevision` sem quebrar; uma incompatibilidade muda a rota (`agents/v2`).
- O adaptador recusa iniciar escritas quando a `discovery` falha ou é incompatível.

## C-B3-04 · Autenticação, autorização, revalidação, autoria e limites

**Fronteira** (antes de qualquer leitura de corpo):
- Host loopback;
- **nenhum** cabeçalho `Origin` (mesmo do próprio host);
- **nenhum** cabeçalho `Cookie`;
- `Authorization: Bearer hag_…` obrigatório;
- `Content-Type: application/json` em POST.

As violações respondem `403 forbidden_origin` ou `401 unauthenticated`, sem tocar o banco.

**Revalidação por requisição:**
1. `credentials.verify` (identidade, revogação, expiração, conta ativa, `kind = agent`);
2. barreira (C-B3-02);
3. papel `agent` no projeto da operação (`memberships`); o projeto inexistente e o não autorizado respondem igual, `404 not_found`;
4. versão;
5. escrita habilitada (C-B3-14);
6. estado do AgentRun e propriedade pela tabela.

**Autorização:** cada comando se traduz em operações sobre coleções declaradas e passa por `authorizeChange(principal, roleOf, {now, lookup, supervises})`, **o mesmo verificador** da interface. A origem é registrada como `agent-api` em `changes` para auditoria, **sem efeito** sobre a decisão (DA-03).

**Autoria:** `ownerAccount`, `account`, `by`, `author`, `at`, `lastSignal` vêm do servidor. Os valores do cliente são **ignorados**, e o teste prova que são ignorados, não rejeitados. A data declarada (`declaredAt`) fica separada da recebida.

**Limites (propostos):**

| Limite | Valor | Erro |
|---|---|---|
| Corpo de requisição | 256 KiB | `413 payload_too_large` |
| Operações por lote | 20 | `422 batch_too_large` |
| Texto por campo | 16 KiB (resumos e `closure.summary`: 8 KiB; listas: 50 itens) | `422 invalid_command` |
| Resposta de leitura | 60.000 caracteres de conteúdo; corte declarado no manifesto | — |
| Listagens | 200 itens, com cursor opaco | — |
| Taxa | Nenhuma no B3 (loopback, credencial do proprietário). O registro é revisado se houver exposição remota (R-06) | — |

## C-B3-05 · Catálogo MCP e comandos semânticos

- Ferramenta MCP = (família, modo). O modo `read` tem `annotations.readOnlyHint = true`; o modo `write` tem `readOnlyHint = false` e `destructiveHint = false`. Nenhuma ferramenta mistura os dois modos.
- Argumento `operation`: enum fechado por ferramenta. Argumentos por operação têm JSON Schema próprio com `additionalProperties: false`.
- Lista normativa (operação → coleções afetadas):

| Ferramenta | Operação | Efeito no núcleo |
|---|---|---|
| `hermes_connection` | `discovery`, `whoami`, `capabilities`, `limits` | Leitura |
| `hermes_project_read` | `list_projects`, `resolve_repository`, `list_activities`, `activity`, `dependencies`, `next_actions`, `decisions`, `approvals` | Leitura |
| `hermes_context_read` | `briefing`, `document`, `handoff`, `checkpoint`, `learnings`, `branch_comparison` | Leitura (C-B3-07, C-B3-08) |
| `hermes_context_write` | `request_context_expansion` | `approvals` (C-B3-11), tipo "ampliação de contexto" |
| `hermes_session_read` | `my_runs`, `run`, `related_runs` | Leitura |
| `hermes_session_write` | `start` (com `predecessor` **ou** `handoffFrom`), `update`, `transition`, `checkpoint` (referência no vault e evento), `close` (`closure` mais `finished`) | `agentRuns`, `events` |
| `hermes_session_write` | `heartbeat` | Memória do servidor (C-B3-10), sem `changes` |
| `hermes_record_read` | `evidence`, `findings` | Leitura |
| `hermes_record_write` | `declare_evidence` (`verification` = `declared`, sempre), `declare_finding` (`kind` ∈ discovery, difficulty, blocker; evento `agent_claim`), `record_learning` | `evidence`, `events`, `learningLog` |
| `hermes_request_write` | `request_review`, `request_approval`, `propose_activity`, `propose_decision` | `approvals` (C-B3-11) |
| `hermes_supervision_read` / `_write` | `supervised`, `records` / `guidance`, `intervention`, `curation_note`, `technical_validation` | `supervision` (regras do B2) |
| `hermes_reference_read` / `_write` | `capabilities`, `documents` / `declare_capability`, `register_document_reference` | `capabilities`, `docs` por referência (C-B3-15) |

- **`tools/list` filtrado** (B3-Q16): sem escrita habilitada, as ferramentas `*_write` não aparecem, exceto `heartbeat`, exposto como `hermes_session_heartbeat` com `readOnlyHint = false`. Sem relação de supervisão, `hermes_supervision_*` não aparece. **A filtragem nunca substitui a revalidação:** a chamada direta recebe a mesma negativa do servidor.

## C-B3-06 · Lote, idempotência, concorrência e reconciliação

- `POST /api/agents/v1/batch`: `{ops: [{opId, type, project, base?, args, declaredAt?}]}` com 1 a 20 itens.
- `opId`: UUID gerado pelo adaptador **uma vez** por operação e persistido junto do item da fila.
- **Migração 8**, tabela `agent_operations`:

```
op_id TEXT PK, credential_id TEXT NOT NULL, agent_id TEXT NOT NULL, content_hash TEXT NOT NULL,
project_id TEXT NOT NULL, type TEXT NOT NULL, status TEXT NOT NULL, result TEXT NOT NULL, at TEXT NOT NULL
```

  `content_hash` = SHA-256 da forma canônica de `{type, project, base, args}`.
- **Regras:**
  - mesmo `opId`, hash e credencial → devolve o **resultado gravado** (`duplicate`) sem reaplicar;
  - mesmo `opId` com hash diferente → `op_reused` (rejeitado);
  - mesmo `opId` com outra credencial → `authority_mismatch` (rejeitado, nunca aplicado);
  - a gravação de `agent_operations` ocorre **na mesma transação** da aplicação.
- **Resultado por item:** `{opId, status: accepted | duplicate | rejected | conflict, code?, message?, record?: {collection, key, version}}`. `pending` é um estado só do adaptador (C-B3-13). Cada item roda em transação própria, em ordem.
- **Concorrência:**
  - atualização exige `base.version`; versão divergente → `conflict` com a versão atual e sem gravação (nunca "último a gravar", B3-Q26);
  - criação de registros independentes (evidência, aprendizado, evento) não exige base e não conflita;
  - registro excluído em paralelo → `conflict` (R-12 do B2).
- **Reconciliação (B3-Q27):** o reenvio de um lote usa os `opId` originais; a resposta individual permite ao adaptador remover da fila só os aceitos ou duplicados.

## C-B3-07 · Categorias de saída, R-10, proveniência e marcação

- `projects.outputCategories`: lista do enum `{authorized_code, technical_docs, synthetic_data, personal_data, contracts, credentials, confidential_business}`.
  - Escrita só pelo proprietário (`O`): linha nova na tabela.
  - Padrão ausente = **nenhuma** categoria (falha fechada). Na sandbox, o proprietário registra as três iniciais (DA-02).
- **Categoria de cada fonte servida:**
  - documentos: campo novo `docs.outputCategory`;
  - vínculos de memória e Git: `category` na configuração do vínculo, ausente = não servido a agentes;
  - registros operacionais do Hermes (atividades, decisões, aprovações, sessões): `technical_docs`.

  Fonte sem categoria ou com categoria não autorizada → **não servida**, e o manifesto registra `{source, ref, category, outcome: 'denied_category'}`.
- **R-10:**
  - `redactDeep` em **toda** resposta de leitura de agente, depois da seleção e antes do envelope; a contagem de ocultações vai ao manifesto;
  - fontes Git e memória servidas a agentes **exigem** `trust: 'strict'` (só objetos commitados); vínculo `local` não é servido a agentes;
  - os testes cobrem os padrões conhecidos de `redact.mjs` e variações (quebras de linha, codificação em URL, prefixos em minúsculas, segredos em YAML e JSON aninhados);
  - limite residual declarado na resposta (`redactionNotice`).
- **Envelope de conteúdo:**

```
{content, provenance: {source, ref, commit?, observedAt?, declaredBy?, servedAt}, category,
 trust: 'untrusted-data', redactions: <n>}
```

  Nenhum conteúdo servido é interpretado pelo servidor como instrução. Os testes de injeção usam texto que pede aprovação, ampliação de escopo ou exfiltração, e o servidor nega os atos.

## C-B3-08 · Resolução de projeto, atividade e briefing (B3-Q01, Q10, Q11, Q17)

- **Identidade Git normalizada:** `host/owner/name` em minúsculas, sem `.git`, sem credenciais nem porta, com SSH e HTTPS equivalentes (`git@github.com:o/r.git` ≡ `https://github.com/o/r`). A função de domínio fica em `dist/domain/` e tem testes de tabela.
- `projects.repositories`: lista de identidades normalizadas; escrita por `A` (proprietário e administrador).
- `resolve_repository(remoteUrls[])` devolve só projetos em que o agente tem papel `agent` e cuja lista contém a identidade: `{matches: [{project, name}], ambiguous: bool}`.
  - Nenhum resultado → `not_found`. Os vínculos de memória e `nodes.external.repository` aparecem só como `suggestions` sem efeito.
  - Mais de um resultado → `ambiguous_project`; a skill pergunta ao humano.
  - O nome da pasta **nunca** é usado.
- **Atividade:** a skill identifica a atividade pelo pedido do humano e por `list_activities`/`next_actions`. Um AgentRun de execução só abre com pedido explícito de trabalho, projeto e atividade inequívocos e escrita habilitada (B3-Q11). A pergunta informativa não abre sessão.
- **Briefing por atividade** (`briefing(project, activity)`): composição **sem nova lógica de seleção** (o Context Builder completo é B4).
  - Campos: objetivo; quatro eixos; critérios; dependências e bloqueios; decisões vigentes; último handoff e checkpoint (referências); referências documentais; aprendizados registrados do mesmo projeto e componente, marcados `candidate`; permissões efetivas do agente (operações permitidas); categorias autorizadas; sessões relacionadas abertas (B3-Q28).
  - Manifesto: fontes, versões e refs, `servedAt`, categorias servidas e negadas, omissões, cortes, ocultações.

## C-B3-09 · Continuidade: `predecessor` e `handoffFrom` (B3-Q38)

- `predecessor`: **inalterado** (C1 do B2, AC-14).
- **Campo novo** `agentRuns.handoffFrom`: chave de outro AgentRun do mesmo projeto, `fixed` (só na criação), papéis `WA`. Validação no domínio (`validate.mjs`), com códigos novos:
  - existe no mesmo projeto, senão `missing-ref` ou `invalid-handoff`;
  - `ownerAccount` diferente do da nova sessão (`invalid-handoff`: "para o mesmo dono use predecessor");
  - origem em `paused`, `interrupted` ou `finished`;
  - `predecessor` e `handoffFrom` não coexistem na mesma sessão;
  - não linear: várias sessões podem citar a mesma origem.
- `isResumed`, `openRuns` e `agentState` **não** consideram `handoffFrom`.
- `related_runs(run)` lista predecessoras, sucessoras, origens e destinos de handoff do mesmo projeto, visíveis pelo papel.
- O vínculo **não** concede leitura adicional, escrita na origem, aprovação, supervisão nem independência. A trava `runOfAnotherAgent` continua.

## C-B3-10 · Heartbeat e presença (B3-Q13, Q26, Q28)

- `POST /api/agents/v1/heartbeat {runs: [runId…]}`: só sessões abertas cujo `ownerAccount` é a conta da credencial. Outras são ignoradas e reportadas.
- O servidor mantém `lastHeartbeat` **em memória**, por sessão (sem `changes`, sem banco), com no máximo 1 atualização efetiva por sessão a cada 30 s.
- Presença: `runPresence` usa `max(lastSignal, lastHeartbeat)`. Depois do limite (5 min, configurável) → `unknown`, sem mudar o estado.
- Reinício do servidor perde o heartbeat: a presença fica `unknown` até a próxima batida. Isso é honesto e coerente com Q26.

## C-B3-11 · Solicitações humanas estruturadas (B3-Q20; DV-02)

- Linhas novas na tabela para `approvals`:
  - **create** `WA`, com a condição `agentRequestShape`: para o agente, `status` ∈ {`Aguardando aprovação`, `Revisão solicitada`}, `kind` no enum, e `decision`, `approver` e o histórico vazios;
  - campos do pedido (`title`, `kind`, `node`, `proposal`, `justification`, `alternatives`, `consequences`, `evidenceIds`, `docs`, `priority`, `impact`) `fixed` para o agente depois da criação;
  - campo novo `requestedBy` (`stamp`) e campo novo `recommendation`;
  - transições de decisão continuam `A`.
- Formato mínimo do pedido: problema (`title` e `justification`), alternativas, recomendação, consequências, evidências. Os detalhes técnicos vão por referência.
- `propose_activity` e `propose_decision` criam **pedidos** (tipo "Mudança de planejamento" ou "Decisão arquitetural"), nunca nó ou decisão (Q05).

## C-B3-12 · Registro de aprendizagem, encerramento e evidência (B3-Q18, Q21, Q29, Q31, Q36)

- Campos novos em `learningLog`, todos `fixed`, só na criação:
  - `kind` ∈ {`strategy`, `difficulty`, `error`, `attempt`, `solution`, `learning`, `recommendation`};
  - `cause`, `effective` ∈ {`yes`, `no`, `partial`, `unknown`}, `recommendation`, `component`, `tags[]`;
  - `supersedes` (outro `learningLog` do mesmo projeto, validado).

  `curation` continua com o único valor `candidate` (B4 amplia). A trava `learningOfAnotherAgent` continua.
- Campo novo `agentRuns.closure` (objeto, `WA`), definido na mesma operação da transição para `finished`:

```
{summary, outcome: 'completed' | 'partial' | 'blocked' | 'abandoned', evidence: [ids], pending: [texto],
 refs: [ref], nextAction, learnings: [ids]}
```

  O selo `runClosed` passa a valer depois da gravação.
  - O encerramento é proporcional: `summary` e `outcome` obrigatórios; o resto, quando aplicável.
  - Encerrar a sessão não altera o nó (atividade).
- **Evidência:** `declare_evidence` grava `verification = 'declared'` (o agente não promove), com `ref` obrigatório (commit, PR, teste, arquivo, URL), `type` no enum, síntese, `origin = 'agent'` e o `account` do servidor.
- **Checkpoint e handoff:** o documento completo fica no vault (o agente escreve com as próprias ferramentas). O Hermes registra a referência (`register_document_reference`) e um evento `agent_claim` com o tipo checkpoint ou handoff. `agentRuns.handoff` guarda a referência do handoff de saída.

## C-B3-13 · Fila protegida, retenção e recuperação supervisionada (B3-Q22 a Q25)

- **Operações enfileiráveis** (lista fechada, B3-Q23): `session.update` da própria sessão, `session.transition` para `paused`/`interrupted`, `session.checkpoint`, `session.close`, `declare_evidence`, `declare_finding`, `record_learning`, `register_document_reference`.
  - **Nunca enfileiráveis:** `start` (exige autorização atual), solicitações, supervisão, capacidades, ampliação de contexto, qualquer aceite.
  - Sem `discovery` válida na sessão do adaptador, nenhuma operação é enfileirada.
- **Limite:** 100 itens ou 1 MiB por credencial; acima disso, `queue_full` e nada é aceito. Item = `{opId, credentialId, createdAt, op}`; o registro aparece como **provisório** (`pending`) até a confirmação.
- **Proteção em repouso (Windows):**
  - arquivo `fila-<credencial>.jsonl`, com um item cifrado por linha (AES-256-GCM, nonce único, AAD = `credentialId` + `opId`);
  - chave de 256 bits gerada na primeira enfileiração e guardada protegida por DPAPI CurrentUser com entropia por instalação;
  - escrita atômica e `fsync`; item corrompido é isolado e reportado, sem bloquear os demais;
  - nenhum segredo e nenhum token na fila.

  Fora do Windows: sem fila persistente (Q-B3-05).
- **Reenvio:** só com a credencial `credentialId` do item. Se a credencial atual difere, o item fica **retido** e é reportado.
- **Revogação ou expiração** na reconciliação (`revoked`, `expired`, `restore_barrier`): o item vai para a **área retida** (`retidos-<credencial>.jsonl`, mesma cifragem).
  - O servidor registra em `security_log` só `opId`, credencial e motivo, sem conteúdo.
  - **Nunca** há reenvio automático com outra credencial.
- **Recuperação supervisionada:**
  - comando local do adaptador `hermes-mcp retidos listar|exportar|descartar`, executado pelo humano no terminal;
  - para recuperar, o agente reenvia como **nova operação** (novo `opId`, autoria da credencial atual), com `recoveredFrom: {opId, credentialId}`;
  - o servidor revalida tudo sob a autoridade atual e registra a proveniência.
- **Guarda:** até a resolução pelo proprietário, com alerta após 30 dias e sem expurgo automático (Q-B3-10).

## C-B3-14 · Habilitação da escrita (B3-Q34; ondas 5 e 6)

- Estado padrão: escrita de agente **desligada**. Comandos de escrita devolvem `403 write_disabled` antes de qualquer efeito; o heartbeat é permitido.
- Habilitação:
  - comando do proprietário na CLI com o servidor parado (`npm run hermes -- agent escrita habilitar --registro <aprovação>`);
  - grava na tabela `workspace` (migração 8) a referência do registro de aprovação do G1 integral e a data;
  - auditoria em `security_log`;
  - desabilitar é imediato e não exige registro.
- **Bloqueio adicional proposto (Q-B3-06):** até a aprovação do G3, a API de agentes só atende instância marcada como sandbox (`<dataDir>/instance.json` com `{kind: 'sandbox'}`, criado pelo proprietário).
- Os testes habilitam a escrita por injeção de configuração no `createAgentApi`, sem caminho alcançável por requisição nem por variável de ambiente lida em produção.

## C-B3-15 · Capacidades externas e documentos por referência (Q63–Q66, RF-15, RF-16)

- **Coleção nova `capabilities`** (migração 7):

```
{id, p, agent, kind ∈ {notion, github, vault, other}, purpose, ref, declaredScope,
 availability ∈ {declared, observed_available, observed_unavailable}, observedAt, evidence[], lastOperation, account, at}
```

  - criação `WA`; o agente declara só para si (`agent` = conta, `stamp`); atualização de `availability`, `observedAt` e `lastOperation` só pelo autor;
  - sem tokens nem segredo, campo nenhum aceita credencial (validação com o mesmo detector de `redact.mjs`, que recusa);
  - a declaração não concede acesso externo.
- **Documento por referência** (reaproveita `docs`; ADR-V05-004 item 6):
  - campos novos `kind` (`content` | `reference`), `observedAt`, `declaredBy` (`stamp`), `refState` (`declared` | `verified`) e `outputCategory`;
  - com `kind = reference`, `content` deve ser vazio (validação de domínio);
  - o agente cria só `reference` (linha nova `WA` com condição); `refState = verified` só por `A`;
  - o briefing entrega referência e instrução de consulta, nunca conteúdo do Notion.

## C-B3-16 · Ferramentas de evidência: mutações e CI (DV-07, DV-12, B3-Q33)

- Executor:
  - detecção só por falha de asserção reconhecida no TAP;
  - saída ≠ 0 sem falha de teste = `invalid`;
  - timeout = `timeout` (inconclusivo, nunca detecção);
  - filtro sem IDs selecionados → erro;
  - recusa rodar fora de worktree descartável (`git worktree list` e marcador);
  - registra a árvore antes e depois e o hash restaurado por mutação.
- Partição e retomada conforme o §15.4 do plano; o consolidador exige cobertura exata.
- `ci.yml`:
  - `workflow_dispatch` com entrada `sha` para os jobs de mutação;
  - job `mutations-windows` (dirigidas do B3-C) no PR e sob demanda.

  Nenhum job existente é removido ou enfraquecido.

## C-B3-17 · Skill e configurações dos clientes

- Fonte: `skills/hermes-workflow/SKILL.md` (frontmatter `name`, `description`, `metadata.version`, `metadata.requires: {api: 'agents/v1', mcp: 'hermes-mcp/1', protocol: 'hermes-protocol/1'}`) e `skills/hermes-workflow/references/*.md`. Limite de tamanho para manter o carregamento leve; detalhes vão para as referências.
- `scripts/skill/pack.mjs` produz `dist/skills/hermes-workflow-<versão>/` com `MANIFEST.json` (SHA-256 por arquivo). O teste falha se o pacote divergir da fonte ou se a versão não for SemVer. O pacote é ignorado pelo Git.
- Configurações copiáveis (documento `vault/12 - External References/CLIENT_SETUP_V05.md` e tela existente de configuração, sem segredo):
  - Codex: `[mcp_servers.hermes]` com `command`, `args` e `env` sem token; recomendação `default_tools_approval_mode = "writes"`;
  - Claude Code: `.mcp.json` de projeto ou escopo local, com aprovação do servidor pelo proprietário.

  O Hermes **nunca** grava a configuração do cliente.
