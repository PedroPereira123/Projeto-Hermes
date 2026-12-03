---
id: HERMES-MEMORY
title: Memória técnica do Hermes
type: index
---

# Memória técnica do Hermes

- [[ATLAS-MEMORY-V03|Visão da v0.3 e configuração local]]
- [[MEMORY-ARCH|Arquitetura do índice]]
- [[BRANCH-ARCH|Arquitetura da comparação]]
- [[GIT-PROVIDER|Contrato Git]]
- [[SECURITY-V03|Modelo de segurança]]
- [[ADR-MEMORY-001]]
- [[ADR-GIT-001]]
- [[TEST-V03|Testes]]
- [[AUDIT-V03|Auditoria]]
- [[HANDOFF-V021|Handoff]]
- [[CP-HERMES-V03|Checkpoint]]
- [[REPORT-V03|Relatório]]
- [[INTEGRATION-V03|Plano de integração]]
- [[ADR-LOCAL-FIRST-001|Local First, Cloud Optional]]
- [[COD-AUDIT-V030|Auditoria cruzada da v0.3.0 — Frente A]]
- [[COD-AUDIT-TESTS-V030|Testes da auditoria — Frente A]]
- [[HANDOFF-COD-AUDIT-V030|Handoff da auditoria — Frente A]]
- [[CP-COD-AUDIT|Checkpoint da auditoria — Frente A]]
- [[CLA-AUDIT-V030|Auditoria cruzada da v0.3.0 — Frente B]]
- [[CLA-AUDIT-TESTS-V030|Testes da auditoria — Frente B]]
- [[HANDOFF-CLA-AUDIT-V030|Handoff da auditoria — Frente B]]
- [[CP-CLA-AUDIT|Checkpoint da auditoria — Frente B]]
- [[REPORT-V031|Relatório consolidado da v0.3.1]]
- [[CP-HERMES-V031|Checkpoint da v0.3.1]]
- [[REVIEW-CODEX-V032|Revisão do trabalho recuperado do Codex]]
- [[REPORT-V032|Relatório da v0.3.2]]
- [[CP-HERMES-V032|Checkpoint da v0.3.2]]
- [[STRATEGIC-POLICY|Referências estratégicas]] (superada por [[ADR-V05-004]])

## v0.4 · Infraestrutura

- [[ATLAS-INFRA-V04|Visão geral e configuração]]
- [[PERSISTENCE-ARCH|Persistência]]
- [[CONCURRENCY-ARCH|Concorrência]]
- [[AUTH-ARCH|Autenticação e autorização]]
- [[BRIDGE-ARCH|Hermes Local Bridge]]
- [[ADR-V04-001]] · [[ADR-V04-002]] · [[ADR-V04-003]] · [[ADR-V04-004]] · [[ADR-V04-005]]
- [[ADR-V04-006]] · [[ADR-V04-007]] · [[ADR-V04-008]] · [[ADR-V04-009]]
- [[PLAN-V04|Plano de implementação]]
- [[TEST-V04|Testes e medições]]
- [[SEC-REVIEW-V04|Revisão de segurança e backlog]]
- [[HANDOFF-V05|Handoff para a v0.5]]
- [[CP-HERMES-V04|Checkpoint da v0.4]]
- [[REPORT-V04|Relatório da v0.4]]
- [[IND-AUDIT-V04|Auditoria independente final]] · [[IND-AUDIT-TESTS-V04|testes]] · [[CP-IND-AUDIT-V04|checkpoint]] · [[HANDOFF-IND-AUDIT-V04|handoff]]
- [[ADR-V05-001|Default Deny: requisito obrigatório da v0.5]] · [[RISKS-V04|Riscos residuais antes de exposição remota]]

## v0.5 · Agent Integration (especificação auditada; implementação não iniciada)

- [[PRD-V05|PRD]] (com matriz de rastreabilidade) · [[INTERVIEW_V05|Entrevista Q01–Q66 e decisões DA-01–DA-10]]
- [[ACCEPT-V05|Critérios de aceite e gates]] · [[AGENT-INT-ARCH|Arquitetura de integração de agentes]]
- [[ADRS-V05|Decisões da v0.5]]: [[ADR-V05-002]] · [[ADR-V05-003]] · [[ADR-V05-004]] · [[ADR-V05-005]]
- [[PLAN-V05|Plano definitivo]] · [[BACKLOG-V05|Backlog por bloco]] · [[PLAN-V05-B1|Plano de execução do B1]]
- [[DOC-AUDIT-V05|Parecer da auditoria documental]] · [[SPIKES-V05|Testes de viabilidade]] · [[HOMOLOG-V05|Situação de homologação]]
- [[CLOSE-V05-B1|Encerramento do B1 e G1 parcial: núcleo]] · [[PLAN-V05-B2|Plano executivo do B2]] · [[CONTRACTS-V05-B2|Contratos do B2]] · [[CP-V05-B2|Checkpoint do B2]] · [[HANDOFF-AUDIT-V05-B2|Handoff da auditoria do B2]] · [[CONTRACTS-V05-B2-REM|Contratos da remediação]] · [[HANDOFF-REAUDIT-V05-B2|Reauditoria dirigida do B2]]
- [[HANDOFF-IMPL-V05|Handoff de implementação]] · [[CP-V05-B0|Checkpoint do B0]]
- **B3 (planejamento, candidato documental, não autorizado):** [[INTERVIEW-V05-B3|Entrevista executiva do B3 (38 decisões)]] · [[PLAN-V05-B3|Plano executivo do B3]] · [[CONTRACTS-V05-B3|Contratos propostos]] · [[ACCEPT-V05-B3|Critérios de aceite]] · [[TRACE-V05-B3|Rastreabilidade das 38 decisões]] · [[RISKS-V05-B3|Riscos e dependências]] · [[CP-V05-B3-PLAN|Checkpoint do planejamento]] · [[HANDOFF-REVIEW-PLAN-V05-B3|Revisão independente do plano]]
- **Primeira entrega operacional (proposta, pendente de decisão):** [[PLAN-V05-EOM|EOM-1 (substituída em parte)]] · [[PLAN-V05-B3-R1|Revisão 1 do B3: marcos M0–M4 e contratos P0]] · [[PLAN-V05-B3-R2|Revisão 2 do B3: R1-01 a R1-04]] · [[PEND-V05|Registro consolidado de pendências]]

A Frente A foi executada pelo Claude em substituição ao Codex; os nomes `CODEX_*` e `COD-*` identificam a frente, não a autoria.

O vault é uma demonstração técnica do próprio repositório, com documentação escrita para publicação nesta branch.
