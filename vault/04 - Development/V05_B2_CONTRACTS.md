---
id: CONTRACTS-V05-B2
title: "Contratos do B2 (T0): estruturas, serviços, autorização, migrações e responsabilidades"
type: plan
status: active
related_documents: [PLAN-V05-B2, AGENT-INT-ARCH, ADR-V05-001, ADR-V05-003, ADR-V05-005, ACCEPT-V05]
authors: [claude]
created: 2026-12-02
---

# Contratos do B2 (T0)

Fixados antes de qualquer implementação. Uma frente que precise mudar um contrato **para** e pede ao integrador; não muda sozinha. Base: `main` = `5bfad90`. Plano: [[PLAN-V05-B2]].

## C0 · Regras invioláveis

1. **Nenhuma decisão existente da tabela Default Deny muda.** Todo caso da fotografia `tests/fixtures/v05-authorization-golden.json` de `5bfad90` mantém a mesma decisão para os cinco papéis. O B2 só **acrescenta** casos (coleções, campos e estados novos). Um teste compara a fotografia nova com a antiga, caso a caso.
2. **Testes independentes do Codex** (`docs/evidence/independent-*`) não são editados e continuam verdes.
3. Sem rede de agente: nada de `agents/v1`, Bearer HTTP, MCP ou fila (B3). Credenciais só de sandbox.
4. Migrações publicadas (1–4) não mudam. `COLLECTIONS` cresce; a migração 1 usa a lista congelada `COLLECTIONS_V1`.
5. Teste antes da implementação; Windows desde o início (caminhos com `path`, sem depender de permissões POSIX, fechar SQLite antes de apagar pastas).

## C1 · Estados do AgentRun (decisão D-T0-1)

As **chaves** antigas são preservadas; só os rótulos mudam. Não há migração de dados de estado e nenhum histórico é inventado.

| Chave | Rótulo | Observação |
|---|---|---|
| `started` | Em execução | chave legada mantida (a arquitetura: `started` → em execução) |
| `awaiting_approval` | Aguardando aprovação | nova |
| `awaiting_supervision` | Aguardando supervisão | nova |
| `paused` | Pausada | nova |
| `interrupted` | Interrompida | legada |
| `finished` | Encerrada | legada; única que sela |

**Razão:** os contratos do Codex (`contratos.test.mjs`, `contratos-finais.test.mjs`) usam as chaves legadas, e a fotografia do B1 fixa as decisões dessas transições. Renomear quebraria evidência independente sem ganho funcional.

**Papéis por transição** (`agente` = papel `agent`, dono da sessão pela trava `runOfAnotherAgent`; `humano` = `owner`/`admin`):
- **Os 12 pares entre `null`, `started`, `interrupted`, `finished` mantêm a regra do B1** (`WA`), inclusive a criação e o estado ausente (compatibilidade caracterizada pelo Codex).
- Pares novos, conforme a matriz da arquitetura:

| De \ Para | started | awaiting_approval | awaiting_supervision | paused | interrupted | finished |
|---|---|---|---|---|---|---|
| null | (B1) | — | — | — | (B1) | (B1) |
| started | — | agente | agente | agente | (B1) | (B1) |
| awaiting_approval | agente | — | — | agente | agente ou humano | agente |
| awaiting_supervision | agente | — | — | agente | agente ou humano | agente |
| paused | agente | — | — | — | agente ou humano | agente |
| interrupted | (B1) | — | — | — | — | (B1) |
| finished | (B1) | — | — | — | (B1) | — |

`—` = negado a todos. A trava `runClosed` (selo de `finished`) e `runOfAnotherAgent` não mudam.

**Novos campos de `agentRuns`:**
- `predecessor`: chave de outro AgentRun do mesmo projeto, definida na criação (`fixed`). Validada no domínio (`validate`): existe, mesmo projeto, mesmo `ownerAccount` quando o dono é agente, e o predecessor está `paused`, `interrupted` ou `finished`.
- `lastSignal`: **carimbo do servidor** (ISO) do último ato da conta dona da sessão com papel `agent` (criação ou atualização). Escrito só pelo servidor.
- `declaredAt`: data declarada pelo cliente (texto), separada da recebida (`lastSignal`). Papéis `WA`.

**Presença** é derivada, nunca gravada: `runPresence(run, now, limiteMs = 5 min)` → `'active' | 'unknown' | 'closed'`. Sem sinal no limite → `unknown`; o estado não muda. Limite configurável por `ATLAS_PRESENCE_MINUTES` (servidor) e por argumento (domínio).

**N sessões:** `agentState` agrega todas as sessões abertas (estado ≠ `finished`); `nextActions` troca a penalidade "Agente com outra execução aberta" por alerta de sobreposição.

## C2 · Referência de agente nos registros (decisão D-T0-2)

`projects.team[]`, `nodes.agent` e `agentRuns.agent` aceitam dois formatos, sem regravar dados:
- **número** = entrada do catálogo demonstrativo `dist/model.mjs` (índice estável, rotulado "demonstrativo");
- **texto `usr-…`** = identidade persistente (conta `kind = agent`).

Função de domínio `agentRef(value) → {kind: 'demo' | 'identity' | 'none', ...}`. Nenhuma identidade demonstrativa recebe credencial (não são contas). Quando uma conta de agente cria AgentRun, o servidor define `agent = ownerAccount` (a conta autenticada), ignorando o valor do cliente.

## C3 · Credenciais (decisão D-T0-3)

Tabela `agent_credentials` (migração 5, só no banco, fora de exportação e do estado):

```
id TEXT PK ('crd-' + uuid) · agent_id → users(id) ON DELETE CASCADE · label TEXT (máquina/instalação)
token_hash TEXT UNIQUE (sha-256 hex) · created_at, expires_at, revoked_at, last_used_at (ISO) · created_by → users(id)
```

- Segredo: `hag_` + base64url de 32 bytes aleatórios. Exibido **uma vez** no retorno de `issue`; nunca em log, `security_log`, `changes`, evidência ou exportação.
- Expiração: padrão 30 dias, configurável por emissão entre 1 e 90 dias.
- Serviço `createAgentCredentials(repo, {now})` em `server/auth/agent-credentials.mjs`:
  - `issue({ownerId, agentId, label, days}) → {credential, token}` (só proprietário; só conta `kind = agent` ativa);
  - `verify(token) → {agent, credential}` ou erro tipado `unauthenticated` (desconhecida), `revoked` (revogada ou conta desativada), `expired`; comparação por hash; `last_used_at` atualizado no máximo 1×/min;
  - `renew({ownerId, id, days})`: nova expiração a partir de agora; recusa credencial revogada;
  - `revoke({ownerId, id})`: só a credencial indicada;
  - `list({ownerId, agentId}) → [{id, label, createdAt, expiresAt, revokedAt, lastUsedAt, state}]` (sem hash).
- Auditoria em `security_log` só com o id da credencial.
- Canais do proprietário: CLI `npm run hermes -- agent …` e rotas com cookie de proprietário em `/api/hermes/users/<id>/credentials` e `/api/hermes/credentials/<id>/renew|revoke`. Nenhuma rota aceita o segredo nem o devolve depois da emissão.

## C4 · Associação e supervisão (decisão D-T0-4)

- Associação = linha de `memberships` com `role = 'agent'` mais colunas novas (migração 5): `profile TEXT` (texto livre ≤ 80) e `supervisor_id TEXT` (conta de agente associada ao **mesmo projeto**). Sem ciclos (próprio, direto, indireto). Gerida por quem já gere membros (`requireManage`).
- Serviço em `server/auth/agents.mjs`: `setAgentAssociation`, `supervises(project, supervisorId, agentId) → boolean` (relação direta), `associations(project)`.
- Coleção nova **`supervision`** (registros do supervisor):
  `id, p, targetAgent, targetRun, kind ∈ {guidance, intervention, curation, technical_validation}, reason, scope, result, at, account`.
  - Criação: papel `agent` **só** quando `supervises(p, conta, targetAgent)`; `owner`/`admin` também. Nada mais escreve.
  - Depois de criado, todos os campos são fixos, exceto `result`: o agente autor (`account`) que ainda supervisiona o alvo, ou `owner`/`admin`. Exclusão: ninguém.
  - `account` e `at` são carimbos do servidor.
  - O supervisor nunca altera o alvo: sessões alheias continuam protegidas por `runOfAnotherAgent`.

## C5 · Learning Log preliminar (decisão D-T0-5)

Coleção nova **`learningLog`**: `id, p, run, problem, context, attempt, result, solution, refs[], curation ∈ {candidate}, at, account`.
- Criação: `agent` só para sessão própria (`run` com `ownerAccount` = conta); `owner`/`admin`/`collaborator` também. Campos fixos depois da criação; exclusão: `owner`/`admin`. `curation` nasce `candidate` (B4 amplia).

## C6 · Contexto de autorização (decisão D-T0-6)

`authorizeChange(actor, roleOf, {now, lookup, supervises})`:
- `lookup(collection, project, key) → registro | null`, lido na mesma transação;
- `supervises(project, supervisorId, agentId) → boolean`.

Ambos opcionais; ausentes, as condições que dependem deles **negam** (Default Deny). A rota `changes` passa os dois. Condições novas: `notSupervisorOfTarget`, `learningOfAnotherAgent`.

## C7 · Migrações reservadas

| Nº | Conteúdo | Dono |
|---|---|---|
| 5 | `agent_credentials`; `memberships.profile`, `memberships.supervisor_id` | integrador (T1) |
| 6 | tabelas de registro de `supervision` e `learningLog` (via `recordTable`, com referência `targetRun`/`run` → `agentRuns`) | integrador (T1) |
| 7+ | livre; pedir ao integrador | — |

Estado do navegador: `VERSION` 2 → 3 em `dist/domain/store.mjs` (acrescenta `supervision` e `learningLog` vazios; nada é regravado).

## C8 · Modo portátil, trava e backup (PR-B)

- `ATLAS_DATA_DIR` relativo é resolvido contra a **raiz da instância** (`ATLAS_INSTANCE_ROOT`, padrão: pasta do repositório), não contra o diretório de trabalho. Absolutos continuam válidos.
- Perfis de máquina: `ATLAS_MACHINE_PROFILE` escolhe a entrada de `<dataDir>/machines.json` (`{perfil: {memoryBindings: {...}}}`); raízes relativas são resolvidas contra a raiz da instância. `ATLAS_MEMORY_BINDINGS` continua aceito.
- Trava: `<dataDir>/hermes.lock` com `{host, pid, startedAt, kind: 'server'|'cli'}`, criada com `wx`. Recuperação de trava obsoleta só no mesmo host com PID inexistente e confirmação (`--recuperar-trava`). `backup`, `verify` (do banco padrão), `restore` e o backup cifrado recusam com a trava de servidor presente.
- Desligamento seguro: SIGINT/SIGTERM → parar de aceitar requisições, `PRAGMA wal_checkpoint(TRUNCATE)`, fechar o banco, remover a trava.
- Verificação de ambiente: Node ≥ 22.13 e Git disponível, com mensagem clara (sem Git: aviso; a memória Git fica indisponível).
- Backup cifrado: formato `HERMES-ENC1` (cabeçalho JSON com versão, parâmetros scrypt N=2^17,r=8,p=1, salt 16 B, nonce 12 B, autenticado como AAD) + corpo AES-256-GCM + tag. Cifra a cópia autocontida produzida por `repo.backup`; restaura decifrando para pasta temporária e chamando `restoreDatabase` do B1. Frase só por variável `HERMES_BACKUP_PASSPHRASE` ou entrada padrão, nunca por argumento.
- R-02: leitura em `server/memory/local.mjs` abre o arquivo, faz `fstat` no descritor, recusa `nlink > 1` e reconfere o caminho real.

## C9 · Arquivos e responsáveis

| Arquivo | Dono | Outros |
|---|---|---|
| `dist/domain/schema.mjs`, `server/auth/permission-table.mjs`, `server/auth/permissions.mjs`, `server/persistence/schema.mjs`, `dist/domain/changes.mjs`, `tests/fixtures/v05-authorization-golden.json`, `scripts/meta-audit/*` | integrador | frentes pedem mudança no relatório |
| `server/auth/agent-credentials.mjs`, `server/auth/agents.mjs` (novos), rotas de credencial/associação em `server/hermes/api.mjs`, comando `agent` em `server/cli.mjs` | Agente A | — |
| `dist/domain/ops.mjs` (`agentState`, `runPresence`, `agentRef`), `dist/domain/actions.mjs`, `dist/domain/validate.mjs` (predecessor, supervisão, learning log), `dist/domain/store.mjs`, `dist/ui/*` (rótulos e nomes de agente), `dist/model.mjs` | Agente B | A pode pedir validações em `validate.mjs` |
| `server/auth/auth.mjs` (`resetPassword`), ramo `reset-password` de `server/cli.mjs`, caminho "registro excluído" (R-12) no repositório | Agente D | integrador revisa R-12 |
| `server/data-dir.mjs`, `server/index.mjs`, `server/memory/api.mjs`, `server/persistence/backup-crypto.mjs` (novo), ramos `backup/verify/restore` de `server/cli.mjs` (PR-B) | Agente C | — |
| `server/memory/local.mjs`, `server/memory/paths.mjs` (R-02, PR-B) | Agente D | — |
| `tests/v05-b2-*.test.mjs` | cada frente cria os seus, com prefixo da frente | — |

## C10 · Branches

- PR-A: `feature/v0.5-b2-agent-core`; sub-branches `b2/a-identidade`, `b2/b-agentrun`, `b2/d-r11-r12`.
- PR-B: `feature/v0.5-b2-portability`; sub-branches `b2/c-portatil`, `b2/d-r02`.
- Só o integrador mescla nas branches de PR. Sem force push. Ninguém escreve na `main`.

## C11 · Decisões tomadas no T1 (fundação)

- **D-T1-1 · Invariantes da fotografia.** Dois invariantes escritos à mão no B1 foram **estendidos, não relaxados**: (a) "agente só declara eventos e evidências e age nas próprias sessões" passa a admitir, com expressões exatas, `learningLog` (só sessão própria) e `supervision` (só sobre o supervisionado; resultado só do próprio registro); (b) a monotonicidade entre papéis vale para direitos de **papel**; os direitos **relacionais** do agente (dono da sessão nos três estados novos e supervisor) ficam fora dela, porque a arquitetura não os dá a nenhum papel humano. Nenhum caso antigo mudou (teste C0).
- **D-T1-2 · Verificação de bancos anteriores.** `inspect.mjs` lia todas as coleções vivas e falhava em banco v4 ("no such table: c_supervision"), bloqueando `verify` e `restore` de cópias antigas. Agora lê só as tabelas criadas até a versão do banco. Defeito reproduzido antes da correção.
- **D-T1-3 · Chave de armazenamento do navegador.** O estado passa à v3, mas a chave `atlas-v2` é mantida (migração no lugar, reversível; evita órfão no `localStorage`).
- **D-T1-4 · Fixtures reais.** `tests/fixtures/db-v0.4.0.db` (tag v0.4.0) e `tests/fixtures/db-b1-5bfad90.db` (main do B1), gerados por `scripts/fixtures/make-db-fixture.mjs` com o código daquelas revisões; só dados sintéticos. A fotografia do B1 fica em `tests/fixtures/v05-authorization-golden-b1.json` e os digests das migrações 1–4 em `tests/fixtures/migrations-1-4.digests.json`.
- **D-T1-5 · Supervisão.** Acrescentada a trava `recordOfAnotherAccount`: o agente só altera o resultado do **próprio** registro (C4 atualizado).

## C12 · Decisões da revisão técnica interna (Agente E, onda 3)

- **A-01 (corrigido):** trava `runOfIdentity`: a conta de agente não reatribui a sessão cuja referência de agente é identidade (`usr-…`). Índices do catálogo seguem a regra do B1 (C0 preservado).
- **A-02 (corrigido):** `createHermes().authorizer` é o verificador da rota de alterações; teste de contrato prova o contexto C6 e a campanha muta a linha da rota.
- **A-04 (corrigido):** sessão já retomada (predecessora de outra do mesmo projeto) não conta como aberta na agregação nem na sobreposição; o estado registrado dela não muda.
- **A-05 (corrigido no PR-B):** `restore` e `restore-cifrado` avisam que revogações e desativações posteriores à cópia são revertidas.
- **A-06 (decisão):** `agent …` e `reset-password` não usam a trava de instância (escritas transacionais pontuais do SQLite). **Substituída pelo R1 da remediação** ([[CONTRACTS-V05-B2-REM]]): `agent` e `reset-password` usam a trava única e exigem o servidor parado.
- **A-07 (decisão):** caminhos relativos de `ATLAS_DATA_DIR` e `machines.json` podem sair da raiz da instância; são configuração confiável do proprietário.
- **A-08, A-09, A-10 (corrigidos no PR-B):** trava publicada atomicamente (`linkSync`, com fallback `wx` documentado); teste de sinal com escrita prévia e aviso de checkpoint falho; CLI verifica o ambiente antes de carregar `node:sqlite`.
- **A-13 (limitação registrada):** "Preparar handoff" de agente identidade usa o perfil padrão (os perfis pré-definidos são do catálogo demonstrativo). Ajuste fica para o B5 (Agent Center).
- **A-14 (decisão):** como a validação do predecessor considera o estado atual, uma sessão que já tem sucessora não volta a `started` nem aos estados de espera; só vai a `interrupted` ou `finished`. Coerente com "retomada = sessão nova".
