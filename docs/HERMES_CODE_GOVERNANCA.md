# Hermes Code — índice de governança

**Estado em 29/12/2026:** T1 a T6 homologadas por Pedro. A T6 vale só para uso pessoal com dados sintéticos

Este é o ponto de entrada no GitHub. O código fica em [hermes-code](https://github.com/PedroPereira123/hermes-code). A decisão da T6 está [aqui](evidence/t6/t6-homologation-decision-2026-12-29.md), e a base dela, no [dossiê de homologação](../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T6.md). Para retomar, leia o [registro de execução](evidence/t6/t6-execution-checkpoint.md) e o [handoff](evidence/t6/HANDOFF_T6_CODEX.md).

| Etapa | Código homologado | CI |
| --- | --- | --- |
| T4 | `be798a869033c54d82ea5be300889685d2bb7332`, branch `t4/hermes-evidence-governance` | ver a [decisão T4](evidence/t4/t4-homologation-decision-2026-12-27.md) |
| T5 | `881f7225e6b7374a3c8d0df272fb0c024be5a6ad`, branch `t5/hermes-memory-sources` | [run 52176799717](https://github.com/PedroPereira123/hermes-code/actions/runs/52176799717) |
| T6 | `d91066fa20a031a53e290e2101750c0c35d7e907`, branch `t6/hermes-operational-readiness` | [run 52520732612](https://github.com/PedroPereira123/hermes-code/actions/runs/52520732612) |

**Continua sem autorização:** implementar fora de T6-D1 e da lista da seção 8.1, executar o piloto ou o importador, usar dado ou credencial real, sync, escrita externa, `R8`, merge, PR, tag, release, deploy e distribuição.

## Documentos

"Atual" abre a versão desta branch. "Permanente" abre o texto fixo no commit `474d8f9b9d11`. Checksums e regras de sanitização estão no [relatório de publicação](HERMES_CODE_PUBLICACAO.md) ([permanente](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/HERMES_CODE_PUBLICACAO.md)).

### ADRs Hermes Code

| Documento | Atual | Permanente |
| --- | --- | --- |
| Decisões do Hermes Code | [`HC_ADRS.md`](../vault/03%20-%20Decisions/HC_ADRS.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/03%20-%20Decisions/HC_ADRS.md) |
| ADR-HC-001 · Pivot arquitetural, modularidade e destino do standalone | [`ADR-HC-001-PIVOT-MODULARITY.md`](../vault/03%20-%20Decisions/ADR-HC-001-PIVOT-MODULARITY.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/03%20-%20Decisions/ADR-HC-001-PIVOT-MODULARITY.md) |
| ADR-HC-002 · Identidade, autorização e Default Deny | [`ADR-HC-002-IDENTITY-AUTHORIZATION.md`](../vault/03%20-%20Decisions/ADR-HC-002-IDENTITY-AUTHORIZATION.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/03%20-%20Decisions/ADR-HC-002-IDENTITY-AUTHORIZATION.md) |
| ADR-HC-003 · Persistência, portabilidade e recuperação | [`ADR-HC-003-PERSISTENCE-RECOVERY.md`](../vault/03%20-%20Decisions/ADR-HC-003-PERSISTENCE-RECOVERY.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/03%20-%20Decisions/ADR-HC-003-PERSISTENCE-RECOVERY.md) |
| ADR-HC-004 · Sessões, contexto, evidências, revisão e aprovação | [`ADR-HC-004-SESSIONS-EVIDENCE-APPROVAL.md`](../vault/03%20-%20Decisions/ADR-HC-004-SESSIONS-EVIDENCE-APPROVAL.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/03%20-%20Decisions/ADR-HC-004-SESSIONS-EVIDENCE-APPROVAL.md) |
| ADR-HC-005 · Upstream, paridade, manutenção e continuidade | [`ADR-HC-005-UPSTREAM-CONTINUITY.md`](../vault/03%20-%20Decisions/ADR-HC-005-UPSTREAM-CONTINUITY.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/03%20-%20Decisions/ADR-HC-005-UPSTREAM-CONTINUITY.md) |

### T1 — fork e governança

| Documento | Atual | Permanente |
| --- | --- | --- |
| Dossiê Terminal de Homologação T1 | [`DOSSIE_HOMOLOGACAO_T1.md`](../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T1.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T1.md) |
| Dossiê de Governança de Transição T1-GOV | [`DOSSIE_T1_GOV_TRANSICAO_T2.md`](../vault/06%20-%20Audits/DOSSIE_T1_GOV_TRANSICAO_T2.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/06%20-%20Audits/DOSSIE_T1_GOV_TRANSICAO_T2.md) |
| T1.2 — Parecer de validação direcionada Windows | [`PARECER_T1_2.md`](../vault/06%20-%20Audits/PARECER_T1_2.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/06%20-%20Audits/PARECER_T1_2.md) |
| T1.3 — Parecer de remediação, regressão e homologação | [`PARECER_T1_3.md`](../vault/06%20-%20Audits/PARECER_T1_3.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/06%20-%20Audits/PARECER_T1_3.md) |
| T1.4 — Parecer | [`PARECER_T1_4.md`](../vault/06%20-%20Audits/PARECER_T1_4.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/06%20-%20Audits/PARECER_T1_4.md) |
| T1 Terminal — Matriz de rastreabilidade S1 e checklist §11 | [`s1-traceability-matrix.md`](evidence/t1-terminal/s1-traceability-matrix.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t1-terminal/s1-traceability-matrix.md) |
| T1 Terminal — Dossiês de decisão de política (RR-01, RR-16, RR-18) | [`policy-decisions-rr01-rr16-rr18.md`](evidence/t1-terminal/policy-decisions-rr01-rr16-rr18.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t1-terminal/policy-decisions-rr01-rr16-rr18.md) |
| T1-GOV — Mapa de contornos BY-01..BY-12 | [`by-bypass-map.md`](evidence/t1-gov/by-bypass-map.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t1-gov/by-bypass-map.md) |
| T1-GOV — Inventário de governança e reconciliação (Onda 1) | [`governance-inventory-and-reconciliation.md`](evidence/t1-gov/governance-inventory-and-reconciliation.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t1-gov/governance-inventory-and-reconciliation.md) |
| T1-GOV: privacidade das evidências e proposta de publicação segura | [`privacy-and-publication-proposal.md`](evidence/t1-gov/privacy-and-publication-proposal.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t1-gov/privacy-and-publication-proposal.md) |

### T2 — núcleo, persistência e autorização

| Documento | Atual | Permanente |
| --- | --- | --- |
| Dossiê Terminal de Homologação T2 — Hermes Code | [`DOSSIE_HOMOLOGACAO_T2.md`](../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T2.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T2.md) |
| Dossiê Executivo de Transição para a T3 — Hermes Code | [`DOSSIE_TRANSICAO_T3.md`](../vault/06%20-%20Audits/DOSSIE_TRANSICAO_T3.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/06%20-%20Audits/DOSSIE_TRANSICAO_T3.md) |
| Dossiê de Homologação Técnica — Hermes Code T2 | [`t2-homologation-dossier.md`](evidence/t2/t2-homologation-dossier.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t2/t2-homologation-dossier.md) |
| T2 — Matriz de Paridade e Critérios de Aceite (A1–A10) | [`parity-and-acceptance-matrix.md`](evidence/t2/parity-and-acceptance-matrix.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t2/parity-and-acceptance-matrix.md) |
| T2 — Contrato de Revisão e Identificação de Entregas (ADR-HC-004, crit. 1) | [`delivery-revision-contract.md`](evidence/t2/delivery-revision-contract.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t2/delivery-revision-contract.md) |
| T2 — Modelo de Ameaças (ADR-HC-002, crit. 1) | [`threat-model-t2.md`](evidence/t2/threat-model-t2.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t2/threat-model-t2.md) |
| Prompt de início da T2 | [`PROMPT_INICIO_T2.md`](evidence/t1-gov/PROMPT_INICIO_T2.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t1-gov/PROMPT_INICIO_T2.md) |
| T1-GOV — Plano técnico executável da T2 | [`t2-executable-plan.md`](evidence/t1-gov/t2-executable-plan.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t1-gov/t2-executable-plan.md) |
| T1-GOV — Matriz de prontidão da T2 | [`t2-readiness-matrix.md`](evidence/t1-gov/t2-readiness-matrix.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t1-gov/t2-readiness-matrix.md) |
| Autorização Executiva T2 — Registro formal de decisões e D1 (2026-12-25) | [`t2-executive-authorization-2026-12-25.md`](evidence/t1-gov/t2-executive-authorization-2026-12-25.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t1-gov/t2-executive-authorization-2026-12-25.md) |
| Dossiê Técnico de Decisão — Etapa 0 da T2 (ADR-HC-003 / HC3-E1..E10) | [`t2-stage0-hc3-decision-dossier.md`](evidence/t1-gov/t2-stage0-hc3-decision-dossier.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t1-gov/t2-stage0-hc3-decision-dossier.md) |

### T3 — painel e briefing

| Documento | Atual | Permanente |
| --- | --- | --- |
| Dossiê Terminal de Homologação T3 — Hermes Code | [`DOSSIE_HOMOLOGACAO_T3.md`](../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T3.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T3.md) |
| Dossiê Executivo de Transição para a T4 — Hermes Code | [`DOSSIE_TRANSICAO_T4.md`](../vault/06%20-%20Audits/DOSSIE_TRANSICAO_T4.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/06%20-%20Audits/DOSSIE_TRANSICAO_T4.md) |
| Autorização Executiva Humana — Hermes Code T3 | [`t3-executive-authorization-2026-12-26.md`](evidence/t3/t3-executive-authorization-2026-12-26.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t3/t3-executive-authorization-2026-12-26.md) |
| Decisão Formal de Homologação Humana — Hermes Code T3 | [`t3-homologation-decision-2026-12-26.md`](evidence/t3/t3-homologation-decision-2026-12-26.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t3/t3-homologation-decision-2026-12-26.md) |
| Manifesto de Continuidade — Hermes Code T3 | [`t3-continuity-manifest.md`](evidence/t3/t3-continuity-manifest.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t3/t3-continuity-manifest.md) |
| Onda T3-0 — Fechamento de dívida T2 (NB-07..NB-10) e barreira BY-11 | [`wave0-by11-and-debt-closure.md`](evidence/t3/wave0-by11-and-debt-closure.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t3/wave0-by11-and-debt-closure.md) |
| Onda T3-1 — Painel de Gestão (Web/Desktop) e fechamento de NB-A03 | [`wave1-management-ui-and-nba03.md`](evidence/t3/wave1-management-ui-and-nba03.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t3/wave1-management-ui-and-nba03.md) |
| Onda T3-2 — Context Builder governado e briefing real em dois provedores | [`wave2-context-builder-and-two-provider-briefing.md`](evidence/t3/wave2-context-builder-and-two-provider-briefing.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t3/wave2-context-builder-and-two-provider-briefing.md) |
| Onda T3-3 — Vínculos observacionais, handoffs governados, fadiga de reaprovação e E2E | [`wave3-continuity-handoff-fatigue-and-e2e.md`](evidence/t3/wave3-continuity-handoff-fatigue-and-e2e.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t3/wave3-continuity-handoff-fatigue-and-e2e.md) |
| Pontos de contato upstream — Hermes Code T3 | [`upstream-touchpoints-t3.md`](evidence/t3/upstream-touchpoints-t3.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t3/upstream-touchpoints-t3.md) |

### T4 — evidência, decisões e recuperação

| Documento | Atual | Permanente |
| --- | --- | --- |
| Dossiê de Homologação T4 — Hermes Code | [`DOSSIE_HOMOLOGACAO_T4.md`](../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T4.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T4.md) |
| Decisão Formal de Homologação Humana — Hermes Code T4 | [`t4-homologation-decision-2026-12-27.md`](evidence/t4/t4-homologation-decision-2026-12-27.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t4/t4-homologation-decision-2026-12-27.md) |
| T4 — Matriz de Prontidão, Superfícies, Aceite e Obrigações Residuais | [`t4-readiness-and-acceptance-matrix.md`](evidence/t4/t4-readiness-and-acceptance-matrix.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t4/t4-readiness-and-acceptance-matrix.md) |
| Checkpoint de continuidade — T4 | [`t4-continuity-checkpoint.md`](evidence/t4/t4-continuity-checkpoint.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t4/t4-continuity-checkpoint.md) |
| Avaliação da orquestração T4 — Grok | [`t4-orchestration-evaluation-grok-2026-12-27.md`](evidence/t4/t4-orchestration-evaluation-grok-2026-12-27.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t4/t4-orchestration-evaluation-grok-2026-12-27.md) |

### T5 — fontes externas e memória

| Documento | Atual | Permanente |
| --- | --- | --- |
| Dossiê de Homologação T5 — Hermes Code | [`DOSSIE_HOMOLOGACAO_T5.md`](../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T5.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T5.md) |
| T5 — Ponto de continuidade | [`t5-continuity-checkpoint.md`](evidence/t5/t5-continuity-checkpoint.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t5/t5-continuity-checkpoint.md) |
| T5 — Autorização executiva | [`t5-executive-authorization-2026-12-27.md`](evidence/t5/t5-executive-authorization-2026-12-27.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t5/t5-executive-authorization-2026-12-27.md) |
| T5 — Auditorias independentes | [`t5-independent-audits.md`](evidence/t5/t5-independent-audits.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t5/t5-independent-audits.md) |
| T5-2 — Reavaliação de BY-05, BY-07 e BY-10 | [`t5-wave2-by05-by07-by10.md`](evidence/t5/t5-wave2-by05-by07-by10.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t5/t5-wave2-by05-by07-by10.md) |
| T5-3 — R8 não ativado, e obrigações condicionadas ao sync | [`t5-r8-and-sync-deferral.md`](evidence/t5/t5-r8-and-sync-deferral.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t5/t5-r8-and-sync-deferral.md) |
| Avaliação da orquestração T5 — Claude | [`t5-orchestration-evaluation-claude-2026-12-27.md`](evidence/t5/t5-orchestration-evaluation-claude-2026-12-27.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t5/t5-orchestration-evaluation-claude-2026-12-27.md) |
| T1–T5 — Inventário documental e matriz de publicação | [`t5-documentation-inventory.md`](evidence/t5/t5-documentation-inventory.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t5/t5-documentation-inventory.md) |
| Dossiê Executivo de Transição para a T5 — Hermes Code | [`DOSSIE_TRANSICAO_T5.md`](../vault/06%20-%20Audits/DOSSIE_TRANSICAO_T5.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/06%20-%20Audits/DOSSIE_TRANSICAO_T5.md) |
| T5 — Matriz de Prontidão, Superfícies, Aceite e Obrigações Residuais | [`t5-readiness-and-acceptance-matrix.md`](evidence/t5/t5-readiness-and-acceptance-matrix.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t5/t5-readiness-and-acceptance-matrix.md) |
| PROMPT_MESTRE_T5.md | [`PROMPT_MESTRE_T5.md`](evidence/t5/PROMPT_MESTRE_T5.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t5/PROMPT_MESTRE_T5.md) |
| Decisão Formal de Homologação Humana — Hermes Code T5 | [`t5-homologation-decision-2026-12-27.md`](evidence/t5/t5-homologation-decision-2026-12-27.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t5/t5-homologation-decision-2026-12-27.md) |

### T6 — execução autorizada em 27/12/2026

| Documento | Arquivo |
| --- | --- |
| Decisão formal de homologação da T6 | [`t6-homologation-decision-2026-12-29.md`](evidence/t6/t6-homologation-decision-2026-12-29.md) |
| Instalação local e ensaio, etapa A | [`t6-local-installation-and-rehearsal-2026-12-29.md`](evidence/t6/t6-local-installation-and-rehearsal-2026-12-29.md) |
| Dossiê de homologação da T6 | [`DOSSIE_HOMOLOGACAO_T6.md`](../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T6.md) |
| Auditorias independentes | [`t6-independent-audits.md`](evidence/t6/t6-independent-audits.md) |
| Prontidão operacional | [`hermes-code-operational-readiness.md`](evidence/t6/hermes-code-operational-readiness.md) |
| Kit de instalação pessoal | [`t6-operational-kit.md`](evidence/t6/t6-operational-kit.md) |
| Ensaio funcional sintético | [`t6-synthetic-rehearsal.md`](evidence/t6/t6-synthetic-rehearsal.md) |
| Proposta T6-D4, do piloto real | [`t6-d4-pilot-proposal.md`](evidence/t6/t6-d4-pilot-proposal.md) |

[Registro de execução, decisões e obrigações adiadas](evidence/t6/t6-execution-checkpoint.md). [Proposta de integração futura do upstream](evidence/t6/t6-upstream-integration-proposal.md). Os documentos de transição abaixo preservam a situação anterior à autorização.

### T6 — transição (preparação)

| Documento | Atual | Permanente |
| --- | --- | --- |
| Dossiê Executivo de Transição para a T6 — Hermes Code | [`DOSSIE_TRANSICAO_T6.md`](../vault/06%20-%20Audits/DOSSIE_TRANSICAO_T6.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/vault/06%20-%20Audits/DOSSIE_TRANSICAO_T6.md) |
| T6 — Matriz de prontidão, escopo e aceite | [`t6-readiness-and-acceptance-matrix.md`](evidence/t6/t6-readiness-and-acceptance-matrix.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t6/t6-readiness-and-acceptance-matrix.md) |
| T6 — Modelo de ameaças | [`t6-threat-model.md`](evidence/t6/t6-threat-model.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t6/t6-threat-model.md) |
| Hermes Code — Matriz de prontidão operacional | [`hermes-code-operational-readiness.md`](evidence/t6/hermes-code-operational-readiness.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t6/hermes-code-operational-readiness.md) |
| Handoff — próximo orquestrador: Codex, GPT-6.3 Astra | [`HANDOFF_T6_CODEX.md`](evidence/t6/HANDOFF_T6_CODEX.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t6/HANDOFF_T6_CODEX.md) |
| T6 — Auditorias independentes da transição | [`t6-transition-audits.md`](evidence/t6/t6-transition-audits.md) | [link](https://github.com/PedroPereira123/Projeto-Hermes/blob/474d8f9b9d11468fbf990dcce1ca86c909653916/docs/evidence/t6/t6-transition-audits.md) |

## Limites

- As cópias são sanitizadas. Os originais ficam com Pedro.
- Documentos históricos guardam o estado da data em que foram escritos. Em divergência, vale este índice e a decisão de homologação mais recente.
- As regras de trabalho deste repositório continuam em [AGENTS.md](../AGENTS.md). As do código ficam no `AGENTS.md` de `hermes-code`.
