---
id: DOSSIE-HOMOLOGACAO-T4
title: "Dossiê de Homologação T4 — Hermes Code"
type: audit
status: final-reviewed
gate_status: HOMOLOGADA
homologation_date: 2026-12-27
homologation_authority: Pedro
created: 2026-12-27
updated: 2026-12-27
baseline_sha: 29b1bd6f544958485f1417a8aad0f1638c9c7054
t3_candidate_sha: 29b1bd6f544958485f1417a8aad0f1638c9c7054
t4_previous_candidate_sha: 5140a228e592a3ddf3681d01cfc05e3a685dcb2e
t4_candidate_sha: be798a869033c54d82ea5be300889685d2bb7332
ci_run_id: "52147862659"
audit_verdict: APTO_0_BLOCKERS_0_NON_BLOCKERS
related_documents: [DOSSIE-HOMOLOGACAO-T3, DOSSIE-TRANSICAO-T4, DOSSIE-TRANSICAO-T5]
authors: [grok-4.7, gpt-6.3-astra]
---

# Dossiê de Homologação T4 — Hermes Code

27/12/2026 · **`T4 = HOMOLOGADA`** (decisão formal de Pedro sobre o candidato `be798a869033c54d82ea5be300889685d2bb7332`, CI Run [`52147862659`](https://github.com/PedroPereira123/hermes-code/actions/runs/52147862659), auditoria independente `codex` / `gpt-6.3-astra` **`APTO`** com `0` bloqueantes e `0` não bloqueantes). **`T5 = PREPARADA — AGUARDANDO AUTORIZAÇÃO HUMANA`**. O candidato `5140a228e592a3ddf3681d01cfc05e3a685dcb2e` permanece só como registro histórico.

## 1. Estado e mandato

| Campo | Valor |
| --- | --- |
| Estado atual | **`T4 = HOMOLOGADA` · `T5 = PREPARADA — AGUARDANDO AUTORIZAÇÃO HUMANA`** |
| Homologação humana | **Formalizada em `2026-12-27`** por Pedro ([t4-homologation-decision-2026-12-27.md](../../docs/evidence/t4/t4-homologation-decision-2026-12-27.md)) |
| Autorização executiva | `T4-D1`, `T4-D2(a)`; remediação complementar das duas ressalvas residuais autorizada em `2026-12-27` |
| SHA candidato (`github/t4/hermes-evidence-governance`) | `be798a869033c54d82ea5be300889685d2bb7332` |
| Candidato anterior preservado | `5140a228e592a3ddf3681d01cfc05e3a685dcb2e` (CI [`52087513883`](https://github.com/PedroPereira123/hermes-code/actions/runs/52087513883), auditoria `APTO` com 2 ressalvas não bloqueantes) |
| Base T3 homologada | `29b1bd6f544958485f1417a8aad0f1638c9c7054` (`github/t3/hermes-ui-context`) |
| CI Run vinculante | [`52147862659`](https://github.com/PedroPereira123/hermes-code/actions/runs/52147862659) (`SUCCESS` no SHA esperado; `14` jobs ativos `success`; `Refresh lockfile` `skipped`) |
| Parecer independente final | `codex` / `gpt-6.3-astra` (`reasoningEffort: "high"`) — **`APTO` (`0` bloqueantes, `0` não bloqueantes)** |
| Regime | `REMOTE-FIRST / HUMAN-ON-EXCEPTION / US$ 0 INCREMENTAL` |
| Atos não executados | `D4`, `D5`, merge, PR, tag, release, deploy, push de `t1-gov/transition-readiness`, dados ou credenciais reais, início da T5 |

## 2. Linhagem e escopo

| Marco | Branch | SHA | Estado |
| --- | --- | --- | --- |
| T3 homologada | `github/t3/hermes-ui-context` | `29b1bd6f544958485f1417a8aad0f1638c9c7054` | `HOMOLOGADA` |
| T4-0 | `github/t4/hermes-evidence-governance` | `afe840b3ab` | CI verde, auditoria `APTO` na onda |
| Candidato após auditoria 1 | mesma | `e85c1eb5e6` | CI verde; auditoria `NAO_APTO` (`B-01..B-09`) |
| Candidato após auditoria 2 | mesma | `b8767fbfaa` | CI verde; auditoria `NAO_APTO` (`B-01..B-04`, `B-06..B-09`) |
| Candidato após auditoria 3 | mesma | `3b5627ff4f` | CI [`52081378982`](https://github.com/PedroPereira123/hermes-code/actions/runs/52081378982); auditoria `NAO_APTO` (`B-03`, `B-04`, `B-06`, `B-08`) |
| Candidato após auditoria 4 | mesma | `5140a228e5` | CI [`52087513883`](https://github.com/PedroPereira123/hermes-code/actions/runs/52087513883); `APTO` com 2 ressalvas não bloqueantes |
| Remediação das ressalvas | mesma | `31b1e701ef` | CI [`52143736651`](https://github.com/PedroPereira123/hermes-code/actions/runs/52143736651); `APTO` com 1 lacuna de evidência no timeout do WebSocket |
| **Candidato T4 final** | **`github/t4/hermes-evidence-governance`** | **`be798a869033c54d82ea5be300889685d2bb7332`** | **`TECNICAMENTE CONCLUÍDA` — Run `52147862659`, auditoria `APTO` `0B/0NB`** |

- **Escopo desde `29b1bd6f54`:** `20` commits, `52` arquivos, `+4968/−68`.
- **Delta da remediação complementar (`5140a228e5..be798a8690`):** `9` arquivos, `+246/−7`. Migrações V1–V5 não editadas.
- **Fronteiras:** `0` caminhos proibidos (`orchestration-v2/**`, `auth/**`, `mcp/**`, `persistence/Migrations.ts`, `apps/mobile/**`, `apps/desktop/**`, workflows e mutações T1–T3, suítes golden, standalone `dist/` e `server/`).
- **Git de produção T4:** observação somente leitura; nenhum comando Git de escrita identificado.
- **Schema:** V1–V4 literais preservadas, inclusive V4 `0f895d05f0d5115e9dd283c98fa9ab9da557ea84b45adc76111d2e7f394ecddc`. V5 aditiva (`t4_evidence_and_governance`) com seis tabelas novas. `CURRENT_SCHEMA_VERSION = 5`. O campo `threadId` entra no JSON do registro de evidência de terminal; não houve migração SQL nova.
- **Cifragem (`T4-D2(a)`):** `AES-256-GCM` + `scrypt` via `node:crypto`, frases sintéticas, formato `HERMES-ENC1`.

## 3. CI final (Run `52147862659`)

| Job | Resultado |
| --- | --- |
| Hermes panel (web) | `success` |
| Hermes server (ubuntu-latest) | `success` |
| Hermes server (windows-2025) | `success` |
| Contracts and authorization | `success` |
| hermes-core (ubuntu-latest) | `success` |
| hermes-core (windows-2025) | `success` |
| Checks | `success` |
| Mutations | `success` |
| T1 mandatory suites (Windows 2025) | `success` |
| T1 server tests 1/4, 2/4, 3/4, 4/4 (Ubuntu) | `success` |
| Evidence | `success` |
| Refresh lockfile | `skipped` |

Mutações: T2 **22/22**, T3 **49/49**, T4 **14/14**, `survived: 0`, `targetsUnchanged: true` nas três suítes.

## 4. Remediação complementar das duas ressalvas

### 4.1 Identidade dos terminais

- **Reprodução:** `DEFAULT_TERMINAL_ID` é `term-1` em cada thread. O contrato `TerminalSummary` identifica o terminal pelo par `(threadId, terminalId)`. A persistência anterior comparava só `terminalId` e reduzia dois terminais distintos a um registro.
- **Identidade canônica:** `(threadId, terminalId)`. Registros antigos sem `threadId` continuam legíveis e, nesse caso, a comparação recua para `(node, terminalId)`.
- **Implementação:** captura grava `threadId`; a chave de mescla em `HermesService.ts` exige o mesmo `threadId` quando ambos os lados o têm; o grafo usa `threadId:terminalId`.
- **Teste:** `keeps terminals of distinct threads apart when they share a terminal id` cobre threads distintas com o mesmo `terminalId`, preservação independente, atualização legítima de um terminal, ausência de sobrescrita cruzada e persistência após reinício.

### 4.2 Service Worker e BY-11

Classificação explícita:

| Tipo | Achado |
| --- | --- |
| Lacuna de implementação | Encerrada na persistência de terminais. Não havia endpoint HTTP de decisão a corrigir. |
| Lacuna de evidência | Encerrada. O POST a `/api/hermes` com payload válido falha (`status >= 400`) e a entrega permanece `UNDECIDED`. O Service Worker controlado tenta a decisão real por WebSocket; o timeout agora reprova o teste; a asserção exige `opened: false`, `timedOut: false` e código de fechamento diferente de `0`. |
| Limite arquitetural | O Service Worker não intercepta WebSocket. A decisão operacional do painel é `hermes.approvals.decide` por WebSocket (`HermesGovernanceTabs.tsx` / `hermesRpc.ts`). `EnvironmentHttpApi` não declara rota Hermes de decisão. A barreira efetiva é a recusa de origem no handshake (`401` da origem auxiliar, `101` da origem do painel) e o fechamento `BY-11`. |

Não foi criado endpoint artificial.

## 5. Critérios de aceite (`T4-A1..T4-A11`)

| ID | Critério | Evidência no candidato `be798a8690` |
| --- | --- | --- |
| `T4-A1` | V1–V4 íntegras e V5 aditiva | Checksum V4 preservado; V5 aditiva; testes de persistência e mutações `t4-a1-*` |
| `T4-A2` | Git/CI observacional somente leitura | `hermesGitObserver.ts` via `VcsProcess`; pré-inspeção fail-closed; artefatos `.hermes-ci` persistidos após `linksReconcile` |
| `T4-A3` | Terminal observacional sem transcrição | Projeção com `threadId`; correlação por thread e caminho; identidade `(threadId, terminalId)`; terminais `term-1` de threads distintas preservados |
| `T4-A4` | `runtimeMode`, teto `< full-access`, capacidades fail-closed | Teto `auto-accept-edits`; recusa de envio e decisão elevados; capacidade por `(provider, capability)` |
| `T4-A5` | Grafo `BY-03`/`BY-04` | `correlateT4Graph` com proveniência; nó de terminal identificado por thread e id |
| `T4-A6` | `BY-05` | Inventário MCP Hermes = 0; recusa `mcp-client` |
| `T4-A7` | Reinício, replay, aprovações interrompidas | Registro `interrupted`; revalidação; reabertura no reinício seguinte |
| `T4-A8` | `BY-11` residual | `keepalive`, `sendBeacon` e Service Worker com registro, controle, evento `fetch`, POST recusado, WebSocket da origem auxiliar recusado sem timeout, entrega `UNDECIDED` |
| `T4-A9` | Backup cifrado | Com `HERMES_BACKUP_PASSPHRASE` válida, `VACUUM INTO` é cifrado, adulteração é rejeitada e `.decrypting` sai em `finally`. Residual não dispensado: sem frase válida o backup permanece SQLite em claro; a restauração conserva cópia `.before-restore-*` em claro (`HermesSqlite.ts:289-291`, `:609-610`, `:811`) |
| `T4-A10` | Paridade, CI, mutações, auditoria, dossiê | CI verde, mutações 100% killed, auditoria `APTO` `0B/0NB`, este dossiê |
| `T4-A11` | Negativos de governança | Cliente não escreve evidência Git/CI/terminal; autoria no servidor; isolamento entre projetos; hash preservado após desaparecimento da fonte |

## 6. Auditorias independentes

| Rodada | SHA | Veredito | Achados |
| --- | --- | --- | --- |
| 1 | `e85c1eb5e6e97e224694014579eb4110c5d167a0` | `NAO_APTO` | `B-01..B-09` |
| 2 | `b8767fbfaa4d07ee3185807f254f600b97179977` | `NAO_APTO` | `B-01..B-04`, `B-06..B-09` |
| 3 | `3b5627ff4ff837bf8b15b3e40799ae16d547268f` | `NAO_APTO` | `B-03`, `B-04`, `B-06`, `B-08` |
| 4 | `5140a228e592a3ddf3681d01cfc05e3a685dcb2e` | `APTO` | `0` bloqueantes; 2 ressalvas não bloqueantes |
| 5 | `31b1e701ef4383871793f01a9e4abc928aa7a565` | `APTO` | `0` bloqueantes; 1 lacuna de evidência no timeout do WebSocket |
| **Final** | **`be798a869033c54d82ea5be300889685d2bb7332`** | **`APTO`** | **`0` bloqueantes, `0` não bloqueantes** |

A auditoria final confirmou o timeout rejeitado, a identidade composta dos terminais, BY-11 em Ubuntu e Windows, mutações, V1–V5 e o limite arquitetural do Service Worker. Declarou que o candidato **pode** ser apresentado como tecnicamente concluído, aguardando homologação humana.

## 7. Limites residuais legítimos (sem dispensa)

1. **Limite arquitetural BY-11:** o Service Worker não intercepta WebSocket. A proteção da decisão real é a barreira de origem no handshake e no RPC, não um interceptador de socket no worker.
2. **Compatibilidade:** registros de terminal gravados antes desta remediação podem não ter `threadId`; a leitura permanece válida e a mescla recua para `(node, terminalId)`.
3. **Residual `T4-A9` / `ADR-V05-005`:** a cifragem do backup não protege `hermes.sqlite` vivo nem `-wal`. Sem frase válida (`HERMES_BACKUP_PASSPHRASE` ausente ou com menos de 12 caracteres), `createBackup` grava o `VACUUM INTO` em claro. A restauração conserva `.before-restore-*` em claro. A homologação humana da T4 não dispensa essa obrigação; volume cifrado, guarda da frase e dados reais permanecem em `DA-05` / T6.
4. Limites herdados: `DA-01`, `DA-05`, Electron empacotado (`T6`), `BY-09` (`T5`), standalone/`D4`/`D5`, dados e credenciais reais.

## 8. Homologação humana registrada

Pedro homologou a T4 em `2026-12-27` no candidato definitivo `be798a869033c54d82ea5be300889685d2bb7332`. A preparação documental da T5 está autorizada. A implementação da T5 **não** está autorizada.

Estado vigente: **`T4 = HOMOLOGADA` · `T5 = PREPARADA — AGUARDANDO AUTORIZAÇÃO HUMANA`**.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
