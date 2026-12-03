---
id: PLAN-V05-B3-R1
title: "Revisão 1 do planejamento do B3: delta pela auditoria do Codex (P01–P11) e entrega incremental em sandbox"
type: plan
status: proposed
authors: [claude]
created: 2026-12-03
base_commit: ca92aea04d231777b42ca40ce7139df03b1f4820
related_documents: [PLAN-V05-B3, CONTRACTS-V05-B3, ACCEPT-V05-B3, RISKS-V05-B3, PLAN-V05-EOM, PEND-V05, BACKLOG-V05, CLOSE-V05-B2, ACCEPT-V05, PLAN-V05]
---

# Revisão 1 do planejamento do B3 (delta)

> **Revisão 2 (2026-12-03):** C-B3-02R, C-B3-14R e C-B3-06R foram corrigidos pela [[PLAN-V05-B3-R2|revisão 2]] (R1-01 a R1-04 da reauditoria `bec5639`). O restante continua vigente.

**Origem:**
- auditoria revisada do Codex no ramo `audit/v0.5-b3-plan`, commit `aa5d61b`: parecer `vault/06 - Audits/INDEPENDENT_REVIEW_B3_PLAN_V05.md`, matriz e evidências em `docs/evidence/independent-b3-plan/`, handoff `vault/09 - Handoffs/INDEPENDENT_REVIEW_HANDOFF_B3_PLAN_V05.md`;
- orientação do proprietário de 2026-12-03: menor prazo viável, **com a capacidade atual e os gates vigentes**.

**Natureza:** delta documental. Os documentos do B3 continuam vigentes em tudo que esta revisão não substitui expressamente. Onde há substituição, ela é indicada pelo identificador (por exemplo, "C-B3-02 é substituído por C-B3-02R"). Não há código funcional nem gate aprovado, e nenhum critério obrigatório muda. Os critérios novos (§4) só **acrescentam** negativos.

**Base:**
- PR #19 aberto, head `96e80ec`, não integrado na consulta de 2026-12-03;
- `main` em `2c7aa63`;
- a reconciliação segue o [[CP-V05-B3-PLAN|checkpoint do planejamento]].

## 0. O que muda em relação à EOM-1

| Item da EOM-1 ([[PLAN-V05-EOM]]) | Disposição |
|---|---|
| PG-01 (G3 dividido), PG-04 (escrita real antes do G2/G3), PG-05 (RB2-R08 reduzido) | **Retiradas.** Valem os gates vigentes |
| PG-02 (cifragem cedo) | Mantida só como **preparação** do ambiente. A homologação continua no gate de origem (DA-05, DA-08) |
| PG-03 (revisão dirigida) | Adotada: o Codex revisa só os pontos alterados por esta revisão |
| DE-01 (invalidação total no restore) | Mantida como parte do restore oficial, **acrescida** da âncora de autoridade (C-B3-02R), que cobre a substituição isolada do banco |
| DE-02 (projeto por configuração) | Só como **fallback da sandbox**, com revalidação no servidor. A associação Git (B3-Q10) continua obrigatória até o G2 |
| DE-03 (sem fila) | Vale para M1 e M2: a fila fica **indisponível**. D10 continua obrigatório para o G2 (M3) |
| DE-04 (três ondas) | Substituída pelos marcos M0 a M4 (§1) |
| Itens P2 da EOM-1 | Consolidados no [[PEND-V05|registro de pendências]], com os campos de retomada |

## 1. Sequência proposta

A contagem de dias úteis começa **depois de M0**. As janelas são estimativas de planejamento. Elas supõem as frentes paralelas do §6 e **uma** rodada dirigida de correção por marco.

| Marco | Conteúdo | Condição de entrada | Janela |
|---|---|---|---|
| **M0** · Base e contratos | PR #19 integrado e base reconciliada; revisão dirigida do Codex deste delta; contratos P0 congelados (T-A0); autorização do B3 pelo proprietário | Decisões OD-01 e OD-02 (§7) | antes do dia 0 |
| **M1** · Leitura em sandbox | Fronteira Bearer, projeções mínimas classificadas, saída protegida, descoberta e versões, adaptador stdio com ferramentas de leitura, DPAPI, configuração dos dois clientes, roteiro de leitura da skill. Homologação com credenciais descartáveis e dados sintéticos, também por chamada direta à API. **Escrita operacional desligada** | M0; OD-05 (clientes autenticados) para a homologação | dias **4–7** |
| **M2** · Primeiro ciclo com escrita em sandbox | Consultar atividade → abrir e trabalhar na **própria** sessão → registrar evidência declarada, dificuldade e aprendizado → pedir revisão → deixar handoff ao próximo agente. Idempotência, selos e gate de escrita verificável. Fila **indisponível** | **G1 integral** aprovado pelo proprietário (inclui C-B3-02R) e **ato explícito de habilitação** (C-B3-14R) | dias **8–13** |
| **M3** · Candidato a G2 | Fila segura (C-B3-13 revisado), D10, associação Git (B3-Q10), D03/D04/D05 com evidência, leitura real dos dois clientes contra a sandbox | M2; OD-03 e OD-04 | dias **10–17** |
| **M4** · Piloto Capital SP ERP | Só depois de G1, G2 e **G3 vigentes** (B4–B6) | Gates vigentes | 5–8 semanas, sujeito à agenda física |

M2 sem D10 é uma **entrega intermediária** e é registrado assim. M1 e M2 não usam dado real nem credencial real.

**Recorte das operações por marco** (catálogo C-B3-05 inalterado; o resto fica pendente com ID no registro):

| Família | M1 (leitura) | M2 (escrita mínima) | M3 ou depois |
|---|---|---|---|
| Conexão | `discovery`, `whoami`, `limits` | — | `capabilities` |
| Projeto e atividade | `list_projects`, `list_activities`, `activity`, `next_actions`, `decisions`, `approvals` | — | `resolve_repository` (M3), `dependencies` |
| Contexto | `briefing`, `handoff`, `checkpoint` (documentos `docs` classificados) | — | `document` de vault e Git (fontes externas, M3 com revisão própria); `learnings`, `branch_comparison` |
| Sessão | `my_runs`, `run` | `start` (com ou sem atividade: a sessão exploratória é preservada), `update`, `transition`, `checkpoint`, `close` | `heartbeat` |
| Registro | `evidence` (próprias e do projeto) | `declare_evidence`, `declare_finding` (dificuldade, bloqueio), `record_learning` (candidato) | — |
| Solicitação | — | `request_review`, `request_approval` (sem poder de decisão) | `propose_activity`, `propose_decision` |
| Supervisão e referências | — | — | B4 / M3 |

## 2. Contratos P0 substituídos ou complementados

### C-B3-02R · Restauração, revogação e âncora de autoridade (substitui C-B3-02; P01, P11)

**Modelo de ameaça (inalterado em relação ao PRD).** O Hermes protege contra:
- **(a)** o restore oficial em claro e cifrado;
- **(b)** a **cópia acidental ou isolada do banco**, inclusive uma cópia anterior da **mesma geração**;
- **(c)** falhas parciais em qualquer passo.

**Não protege** contra **(d)** a substituição **conjunta** do banco e da âncora por alguém que controla o disco. Esse é o limite de confiança local do PRD (§4.5). Uma âncora independente seria uma decisão do proprietário (OD-02).

**Âncora** `<dataDir>/authority-anchor.json`:
- fica fora do banco e **nunca entra em backup** (os backups copiam só o `.db`, e um teste confirma);
- a gravação é durável: temporário, `fsync` do arquivo, renomeação e, onde o sistema permite, `fsync` do diretório;
- o processo dono da trava R1 lê a âncora **uma vez** ao abrir e a mantém em memória. Não há cache por `mtime` ou tamanho; uma alteração externa com o processo ativo está fora do modelo, porque a trava garante um único escritor.

```
{format: 'hermes-authority-anchor/1', instanceId: <uuid>, revision: <inteiro ≥ 1>,
 revokedCredentials: [{id, expiresAt}], disabledAccounts: [<userId>], revokedHumanSessions: [{id, expiresAt}],
 humanSessionsNotBefore: <revision | null>, agentCredentialsNotBefore: <revision | null>,
 writeAuthorization: <C-B3-14R | null>, pendingRestore: <{id, revision} | null>}
```

**Banco (migração 7):** a linha `workspace` ganha `instance_id` e `authority_revision`. As credenciais e as sessões ganham `authority_revision` de emissão. Com isso a comparação usa a revisão monotônica da âncora, nunca a hora.

**Regras:**
1. **Ato restritivo** (revogar credencial, desativar conta, encerrar sessões, desabilitar escrita, restore):
   - grava **primeiro** a âncora, com `revision++` e o efeito;
   - depois faz o commit no banco com `authority_revision = revision`.

   Uma falha entre os dois passos deixa o sistema no estado **mais restritivo**.
2. **Verificação de toda autoridade** (Bearer, cookie, login, emissão, renovação, gate de escrita): consulta o banco **e** os conjuntos restritivos da âncora em memória. O mais restritivo vence até a reconciliação. Nenhuma telemetria (`last_used`, `last_seen`) é gravada antes de a autoridade ser decidida.
3. **Ato concessivo** (emitir, renovar, reativar, habilitar escrita):
   - faz o commit no banco primeiro e depois remove a restrição da âncora, se houver;
   - uma falha no meio deixa o sistema restritivo (a reativação falha fechada e pode ser repetida).
4. **Abertura** (servidor e CLI), **antes de servir** e sob R1:
   - âncora ausente: só há inicialização (*bootstrap*) se o banco for novo, isto é, sem `instance_id`, sem credenciais e sem sessões. Caso contrário, **recusa**;
   - âncora malformada, de outro formato ou com `instanceId` diferente do banco: **recusa**;
   - `authority_revision` do banco **maior** que a da âncora (a âncora retrocedeu ou foi perdida): **recusa**;
   - revisão do banco **menor ou igual**: **reconciliação restritiva**, que aplica no banco, numa transação, a união dos conjuntos da âncora. Revisão igual com conteúdo divergente também é reconciliada, o que cobre a cópia da mesma geração;
   - revisão do banco **menor** e sem `pendingRestore`: é substituição isolada. Além da reconciliação, a escrita de agente fica desabilitada (C-B3-14R) e o evento `authority_rollback_detected` vai para `security_log`;
   - `pendingRestore` presente: o restore é concluído (passo 5.4) antes de servir.
5. **Restore oficial** (os dois formatos convergem para o instalador comum, sob R1, depois de C-B3-01):
   1. valida a cópia: autocontida, íntegra, do mesmo `instance_id`. Uma cópia de outra instância é recusada;
   2. grava na âncora `pendingRestore`, com `revision++` e `agentCredentialsNotBefore = humanSessionsNotBefore = revision`;
   3. instala a cópia;
   4. numa transação: revoga **todas** as credenciais de agente (motivo `restore`), encerra **todas** as sessões humanas, aplica a união restritiva, desabilita a escrita e grava `authority_revision`;
   5. limpa `pendingRestore`.

   Uma falha em 2 a 5 é retomada no passo 4 da abertura. O **resultado é o mesmo com o relógio igual, adiantado ou atrasado**.
6. **Recuperação explícita** de recusa: `npm run hermes -- autoridade recuperar`, pelo proprietário, com o servidor parado.
   - reconstrói a âncora a partir do banco;
   - revoga todas as credenciais de agente e todas as sessões humanas;
   - desabilita a escrita.
7. **Poda:** uma entrada revogada sai da âncora só depois do `expiresAt` original. Renovar depois da cópia e voltar a cópia só encurta a validade, o que é restritivo.
8. **Eventos** (`security_log`, sem segredo): `authority_anchor_advanced`, `authority_reconciled`, `authority_rollback_detected`, `authority_refused`, `restore_completed`, `authority_recovered`.

**Ordem (P11):** C-B3-01 (trava confirmada e cópias com abertura explícita) vem **antes** de C-B3-02R. A migração 7 vem antes do restore com a âncora.

**Numeração das migrações:**
- **7**: colunas de autoridade e a tabela `agent_operations` (C-B3-06R);
- `capabilities` vai para uma migração posterior, porque está fora de M1 e M2.

### C-B3-14R · Habilitação verificável da escrita (substitui C-B3-14; P02)

- A autorização fica **na âncora** (`writeAuthorization`), nunca no banco. Por isso **nenhum backup a contém**, e o restore oficial e a substituição isolada a desabilitam (C-B3-02R).

```
{state: 'enabled', instanceId, environment: 'sandbox', approvalId, approvalDigest,
 scope: {projects: [...], families: ['session', 'record', 'request']}, candidate: <sha>, grantedRevision}
```

- **Habilitação:** `npm run hermes -- agent escrita habilitar --aprovacao <id> --projetos <...>`, executada pelo proprietário com o servidor parado.
  - O registro em `approvals` precisa existir, estar `Aprovado` por conta proprietária e ter conteúdo (escopo e candidato) cujo `approvalDigest` confere.
  - O candidato é o SHA do checkout em execução (`git rev-parse HEAD`, lido na inicialização).
- **Verificação a cada escrita**, antes de qualquer efeito e por qualquer entrada (HTTP direto, item de lote, MCP, reenvio):
  - `state`;
  - `instanceId`;
  - candidato igual ao checkout;
  - registro de aprovação ainda `Aprovado` com o mesmo digest;
  - projeto e família dentro do escopo.

  Qualquer divergência resulta em `403 write_disabled` com motivo tipado: `absent`, `malformed`, `instance`, `candidate`, `approval`, `scope` ou `revoked`.
- **Desabilitar** é imediato, restritivo (vai primeiro para a âncora) e não exige registro.
- **Marcador de sandbox** (`instance.json`): restrição **adicional** (OD-06). Ele **não** prova que o conteúdo é sintético e **não** substitui gate algum. Sem o marcador, a API de agentes recusa tudo até o G3.

### C-B3-04/07/11R · Fronteira, Default Deny e saída de dados (complementa; P03, P04)

**Default Deny:**
- A fotografia (golden) do B2 fica **idêntica**, conferida caso a caso pela contagem e pelo digest. Os casos fixos citados pelo Codex são exemplos obrigatórios:
  - `approvals.criar@base` AAANN;
  - `approvals.criar:status=Revisão solicitada@base` AANNN;
  - `approvals.campo:kind@base` AAANN;
  - `docs.criar@base` AAANN;
  - `agentRuns.estado:state:finished>started@base` AANNN.
- Os casos novos têm expectativas escritas à mão, independentes da tabela.

**Pedido do agente (substitui a condição `agentRequestShape` de C-B3-11):**
- **Não usa** `createApproval` nem os fluxos humanos de `approvals`. A função de domínio própria `createAgentRequest` cria o registro em `approvals` com:
  - `status = 'Aguardando aprovação'`;
  - `gate = false`;
  - `requestType ∈ {review, approval}` (campo novo);
  - `requestedBy` (`stamp`) e `recommendation`;
  - `kind ∈ {'Resolução de inconsistência', 'Mudança de planejamento', 'Decisão arquitetural', 'Mudança de escopo'}`.
- Ficam **excluídos** os tipos com efeito colateral ou ato protegido: `Aprovação de entrega`, que altera o nó; `Aceite de risco`; `Autorização de operação externa`; e `Alteração de prioridade`.
- Não altera o nó, `decision`, `approver`, histórico ou eventos de decisão. O nó só é referenciado, no mesmo projeto.
- Campos desconhecidos são recusados.
- Os fluxos humanos de `approvals` não mudam: a golden os cobre.

**Propriedade e selos:**
- A propriedade do AgentRun continua **por conta**, como no B2 (opção compatível). `credentialId` fica só como proveniência.
- Selos, identidade derivada, supervisor sem edição do alvo e IDs de outro projeto ficam com negativos próprios.

**Saída de dados (P04):**
- **Fontes de M1 e M2:** só registros do Hermes do projeto (atividades, decisões, aprovações, sessões próprias, evidências) e `docs` com `outputCategory` atribuído por `O`/`A`.
  - O texto operacional livre só é servido se o proprietário classificar o projeto em `projects.operationalTextCategory`, campo novo escrito por `O`. Na sandbox, o valor é `synthetic_data`.
  - **Nunca** há `technical_docs` por padrão.
  - Vault e Git **não** são servidos em M1 e M2 (`not_available`). Voltam em M3, com revisão própria (o modo estrito não prova sensibilidade).
- **Redação** aplicada a **tudo que sai**:
  - valores, títulos e metadados (caminhos, nomes de ramo, rótulos);
  - referências e manifesto;
  - mensagens de erro, que vêm de um catálogo fixo e nunca ecoam a entrada;
  - segredos conhecidos do Hermes: `hag_…` isolado, token de cookie, frase de backup, valores de `HERMES_*`.
- **Negativa no manifesto:** identificador **opaco** (HMAC por instância), nunca o título ou a referência negada.
- O domínio completo do R-10 antes de dados reais continua sendo obrigação do **G3**.

### C-B3-06R · Idempotência e reenvio (complementa C-B3-06; P05)

- **Ordem:** autenticação → **autorização atual** (credencial, gate de escrita, associação, escopo do projeto e da família) → só então a consulta a `agent_operations`. Um resultado anterior nunca é devolvido a quem hoje não tem autoridade.
- **Digest:** forma canônica de **todos** os campos persistidos: `type`, `project`, `base`, `args`, `declaredAt`, `recoveredFrom`, versão da API e família. A credencial e o agente ficam em colunas próprias.
  - O registro guarda também a **linhagem do estado**: `epoch` e `revision` do `workspace` no commit.
- **Mesma transação:** aplicação do efeito, gravação do registro, eventos e linha `accepted` em `agent_operations`. O caminho de merge humano (`applyChanges`) **não** é reutilizado. Usa-se a primitiva transacional do repositório, com verificação de época, e o gancho `after` é adaptado.
- **Rejeição e conflito também são persistidos:** em transação própria, depois do rollback do efeito. Se essa gravação falhar, o reenvio é reavaliado como operação nova. Isso é seguro porque nenhum efeito foi gravado. A propriedade garantida é: **no máximo um efeito por `opId`**.
- **Reenvio após o commit com a resposta perdida** devolve `duplicate` com o resultado original, e o efeito acontece uma vez.
- **Isolamento:** `opId` é escopado por credencial. O resultado devolvido passa pela redação e pelas categorias **atuais**.
- **Depois do restore,** todas as credenciais antigas são revogadas (C-B3-02R), então nenhum reenvio antigo é aceito.

### C-B3-13 · Fila (disposição; P06)

- Em M1 e M2 a fila **não existe**:
  - o adaptador não grava nada em disco;
  - `discovery` não anuncia a capacidade;
  - com o Hermes indisponível, a resposta é `hermes_unavailable`, sem promessa de envio posterior.
- O contrato C-B3-13 é revisto em M3, antes de ser exposto, com:
  - concessão offline **por operação**, emitida pelo servidor com o Hermes disponível (sessão, projeto, famílias e validade), porque `discovery` global não é autorização;
  - integridade em repouso, concorrência, reenfileiramento, reinício e rotação ou perda da chave;
  - intervenção humana verificável na recuperação.

  D10 só fica satisfeito com isso.

### C-B3-09/12R · Ciclo da sessão (complementa; P07)

- `handoffFrom`:
  - definido só na criação e imutável;
  - aponta para um run **anterior** do **mesmo projeto**, nunca para si mesmo, o que impede ciclos;
  - não altera `predecessor` nem `isResumed`;
  - não dá ao novo agente leitura além do papel que ele já tem no projeto.
- `closure`: só junto com a transição para `finished`, na mesma operação. Reabrir é ato `A` e preserva o `closure` anterior no histórico.
- Presença desconhecida nunca encerra a sessão. O heartbeat fica fora de M1 e M2, mas o nome está reservado: `hermes_session_write.heartbeat`.

### C-B3-03/05/17R · Catálogo, versões e projeto (complementa; P09)

- **Catálogo único** (`mcp/catalog.mjs`): operação → ferramenta → anotações → rota da API. Um teste compara o catálogo com as rotas e os esquemas do servidor.
- **Versões:** `protocolVersion` do MCP é negociado à parte; `hermes-mcp/1` e `agents/v1` vão em `serverInfo.version` e em `discovery`, como no S1. Cada incompatibilidade tem o seu erro tipado.
- **Projeto:** `HERMES_PROJECT` serve de fallback na sandbox e é revalidado pela associação no servidor. A associação Git continua obrigatória em M3.

### C-B3-16R · Prova do candidato (complementa; P08)

- **Executor de mutações:**
  - roda num worktree descartável com `git worktree add --detach <sha>`;
  - recusa se `HEAD ≠ sha` ou se houver sujeira antes do início;
  - depois de cada mutação, restaura **índice e arquivos** e confere o digest dos arquivos do worktree, não só `write-tree`;
  - registra as versões de Node, do sistema e dos digests;
  - `timeout` e `cancelled` são estados separados e **nunca** contam como detecção;
  - consolida a cobertura por ID.
- **CI:**
  - gatilho `pull_request` também para as bases empilhadas `feature/v0.5-b3-*`;
  - `workflow_dispatch` com `sha`, e o job confere que o SHA em execução é o pedido.
- **Durante o desenvolvimento:** testes do delta e mutações dirigidas, com reaproveitamento da evidência válida. **No SHA exato do gate:** cobertura obrigatória integral.

### P10 · Compatibilidade e aprendizagem (disposição)

- Testes com bancos legados (v0.4 e B2) passando pela migração 7 e pelo restore.
- A sessão exploratória é preservada, e os aprendizados ficam como candidatos.
- Não há ranking.
- A medição de uso do briefing (B3-Q31) é **adiada explicitamente** (PEND-B3-02), sem indicador fabricado.

## 3. Itens que não mudam

- C-B3-00: regras invioláveis, com a renumeração das migrações explicada acima.
- C-B3-01, C-B3-05 (catálogo completo), C-B3-08 (briefing), C-B3-10, C-B3-15 e C-B3-17, exceto o recorte de M1 e M2.
- A skill `hermes-workflow` (§9 do plano), a aprendizagem retroativa (§10) e a matriz das 38 decisões.

## 4. Critérios negativos acrescentados (AC-B3-65 a AC-B3-98)

Todos são **negativos**: o teste falha se a defesa for retirada. A coluna "Marco" indica onde o critério passa a ser exigido.

| AC | Critério | Achado | Marco |
|---|---|---|---|
| 65 | Substituir só o `.db` por cópia anterior da **mesma geração**, sem CLI, depois de revogar uma de duas credenciais: a revogada continua inválida (Bearer, MCP, verificação direta) e a outra continua válida | P01 | G1 (M2) |
| 66 | Idem para sessão humana encerrada e para conta (humana e de agente) desativada depois da cópia | P01 | G1 |
| 67 | Âncora ausente com banco não novo, malformada, de outro formato ou de outra instância, e banco com revisão **maior** que a âncora: recusa antes de servir. Só `autoridade recuperar` libera, com revogação total | P01 | G1 |
| 68 | Falha injetada entre a âncora e o commit em cada ato restritivo: a verificação seguinte, e a seguinte ao reinício, aplica o mais restritivo | P01 | G1 |
| 69 | Falha injetada em cada passo do restore (os dois formatos): a próxima abertura conclui a reconciliação antes de servir; nenhuma telemetria é gravada antes disso | P01 | G1 |
| 70 | 65 a 69 com o relógio igual, adiantado ou atrasado: mesmo resultado | P01 | G1 |
| 71 | Substituição do `.db` preservando tamanho e `mtime`: detectada | P01 | G1 |
| 72 | Backups (em claro e cifrado) não contêm a âncora nem `writeAuthorization` (varredura) | P01/P02 | G1 |
| 73 | Restaurar um backup feito com a escrita habilitada: escrita desabilitada | P02 | M2 |
| 74 | `writeAuthorization` ausente, malformada, de outra instância, com outro candidato, com aprovação inexistente, não aprovada, aprovada por não proprietário ou com digest divergente: `write_disabled` com motivo tipado e nenhum efeito, por HTTP direto, item de lote e MCP | P02 | M2 |
| 75 | Habilitada, mas projeto ou família fora do escopo: negado | P02 | M2 |
| 76 | Desabilitar, ou revogar a aprovação na interface com o servidor ativo: a escrita seguinte é negada | P02 | M2 |
| 77 | Sem marcador de sandbox: a API recusa. Com marcador e sem `writeAuthorization`: a escrita é negada | P02 | M1 |
| 78 | Golden do B2 idêntica (contagem e digest), incluindo os cinco casos fixos do §2 | P03 | M1 |
| 79 | Pedido do agente que tenta `gate`, `decision`, `approver`, histórico, status fora da lista, tipo excluído, campo desconhecido, nó de outro projeto, `requestedBy` forjado ou alteração do nó: negado, item a item, por chamada direta | P03 | M2 |
| 80 | Fluxos humanos de `approvals` sem mudança: interface e golden. A decisão humana sobre um pedido de agente não dispara o efeito de `Aprovação de entrega` | P03 | M2 |
| 81 | O agente não altera run selado ou encerrado, `closure`, evidência depois de criada, identidade derivada nem registro de outro agente; o supervisor não edita o alvo | P03/P07 | M2 |
| 82 | Projeto sem categoria, `docs` sem `outputCategory` e texto operacional sem `operationalTextCategory`: não servidos. Nada recebe `technical_docs` por padrão | P04 | M1 |
| 83 | Segredos semeados (`hag_` isolado, token de cookie, frase, variáveis `HERMES_*`, padrões de `redact.mjs`) em conteúdo, título, referência, caminho, metadado e entrada inválida: ausentes de corpo, cabeçalho, manifesto e erro, em todas as operações de M1 e M2 | P04 | M1 |
| 84 | Negativa no manifesto usa identificador opaco; o título e a referência negados não aparecem | P04 | M1 |
| 85 | Vault e Git em M1 e M2: `not_available`, sem conteúdo nem metadado | P04 | M1 |
| 86 | Resposta perdida após o commit (falha injetada): o reenvio devolve `duplicate` com o resultado original e o efeito é contado uma vez | P05 | M2 |
| 87 | Reenvio de `rejected` e `conflict` devolve o resultado gravado; sem o registro, a reavaliação não duplica efeito | P05 | M2 |
| 88 | Reenvio depois de revogação, desabilitação ou retirada da associação: a negativa é a atual e o resultado anterior não é devolvido | P05 | M2 |
| 89 | Mesmo `opId` com qualquer campo do digest alterado (inclusive aninhado em `args`, `declaredAt` e `recoveredFrom`): `op_reused` | P05 | M2 |
| 90 | `opId` de uma credencial reenviado por outra, ou para outro projeto: negado, sem vazar o resultado | P05 | M2 |
| 91 | Com o Hermes indisponível em M1 e M2: `hermes_unavailable`, nada gravado pelo adaptador (varredura do diretório), fila não anunciada | P06 | M1 |
| 92 | `handoffFrom` alterado depois da criação, apontando para si, para run posterior ou de outro projeto: negado. `predecessor` e `isResumed` intactos; nenhuma leitura além do papel | P07 | M2 |
| 93 | `closure` sem `finished` na mesma operação, ou depois dele: negado. A reabertura só por `A` | P07 | M2 |
| 94 | Outra credencial da mesma conta opera o run (compatível com o B2); credencial de outra conta é negada | P03/P07 | M2 |
| 95 | Executor recusa SHA divergente ou worktree sujo; índice e arquivos restaurados por mutação (digest); `timeout` e `cancelled` não contam; cobertura exata por ID | P08 | M1 |
| 96 | CI em PR empilhado e em `workflow_dispatch`: o job prova que o SHA em execução é o pedido | P08 | M1 |
| 97 | O catálogo e as rotas convergem (teste de comparação); versão MCP incompatível e versão Hermes incompatível dão erros distintos | P09 | M1 |
| 98 | `HERMES_PROJECT` apontando para projeto sem associação: negado pelo servidor | P09 | M1 |

**Critérios reinterpretados (sem afrouxar):**
- **AC-B3-04:** "emitida antes do restore" passa a ser comparada pela revisão da âncora, não pela hora.
- **AC-B3-06 e 07:** ficam contidos em 65 a 67.
- **AC-B3-60:** a "propriedade por credencial" é corrigida para propriedade **por conta**, como no B2, com a credencial como proveniência (AC 94).
- **AC-B3-33 a 40 e 46 a 47:** pertencem a M3.
- **AC-B3-63:** desdobra-se no ciclo mínimo de M2 e no restante para M3.

## 5. Postergações rastreadas

Todas estão no [[PEND-V05|registro consolidado de pendências]], que reaproveita os IDs de origem (RB2, EOM-1 P2, P01–P11 do Codex, REM-004, R-10 e B2-INF-05). Os campos são os pedidos: prioridade, gravidade, componente, causa ou hipótese, impacto, evidência, reprodução, motivo do adiamento, solução conhecida, dependências, origem, estado e marco de retomada. Nenhum item é declarado resolvido por reclassificação.

## 6. Frentes e integração

| Frente | Arquivos (dono) | Entrega |
|---|---|---|
| **F-P · Persistência e CLI** | `server/instance-lock.mjs`, `server/persistence/*` (exceto `schema.mjs`), `server/cli.mjs`, âncora | C-B3-01, C-B3-02R, a parte de armazenamento de C-B3-14R e os comandos `autoridade recuperar` e `escrita` |
| **F-A · API e modelo** | `server/agents/*`, `dist/domain/*` (exceto `store.mjs`), `redact.mjs` | Fronteira, projeções, saída, operações, `createAgentRequest`, transação e idempotência |
| **F-M · Adaptador e skill** | `mcp/*`, `skills/hermes-workflow/*` | stdio, catálogo, DPAPI, configurações, roteiro. A fila só em simulador (M3) |
| **F-T · Testes e homologação** | `scripts/meta-audit/*`, `.github/workflows/*`, `tests/fixtures/*` (exceto golden), guias de homologação | C-B3-16R, dados de sandbox, roteiros H-xx, preparo dos clientes |
| **Integrador** | `server/auth/permission-table.mjs`, `server/persistence/schema.mjs`, `dist/domain/store.mjs`, `dist/domain/schema.mjs`, golden | Linhas da tabela, migração 7 e congelamento do candidato |

**Reaproveitamento:** a interface Atlas, a CLI do B2, as fixtures e a golden, o S1 (adaptador e DPAPI) e as evidências do B1 e do B2. O B2 não é reaberto: só o que esta revisão toca é revalidado.

**PRs:** pilha A (F-P, integrador e F-T) → B (F-A) → C (F-M), integrados por fast-forward. F-M começa contra o catálogo congelado e um servidor simulado.

## 7. Decisões do proprietário

As demais questões do §17 do plano foram resolvidas pela opção compatível com decisões já registradas, conforme a classificação do Codex (Q-B3-02, 03, 04, 07, 08 e 12). Os detalhes estão no [[PEND-V05|registro]], seção D.

| # | Decisão | Quando | Recomendação |
|---|---|---|---|
| OD-01 | Integrar o PR #19 | M0 | Integrar quando o CI concluir |
| OD-02 | Aceitar que a substituição **conjunta** de banco e âncora por quem controla o disco fica fora do modelo de ameaça do B3, como limite declarado, sem âncora independente | M0 | Aceitar; reavaliar no G3 |
| OD-03 | Fila: só no Windows; fora dele, falha fechada (Q-B3-05) | M3 | Aprovar |
| OD-04 | Guarda da área retida: até a resolução pelo proprietário, alerta após 30 dias, sem expurgo automático (Q-B3-10) | M3 | Aprovar |
| OD-05 | Autenticar o Claude Code e aprovar o servidor; configurar a política de aprovação do Codex (Q-B3-13) | Homologação de M1 | Ação do proprietário |
| OD-06 | Ratificar o marcador de sandbox como restrição adicional até o G3 (Q-B3-06) | M1 | Ratificar |
| OD-07 | Orçamento de minutos de Actions no Windows (Q-B3-09) | M1 | Aprovar |
| OD-08 | Autorizar o início do B3, a Issue do bloco e o destino da #15 (Q-B3-01, Q-B3-11) | M0, depois da revisão dirigida | A critério do proprietário |
| OD-09 | G1 integral e o ato de habilitação da escrita em sandbox | Entrada de M2 | Decisão do proprietário com parecer do Codex |

## 8. Riscos novos ou alterados

| # | Risco | Mitigação |
|---|---|---|
| RB3-01 (alterado) | A âncora falha de forma aberta | Ato restritivo com a âncora primeiro; verificação pelo mais restritivo; AC 65–72 com mutações por passo |
| RB3-15 | Durabilidade da renomeação no Windows (metadados do diretório) após corte de energia | Falhas injetadas por passo; o corte físico não é reproduzível no CI e fica declarado como limite de evidência |
| RB3-16 | A âncora cresce com revogações | Poda por `expiresAt`; o volume é limitado pelo número de credenciais e de sessões |
| RB3-17 | O SHA do candidato em `writeAuthorization` exige reabilitar a escrita a cada atualização do código | Intencional: escrita só no candidato aprovado. Reabilitar é um comando |

## 9. Para a revisão dirigida do Codex

Pontos alterados, só eles:
1. C-B3-02R (P01, P11);
2. C-B3-14R (P02);
3. C-B3-04/07/11R (P03, P04);
4. C-B3-06R (P05);
5. disposição da fila (P06);
6. C-B3-09/12R (P07);
7. C-B3-16R (P08);
8. C-B3-03/05/17R (P09);
9. P10;
10. AC-B3-65 a 98;
11. a sequência M0–M4;
12. o registro [[PEND-V05]].

Referências de código: base `96e80ec`, as mesmas do `EVIDENCIAS.md` da auditoria. A situação do PR #19 está no início deste documento.
