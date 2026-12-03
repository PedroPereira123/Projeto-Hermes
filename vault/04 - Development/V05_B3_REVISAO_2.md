---
id: PLAN-V05-B3-R2
title: "Revisão 2 do planejamento do B3: correção de R1-01 a R1-04 e ajustes da reauditoria dirigida"
type: plan
status: proposed
authors: [claude]
created: 2026-12-03
base_commit: 4ed62c4f7aefc2ca32687e0d67d4fb3e8c2044d2
related_documents: [PLAN-V05-B3-R1, PLAN-V05-B3, CONTRACTS-V05-B3, ACCEPT-V05-B3, PEND-V05]
---

# Revisão 2 do planejamento do B3 (delta curto)

**Origem:** reauditoria dirigida do Codex sobre `4ed62c4`. Parecer em `vault/06 - Audits/INDEPENDENT_REAUDIT_B3_PLAN_V05_R1.md` no ramo `audit/v0.5-b3-plan`, commit `bec5639`, com resultado NÃO APTO para congelar os contratos do G1 e do M2 por R1-01 a R1-04.

**O que este delta faz:**
- **corrige só** C-B3-02R, C-B3-14R e C-B3-06R, além dos ajustes pontuais pedidos no §9 da reauditoria;
- não reabre o B2, não muda gate nem a sequência M0–M4 ([[PLAN-V05-B3-R1]] §1);
- a fila continua fora de M1 e M2, D10 continua obrigatório no G2 e dados reais continuam dependendo do G3.

**Regra transversal:** diante de qualquer estado **incerto**, vale o estado **mais restritivo**. Retomar exige prova de autoridade e nunca é inferido.

## 1. R1-01 · Sem poda de revogações (corrige C-B3-02R, regra 7)

- **Fica retirada** a poda por `expiresAt`. No primeiro incremento, as entradas restritivas da âncora (`revokedCredentials`, `revokedHumanSessions` e as demais da §2) **nunca saem**.
- A verificação recusa qualquer credencial ou sessão cujo ID esteja na âncora, **sem consultar o relógio**. A revogação vence a validade e a expiração em qualquer ordem.
- **Volume:** limitado pelo número de credenciais e de sessões criadas. Uma estimativa de dezenas de KiB por ano de uso fica como orçamento, e a âncora registra o tamanho no diagnóstico.
- Uma compactação futura exige uma prova independente do relógio e de todas as cópias admitidas. Fica registrada como **PEND-B3-05**, com P2.
- **Critérios:**
  - AC-B3-65 e 66 passam a incluir a **renovação que encurta a validade** seguida de revogação e da reposição de uma cópia com validade maior: a credencial continua revogada;
  - AC-B3-70 passa a incluir o **relógio regressivo depois da data de expiração** de uma credencial revogada: ela continua recusada.

## 2. R1-02 · Restrições versionadas fora do snapshot (complementa C-B3-02R e C-B3-14R)

**Lista fechada de perdas de autoridade.** Todas seguem o protocolo restritivo: a âncora primeiro, depois o banco, e na verificação o mais restritivo vence. A âncora ganha:

| Ato restritivo | Registro na âncora | Efeito de uma cópia da mesma revisão ou anterior |
|---|---|---|
| Revogar credencial | `revokedCredentials[id]` | Continua revogada |
| Desativar conta | `disabledAccounts[userId]` | Continua desativada |
| Encerrar sessão humana (uma ou todas) | `revokedHumanSessions[id]` ou `userSessionsNotBefore[userId] = revision` | Continua encerrada |
| Remover associação ou reduzir papel (`setRole`) | `roleCeilings[userId][projectId] = {role \| null, revision}` | Papel efetivo = o menor entre o banco e o teto |
| Trocar senha, inclusive `reset-password` | `passwordDigests[userId] = SHA-256(hash armazenado)` (nunca o hash nem a senha) | Hash divergente → login recusado com `password_review` até `reset-password` do proprietário |
| Alterar ou revogar a aprovação referenciada por `writeAuthorization` | `writeAuthorization = null` | A escrita continua desabilitada |
| Desabilitar a escrita | `writeAuthorization = null` | Continua desabilitada |

**Regras:**
- **Aprovação vinculada:**
  - qualquer atualização do registro `approvals` cujo ID está em `writeAuthorization` (status, conteúdo ou exclusão), por qualquer rota, **primeiro** anula `writeAuthorization` na âncora e só depois grava no banco;
  - reabilitar exige um novo ato do proprietário (C-B3-14R). A volta do registro a `Aprovado` numa cópia **não** reabilita.
- **Concessões** (adicionar associação, elevar papel, reativar, reabilitar escrita) removem a restrição da âncora só **depois** do commit no banco (§3.4).
- **Política humana após restore oficial:**
  - todas as sessões são encerradas;
  - papéis e associações valem pelo menor entre a cópia e os tetos da âncora;
  - uma senha trocada depois da cópia leva a conta a `password_review`;
  - nenhuma concessão posterior à cópia é recuperada.

  Essa é a política declarada para a sandbox. Aplicá-la a dados reais faz parte do G3.
- Estado não representável como restrição unível → **recusa** com `authority_uncertain` e recuperação pelo proprietário (§3.3).

**Critérios novos:**
- **AC-B3-99:** depois de revogar a aprovação vinculada pela interface, repor uma cópia da **mesma revisão** e reiniciar: a escrita continua desabilitada, por HTTP, por lote e por MCP.
- **AC-B3-100:** depois de remover a associação, ou reduzir o papel, de um agente num projeto, repor uma cópia da mesma revisão e reiniciar: a leitura e a escrita desse projeto são negadas ou limitadas ao teto.
- **AC-B3-101:** depois de trocar a senha, repor uma cópia com o hash anterior: login recusado com `password_review`, sem aceitar a senha antiga nem a nova.
- **AC-B3-102:** as três situações acima com falha injetada entre a âncora e o commit: o resultado é o mais restritivo.

## 3. R1-03 · Restore, recuperação, inicialização e concessões determinísticos (corrige C-B3-02R, regras 4 a 6)

### 3.1 Restore com fases verificáveis

A intenção registra fase e digests:

```
pendingRestore: {id, revision, phase: 'validated' | 'installed', sourceDigest, priorDigest}
```

- `sourceDigest` é o SHA-256 do arquivo da cópia já validada.
- `priorDigest` é o SHA-256 do banco atual, com o servidor parado e sem WAL.

**Passos:**
1. validar a cópia;
2. âncora com `phase: 'validated'`, `revision++` e restrições totais (todas as credenciais de agente e sessões humanas com `NotBefore = revision`, `writeAuthorization = null`);
3. instalar a cópia;
4. âncora com `phase: 'installed'`;
5. transação no banco com reconciliação restritiva e `workspace.restore_id = id`;
6. limpar `pendingRestore`.

**Abertura com `pendingRestore`**, decidida antes de servir:

| Observação | Decisão |
|---|---|
| `workspace.restore_id = id` | Restore concluído; limpar a intenção |
| digest do banco = `sourceDigest`, ou `phase = 'installed'` com `instance_id` igual e `restore_id` ausente | Cópia instalada: executar o passo 5 |
| digest do banco = `priorDigest` e `phase = 'validated'` | Instalação não ocorreu: **cancelamento explícito** (`restore_cancelled`). As restrições totais do passo 2 **permanecem** (o cancelamento nunca vira restore concluído nem desfaz restrição) |
| qualquer outra combinação | Recusa com `authority_uncertain`; recuperação explícita (§3.3) |

### 3.2 Publicação durável e estados incertos da âncora (inclusive Windows)

**Gravação:** `authority-anchor.json.tmp`, depois `fsync`, depois a renomeação sobre `authority-anchor.json`. No Linux há também `fsync` do diretório. No Windows, a renomeação é seguida de releitura e conferência do digest.

**Na abertura, `.tmp` válido presente:**
- adota-se a **união restritiva** do `.tmp` e do arquivo principal, com a revisão máxima;
- concessões não são adotadas de um `.tmp`;
- o resultado é republicado antes de servir.

**`.tmp` ou arquivo principal ilegível:** se o outro for válido, ele é usado com a união restritiva; se nenhum for válido, há recusa.

**Momento em que a decisão vale:** o processo dono da trava R1 aplica uma **restrição** em memória **antes** de tentar publicar. Se a publicação falhar, o ato falha e a restrição continua em memória até o processo terminar. Uma **concessão** vale em memória só depois da publicação e do commit.

A queda física de energia continua como limite de **evidência**: os testes injetam falha em cada passo. Isso não é aceitação de publicação indeterminada, porque o estado indeterminado é tratado pela união restritiva.

### 3.3 Recuperação, inicialização e adoção legada

- **Inicialização (`bootstrap`):** só quando o próprio processo **acabou de criar** o banco (sem `instance_id`, credenciais, sessões ou contas além da conta criada no primeiro acesso). Âncora e `instance_id` são gravados antes de servir.
- **Adoção legada:** banco da v0.4 ou do B2 sem `instance_id`. A abertura é recusada até o proprietário executar `npm run hermes -- autoridade adotar`, com o servidor parado. O comando:
  - atribui `instance_id`;
  - cria a âncora;
  - revoga todas as credenciais de agente e todas as sessões humanas;
  - registra `passwordDigests` de todos.
- **Recuperação (`autoridade recuperar`):** usada quando a âncora foi perdida ou há recusa por incerteza. O comando:
  - reconstrói a âncora a partir do banco;
  - revoga todas as credenciais de agente e todas as sessões humanas;
  - anula `writeAuthorization`;
  - coloca **todas as contas humanas, exceto a do proprietário que executa o comando,** em `review_required` (login recusado até a reativação individual por `reset-password --reativar` ou `autoridade revisar <usuário>`);
  - exige troca de senha do proprietário no primeiro login.

  É o estado conservador para desativações que existiam só na âncora perdida.

### 3.4 Concessões parcialmente gravadas

**Emissão, renovação, reativação, adição de associação, elevação de papel e reabilitação** seguem três passos:
1. âncora: `pendingGrants[id] = {kind, revision}`. O alvo fica **bloqueado**: credencial inválida, conta não reativada, papel sem a elevação;
2. commit no banco;
3. âncora: remover `pendingGrants[id]` e a restrição correspondente.

Uma falha em qualquer ponto deixa o alvo bloqueado. Na abertura, um `pendingGrants` pendente é **mantido bloqueado** e relatado; o proprietário repete o ato. O segredo de uma credencial só é exibido depois do passo 3.

**Critérios:**
- **AC-B3-103:** interrupção depois de cada passo do restore (1 a 6), nos dois formatos. A abertura seguinte prova qual banco está instalado (digest ou `restore_id`), conclui, cancela ou recusa conforme a tabela de §3.1, e a autoridade efetiva é a mais restritiva.
- **AC-B3-104:** `.tmp` válido com revisão maior, `.tmp` corrompido, arquivo principal corrompido com `.tmp` válido e os dois corrompidos: união restritiva ou recusa, nunca concessão.
- **AC-B3-105:** `autoridade recuperar` deixa as contas humanas, exceto a do proprietário, em `review_required`, revoga tudo e anula a escrita. `autoridade adotar` é exigido para um banco legado e sem ele há recusa.
- **AC-B3-106:** emissão, renovação e reativação interrompidas entre os passos: o alvo fica bloqueado depois do reinício e o segredo nunca foi exibido.
- **AC-B3-67 a 72 permanecem**, com 67 ampliado pelos casos de adoção legada e de inicialização.

## 4. R1-04 · Contrato único de deduplicação (substitui C-B3-06R nos pontos abaixo)

**Identidade:**
- `op_id` é **único na instância** (chave primária de `agent_operations`). Não há namespaces por credencial.
- Na primeira gravação, o `op_id` fica **vinculado de forma imutável** a `{credential_id, account_id, project_id, digest}`.

**Reutilização:**

| Caso | Resposta | Efeito | O que se revela |
|---|---|---|---|
| Mesma credencial, mesmo digest | `duplicate` com `original: {status, code?, record?, at}` | Nenhum | O resultado original, redigido sob as categorias atuais |
| Mesma credencial, digest diferente | `op_reused` | Nenhum | Nada do original |
| Outra credencial, mesmo da mesma conta | `authority_mismatch` | Nenhum | Nada do original |
| Outro projeto | `authority_mismatch` | Nenhum | Nada do original |

**Ordem, numa única transação `BEGIN IMMEDIATE` por item:**
1. Fora da transação: autenticação, gate de escrita e autoridade atual (credencial, associação e tetos da âncora, escopo). Uma falha aqui devolve um **erro não terminal** (`unauthenticated`, `write_disabled`, `forbidden`), nunca é persistida e nunca revela um resultado anterior.
2. `BEGIN IMMEDIATE`, que serializa os escritores.
3. Consulta de `op_id`. Se existir, aplica-se a tabela acima e há `COMMIT` sem efeito.
4. `SAVEPOINT`; validação e precondição; efeito.
   - Atualização exige `base.version`.
   - Criação independente (evidência, dificuldade, aprendizado, pedido, handoff) exige como precondição o run próprio **aberto** e o projeto associado, verificados **dentro** da transação.
5. Resultado:
   - com sucesso, a linha `accepted` vai na mesma transação;
   - com rejeição ou conflito de negócio, `ROLLBACK TO SAVEPOINT` e a linha `rejected` ou `conflict` vai **na mesma transação**.

   Nos dois casos há `COMMIT`.
6. **Falha de E/S ou de transação** antes do `COMMIT`: nada persiste (nem efeito nem linha). O cliente recebe `transient`, que não é terminal, e a repetição reavalia como operação nova. No máximo um efeito.

**Resultados terminais** (persistidos e repetidos por `duplicate`): `accepted`, `rejected`, `conflict`. **Não terminais** (nunca persistidos): `transient`, `unauthenticated`, `write_disabled`, `forbidden`, `hermes_unavailable`. O cliente só considera terminado o que é terminal.

**Concorrência:** dois envios simultâneos do mesmo `op_id` ficam serializados por `BEGIN IMMEDIATE`. O segundo vê a linha e recebe `duplicate`, `op_reused` ou `authority_mismatch`.

**Linhagem e cópia do banco:**
- a linha guarda `epoch` e `revision` do `workspace` no commit;
- a garantia vale **por linhagem**. Se uma cópia anterior repõe o banco, o efeito e a linha somem juntos e um reenvio é avaliado na linhagem atual, com no máximo um efeito nela;
- depois de um restore oficial, todas as credenciais antigas estão revogadas (§3.1), então o reenvio falha no passo 1.

**Critérios:**
- **AC-B3-107:** dois envios simultâneos do mesmo `op_id`: um efeito e respostas coerentes.
- **AC-B3-108:** mesmo `op_id` por duas credenciais da **mesma conta**: `authority_mismatch`, sem efeito e sem revelar o resultado.
- **AC-B3-109:** rejeição seguida de reenvio idêntico: `duplicate` da rejeição, sem efeito. Rejeição corrigida com o mesmo `op_id`: `op_reused`.
- **AC-B3-110:** falha injetada antes do `COMMIT`: nenhuma linha e nenhum efeito; o reenvio produz exatamente um efeito.
- **AC-B3-111:** reenvio depois de repor uma cópia anterior (época antiga): no máximo um efeito na linhagem atual e nenhuma referência a registro inexistente.
- **AC-B3-86 a 90 permanecem.** O AC-B3-90 é lido com `op_id` único na instância.

## 5. Ajustes pontuais pedidos no §9 da reauditoria

| Ponto | Ajuste |
|---|---|
| C-B3-14R · candidato | O candidato é o SHA **mais** o worktree limpo: `git diff --quiet HEAD` e nenhum arquivo não rastreado em `server/`, `dist/`, `mcp/`, `package*.json`, verificados na inicialização. Worktree sujo → candidato `dirty` → `write_disabled: candidate`. A versão do Node entra no escopo aprovado e é conferida |
| C-B3-14R · desabilitar com servidor ativo | Rota exclusiva do proprietário na interface (`POST /api/owner/agent-write/disable`, cookie de proprietário, CSRF). O processo dono da trava publica na âncora e a escrita seguinte é negada. Desabilitar pela CLI continua exigindo o servidor parado (R1). Passa a fazer parte de AC-B3-76 |
| C-B3-11R · pedidos | Acrescentado a AC-B3-79: **atualização e exclusão** de pedidos por agentes são negadas, inclusive do próprio pedido |
| AC-B3-17 × AC-B3-79 | **Uma regra:** campos carimbados pelo servidor (`requestedBy`, `by`, `author`, `account`, `agent`, `at`) enviados pelo cliente são **ignorados**, e o registro traz o carimbo do servidor (AC-B3-17). AC-B3-79 é corrigido de "recusado" para "ignorado; registro com carimbo do servidor" |
| C-B3-07R · M1 | A categoria da fonte deve estar na lista autorizada do projeto. A redação é aplicada pelo **envelope único** a toda resposta de `agents/v1`, independentemente da rota (teste: uma rota nova sem redação explícita sai redigida) |
| C-B3-09R · "run anterior" | O vínculo é definido **na criação** e aponta para um run que já existe na transação. A ordem é a do servidor, sem relógio nem valor do cliente. Vale a origem de **outro dono**, com a visibilidade do papel. Em AC-B3-92 e 93: origem legada sem dono e histórico de reabertura |
| C-B3-16R · executor | Em AC-B3-95: distinguir a falha de **asserção do teste-alvo** do erro de carregamento ou execução (`invalid`); filtro desconhecido ou vazio = erro; timeout secundário separado; **execução de controle** sem mutação, que precisa passar. No PR empilhado, o checkout é feito explicitamente em `pull_request.head.sha` e o job prova o SHA (AC-B3-96) |
| C-B3-03/05R | Um teste de convergência não basta: acrescenta-se um teste por operação com expectativa escrita à mão (rota, método, anotação). `resolve_repository` em M3, com descoberta anterior à escolha do projeto e testes de ambiguidade |
| P10 · migração | Estado serializado v3 → **v4** em `dist/domain/store.mjs`, com campos novos opcionais e padrão nulo (`requestType`, `requestedBy`, `recommendation`, `handoffFrom`, `closure`, `outputCategory`, `operationalTextCategory`). A migração SQL 7 só traz as colunas de autoridade e `agent_operations`. Testes com estado v3 e banco legado, inclusive a adoção (§3.3) |
| Registro | P10 em [[PLAN-V05-B3-R1]] passa a citar PEND-B3-02 (a referência anterior a PEND-B3-09 estava errada). R1-01 a 04 entram no [[PEND-V05]] sob P01, P02 e P05 |
| OD-02 | Tratada como **limite declarado de implantação** (substituição conjunta de banco e âncora), separada dos P0, que ficam corrigidos acima |

## 6. Matriz curta de provas

| Achado | Contrato | Critérios | Marco |
|---|---|---|---|
| R1-01 | §1 | AC-B3-65, 66 e 70 ampliados | G1 (M2) |
| R1-02 | §2 | AC-B3-99 a 102 | G1 (M2) |
| R1-03 | §3 | AC-B3-103 a 106; 67 ampliado | G1 (M2) |
| R1-04 | §4 | AC-B3-107 a 111; 86 a 90 mantidos | M2 |
| §9 da reauditoria | §5 | AC-B3-76, 79, 92, 93, 95 e 96 ajustados | M1 / M2 |

Todos são especificações de teste. A aprovação funcional exige as provas no candidato executável.

## 7. Situação e decisões

**Situação:**
- base inalterada: PR #19 aberto (`96e80ec`) e `main` em `2c7aa63` na consulta de 2026-12-03;
- a preparação de M1 pode avançar em paralelo, sem esperar a fila nem M3.

**Decisões do proprietário** (sem novas além da R1):
- OD-01: integrar o #19;
- OD-02: ratificar o limite declarado;
- OD-08: autorizar o B3;
- as demais conforme [[PLAN-V05-B3-R1]] §7.
