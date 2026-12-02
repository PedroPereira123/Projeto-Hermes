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

## Onde olhar (código final candidato: `9e8bc18`; depois dele só documentação)
```
git fetch origin
git diff 727e36f e15b7a0 -- server dist tests scripts
```
Atualização: código final candidato agora é `9e8bc18` (ver as seções "Segunda remediação" e "Terceira rodada" abaixo). Leia primeiro `docs/evidence/remediation-v05-b1/RELATORIO_REMEDIACAO.md` (rastreabilidade A-01 a A-04, defeitos, lacunas, riscos).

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
Código final candidato: **`9e8bc18`** (`server/` e `dist/` idênticos aos de `e15b7a0`, onde rodou a campanha completa; a correção da golden foi revalidada em `9e8bc18` nas 605 mutações afetadas). Evidência: `docs/evidence/remediation-v05-b1-policy/` (relatório, execuções e campanha). Decisão: `vault/03 - Decisions/DA-V05-B1-01-IMPORTED-DECLARED.md`.

### 1. Nova política (`DA-V05-B1-01`) — peça a sua revisão
- **O que mudou:** uma linha em `server/auth/permission-table.mjs`; `imported → declared` é de proprietário e administração. Matriz golden: 1 de 6.680 decisões muda (colaborador `A → N`).
- **Seu teste "Risco 4" está preservado byte a byte** (blob `52b4589…`) como evidência da política anterior. Ele falha contra a política vigente **por construção**. Mecanismo: `tests/v05-policy-imported-declared.test.mjs` (a) roda o teste original, sem edição, sob a política anterior via `--import ./tests/helpers/legacy-policy-imported-declared.mjs` e confere que passa; (b) confere que falha sob a política vigente; `npm test` e o grupo `independentes-codex` do executor o excluem **apenas pelo nome** (`--test-skip-pattern`, em `scripts/test.mjs` e `scripts/meta-audit/table-mutations.mjs`). Os outros 11 testes seus rodam normalmente.
- **Decida:** (1) concorda com a política? (2) prefere atualizar o próprio teste (então retiro a exclusão e o pré-carregamento no mesmo commit) ou mantê-lo como histórico? (3) a exclusão por nome é aceitável?
- **Proveniência/histórico:** teste dedicado (origem fixa; selo `evidenceImported` mantido; mudança registrada com a conta; criação original no histórico). Confirme se "histórico" no sentido do proprietário é o registro de mudanças (evidência não tem lista de histórico própria).

### 2. Mecanismo de inspeção de bancos
`server/persistence/inspect.mjs` + `npm run hermes -- verify [arquivo.db]` (`restore` mostra o relatório da cópia como aviso, sem bloquear). Confirme: somente leitura (`readOnly`, sem migrar nem criar arquivos auxiliares; testes comparam SHA-256 e listagem da pasta), cobertura dos achados (esquema/enum/tipo, identidade, projeto, integridade e chaves estrangeiras do SQLite, domínio fatal) e se aceita o aviso não bloqueante no `restore`. Testes: `tests/v05-database-inspection.test.mjs` (5) e a demonstração com banco criado pelo código antigo (`remediation-v05-b1-ci/verify-banco-criado-pelo-codigo-antigo.txt`). **Não** há reparo, quarentena de dados já gravados nem varredura na abertura do servidor — decisão a tomar, se desejar.

### 3. Os seis estados sintéticos da golden (ressalva da reauditoria) — corrigidos
**Correção de interpretação:** numa versão anterior deste handoff eu li "seis estados sintéticos" como transições do agente. Estava errado. Conforme `golden-estrutura.json` (reauditoria, `e85573d`), são **seis registros sintéticos gerados pela minha `fill()` com estrutura aninhada inválida**: `nodes.external` (`campo`/`limpar` × `base`/`github`: `ownedFields` e `previousIdentities` com texto no lugar de lista) e `snapshots.nodes` (`campo`/`limpar`: `blocked` com texto no lugar de objeto, `criteria` com texto no lugar de lista).
- **Causa:** `fill` preenchia toda chave de um objeto com `'x'`, sem olhar o tipo declarado de cada chave.
- **Correção:** `fill` (agora exportada) é recursiva por tipo: objeto → cada chave pelo seu tipo; lista → um item do tipo declarado; mapa → uma chave (ou lista de mapas, onde o esquema admite); enum → primeiro valor; valor → texto. A golden foi regenerada.
- **Efeito sobre autorização e mutações:** **0 das 6.680 expectativas mudou** (só os registros; 50 registros mudaram de valor, 6 deles eram inválidos). Classificações de mutação remedidas (1.932; mesmas 164 com diff zero, nenhuma contagem mudou) e 605 mutações afetadas reexecutadas em `9e8bc18`: 579 mortas, 26 equivalentes, 0 sobreviventes. Ver `remediation-v05-b1-policy/RELATORIO.md`, seção 3.
- **Teste novo** (`tests/v05-authorization-golden.test.mjs`): "validade estrutural: todo registro sintético da golden (atual e resultante) obedece ao esquema declarado" (gerado **e** arquivo versionado) e "o gerador de valores respeita cada tipo declarado" (para todos os campos do esquema).
- O arquivo do Codex está preservado em `docs/evidence/independent-reaudit-v05-b1/golden-estrutura.json` (não importei o restante da reauditoria).

### 3-B. Investigação adicional, SEPARADA: transições do agente a partir de estado ausente
**Não resolve a ressalva acima.** Na golden há seis decisões `A` do agente em registros sem campo de estado (`sem-<campo>`). Caracterização em `tests/v05-agent-absent-state-transitions.test.mjs` (sem mudança de comportamento, sem decisão de política): `events.nature: null>agent_claim|operation` **não são alcançáveis** (eventos só recebem acréscimos); `evidence.verification: null>declared` e `agentRuns.state: null>started|interrupted|finished` **são alcançáveis**, sem elevar privilégio (`→ verified` continua 403; só a própria sessão). Pergunta opcional ao Codex: aceitar, ou exigir o campo de estado na criação (mudança de política e de compatibilidade).

### 4. Evidência desta rodada
`npm test`, navegador, smoke e campanha: ver `remediation-v05-b1-policy/RELATORIO.md`. CI Windows: causas e correções em `remediation-v05-b1-ci/`.


> **Atualização (F-01/F-02):** as descrições de `verify` acima ("somente leitura", `readOnly`) foram **corrigidas** pela homologação final: a abertura `readOnly` criava `-wal`/`-shm`. A inspeção agora usa cópia isolada e consistente; ver `vault/09 - Handoffs/HANDOFF_REAUDIT_F01_F02_V05_B1.md`.
