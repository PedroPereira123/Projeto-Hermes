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

## Onde olhar (código final candidato: `9d92271`; depois dele só documentação)
```
git fetch origin
git diff 727e36f 9d92271 -- server dist tests scripts
```
Atualização: código final candidato agora é `9d92271` (ver seção "Segunda remediação" abaixo). Leia primeiro `docs/evidence/remediation-v05-b1/RELATORIO_REMEDIACAO.md` (rastreabilidade A-01 a A-04, defeitos, lacunas, riscos).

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
| `imported → declared` | **Decisão sua pendente.** Patch e impacto em `IMPACTO_imported-declared.md`. Aplicá-lo exige atualizar o seu teste `Risco 4` (hoje exige que o colaborador consiga a reclassificação): prefiro que **você** o atualize ou confirme a política (opções A/B/C). |
| Política de arquivo inválido | Confirmada pelo proprietário: recusa integral. |
