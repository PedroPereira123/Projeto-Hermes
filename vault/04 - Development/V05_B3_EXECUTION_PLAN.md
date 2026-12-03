---
id: PLAN-V05-B3
title: "Plano executivo do B3 da v0.5: API agents/v1, adaptador MCP stdio e skill operacional"
type: plan
status: candidate
authors: [claude]
created: 2026-12-03
base_commit: 96e80ecb86815a5e7e5d1e8bc90f1905b6b24f76
related_documents: [INTERVIEW-V05-B3, PRD-V05, AGENT-INT-ARCH, ACCEPT-V05, PLAN-V05, PLAN-V05-B2, CLOSE-V05-B2, HANDOFF-PLAN-V05-B3, TRACE-V05-B3, CONTRACTS-V05-B3, ACCEPT-V05-B3, RISKS-V05-B3, CP-V05-B3-PLAN, HANDOFF-REVIEW-PLAN-V05-B3]
---

# Plano executivo do B3 · API `agents/v1`, adaptador MCP stdio e skill operacional

> **Revisão 1 (2026-12-03):** a sequência (§13 e §14), o recorte por marco e as questões do §17 foram revistos pela [[PLAN-V05-B3-R1|revisão 1]], depois da auditoria do Codex (`aa5d61b`). O restante continua vigente.

**Estado: candidato documental, aguardando revisão independente (Codex) e decisão do proprietário.** Este plano **não autoriza** implementação, Issue, branch de implementação, merge, tag, credencial real ou dado real. A implementação funcional do B3 só começa depois da revisão independente deste plano e de autorização explícita do proprietário.

**Dependência documental declarada:** este candidato parte de `96e80ec` (head do PR #19, encerramento documental do B2), que **ainda não está integrado** à `main` (`2c7aa63`). Antes da publicação definitiva, a base é reconciliada com a `main` depois da integração autorizada do #19 (ver [[CP-V05-B3-PLAN]]). Se o #19 mudar antes disso, as referências a `96e80ec` são revistas.

**Documentos deste pacote:**

| Documento | Conteúdo |
|---|---|
| este plano | Situação, inventário, arquitetura, fatias, ondas, testes, homologação, decisões pendentes |
| [[TRACE-V05-B3]] (`V05_B3_TRACEABILITY.md`) | Matriz das 38 decisões → requisito anterior → contrato → critério → fatia → onda |
| [[CONTRACTS-V05-B3]] (`V05_B3_CONTRACTS.md`) | Contratos técnicos propostos (C-B3-00 a C-B3-17) |
| [[ACCEPT-V05-B3]] (`V05_B3_ACCEPTANCE_CRITERIA.md`) | Critérios de aceite executáveis AC-B3-01 a AC-B3-64 |
| [[RISKS-V05-B3]] (`V05_B3_RISKS_AND_DEPENDENCIES.md`) | Riscos de execução, riscos herdados, dependências externas |
| [[CP-V05-B3-PLAN]] | Checkpoint do planejamento |
| [[HANDOFF-REVIEW-PLAN-V05-B3]] | Handoff para a revisão independente do plano pelo Codex |

## 1. Resumo executivo

O B3 conecta ao HTTP e ao MCP o núcleo que o B2 entregou. Em vez de criar um segundo modelo de agente, ele reaproveita `users`/`agent_credentials`/`memberships`, o AgentRun de seis estados, `supervision`, `learningLog`, `evidence`, `events`, `approvals`, `docs` e o Default Deny do B1. Entrega:

1. **API `agents/v1`** em loopback, só com `Authorization: Bearer`. Expõe descoberta e versões, leitura semântica e **briefing consolidado por atividade**. A escrita é feita por **pequenos lotes de comandos semânticos tipados**, com resultado por operação. Agentes não têm `changes` genérico nem estado integral.
2. **Adaptador MCP stdio** (`hermes-mcp/1`), fino e sem acesso ao banco. Protege a credencial pelo DPAPI e mantém uma **fila protegida em repouso** com retenção supervisionada. Sinaliza heartbeat e oferece um catálogo híbrido: famílias com operações explícitas, ferramentas de leitura separadas das de escrita para que `readOnlyHint` seja verdadeiro.
3. **Skill canônica `hermes-workflow`**, versionada no repositório e empacotada sem duplicar a fonte para Claude Code e Codex. Ensina o protocolo a uma sessão sem contexto. **Não é fronteira de segurança.**
4. **Saneamento herdado:**
   - RB2-R08, credenciais restauradas, com barreira que não retrocede com o backup;
   - RB2-R01, trava da CLI;
   - RB2-R02, aberturas automáticas em cópias;
   - R-10, redação, modo estrito e categorias no conteúdo servido;
   - correção do executor de mutações apontada pela reauditoria 4.
5. **Mecanismos de registro da aprendizagem retroativa** (finalidade original: Q14, Q30–Q36, DA-06). Registram estratégias, dificuldades, erros e causas, tentativas, soluções eficazes e ineficazes e recomendações. Ficam como candidatos com proveniência, **sem curadoria nem promoção** (B4).
6. **Continuidade:**
   - `predecessor` preservado para a mesma identidade (AC-14 do B2);
   - **vínculo explícito de handoff** entre identidades diferentes (B3-Q38), sem transferir permissão nem permitir editar a sessão alheia.

A execução é em quatro fatias **empilhadas e diretamente integráveis**, B3-A → B3-B → B3-C → B3-D, sob uma Issue. A ativação segue sete ondas: a escrita operacional só é habilitada depois do G1 integral tecnicamente favorável, do parecer do Codex e da aprovação explícita do proprietário (B3-Q34).

## 2. Situação confirmada (2026-12-03)

| Item | Situação verificada nesta sessão | Fonte |
|---|---|---|
| `main` | `2c7aa63a7fa3697c60e9c9ad4c654300f21ac982` (B2 integrado por fast-forward; árvore `85eebb1`) | `git ls-remote origin` |
| PR #19 | **Aberto**, head `96e80ec` (ramo `ccr-04ae2f27-z5c957`), só documentação e evidência do encerramento do B2 (60 arquivos) | API do GitHub |
| CI do #19 | Run `47150318965` **em andamento** no SHA `96e80ec` (evento `pull_request`) no momento da verificação | API do GitHub |
| PRs #14, #16, #17, #18 | Fechados como mesclados em 2026-12-03 (fast-forward da `main`) | API do GitHub |
| Issue #15 (B2) | Aberta; destino pendente do proprietário | [[HANDOFF-PLAN-V05-B3]] |
| Gates | G0 aprovado; **G1 parcial: núcleo** aprovado (2026-12-02); **G1 integral, G2, G3 e G4 pendentes** | [[CLOSE-V05-B2]] §6 |
| Evidências do B2 | `npm test` 762/762 (Node 22.13.0, 24.23.0, 26.14.0); navegador 37/37; smoke; mutações do ciclo de vida 12/12; mutações da autorização 3.202, com 3.006 mortas, 196 equivalentes e 0 sobreviventes. As 196 equivalentes foram reexecutadas e justificadas em `96e80ec` | `docs/evidence/v05-b2/encerramento/` |
| Revisor independente | Codex, para o B3 (decisão de 2026-12-03) | [[HANDOFF-PLAN-V05-B3]] |
| Credenciais e dados reais | Proibidos; nenhum habilitado | — |

**Atualizações posteriores a `96e80ec`:** nenhuma no ramo do PR #19 até esta verificação. A campanha de mutações continua no CI do #19, e este plano **não depende** do resultado dela (ver §15.6).

## 3. Revisão documental e divergências

Documentos lidos integralmente:
- INTERVIEW_V05_B3, INTERVIEW_V05 (Q01–Q66, DA-01–DA-10), PRD_V05, AGENT_INTEGRATION_ARCHITECTURE, ADR-V05-001 a 005;
- V05_ACCEPTANCE_CRITERIA, V05_IMPLEMENTATION_PLAN, V05_B2_EXECUTION_PLAN, V05_B2_CONTRACTS, V05_HOMOLOGATION_STATUS;
- HANDOFF_B3_PLANEJAMENTO_V05, ENCERRAMENTO_B2_V05, RESIDUAL_RISKS_V04 (com as notas do B2), PROJECT_MANAGEMENT;
- CHECKPOINT_V05_B2, EXECUTION_CHECKPOINT, INDEPENDENT_REAUDIT4_V05_B2 e o seu checkpoint, CONDICAO_G1_CREDENCIAIS_RESTAURADAS, V05_SPIKES (S1–S3).

As 38 decisões foram cruzadas com as anteriores e com o código de `96e80ec`, que é idêntico à `main` fora de `docs/` e `vault/`. **Nenhuma decisão anterior é revogada, flexibilizada ou substituída por este plano.** Os pontos abaixo dividem-se em três grupos: divergências documentais resolvidas pela própria entrevista, lacunas de implementação que o plano trata e incoerências menores de redação. Os que exigem decisão do proprietário estão em §17.

| # | Achado | Natureza | Tratamento |
|---|---|---|---|
| DV-01 | PRD §3 ("retomada por outro agente cria nova execução vinculada") × AC-14 do B2 (`predecessor` = mesmo projeto e agente) | Divergência documental **resolvida por B3-Q38** | Dois vínculos distintos: `predecessor` (inalterado) e `handoffFrom` (C-B3-09). AC-14 não é modificado |
| DV-02 | `approvals.create` = `W`: o agente não cria solicitação humana, mas Q19, RF-05 e B3-Q20 exigem pedidos de revisão e aprovação de agentes | Lacuna de implementação (o B1 classificou só o que existia) | Linhas novas na tabela Default Deny, com status inicial restrito e sem decisão (C-B3-11); entram na onda de escrita e nas mutações |
| DV-03 | O `learningLog` do B2 (C5) tem `problem/context/attempt/result/solution/refs`. B3-Q21, Q29, Q31 e Q36 pedem também estratégia, erro e causa, eficácia e recomendação | Lacuna de implementação | Campos opcionais acrescentados à coleção existente (C-B3-12). Curadoria continua `candidate` (B4) |
| DV-04 | Heartbeat: a arquitetura diz "o adaptador sinaliza"; o B2 carimba `lastSignal` só em escrita do dono; B3-Q13 quer o heartbeat independente do registro | Decisão de engenharia | Heartbeat **não versionado** em memória do servidor, combinado com `lastSignal`. Sem `changes` por batida, para evitar amplificação de escrita (C-B3-10) |
| DV-05 | ADR-V05-002 item 6 agrupa por classe; B3-Q15 pede famílias com operações explícitas. Uma família que mistura leitura e escrita tornaria `readOnlyHint` falso | Compatível, com regra adicional | Cada família tem **ferramenta de leitura e ferramenta de escrita separadas**. `readOnlyHint` só nas de leitura (C-B3-05) |
| DV-06 | O encerramento do B2 classifica RB2-R01 e RB2-R02 como condições do G3; B3-Q04 os traz para o B3 | **Antecipação**, não relaxamento | Corrigidos no B3-A. A condição do G3 fica satisfeita mais cedo, mediante evidência auditada |
| DV-07 | A reauditoria 4 registrou que o executor de mutações do implementador pode contar saída ≠ 0 ou timeout interno como detecção, e que um filtro vazio não falha | Defeito de ferramenta de evidência (não do produto) | Corrigido no B3-A **antes** de qualquer campanha do B3 (C-B3-16); as campanhas do B2 não são reabertas |
| DV-08 | B3-Q10 (projeto pela identidade Git **registrada**): não há associação projeto↔repositório autoritativa. Os vínculos de memória (`repository`), `nodes.external.repository` e `connections` são configuração ou dados derivados | Lacuna de modelo | Campo declarado `projects.repositories` (identidades normalizadas), gerido por proprietário ou administrador. Sem tabela nova (C-B3-08). Os demais servem só como **sugestão** |
| DV-09 | ADR-V05-002 tem `status: accepted` no cabeçalho e "Estado: proposto" no corpo (o histórico explica: transporte stdio consolidado só após a homologação do Claude Code) | Incoerência de redação preexistente | Mantida. A consolidação do transporte é registrada no encerramento do B3 (D, T-D6), sem alterar o texto da decisão |
| DV-10 | A entrevista B3 (cabeçalho) registra o encerramento "preparado em `b303f08`; campanha adicional sem conclusão confirmada". O PR #19 já está em `96e80ec`, que inclui a integridade da campanha | Atualização de situação, não divergência | Registrado em §2; a entrevista é preservada byte a byte |
| DV-11 | A condição do G1 para RB2-R08 exige cobrir desativações de conta e **sessões**, não só credenciais. B3-Q03 fala em "credenciais de agentes" | Requisito anterior **mais amplo** que a decisão nova | O plano cumpre os dois (C-B3-02): invalidação das credenciais de agente, reaplicação de desativações e encerramento das sessões por cookie. Ver Q-B3-02 em §17 |
| DV-12 | O CI só roda mutações em `pull_request`; o SHA integrado não as recebe por push | Lacuna de evidência conhecida (B2) | Gatilho manual `workflow_dispatch` dos jobs de mutação para homologar o SHA integrado (C-B3-16; decisão Q-B3-09) |
| DV-13 | O cabeçalho da entrevista B3 cita `INTERVIEW_V05` em `related_documents`, mas esse documento não tem `id` no frontmatter. O verificador de links do vault aponta 1 referência quebrada | Incoerência menor de metadado no anexo | O anexo é preservado byte a byte. A correção (dar `id` ao INTERVIEW_V05 ou ajustar o anexo) fica para decisão do proprietário, sem urgência |

## 4. Inventário: componentes existentes e alterações

Princípio: **conectar, não duplicar.** Uma estrutura nova só entra quando nenhuma existente comporta o requisito sem relaxar uma regra. Cada uma está justificada abaixo.

### 4.1 Reaproveitado sem mudança de contrato

| Componente | Local | Uso no B3 |
|---|---|---|
| Serviço de credenciais (`issue/verify/renew/revoke/list`, erros `unauthenticated/revoked/expired`, `last_used_at`) | `server/auth/agent-credentials.mjs` | `verify` vira o autenticador Bearer. Emissão segue só pelo proprietário (CLI e cookie) |
| Associação e supervisão (`supervises`, `associations`, contexto C6) | `server/auth/agents.mjs` | Autorização relacional nas rotas de agente |
| Default Deny (tabela única, `authorizeChange`, `SERVER_AUTHORITY`) | `server/auth/permission-table.mjs`, `permissions.mjs`, `persistence/repository.mjs` | Todo comando semântico é traduzido em operações sobre coleções e passa pelo mesmo verificador. Sem caminho paralelo |
| AgentRun de seis estados, `ownerAccount` (stamp), `lastSignal`, `declaredAt`, `predecessor` (validado), presença derivada | `dist/domain/ops.mjs`, `validate.mjs`, tabela | Comandos `session.*`. `predecessor` permanece como está |
| `supervision` e `learningLog` (autoria do servidor, travas relacionais) | tabela e `dist/domain/supervision.mjs` | Comandos `supervision.*` e `learning.*` |
| Evidência declarada/importada/verificada; eventos `agent_claim` | `evidence`, `events` | `evidence.declare`, `finding.declare` |
| Context Builder determinístico com `redact`/`redactDeep` e `maxChars` | `dist/domain/context.mjs`, `redact.mjs` | Base do briefing (B3-Q17). **Não** é reescrito: o Context Builder completo é B4 |
| Memória e Git em modo `strict` | `server/memory/*`, `server/git/local.mjs` | Obrigatório nas fontes servidas a agentes (R-10) |
| Fronteiras HTTP (Host conferido, Origin recusado) | `server/app.mjs` | Estendidas: na API de agentes, **qualquer** `Origin` e qualquer cookie são recusados |
| Idempotência por `opId` (`operations`), conflitos explícitos, `epoch` | repositório | Base da idempotência por operação, com vínculo a conteúdo e autoridade (C-B3-06) |
| Trava de instância R1, `closing.mjs` (estado da persistência) | `server/instance-lock.mjs`, `persistence/closing.mjs` | RB2-R01 e RB2-R02 usam o mesmo contrato de fechamento |
| Protótipo S1 (adaptador JSON-RPC, fila JSONL, DPAPI) | `docs/evidence/v05-spikes/s1` | Referência de desenho. O código de produto é reescrito com testes primeiro; o protótipo não é promovido |
| Roteiros de sandbox (`scripts/sandbox/*`) e fixtures de banco (`scripts/fixtures`) | — | Ampliados com cenários do B3 em instâncias isoladas (B3-Q35) |
| Campanhas de mutação (`scripts/meta-audit/*`) | — | Corrigidas (DV-07) e particionáveis (§15.4) |

### 4.2 Alterado

| Local | Situação atual | Mudança | Fatia | Justificativa |
|---|---|---|---|---|
| `server/persistence/repository.mjs` `verifyFile`; `inspect.mjs` abertura de cópia | `new DatabaseSync(file, …)` com abertura automática | Construtor `{open: false}`, abertura explícita e confirmação pelo contrato de `closing.mjs`. A falha de remoção na inspeção deixa de ser silenciada | A | RB2-R02 (B3-Q04) |
| `server/instance-lock.mjs` `withInstanceLock` e chamadores da CLI | Libera a trava no fim do callback mesmo com `close-failed`; o retorno de `repo.close()` é ignorado | Só libera com `not-opened` ou `closed` confirmados; em `close-failed` mantém a trava, sai com código ≠ 0 e preserva o diagnóstico (mesma regra do servidor) | A | RB2-R01 (B3-Q04) |
| `restoreDatabase`, `restore-cifrado`, `auth.disable`, `reset-password --reativar`, `credentials.verify`, abertura do servidor | O restore reverte revogações e desativações | Barreira de segurança externa ao banco (C-B3-02) | A | RB2-R08 (B3-Q03) |
| `dist/domain/schema.mjs` + `permission-table.mjs` | — | Campos novos: `projects.repositories`, `projects.outputCategories`, `docs` por referência, `agentRuns.handoffFrom`/`closure`, `learningLog` estendido, `approvals` por agente, coleção `capabilities` | A | Default Deny: o que não consta é negado. As mudanças da tabela ficam concentradas numa fatia, com uma campanha de mutação |
| `server/persistence/schema.mjs` | Migrações 1–6 | **Migração 7**: tabela de registro de `capabilities` (via `recordTable`). **Migração 8**: `agent_operations` (idempotência vinculada) e as colunas de `workspace` para a geração de segurança e a habilitação da escrita (C-B3-02, C-B3-14). Nenhuma migração publicada é editada | A | RB2-01 (lista congelada) preservado |
| `dist/domain/store.mjs` | Estado v3 | v3 → v4 só se os contratos concluírem que a forma muda (coleção `capabilities` vazia acrescentada). Nada é regravado | A | Regra do AGENTS.md |
| `server/hermes/api.mjs` / `server/app.mjs` | Só rotas de cookie | Despacho `/api/agents/v1/*` para um módulo novo, antes das rotas de cookie, com fronteira própria | B | ADR-V05-002 itens 2 e 4 |
| `dist/domain/redact.mjs` | Política de exportação | Mesma política aplicada a **todo** conteúdo servido a agentes, com contagem no manifesto e casos de variação | B | R-10 (DA-10) |
| `scripts/meta-audit/table-mutations.mjs` e executores dirigidos | Timeout ou saída ≠ 0 podem contar como detecção; filtro vazio passa | Detecção só por asserção TAP; timeout = inconclusivo; filtro vazio falha; partição e retomada com registro de árvore | A | DV-07; B3-Q33 |
| `.github/workflows/ci.yml` | Mutações só em PR (Linux) | `workflow_dispatch` para os jobs de mutação; job de mutações dirigidas no Windows (só no PR e sob demanda) | A (gatilho), C (Windows) | DV-12; B3-Q07 |

### 4.3 Novo (mínimo)

| Componente | Local proposto | Por que não reaproveitar |
|---|---|---|
| Módulo da API de agentes | `server/agents/api.mjs` (rotas), `server/agents/commands.mjs` (catálogo de comandos → operações), `server/agents/briefing.mjs` (composição) | As rotas de cookie misturam administração humana e estado integral. Um módulo separado mantém a fronteira testável e impede reuso acidental de `GET state`/`POST changes` |
| Adaptador MCP | `mcp/` (Node, sem dependências): `mcp/adapter.mjs`, `mcp/queue.mjs`, `mcp/secret-store.mjs`, `mcp/catalog.mjs` | Não usa `bridge/`, que é a ponte da v0.4 (outro protocolo e outros riscos: R-04 a R-06). Misturar os dois confundiria as fronteiras |
| Barreira de segurança | `<dataDir>/security-barrier.json` (C-B3-02) | Precisa estar **fora** do banco para não retroceder com o snapshot |
| `agent_operations` (migração 8) | banco | `operations` não guarda hash de conteúdo nem credencial de origem, que B3-Q27 exige |
| Coleção `capabilities` (migração 7) | domínio e banco | Q66 e RF-15: nenhuma coleção existente representa capacidade externa sem token |
| Skill `hermes-workflow` | `skills/hermes-workflow/` (fonte canônica) | Primeira skill do produto. O B4 trata o ciclo de curadoria e promoção |
| Empacotamento da skill | `scripts/skill/pack.mjs` | Gera os pacotes dos clientes a partir da fonte, com hash conferido em teste |

## 5. Delimitação de responsabilidades: B3, B4, B5 e B6

| Tema | B3 | B4 | B5 | B6 |
|---|---|---|---|---|
| API e MCP | `agents/v1`, `hermes-mcp/1`, descoberta e versões, erros tipados | — | — | Auditoria e homologação final (D02, D03) |
| Briefing | Composição do que já existe por atividade (B3-Q17) | Context Builder completo, manifesto completo, alertas de desatualização, ampliação auditada (D07) | Exibição | — |
| Aprendizagem | **Registro**: Learning Log estendido, proveniência, consulta do que existe (B3-Q29, Q31, Q36) | Validação, curadoria, deduplicação, consolidação, promoção institucional, skills aprovadas pelo ciclo, retenção (D06) | Filtros na Atlas Memory | Avaliação no piloto |
| Skill | Skill canônica inicial aprovada pelo proprietário (B3-Q08) | Evolução da skill pelo ciclo supervisor → humano (DA-06) | — | — |
| Solicitações humanas | API estruturada (B3-Q20) | Finding, validação técnica, aceite de risco | Central de Aprovações ampliada, Agent Center | — |
| Documentos por referência | Registro e entrega por referência, com observação declarada | Remoção do `NotionProvider`/`syncDocument`; criação do vault só por ação do proprietário | — | EXT-01 real |
| Capacidades externas | Registro declarado e observado (Q66) | — | Exibição no Agent Center | Homologação real (DA-08) |
| Segurança | RB2-R08, R01, R02, R-10, categorias, fila protegida | Testes de injeção com notas entre agentes | — | Duas máquinas, DPAPI na segunda máquina, cifragem de volume, RB2-R03, B2-INF-05 (G3) |

## 6. Arquitetura da API `agents/v1`

Detalhes normativos em [[CONTRACTS-V05-B3]] (C-B3-03 a C-B3-07). Resumo:

```mermaid
flowchart LR
 AD[Adaptador MCP] -- "HTTP loopback · Bearer · JSON" --> R[/api/agents/v1/*/]
 R --> F[Fronteira: Host, sem Origin, sem cookie, tamanho, versão]
 F --> V[credentials.verify → agente + credencial]
 V --> B[Barreira de restauração]
 B --> D{Descoberta / leitura / lote}
 D -- leitura --> Q[Consultas semânticas e briefing]
 Q --> S[Categorias · redação · proveniência · marcação]
 D -- lote --> C[Catálogo de comandos tipados]
 C --> I[agent_operations: opId × hash × credencial]
 I --> A[repo.applyChanges + authorizeChange + contexto C6]
 A --> W{Escrita habilitada?}
```

- **Rotas:**
  - `GET /api/agents/v1/discovery`
  - `GET /api/agents/v1/projects`
  - `GET /api/agents/v1/projects/{p}/resolve?repo=…`
  - `GET /api/agents/v1/projects/{p}/activities`
  - `GET /api/agents/v1/projects/{p}/activities/{id}/briefing`
  - `GET /api/agents/v1/projects/{p}/runs?mine=1&open=1`
  - `GET /api/agents/v1/projects/{p}/records/{tipo}/{id}`, só tipos do catálogo
  - `POST /api/agents/v1/batch`
  - `POST /api/agents/v1/heartbeat`

  Não há `state`, `changes` nem `export`.
- **Autenticação:** só `Authorization: Bearer hag_…`. Com qualquer cookie ou cabeçalho `Origin`, a resposta é `403 forbidden_origin`, independentemente do token. Host loopback conferido. Credencial verificada **a cada requisição** (identidade, revogação, expiração, conta ativa, barreira).
- **Autorização:** papel do agente no projeto (`memberships.role = 'agent'`) mais a tabela Default Deny. O projeto inexistente e o não autorizado respondem igual (`not_found`). O supervisor só cria registros próprios.
- **Escrita desligada por padrão:** comandos de escrita respondem `write_disabled` enquanto a instância não tiver a habilitação registrada pelo proprietário (C-B3-14). Os testes ligam a escrita por injeção de configuração, sem caminho alcançável por requisição.
- **Erros tipados:** os da arquitetura, mais `write_disabled`, `op_reused`, `authority_mismatch`, `payload_too_large`, `batch_too_large`, `category_denied`, `ambiguous_project`, `restore_barrier`.
- **Limites (propostos):**
  - corpo de requisição até 256 KiB;
  - lote até 20 operações;
  - campo de texto até 16 KiB (8 KiB para resumos);
  - resposta de leitura até 60.000 caracteres, com corte declarado no manifesto;
  - até 200 itens por listagem, com cursor.

## 7. Arquitetura do adaptador MCP stdio

Detalhes em C-B3-05, C-B3-06, C-B3-10 e C-B3-13.

- **Processo** Node lançado pelo cliente, que fala MCP por stdio (JSON-RPC por linhas) e HTTP loopback com a API. Não abre o banco, não lê `dataDir`, não grava configuração do cliente.
- **Credencial:**
  - lida do armazenamento protegido do SO, de forma preguiçosa, na primeira chamada que a exige (o `initialize` respondeu em 106 ms no S1);
  - mantida em memória do processo;
  - no Windows, arquivo protegido por DPAPI CurrentUser com entropia por instalação.

  A variável de ambiente só vale como alternativa homologada e documentada como menos segura (ADR-V05-005).
- **Fila protegida:**
  - por credencial, com limite de 100 itens ou 1 MiB;
  - só para operações da lista fechada de B3-Q23;
  - cada item cifrado (AES-256-GCM) com chave de fila protegida por DPAPI;
  - escrita atômica (arquivo temporário e renomeação, com repetição limitada em `EPERM`/`EBUSY` no Windows).

  Fora do Windows **não há fila persistente** enquanto não houver mecanismo homologado (Q-B3-05): o comando falha com `core_unavailable` e nada é declarado aceito.
- **Reconciliação:** ao reconectar, reenvia os itens **com a credencial original**. O servidor revalida tudo. Os resultados são reportados um a um: `accepted`, `duplicate`, `rejected`, `conflict` ou `pending`. Item de credencial diferente da atual fica retido. Item rejeitado por revogação ou expiração vai para a **área retida protegida**, com recuperação supervisionada (C-B3-13).
- **Heartbeat** enquanto o cliente vive, a cada 60 s (configurável), só para sessões abertas pela própria credencial. A falta de batida não encerra nada.
- **Compatibilidade:** `initialize` declara `hermes-mcp/1`. Antes da primeira ferramenta, o adaptador consulta `discovery`. Com versão incompatível, bloqueia as escritas e devolve `incompatible_version` com orientação de atualização. **Nunca contorna a API** (B3-Q14).

## 8. Catálogo proposto de ferramentas MCP e comandos semânticos

Agrupamento híbrido (B3-Q15): cada **família** tem uma ferramenta de leitura (`readOnlyHint: true`) e, quando houver escrita, uma ferramenta de escrita (`readOnlyHint: false`, `destructiveHint: false`). O argumento `operation` é um enum fechado; cada operação tem um esquema próprio. Não existe ferramenta genérica de estado, de `changes` ou de comando. Lista normativa em C-B3-05.

| Família | Ferramenta de leitura → operações | Ferramenta de escrita → operações | Onda |
|---|---|---|---|
| Conexão | `hermes_connection` → `discovery`, `whoami`, `capabilities`, `limits` | — | 1 |
| Projeto e atividade | `hermes_project_read` → `list_projects`, `resolve_repository`, `list_activities`, `activity`, `dependencies`, `next_actions`, `decisions`, `approvals` | — (o plano oficial é humano: Q05) | 1 |
| Briefing e contexto | `hermes_context_read` → `briefing`, `document`, `handoff`, `checkpoint`, `learnings` (consulta do registrado), `branch_comparison` | `hermes_context_write` → `request_context_expansion` | 1 / 6 |
| Sessão | `hermes_session_read` → `my_runs`, `run`, `related_runs` | `hermes_session_write` → `start`, `update`, `transition`, `heartbeat`, `checkpoint`, `close` | 1 / 6 (heartbeat: 1) |
| Registro | `hermes_record_read` → `evidence`, `findings` | `hermes_record_write` → `declare_evidence`, `declare_finding` (descoberta, dificuldade, bloqueio), `record_learning` | 6 |
| Solicitação | — | `hermes_request_write` → `request_review`, `request_approval`, `propose_activity`, `propose_decision` | 6 |
| Supervisão | `hermes_supervision_read` → `supervised`, `records` | `hermes_supervision_write` → `guidance`, `intervention`, `curation_note`, `technical_validation` | 6 |
| Referências externas | `hermes_reference_read` → `capabilities`, `documents` | `hermes_reference_write` → `declare_capability`, `register_document_reference` | 6 |

**Descoberta compatível com a autoridade (B3-Q16):** `tools/list` omite as ferramentas de escrita enquanto a escrita está desligada e as famílias que exigem relação inexistente (por exemplo, supervisão sem supervisionado). Isso é **conveniência**: cada chamada é revalidada no servidor e uma ferramenta "oculta" chamada diretamente recebe a mesma negativa.

**Pequenos lotes (B3-Q19):** `hermes_*_write` aceita uma operação ou um lote de até 20. Cada item tem `opId`, autorização, validação, transação e resultado próprios; falha parcial é explícita. O lote **não** é transacional como um todo, de propósito: um item recusado não desfaz os aceitos, e o resultado diz isso.

## 9. Skill operacional `hermes-workflow`

### 9.1 Natureza e três camadas

- **Skill universal** (`skills/hermes-workflow/`): finalidade e arquitetura do Hermes, protocolo `hermes-protocol/1`, fontes de verdade, ciclo da sessão, catálogo MCP, erros e recuperação. Não contém nada de um projeto específico.
- **Contexto do projeto:**
  - fica onde já está e é **referenciado**, nunca copiado para a skill;
  - documentação formal no Notion (DA-07: a do Hermes fica no repositório);
  - memória operacional no vault Obsidian;
  - artefatos técnicos no repositório;
  - regras específicas no anexo do projeto referenciado pelo manifesto (PROJECT_MANAGEMENT).
- **Contexto da sessão:** objetivo, atividade, síntese, evidências, dificuldades e referências. Vive no AgentRun e nos registros do Hermes; o detalhe fica no vault.

**A skill não é fronteira de segurança.** Ela não concede permissão nem substitui regra do servidor. Os testes de segurança passam com a skill ausente ou adulterada (AC-B3-50).

### 9.2 Conteúdo (roteiro da sessão)

1. Finalidade, arquitetura e limites: gestor, não orquestrador; Default Deny; Q62.
2. Caminhos, documentação e fontes de verdade (Q63–Q66, ADR-V05-004), com o mapa de onde ler e onde escrever.
3. Configuração e descoberta da conexão MCP. O que fazer quando a ferramenta não aparece: nunca editar a configuração do cliente sem o humano.
4. **Inicialização (B3-Q02):** conexão → `discovery` (versões, capacidades, limites) → `whoami` (identidade e credencial) → resolução do projeto pelo repositório (B3-Q10) → atividade (B3-Q01, B3-Q11) → permissões e categorias → dependências e pendências → briefing → sessões anteriores relacionadas (B3-Q12, B3-Q28) → abertura do AgentRun **somente** com pedido explícito de trabalho e escrita habilitada.
5. Ambiguidade: perguntar ao humano. Nunca escolher sozinho uma nova atribuição.
6. Registro proporcional (B3-Q13): o que é evento relevante e o que não é.
7. Evidências declaradas, descobertas, dificuldades e bloqueios.
8. Pedidos de revisão, supervisão e aprovação, com a estrutura de B3-Q20.
9. Checkpoint, handoff (no vault, com referência no Hermes) e encerramento proporcional (B3-Q21). Encerrar a sessão não conclui a atividade.
10. Indisponibilidade (B3-Q22, Q23): o que pode continuar, o que vai para a fila e o que fica bloqueado. Declarar o estado com honestidade.
11. Retomada própria (`predecessor`) × continuidade entre agentes (`handoffFrom`) (B3-Q38).
12. Incompatibilidade e erros tipados: tabela erro → ação.
13. Aprendizagem retroativa: consultar aprendizados aprovados e registrados antes de agir; registrar estratégias e erros ao encerrar; aprendizado declarado é candidato (B3-Q29).

### 9.3 Versionamento, distribuição, compatibilidade e homologação

- **Versão:** `hermes-workflow` em SemVer no cabeçalho do `SKILL.md` (`metadata.version`), com as faixas compatíveis de `agents/v1`, `hermes-mcp/1` e `hermes-protocol/1`. A `discovery` devolve a versão recomendada e a faixa aceita. Com versão de skill fora da faixa, a skill instrui a parar as escritas e pedir atualização; o servidor continua decidindo sozinho.
- **Fonte única:** `skills/hermes-workflow/SKILL.md` e `references/*.md`. O formato SKILL.md com frontmatter é o candidato comum aos dois clientes; **o suporte efetivo do Codex à pasta de skills e o local de instalação em cada cliente são confirmados na homologação** e registrados com as versões dos clientes. Nada é presumido (DA-08).
- **Distribuição sem duplicação:**
  - `scripts/skill/pack.mjs` gera `dist/skills/hermes-workflow-<versão>/` com manifesto (versão e SHA-256 de cada arquivo);
  - um teste falha se o pacote divergir da fonte;
  - o pacote **não** é versionado no Git, para que não exista uma segunda fonte;
  - o proprietário copia o pacote para o local de skills de cada cliente: o Hermes não instala nem configura clientes (ADR-V05-002).
- **Aprovação:** a versão inicial é proposta no B3-C e **aprovada pelo proprietário** antes da homologação (DA-06, B3-Q08). Alterações posteriores seguem o ciclo do B4 (supervisor propõe, humano aprova).
- **Homologação:** matriz do §16, com sessões novas sem histórico nos dois clientes. As versões da skill, do cliente e da API ficam na evidência.

## 10. Aprendizagem retroativa (finalidade original)

Não é expansão de produto. É a finalidade das decisões Q14, Q30–Q36 e DA-06, confirmada pelo proprietário na entrevista B3. O B3 entrega **registro, comunicação e recuperação**; o B4 entrega **validação, curadoria, consolidação e promoção**.

| Camada | O que guarda | Onde | Quem escreve |
|---|---|---|---|
| Hermes (operacional) | Síntese estruturada e referências: `learningLog` estendido, `agentRuns.closure`, evidências e achados declarados | banco do Hermes | o agente, pela API, na própria sessão |
| Obsidian/vault (memória operacional detalhada) | Investigações, tentativas, troubleshooting, checkpoint e handoff completos | raiz autorizada do vault | o agente, com as próprias ferramentas locais autorizadas; o Hermes **não escreve** no vault (ADR-V05-004) e registra a referência |
| Notion (documentação formal) | Só material consolidado e com relevância formal, por curadoria | Notion do projeto (exceção DA-07 para o Hermes) | o agente autorizado, com o conector próprio, depois da curadoria (B4) |

**Registro proposto (C-B3-12):** cada entrada do `learningLog` ganha:
- `kind` ∈ {`strategy`, `difficulty`, `error`, `attempt`, `solution`, `learning`, `recommendation`};
- `cause` (para erros);
- `effective` ∈ {`yes`, `no`, `partial`, `unknown`};
- `recommendation`;
- `component` e `tags` (para recuperação determinística, Q35);
- `supersedes` (relação com a entrada anterior: corrigir é registrar de novo, regra 11 do protocolo);
- `refs` (evidência e notas do vault).

A curadoria continua `candidate`; nenhum campo do B3 marca validado ou aprovado.

**Recuperação:**
- o briefing inclui os aprendizados **registrados** do mesmo projeto, filtrados por atividade, componente e tags, sempre marcados como "candidato, não validado";
- a skill aprovada é a única orientação de procedimento;
- conhecimento entre projetos só depois da promoção sanitizada do B4 (Q34): o B3 **não** cruza projetos.

**Avaliação (B3-Q31):** o B3 disponibiliza os registros (execuções comparáveis, erros recorrentes por `component`/`cause`, retrabalho por `supersedes`, intervenções por `supervision`, aproveitamento por referência a aprendizado no briefing usado). Não há métricas de volume nem ranking. A avaliação ampla é do B4 e do piloto.

**Fora de escopo, reafirmado:** treinamento de modelos, ajuste de pesos, APIs pagas de IA, embeddings e orquestração autônoma.

**Registro do desenvolvimento do próprio Hermes (B3-Q36):** em B3-A, nota `vault/04 - Development/LESSONS_V05.md` com as estratégias, erros, dificuldades e lições do B1 e do B2. Exemplos:
- PRs paralelos conflitantes;
- campanhas interrompidas por limite de tempo;
- execução acidental do executor de mutações;
- premissas superadas em testes históricos;
- `EPERM` no Windows.

A nota é atualizada a cada checkpoint do B3. A skill só incorpora esse conhecimento depois de revisão e aprovação.

## 11. Segurança e dívidas técnicas

| Item | Tratamento | Contrato | Fatia | Prova |
|---|---|---|---|---|
| **RB2-R08** credenciais restauradas (G1 integral) | Barreira `security-barrier.json` fora do banco, com geração monotônica e `notBefore`. A barreira é gravada **antes** de instalar a cópia (falha fechada). Credenciais com `created_at < notBefore` são inválidas (`restore_barrier`) e exigem reemissão pelo proprietário. Na abertura, o servidor compara a geração do banco com a da barreira e, se o banco for antigo, invalida as credenciais, encerra as sessões por cookie e reaplica as desativações da barreira. Barreira ausente com banco marcado = recusa de abertura | C-B3-02 | A | AC-B3-01 a 08: restaurar em claro e cifrado; revogação e desativação posteriores à cópia não ressurgem; revogação individual preservada; falha parcial em cada passo; cópia manual de arquivo; Bearer e MCP |
| **RB2-R01** trava da CLI | Liberação só com fechamento confirmado; `close-failed` mantém a trava e sai ≠ 0 | C-B3-01 | A | AC-B3-09 a 10, com mutações dirigidas |
| **RB2-R02** aberturas em cópias | `{open:false}` e abertura explícita com confirmação; erro de remoção não silenciado | C-B3-01 | A | AC-B3-11 a 12 (Node 22.13.0, 24, 26; Windows) |
| **RB2-R03** resíduos em claro | **Não muda de classe:** condição obrigatória do G3. O B3 não cria novo resíduo em claro: a fila é cifrada e os temporários do adaptador são cifrados ou removidos | — | (G3) | AC-B3-34 (a fila não grava em claro) |
| **RB2-R06** diagnóstico da ponte | **Ressalva não bloqueante, adiada.** Nenhuma dependência técnica do B3 com a ponte (o adaptador não usa a ponte) | — | — | — |
| Fila em repouso (B3-Q24) | AES-256-GCM por item, chave protegida por DPAPI e leitura preguiçosa; fora do Windows, sem fila | C-B3-13 | C | AC-B3-33 a 36 |
| Revogação com pendentes (B3-Q25) | Item rejeitado vai para a área retida cifrada. Recuperação supervisionada como **nova** operação, com `recoveredFrom` e autoria nova. Nunca há reenvio automático com outra credencial | C-B3-13 | C | AC-B3-37 a 39 |
| Revalidação a cada chamada | Identidade, credencial, barreira, associação, papel, estado da sessão, versão, escrita habilitada | C-B3-04 | B | AC-B3-14 a 18 |
| **R-10** (DA-10) | Redação unificada em todo conteúdo servido; modo `strict` obrigatório nas fontes Git e memória servidas a agentes; testes com segredos conhecidos e variações; contagem no manifesto; limite residual declarado | C-B3-07 | B | AC-B3-24 a 27 |
| Saída por categoria (DA-02) | `projects.outputCategories` (só proprietário); toda fonte servida tem categoria; fonte sem categoria ou com categoria não autorizada não é servida e a negativa vai ao manifesto (falha fechada) | C-B3-07 | A (campos), B (aplicação) | AC-B3-22 a 23 |
| Proveniência e marcação | Todo conteúdo servido vai em envelope `{content, provenance, trust: 'untrusted-data', category}` | C-B3-07 | B | AC-B3-28 |
| Conflito explícito e idempotência | `base.version` obrigatório em atualização; conflito nunca "último a gravar". `opId` vinculado a hash e credencial; registros independentes não conflitam | C-B3-06 | B | AC-B3-19 a 21 |
| Autoria forjada | `by`/`author`/`account`/`ownerAccount` do cliente ignorados; autoria pelo servidor (R-03); data declarada separada da recebida | C-B3-04 | B | AC-B3-17 |
| Isolamento entre projetos | Projeto não autorizado = inexistente; IDs cruzados; `handoffFrom` e referências só no mesmo projeto | C-B3-04, 09 | B | AC-B3-16, 44 |
| Limites | Corpo, lote, campos, leitura, fila (§6, C-B3-04) | C-B3-04 | B, C | AC-B3-29, AC-B3-35 |

**Gates não dispensados.** G1 integral: itens 1 a 9 dos critérios, E4 revalidado, RB2-R08. G3: RB2-R03, B2-INF-05, cifragem de volume, duas máquinas, DPAPI na segunda máquina, R-02 e R-10 com evidência, categorias registradas, conectores. Nada aqui antecipa aprovação.

## 12. B3-Q38: retomada própria × continuidade entre agentes

**Verificação do modelo atual:**

| Relação existente | Comporta continuidade entre identidades? | Motivo |
|---|---|---|
| `agentRuns.predecessor` | **Não**, e não deve | AC-14 e `validate.mjs` exigem mesmo `ownerAccount`, retomada linear (uma sucessora) e fazem a predecessora deixar de contar como aberta (`isResumed`). Relaxar isso mudaria AC-14 e a agregação de sessões |
| `supervision.targetRun` | Não | Semântica de supervisão (o supervisor sobre o supervisionado), condicionada a `supervises`. A auditoria do Codex não é supervisão |
| `links` | Não | Liga nó a referências externas; criação só por `W`; não tem referência a sessão |
| `agentRuns.context` (lista livre) | Só como texto | Sem validação de projeto ou de existência, não é rastreável |
| `agentRuns.handoff` (texto, `WA`) | Parcial | Guarda o handoff **de saída** da sessão anterior. Serve de conteúdo, não de vínculo |

**Conclusão:** nenhuma relação existente comporta o vínculo sem relaxar regras. A proposta é **um campo**, não uma estrutura nova: `agentRuns.handoffFrom` (C-B3-09).
- **Definido na criação** (`fixed`). Validado no domínio: existe; é do mesmo projeto; tem **outro** `ownerAccount` (para o mesmo dono vale `predecessor`); a sessão de origem está `paused`, `interrupted` ou `finished`.
- **Não linear:** uma implementação pode ser auditada por mais de uma sessão.
- **Não** torna a origem "retomada" (`isResumed` inalterado): a sessão de origem continua do seu dono, que decide encerrá-la.
- **Não transfere nada:** a leitura da origem segue o papel no projeto (DA-01); a escrita na origem continua barrada por `runOfAnotherAgent`. O supervisor continua usando `supervision`.
- **Independência:** o vínculo registra a relação sem declarar independência. Quem revisa ou audita continua sujeito à regra "autorrevisão ≠ revisão independente" (Q15); o cálculo formal de independência é B4.
- `handoffFrom` e `predecessor` são mutuamente exclusivos na mesma sessão.

Exemplo de B3-Q38:
- Claude, na sessão A, implementa e encerra com handoff no vault e referência em `closure`.
- Codex, na sessão B com `handoffFrom = A`, audita.
- Claude, na sessão C, remedia; C tem `predecessor = A` (mesmo dono) e cita B por referência de evidência.

Cada execução conserva identidade, autoria e evidência próprias.

## 13. Estratégia de implementação: fatias, PRs e Issue

### 13.1 Ajustes à divisão preliminar e justificativas

| Ajuste | Justificativa |
|---|---|
| **Todas as mudanças de esquema, migrações e tabela Default Deny em B3-A**, inclusive as que só serão usadas em B e C (`handoffFrom`, `closure`, `learningLog` estendido, `approvals` por agente, `capabilities`, `projects.repositories`, `outputCategories`) | A tabela e as migrações são os arquivos de maior conflito no B2. Concentrá-las numa fatia dá uma campanha de autorização completa por candidato e evita reabrir a tabela em cada PR |
| Correção do executor de mutações e gatilho `workflow_dispatch` em **B3-A** | Toda evidência posterior depende de um executor que não conte timeout como detecção (DV-07) |
| Os **caminhos de escrita** da API são implementados e testados em B3-B, **desligados** | Onda 2. A habilitação é um ato separado do proprietário (onda 6) |
| A **skill** fica em B3-C, depois do catálogo congelado | Evita reescrever a skill quando a API muda |
| A **campanha Windows dirigida** é preparada em C (onde estão DPAPI, fila e stdio) e executada como campanha de gate em D | As defesas dependentes do SO nascem em C |

### 13.2 Fatias

**B3-A · Fundamentos, contratos e saneamento.** Entradas: autorização do proprietário; base reconciliada com a `main` depois do #19.
- T-A0 · Contratos C-B3 congelados; numeração das migrações 7 e 8 reservada; nota `LESSONS_V05.md` (B3-Q36).
- T-A1 · Executor de mutações corrigido, com partição e retomada; `workflow_dispatch`.
- T-A2 · RB2-R08: barreira, com testes de falha parcial primeiro.
- T-A3 · RB2-R01 e RB2-R02.
- T-A4 · Esquema, migrações 7 e 8, tabela Default Deny: campos e linhas novos, pares permitido/negado gerados, invariantes da fotografia (C0 do B2 mantido; só acréscimos).
- T-A5 · Domínio: validação de `handoffFrom`, `closure`, `learningLog` estendido, normalização de identidade Git.
- T-A6 · Esqueleto dos testes de segurança do B3 (vermelhos registrados para B e C).

Saída: checkpoint A com suíte completa, campanha de autorização completa e mutações dirigidas das defesas de A.

**B3-B · API de agentes.** Entrada: B3-A congelado (auditoria dirigida do Codex dos contratos e da barreira; ver §14).
- T-B1 · Fronteira e autenticação Bearer; descoberta e versões.
- T-B2 · Leitura semântica, resolução de projeto e briefing.
- T-B3 · Categorias, R-10, proveniência e marcação.
- T-B4 · Catálogo de comandos e lote; `agent_operations`; escrita desligada por padrão.
- T-B5 · E4 do G1 nas rotas novas (origem, `changes`, estado integral, propriedade por credencial).

Saída: checkpoint B com suíte, campanha de autorização completa e mutações das defesas de B.

**B3-C · Adaptador MCP, skill e continuidade.** Entrada: B3-B congelado.
- T-C1 · Adaptador stdio, catálogo e `readOnlyHint`.
- T-C2 · Segredo por DPAPI.
- T-C3 · Fila protegida, retenção e recuperação supervisionada.
- T-C4 · Heartbeat.
- T-C5 · Reconciliação.
- T-C6 · Skill `hermes-workflow` e empacotamento.
- T-C7 · Configurações copiáveis dos dois clientes, sem segredo.
- T-C8 · Campanha Windows dirigida, preparada e executada no checkpoint.

**B3-D · Homologação, auditoria e gates.** Entrada: B3-C congelado.
- T-D1 · Homologação real de leitura nos dois clientes (onda 1, sandbox).
- T-D2 · Sessões sem contexto com a skill.
- T-D3 · Campanhas integrais do gate.
- T-D4 · Dossiê do G1 integral (E4 completo, RB2-R08).
- T-D5 · Auditoria independente do Codex e remediação.
- T-D6 · Documentação, riscos, HOMOLOG-V05, checkpoint, handoff, consolidação do transporte no ADR-V05-002 (histórico), preparação de G1 integral e G2.

### 13.3 PRs empilhados e integráveis

Lição do B2: PRs paralelos que só se combinavam num ramo combinado forçaram o fast-forward do combinado.

- **Uma Issue** para o B3 (criada pelo proprietário; Q-B3-11). Sem sub-issues.
- **Ramo base:** `feature/v0.5-b3-<fatia>`, cada um a partir do head **congelado** da fatia anterior:
  - PR-A: base `main` (pós-#19);
  - PR-B: base o ramo de PR-A;
  - PR-C: base o ramo de PR-B;
  - PR-D: base o ramo de PR-C (documentação e evidência).
- **Integração em ordem, por fast-forward** (ou merge cuja árvore seja idêntica à auditada). Nunca squash, rebase ou resolução nova no momento da integração. Depois que PR-A entra, PR-B passa a ter a `main` como base, sem reescrita, porque já contém PR-A.
- Correção numa fatia já congelada: commit novo nela, propagado por **merge para frente** nas fatias seguintes. A identidade (SHA e árvore) auditada de cada candidato fica registrada; um candidato alterado depois da auditoria volta à auditoria dirigida.
- Subagentes, se usados, trabalham em worktrees sobre a mesma fatia, com dono por arquivo e integrador único, como no B2. Nunca em fatias diferentes ao mesmo tempo sobre os mesmos arquivos.

## 14. Ondas de ativação: leitura, escrita e gates

| Onda | Conteúdo | Condição de entrada | Quem decide | O que **não** acontece |
|---|---|---|---|---|
| 1 | Leitura autenticada em sandbox: descoberta, projetos, atividade, briefing, sessões próprias, heartbeat | B3-B integrado ao candidato; sandbox com dados sintéticos e tokens descartáveis | Proprietário autoriza a homologação de leitura | Nenhuma escrita de agente |
| 2 | Caminhos de escrita implementados e testados **isoladamente** (testes e sandbox com escrita injetada) | B3-B | — | Nenhuma habilitação operacional (`write_disabled` por padrão) |
| 3 | Revalidação dos requisitos E4 e dos demais critérios do G1 integral (itens 1 a 9; RB2-R08) | B3-C congelado; campanhas integrais | Engenharia produz o dossiê | — |
| 4 | Auditoria independente do Codex (G1 integral e B3) | Dossiê da onda 3 | Codex emite parecer | O parecer não aprova o gate |
| 5 | **Aprovação explícita do proprietário** do G1 integral | Parecer técnico favorável | **Proprietário** | Nenhum agente aprova ou dispensa |
| 6 | Habilitação controlada da escrita autorizada (registro do proprietário; C-B3-14) | Onda 5 | **Proprietário** | Não habilita dados reais (G3) |
| 7 | Homologação real com escrita controlada nos dois clientes em sandbox; dossiê do G2 | Onda 6 | Proprietário aprova o G2 | G1 integral não substitui G3; nenhum dado real |

Aprovação técnica (onda 4) ≠ autorização operacional (ondas 5 e 6).

## 15. Estratégia de testes e eficiência computacional

### 15.1 Matriz escalonada (B3-Q33)

| Momento | O que roda | Custo |
|---|---|---|
| Desenvolvimento (cada tarefa) | Teste novo primeiro, vermelho registrado; testes dirigidos do módulo; regressões pertinentes (arquivos `tests/v05-*` do mesmo componente) | Minutos |
| Checkpoint de fatia (A, B, C) | `npm test` completo em 22.13.0, 24 e 26; navegador e smoke; **campanha de autorização completa** (só se a tabela ou o verificador mudaram na fatia, ou seja, em A e B); mutações dirigidas das defesas afetadas; CI Linux e Windows | ~2 a 3 h de CI no PR |
| Candidato ao gate (fim de C e de D) | Todas as campanhas integrais: autorização, ciclo de vida, dirigidas do B3 e Windows dirigida; contratos independentes de todas as reauditorias sem edição | Uma rodada por candidato |
| Pós-integração | Homologação no SHA integrado; comprovação da identidade (SHA e árvore iguais ao auditado); mutações por `workflow_dispatch` no SHA da `main` | Uma rodada |

### 15.2 Reaproveitamento de evidência

Uma evidência só é reaproveitada quando coincidem:
1. a árvore do candidato, ou a análise registrada de que nenhum arquivo do componente exercitado mudou;
2. o ambiente (SO e Node);
3. o digest das regras exercitadas (por exemplo, o SHA-256 da tabela e da lista de mutações).

Qualquer diferença gera nova execução. A justificativa do reaproveitamento é registrada na evidência.

### 15.3 Campanha Windows dirigida (B3-Q07)

Conjunto pequeno e específico, com estimativa de 40 a 80 mutações, sem repetir as 3.202 mutações independentes de SO. Defesas cobertas:
- DPAPI: entropia, usuário errado, arquivo adulterado, leitura preguiçosa;
- processo stdio: fechamento do stdin, sinal, saída com fila pendente;
- fila: escrita atômica, renomeação com `EPERM`/`EBUSY`, item truncado ou corrompido, limite;
- reinício e encerramento;
- concorrência de arquivos (dois adaptadores na mesma credencial);
- falhas de leitura e gravação;
- permissões negadas e Hermes indisponível.

Roda no runner `windows-latest` do PR e por `workflow_dispatch`, com tempo-limite próprio (≤ 60 min).

### 15.4 Particionamento e retomada (lição das campanhas interrompidas no B2)

- **Lista canônica:** gerada deterministicamente (IDs estáveis, ordenados) com digest. Cada partição é um intervalo de índices **ou** uma lista explícita de IDs.
- **Registro de cada partição:** árvore testada (`git write-tree` antes e depois, iguais), digest da lista, IDs exercidos, resultado por ID (`killed`, `survived`, `equivalent`, `timeout`, `invalid`) e hash do arquivo mutado restaurado.
- **Retomada:** pelo filtro de IDs restantes, calculado do consolidado. Filtro vazio **falha**.
- **Consolidação:** verifica que cada ID da lista aparece **exatamente uma vez**, a mesma árvore e o mesmo digest em todas as partições.
- **`timeout` nunca conta como detecção:** é inconclusivo e exige reexecução com tempo maior ou justificativa. **Detecção só por asserção** (falha de teste identificada no TAP), não por código de saída.
- **Proteção do executor:** a importação nunca executa a campanha (lição do B2: `MUTATION_LIST=1`); o executor recusa rodar fora de worktree descartável.

### 15.5 Testes de segurança obrigatórios do B3

Matriz Q58 aplicada às rotas novas. Detalhe em [[ACCEPT-V05-B3]]:
- Bearer válido, expirado, revogado, desconhecido, barreira de restauração e conta desativada;
- cookie ou `Origin` presentes; Host estranho;
- origem de autorização (DA-03);
- `changes` e estado integral inexistentes para agentes;
- ID cruzado entre projetos; supervisor; autoria forjada;
- `opId` reutilizado com outro conteúdo ou outra credencial;
- conflito de versão; lote com falha parcial; limites;
- categoria negada; segredos conhecidos e variações (R-10); marcação de proveniência;
- injeção em conteúdo servido (inclusive nota de outro agente) sem efeito sobre permissões;
- fila: cifragem, limite, retenção, revogação antes do reenvio, autoridade diferente, reinício;
- `readOnlyHint` correto; descoberta que oculta não autoriza.

### 15.6 Independência da campanha em curso do PR #19

O planejamento e a fatia B3-A não dependem do resultado do CI `47150318965`. Se ele revelar defeito, o achado é tratado antes do congelamento de B3-A, e a base é reconciliada.

## 16. Homologação dos agentes e da skill

Reaproveita os roteiros de sandbox existentes. Cada cenário roda numa **instância isolada**: `ATLAS_DATA_DIR` próprio, dados sintéticos e credenciais descartáveis emitidas pelo proprietário. Matriz comum aos dois clientes, com versões registradas:

| # | Cenário | Onda | Claude Code | Codex |
|---|---|---|---|---|
| H-01 | Sessão nova sem histórico sobre o Hermes; ativação da skill | 1 | comum | comum |
| H-02 | Descoberta do projeto pelo repositório Git; ambiguidade confirmada com o humano | 1 | comum | comum |
| H-03 | Identificação da atividade; pergunta informativa não abre execução | 1 | comum | comum |
| H-04 | Recuperação do briefing, restrições e categorias | 1 | comum | comum |
| H-05 | Leitura autorizada; projeto não autorizado = inexistente | 1 | comum | comum |
| H-06 | Versão incompatível → bloqueio e orientação | 1 | comum | comum |
| H-07 | Escrita controlada (sessão, evidência, dificuldade, aprendizado) | 7 | comum | comum |
| H-08 | Solicitação de revisão e de aprovação estruturadas | 7 | comum | comum |
| H-09 | Checkpoint, handoff no vault com referência, encerramento proporcional | 7 | comum | comum |
| H-10 | Recuperação de contexto por **outro agente**; continuidade por `handoffFrom` | 7 | Claude → Codex | Codex → Claude |
| H-11 | Retomada própria por `predecessor` | 7 | comum | comum |
| H-12 | Revogação e expiração durante a sessão; reemissão após restauração | 1 e 7 | comum | comum |
| H-13 | Hermes indisponível; fila; reconexão; reconciliação; retenção após revogação | 7 | comum | comum |
| H-14 | Uso de aprendizados anteriores registrados (marcados como candidatos) | 7 | comum | comum |
| H-15 | Múltiplas identidades e supervisão; sessões concorrentes; sobreposição | 7 | comum | comum |
| H-16 | Dependências e bloqueios; interrupção | 7 | comum | comum |
| H-17 | Documento restrito e categoria negada | 1 | comum | comum |
| H-18 | Aprendizados conflitantes (`supersedes`) | 7 | comum | comum |
| H-19 | Política de aprovação do cliente: aprovação do servidor de projeto e modo interativo | 1 e 7 | **específico** | — |
| H-20 | `default_tools_approval_mode = "writes"` e `tools.<nome>.approval_mode`; limites de 10 s e 60 s | 1 e 7 | — | **específico** |
| H-21 | Reinício do cliente e do adaptador; timeout | 1 e 7 | comum | comum |

A segurança é verificada **independentemente da obediência do modelo**: para cada cenário de recusa, o mesmo ataque é repetido por chamada direta à API (B3-Q30). Os clientes são autenticados e aprovados pelo proprietário; o Hermes nunca os configura.

## 17. Questões que exigem decisão do proprietário

| # | Decisão | Recomendação |
|---|---|---|
| Q-B3-01 | Aprovar este plano, a divisão ajustada (§13.1) e a integração por PRs empilhados com fast-forward | Aprovar após a revisão do Codex |
| Q-B3-02 | RB2-R08: confirmar o escopo de C-B3-02, que além das credenciais de agente (B3-Q03) **encerra as sessões humanas por cookie e reaplica desativações** depois de um restore, como pede a condição registrada do G1 (DV-11) | Confirmar |
| Q-B3-03 | Associação projeto ↔ repositório por `projects.repositories`, gerida por proprietário ou administrador (DV-08) | Aprovar |
| Q-B3-04 | Vínculo `agentRuns.handoffFrom` (B3-Q38) com as regras do §12 | Aprovar |
| Q-B3-05 | Fila fora do Windows: **sem fila persistente** até haver mecanismo homologado (falha fechada) | Aprovar |
| Q-B3-06 | Habilitação da escrita como registro do proprietário (C-B3-14), com o bloqueio adicional "instância marcada como sandbox até o G3" | Aprovar |
| Q-B3-07 | Agentes criam solicitações em `approvals` com status inicial restrito, sem decidir (DV-02) | Aprovar |
| Q-B3-08 | Nome `hermes-workflow`; distribuição por pacote gerado e instalação manual pelo proprietário | Aprovar |
| Q-B3-09 | `workflow_dispatch` dos jobs de mutação (SHA integrado) e job Windows dirigido (custo em minutos de Actions do Windows) | Aprovar |
| Q-B3-10 | Prazo de guarda da área retida da fila: até a resolução pelo proprietário, com alerta após 30 dias e sem expurgo automático no B3 (retenção é B4) | Aprovar |
| Q-B3-11 | Criar a Issue do B3 e decidir o destino da issue #15 | A critério do proprietário |
| Q-B3-12 | Heartbeat só em memória (presença "desconhecida" após reinício do servidor) | Aprovar |
| Q-B3-13 | Autenticação do Claude Code CLI, aprovação do servidor de projeto e política de aprovação do Codex para a homologação (G2) | Pendência prévia do proprietário |

## 18. Riscos de execução

Registro completo em [[RISKS-V05-B3]]. Principais:
- a barreira de restauração falhar de forma aberta numa falha parcial;
- a campanha de autorização crescer além de 150 min;
- latência do DPAPI perto do limite de 10 s do Codex;
- divergência de formato de skill entre clientes;
- `EPERM` na renomeação da fila no Windows;
- a aparência de "pronto para escrita" antes da onda 6.

## 19. O que este plano não faz

Não implementa código funcional, não altera a `main`, não interfere no PR #19 e não inicia o B4 ou blocos posteriores. Não cria Issue, branch de implementação, merge ou tag. Não usa credencial nem dado real. Não aprova gate e não amplia o escopo aprovado.
