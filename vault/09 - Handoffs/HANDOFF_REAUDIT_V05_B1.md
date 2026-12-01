---
id: HANDOFF-REAUDIT-V05-B1
title: Handoff para a reauditoria dirigida do Codex · B1 da v0.5
type: handoff
status: active
authors: [claude]
created: 2026-12-01
base_commit: 727e36f7671686939da66ea6a02844ab5049bcd7
branch: feature/v0.5-agent-integration
related_documents: [CP-V05-B1, ADR-V05-001, G1-REVIEW-V05]
---

# Handoff — reauditoria dirigida do B1 (Codex)

## Objetivo
Confirmar ou refutar **somente** o que foi alterado na remediação dos achados A-01 a A-04 da sua auditoria (`audit/v0.5-g1-core`, `78c3238`) e decidir se o parecer "NÃO APTO" para o **G1 parcial: núcleo** pode mudar. Sem merge, sem B2, sem credenciais reais, sem G1 integral.

## Onde olhar (código final candidato: `e15b7a0`; depois dele só documentação)
```
git fetch origin
git diff 727e36f e15b7a0 -- server dist tests scripts
```
Atualização: código final candidato agora é `e15b7a0` (ver as seções "Segunda remediação" e "Terceira rodada" abaixo). Leia primeiro `docs/evidence/remediation-v05-b1/RELATORIO_REMEDIACAO.md` (rastreabilidade A-01 a A-04, defeitos, lacunas, riscos).

## O que verificar, por achado

| Achado | Alegação do implementador | Como refutar |
|---|---|---|
| **A-04** `codigo:11:completude` | Não é equivalente: sem a guarda, campo do esquema sem linha na tabela dá `TypeError`/500 ou é aceito em silêncio (valor `undefined`). | Rode `docs/evidence/remediation-v05-b1/A04-sonda.mjs` (original) e o mesmo com a guarda trocada por `if (false) throw`; confira o teste *"Default Deny: campo declarado no esquema mas sem linha na tabela…"* em `tests/v05-default-deny.test.mjs` (verde no original, vermelho com a mutação). |
| **A-04b** `min:approvals.history:historico` | Também não é equivalente (colaborador grava entrada de histórico em solicitação sem `status`). **Esta refutação é nova e é de uma equivalência que você havia marcado "sustentada".** | `docs/evidence/remediation-v05-b1/A04b-sonda.mjs`. Confira se concorda com a leitura de `appended()` e com a transição `ausente → Aguardando aprovação` na alteração. |
| **A-02** ingestões | Seis entradas (I1 restaurar, I2 migrar, I3 gravação em bloco, I4 sincronização, I5 arquivo de banco, I6 migrações SQL); I1–I4 aceitavam enum, campo, aninhado, tipo e `__proto__` inválidos (133/142 testes vermelhos em `727e36f`: `A02-vermelho.txt`); agora recusam por inteiro e sem rastro. I5 e I6 não reinterpretam registros. | Revise `schemaIssues` (`dist/domain/schema.mjs`) e os três pontos de uso (`repository.insertRecords`, `repository.checkRecord`, `migration.parse`). Procure uma fixture malformada que ainda entre; procure uma recusa que ainda quebre dado legítimo (a semente e a sincronização demo passam). Confirme que a autoridade do servidor **continua** dispensando a tabela (`SERVER_AUTHORITY` inalterado). |
| **A-03** cobertura | Seus testes entram em `npm test` sem edição (blobs idênticos). Matriz golden de 6.680 decisões + invariantes do ADR; 1.932 mutações de um papel por vez. | `git hash-object docs/evidence/independent-audit-v05-b1/*.test.mjs` contra `audit/v0.5-g1-core`. Leia as invariantes em `tests/v05-authorization-golden.test.mjs` — **elas são o ponto para discordar da política**. |
| **Campanha** | 2.787 IDs: 2.618 mortas, 169 equivalentes, 0 sobreviventes/timeouts/inválidas. | `campanha-final/cobertura.tsv` e `resumo.json`; reexecute um lote com `executar-lote.sh`. |
| **Equivalências novas (150)** | Dupla defesa: medição (0 das 6.680 decisões mudam) + precondição estrutural executável. | `scripts/meta-audit/equivalences.mjs` e `tests/v05-equivalence-preconditions.test.mjs`. Tente achar uma que, na verdade, tenha efeito: `MUTATION_EQUIV=1 node scripts/meta-audit/table-mutations.mjs <dir> <id>`. |

## Descobertas que merecem sua atenção especial
1. A matriz golden inicial deixava sobreviver 221 mutações novas; ao incluir **"ausente → valor" na alteração** e atos de histórico, 71 passaram a ser detectadas. Se houver outro contexto de estado que a matriz não exercita, ele esconderia outras equivalências falsas.
2. Quatro campos do esquema declarado estavam com forma imprecisa (`agentRuns.context`, `nodes.fields`, `syncRuns.changes`, `connections.errors`) e foram corrigidos; confira se a forma real é essa.
3. Política de arquivo inválido: **recusa do arquivo inteiro** (não quarentena parcial). Discorde se preferir quarentena por registro.

## Fora do escopo desta reauditoria
Windows físico, DPAPI, SSD, cifragem de volume, Notion real, rotas `agents/v1`, identidade e propriedade por credencial (B2/B3); REM-004 (aberto). Riscos residuais R-A02-1 e R-A02-2 estão no relatório.

## Cuidados
Rode mutações **só em cópia isolada** (`executar-lote.sh`); o executor reescreve `server/auth/permission-table.mjs`. Se interromper na árvore de trabalho: `git checkout -- server dist`.


## Segunda remediação (CI Windows, verificação de bancos, política pendente)
Leia `docs/evidence/remediation-v05-b1-ci/`.

| Ponto | O que conferir |
|---|---|
| Falhas do Windows | Eram 3 testes do implementador (CRLF na lista de IDs; banco SQLite aberto ao remover a pasta). Corrigidos na origem; reproduza com `detector-arquivo-aberto.mjs` (`node --import … --test tests/v05-ingestion-integrity.test.mjs` no commit `a10ff31` e no atual). Seus testes seguem idênticos (blobs). |
| Verificação de bancos | `server/persistence/inspect.mjs` + `hermes verify`: confirme que é somente leitura (os testes comparam SHA-256 e listagem) e se a cobertura de achados basta; confira o aviso não bloqueante no `restore`. |
| `imported → declared` | **Decidido pelo proprietário (opção A, condicionada à sua revisão)** e implementado na terceira rodada abaixo. |
| Política de arquivo inválido | Confirmada pelo proprietário: recusa integral. |


## Terceira rodada: política `imported → declared`, inspeção de bancos e seis estados sintéticos
Código final candidato: **`e15b7a0`**. Evidência: `docs/evidence/remediation-v05-b1-policy/` (relatório, execuções e campanha). Decisão: `vault/03 - Decisions/DA-V05-B1-01-IMPORTED-DECLARED.md`.

### 1. Nova política (`DA-V05-B1-01`) — peça a sua revisão
- **O que mudou:** uma linha em `server/auth/permission-table.mjs`; `imported → declared` é de proprietário e administração. Matriz golden: 1 de 6.680 decisões muda (colaborador `A → N`).
- **Seu teste "Risco 4" está preservado byte a byte** (blob `52b4589…`) como evidência da política anterior. Ele falha contra a política vigente **por construção**. Mecanismo: `tests/v05-policy-imported-declared.test.mjs` (a) roda o teste original, sem edição, sob a política anterior via `--import ./tests/helpers/legacy-policy-imported-declared.mjs` e confere que passa; (b) confere que falha sob a política vigente; `npm test` e o grupo `independentes-codex` do executor o excluem **apenas pelo nome** (`--test-skip-pattern`, em `scripts/test.mjs` e `scripts/meta-audit/table-mutations.mjs`). Os outros 11 testes seus rodam normalmente.
- **Decida:** (1) concorda com a política? (2) prefere atualizar o próprio teste (então retiro a exclusão e o pré-carregamento no mesmo commit) ou mantê-lo como histórico? (3) a exclusão por nome é aceitável?
- **Proveniência/histórico:** teste dedicado (origem fixa; selo `evidenceImported` mantido; mudança registrada com a conta; criação original no histórico). Confirme se "histórico" no sentido do proprietário é o registro de mudanças (evidência não tem lista de histórico própria).

### 2. Mecanismo de inspeção de bancos
`server/persistence/inspect.mjs` + `npm run hermes -- verify [arquivo.db]` (`restore` mostra o relatório da cópia como aviso, sem bloquear). Confirme: somente leitura (`readOnly`, sem migrar nem criar arquivos auxiliares; testes comparam SHA-256 e listagem da pasta), cobertura dos achados (esquema/enum/tipo, identidade, projeto, integridade e chaves estrangeiras do SQLite, domínio fatal) e se aceita o aviso não bloqueante no `restore`. Testes: `tests/v05-database-inspection.test.mjs` (5) e a demonstração com banco criado pelo código antigo (`remediation-v05-b1-ci/verify-banco-criado-pelo-codigo-antigo.txt`). **Não** há reparo, quarentena de dados já gravados nem varredura na abertura do servidor — decisão a tomar, se desejar.

### 3. Os seis estados sintéticos da matriz golden
Interpretei "seis estados sintéticos inválidos" como as **seis decisões `A` do agente em contextos `sem-<campo>`** (registro sem o campo de estado; transição "ausente → valor" na alteração). Se você se referia a outros, avise. Lista e alcançabilidade (reproduzidas em `tests/v05-golden-synthetic-states.test.mjs`):

| Estado | Alcançável? | Efeito |
|---|---|---|
| `events.nature: null>agent_claim` e `null>operation` | **Não.** O repositório recusa qualquer alteração de evento ("só acréscimos") antes do verificador. | nenhum |
| `evidence.verification: null>declared` | Sim: o agente cria evidência sem `verification` e a declara depois. `→ verified` continua 403. | sem escalada |
| `agentRuns.state: null>started`, `null>interrupted`, `null>finished` | Sim, na **própria** sessão sem `state`. | sem escalada; a sessão alheia/encerrada continua fora do alcance |

O `validate` de domínio não acusa inconsistência nesses registros. **Comportamento não foi alterado** (não houve pedido de política). Pergunta ao Codex: aceitar como está, ou exigir o campo de estado na criação (isso fecharia os quatro, mas é mudança de política e de compatibilidade com registros antigos).

### 4. Evidência desta rodada
`npm test`, navegador, smoke e campanha: ver `remediation-v05-b1-policy/RELATORIO.md`. CI Windows: causas e correções em `remediation-v05-b1-ci/`.
