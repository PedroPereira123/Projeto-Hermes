---
id: DA-V05-B1-01
title: Rebaixar evidência importada (imported → declared) é de quem aprova
type: policy-decision
status: accepted-conditional
authors: [owner, claude]
created: 2026-12-01
related_documents: [ADR-V05-001, CP-V05-B1, HANDOFF-REAUDIT-V05-B1]
---

# DA-V05-B1-01 — `imported → declared` restrita a quem aprova

**Decisor:** proprietário do projeto, em 2026-12-01 (opção A do documento de impacto). **Condição:** revisão independente do Codex; sem ela a decisão não está definitivamente aceita e o G1 não pode ser declarado.

## Decisão
A reclassificação de evidência **importada** de fonte externa para **declarada** passa a ser restrita a **humanos com autoridade de aprovação** (proprietário e administração). Colaborador, observador e agente deixam de poder fazê-la. **Proveniência e histórico originais são preservados.**

## Estado anterior (v0.4 → `9d92271`)
Quem escreve (proprietário, administração, colaborador) podia fazer `imported → declared`. O risco 4 do pacote de revisão registrou isso como decisão de política em aberto; o teste independente do Codex **"Risco 4: reclassificação mantém proveniência da evidência"** (`docs/evidence/independent-audit-v05-b1/contratos.test.mjs`) exige que o colaborador consiga a reclassificação — ele documenta a política anterior.

## Consequências
| Item | Efeito |
|---|---|
| Tabela | `verification: from === 'verified' \|\| from === 'imported' ? A : W` (uma linha). `declared → imported` continua só do servidor; `→ verified` continua de quem aprova. |
| Comportamento | 1 de 6.680 decisões da matriz muda: colaborador `A → N`. Interface: nenhuma ação a afeta. Sincronização: não desfaz a reclassificação (a importação de CI só atualiza `externalState` e `date`). |
| Proveniência | `origin` é fixo; o selo `evidenceImported` (`ref`, `title`, `node`; ninguém edita) é por origem e continua valendo após o rebaixamento; `commit`, `repository`, `pullRequest`, `ci` são do servidor. |
| Histórico | O registro de mudanças guarda a atualização (`verification`), a conta autenticada e a criação original pelo servidor; teste dedicado. Evidência não tem lista de histórico própria. |
| **Teste do Codex** | **Preservado byte a byte** (blob `52b4589…`) como evidência da política anterior. Contra a política vigente ele falha **por construção**; por isso: (1) é executado, sem edição, **sob a política anterior** por pré-carregamento (`tests/helpers/legacy-policy-imported-declared.mjs`) e passa; (2) é verificado que ele falha sob a política vigente; (3) é **excluído, só ele e só pelo nome,** do `npm test` e do grupo `independentes-codex` do executor de mutações (`--test-skip-pattern`). Os outros 11 testes do Codex rodam normalmente. |
| Expectativas novas | `tests/v05-policy-imported-declared.test.mjs` (política nova, proveniência, histórico, evidência da política anterior) e a matriz E1 do implementador, citando esta decisão. |

## O que o Codex deve decidir na revisão
1. Se concorda com a política (e com restringir também ao agente, que já não podia).
2. Se prefere **atualizar o próprio teste Risco 4** para a política nova (então eu removo a exclusão por nome e o pré-carregamento na mesma mudança) ou mantê-lo como evidência histórica, como hoje.
3. Se a exclusão por nome é aceitável como mecanismo (alternativa: um arquivo de evidência histórica fora do `npm test`).
