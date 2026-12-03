---
id: HANDOFF-REVIEW-PLAN-V05-B3
title: "Handoff para a revisão independente do planejamento executivo do B3 (Codex)"
type: handoff
status: active
authors: [claude]
created: 2026-12-03
related_documents: [PLAN-V05-B3, CONTRACTS-V05-B3, ACCEPT-V05-B3, TRACE-V05-B3, RISKS-V05-B3, INTERVIEW-V05-B3, CP-V05-B3-PLAN]
---

# Handoff · revisão independente do plano do B3

**Destinatário:** Codex, revisor independente do B3 por decisão do proprietário (2026-12-03).

**Objeto:** o candidato documental do ramo `ccr-33c1a2a4-e32j7t`. O SHA está no comentário de evidência e na resposta de encerramento, porque um commit não registra o próprio SHA.

**Base:** `96e80ec` (PR #19, **ainda não integrado**).

**Natureza:** revisão de **planejamento**. Não há código funcional a auditar. A revisão não aprova gate nem autoriza implementação.

## Objetivo

Emitir parecer sobre a aptidão do plano para orientar a implementação do B3, com achados classificados (bloqueante, importante, menor) e as limitações da revisão.

## Material

| Documento | Caminho |
|---|---|
| Entrevista (38 decisões) | `vault/01 - Requirements/INTERVIEW_V05_B3.md` |
| Plano executivo | `vault/04 - Development/V05_B3_EXECUTION_PLAN.md` |
| Contratos C-B3-00 a 17 | `vault/04 - Development/V05_B3_CONTRACTS.md` |
| Critérios AC-B3-01 a 64 | `vault/04 - Development/V05_B3_ACCEPTANCE_CRITERIA.md` |
| Matriz das 38 decisões | `vault/04 - Development/V05_B3_TRACEABILITY.md` |
| Riscos e dependências | `vault/04 - Development/V05_B3_RISKS_AND_DEPENDENCIES.md` |
| Checkpoint | `vault/10 - Checkpoints/CHECKPOINT_V05_B3_PLANEJAMENTO.md` |

Referências obrigatórias:
- INTERVIEW_V05 (Q01–Q66, DA-01–DA-10), PRD_V05, AGENT_INTEGRATION_ARCHITECTURE, ADR-V05-001 a 005;
- V05_ACCEPTANCE_CRITERIA, V05_IMPLEMENTATION_PLAN, V05_B2_EXECUTION_PLAN, V05_B2_CONTRACTS;
- ENCERRAMENTO_B2_V05, INDEPENDENT_REAUDIT4_V05_B2, `docs/evidence/v05-b2/rem-b/CONDICAO_G1_CREDENCIAIS_RESTAURADAS.md`;
- o código em `96e80ec`.

## Perguntas dirigidas (pontos de maior risco)

1. **RB2-R08 (C-B3-02):**
   - A barreira externa ao banco, com geração e `notBefore`, mais a invalidação no banco, é fechada em todas as falhas parciais?
   - Há caminho de restauração, ou de cópia de arquivo, que a contorne?
   - É adequado reaplicar desativações e encerrar sessões humanas (DV-11)?
2. **Default Deny:**
   - As linhas novas (`approvals` por agente com `agentRequestShape`, `docs` por referência, `capabilities`, `projects.repositories`, `outputCategories`, `handoffFrom`, `closure`, `learningLog` estendido) preservam a fotografia do B2 caso a caso?
   - Alguma abre escrita relacional sem condição?
3. **B3-Q38:**
   - A análise do §12 do plano, de que nenhuma relação existente comporta o vínculo sem relaxar regras, está correta?
   - `handoffFrom` cria algum caminho de leitura ou escrita além do papel no projeto?
4. **Idempotência (C-B3-06):** o vínculo `opId` × hash × credencial na mesma transação impede reaplicação, troca de autoridade e reuso de `opId`?
5. **Fila (C-B3-13):**
   - A lista fechada de operações enfileiráveis respeita B3-Q23 e ADR-V05-002?
   - A recuperação supervisionada evita reenvio sob outra autoridade?
6. **R-10 e categorias (C-B3-07):** a falha fechada para fonte sem categoria e a exigência de `strict` são suficientes como tratamento antes de dados reais? O limite residual está declarado corretamente?
7. **Catálogo MCP (C-B3-05):** a separação de ferramentas de leitura e escrita mantém `readOnlyHint` verdadeiro? A filtragem de `tools/list` nunca é usada como controle?
8. **Ondas e gates (§14):** algum caminho permite escrita operacional antes da aprovação explícita do proprietário? O bloqueio de sandbox até o G3 (Q-B3-06) é coerente com o ACCEPT-V05?
9. **Testes (§15):** o executor corrigido (C-B3-16) fecha as lacunas que a reauditoria 4 apontou? O particionamento preserva cobertura exata e integridade da árvore?
10. **Fatias e PRs (§13):** a ordem empilhada com integração por fast-forward elimina a classe de conflito do B2?
11. **Rastreabilidade:** alguma das 38 decisões, ou algum requisito anterior, ficou sem cobertura, ou foi flexibilizado sem registro?

## Restrições do revisor

- Ramo próprio de auditoria (sugestão: `audit/v0.5-b3-plan`), a partir do SHA do candidato.
- Sem alteração dos documentos auditados.
- Parecer em `vault/06 - Audits/` e checkpoint em `vault/10 - Checkpoints/`.
- Sem credencial nem dado real.
- O parecer não aprova gate nem autoriza implementação.

## Situação ao entregar

- PR #19 aberto e não modificado; CI `47150318965` em andamento na última verificação.
- G1 integral, G2 e G3 pendentes.
- B3 **não iniciado**.

## Adendo · revisão dirigida da revisão 1 (2026-12-03)

O parecer `aa5d61b` foi respondido pela [[PLAN-V05-B3-R1|revisão 1]]. A nova revisão examina **só os pontos alterados** listados no §9 dela, mais o registro [[PEND-V05]]. Use o mesmo ramo de auditoria. O SHA do candidato está na resposta de entrega.

## Adendo · revisão dirigida da revisão 2 (2026-12-03)

A reauditoria `bec5639` foi respondida pela [[PLAN-V05-B3-R2|revisão 2]]. Revisar só os §1 a §5 dela, com a matriz curta do §6.
