# T1–T5 — Inventário documental e matriz de publicação

- **Data:** 2026-12-27
- **Método:** varredura automática dos arquivos de governança nas duas cópias locais do `Projeto-Hermes`, com revisão, data, presença em branch remota e busca do nome de usuário e do nome da máquina. Conferido com o levantamento independente do Grok 4.7 e com a leitura do Notion.
- **A:** cópia principal, branch `main`. **B:** worktree local `t1-gov/transition-readiness`, que não pode ser enviado.

## Resultado

| Estado | Arquivos |
| --- | ---: |
| Publicado e verificado no GitHub | 0 |
| Exclusivamente local (não versionado) | 22 |
| Publicação no GitHub bloqueada por autorização | 86 |

Total: 108 arquivos. Nenhum documento de governança T1–T5 está no GitHub. O código está: `t3/hermes-ui-context`, `t4/hermes-evidence-governance` e `t5/hermes-memory-sources` em `hermes-code`. A página de decisão da T5, `docs/internals/19_hermes-outside-sources.md`, foi publicada junto com o código.

No Notion, o texto integral de 53 documentos principais está na página Central do projeto (página privada do Notion), em seis pacotes com caminho, revisão e SHA-256 de cada original. Capturas de tela, CSVs e evidências brutas não foram enviados.

## Notion antes da T5

| Página | Estado |
| --- | --- |
| Plano de Transição v0.2 (página privada do Notion) | Publicado, mas desatualizado: ainda dizia T1 aberta e T2 bloqueada |
| Plano v0.1 (página privada do Notion) | Histórico |
| Agent Operating Guide v0.0.6 (página privada do Notion) | Publicado e verificado |
| EQF v1.0 (página privada do Notion) | Publicado e verificado |
| Homologações T1–T4, transições, ADRs HC, decisões | Ausentes até esta missão; publicados nela e conferidos por releitura |

## Tipos ausentes (não foram recriados)

- **T1:** prompt de início, decisão em arquivo próprio (o aceite está no dossiê), plano executável, avaliação de orquestração.
- **T2:** decisão de homologação em arquivo próprio (está no dossiê), avaliação de orquestração.
- **T3:** prompt de início, plano executável, matriz de aceite própria, avaliação de orquestração.
- **T4:** prompt de início, plano executável, autorização em arquivo próprio, relatórios de onda.

## Referências quebradas encontradas (históricos não foram alterados)

- `docs/evidence/t2/t2-homologation-dossier.md` e `docs/evidence/t1-terminal/s1-traceability-matrix.md` (B) apontam para `../../vault/...`; o correto é `../../../vault/...`.
- A matriz T5 (A) cita `by-bypass-map.md` e `wave0-by11-and-debt-closure.md`, que só existem em B.
- Os dossiês T4 e T5 (A) citam por ID os dossiês T3 e de transição T4, que só existem em B.

## Matriz por arquivo

| Etapa | Tipo | Versão | Local | GitHub | Revisão | Data | Estado | Dado sensível |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T4 | Decisão humana | não declarada | A: `docs/evidence/t4/t4-homologation-decision-2026-12-27.md` | ausente | não versionado (sha256 e40535f06c5b) | 2026-12-27 | Exclusivamente local | — |
| T4 | Avaliação de orquestração | não declarada | A: `docs/evidence/t4/t4-orchestration-evaluation-grok-2026-12-27.md` | ausente | não versionado (sha256 <HASH_PRIVADO>) | 2026-12-27 | Exclusivamente local | nome de usuário do Windows |
| T5 | Prompt executivo | não declarada | A: `docs/evidence/t5/PROMPT_MESTRE_T5.md` | ausente | não versionado (sha256 <HASH_PRIVADO>) | 2026-12-27 | Exclusivamente local | nome de usuário do Windows |
| T5 | Estado e próximos passos | não declarada | A: `docs/evidence/t5/t5-continuity-checkpoint.md` | ausente | não versionado (sha256 6e8c741fad53) | 2026-12-27 | Exclusivamente local | — |
| T5 | Evidência técnica | não declarada | A: `docs/evidence/t5/t5-documentation-inventory.md` | ausente | não versionado (este arquivo) | 2026-12-27 | Exclusivamente local | — |
| T5 | Decisão humana | não declarada | A: `docs/evidence/t5/t5-executive-authorization-2026-12-27.md` | ausente | não versionado (sha256 f8deddbc02d7) | 2026-12-27 | Exclusivamente local | — |
| T5 | Relatório de auditoria | não declarada | A: `docs/evidence/t5/t5-independent-audits.md` | ausente | não versionado (sha256 <HASH_PRIVADO>) | 2026-12-27 | Exclusivamente local | — |
| T5 | Avaliação de orquestração | não declarada | A: `docs/evidence/t5/t5-orchestration-evaluation-claude-2026-12-27.md` | ausente | não versionado (sha256 fa34c4ffbe8c) | 2026-12-27 | Exclusivamente local | — |
| T5 | Evidência técnica | não declarada | A: `docs/evidence/t5/t5-r8-and-sync-deferral.md` | ausente | não versionado (sha256 ecbb72096afe) | 2026-12-27 | Exclusivamente local | — |
| T5 | Matriz | não declarada | A: `docs/evidence/t5/t5-readiness-and-acceptance-matrix.md` | ausente | não versionado (sha256 467b2aa110a9) | 2026-12-27 | Exclusivamente local | — |
| T5 | Evidência técnica | não declarada | A: `docs/evidence/t5/t5-wave2-by05-by07-by10.md` | ausente | não versionado (sha256 812c60389cc4) | 2026-12-27 | Exclusivamente local | — |
| T1–T2 | ADR | proposed | A: `vault/03 - Decisions/ADR-HC-001-PIVOT-MODULARITY.md` | ausente | não versionado (sha256 20d6626611a1) | 2026-12-24 | Exclusivamente local | — |
| T1–T2 | ADR | proposed | A: `vault/03 - Decisions/ADR-HC-002-IDENTITY-AUTHORIZATION.md` | ausente | não versionado (sha256 704a721664d1) | 2026-12-24 | Exclusivamente local | — |
| T1–T2 | ADR | proposed | A: `vault/03 - Decisions/ADR-HC-003-PERSISTENCE-RECOVERY.md` | ausente | não versionado (sha256 cee7548972d4) | 2026-12-24 | Exclusivamente local | — |
| T1–T2 | ADR | proposed | A: `vault/03 - Decisions/ADR-HC-004-SESSIONS-EVIDENCE-APPROVAL.md` | ausente | não versionado (sha256 680c10dcb058) | 2026-12-24 | Exclusivamente local | — |
| T1–T2 | ADR | proposed | A: `vault/03 - Decisions/ADR-HC-005-UPSTREAM-CONTINUITY.md` | ausente | não versionado (sha256 b327375b65c0) | 2026-12-24 | Exclusivamente local | — |
| T1–T2 | Índice de ADRs | active | A: `vault/03 - Decisions/HC_ADRS.md` | ausente | não versionado (sha256 d022d79c7718) | 2026-12-24 | Exclusivamente local | — |
| T1 | Relatório de auditoria | concluded | A: `vault/06 - Audits/AUDITORIA_ARQUITETURA_HERMES_T3.md` | ausente | não versionado (sha256 2b5a1cc11ece) | 2026-12-24 | Exclusivamente local | — |
| T4 | Dossiê de homologação | final-reviewed / HOMOLOGADA | A: `vault/06 - Audits/DOSSIE_HOMOLOGACAO_T4.md` | ausente | não versionado (sha256 dcdceb775696) | 2026-12-27 | Exclusivamente local | — |
| T5 | Dossiê de homologação | ready-for-human-decision / AGUARDANDO_HOMOLOGACAO_HUMANA | A: `vault/06 - Audits/DOSSIE_HOMOLOGACAO_T5.md` | ausente | não versionado (sha256 85a3a60195e8) | 2026-12-27 | Exclusivamente local | — |
| T5 (transição) | Dossiê de transição | final-reviewed / T4_HOMOLOGADA_T5_PREPARADA | A: `vault/06 - Audits/DOSSIE_TRANSICAO_T5.md` | ausente | não versionado (sha256 673e982085c7) | 2026-12-27 | Exclusivamente local | — |
| B2/T1 | Relatório de auditoria | concluded | A: `vault/06 - Audits/PARECER_PR19_ENCERRAMENTO_B2.md` | ausente | não versionado (sha256 f8eff2ee3c73) | 2026-12-24 | Exclusivamente local | — |
| T1 | Estado e próximos passos | não declarada | B: `T1_OVERNIGHT_HANDOFF.md` | ausente | b52df4b | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-2/ci-filtered-summary.md` | ausente | b52df4b | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-2/local-probes-summary.md` | ausente | b52df4b | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-2/results.csv` | ausente | a81010c | 2026-12-24 | Publicação bloqueada por autorização | — |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-3/00-context-verification.md` | ausente | ca86db9 | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-3/01-adversarial-prereview-r01-r02.md` | ausente | ca86db9 | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Estado e próximos passos | não declarada | B: `docs/evidence/t1-3/T1_3_HANDOFF.md` | ausente | 2e3f8c1 | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-3/independent-review.md` | ausente | 2e3f8c1 | 2026-12-24 | Publicação bloqueada por autorização | — |
| T1 | Relatório de auditoria | não declarada | B: `docs/evidence/t1-3/initial-audit-b52df4b.md` | ausente | ca86db9 | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-3/regression-summary.md` | ausente | 7ad283f | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Matriz | não declarada | B: `docs/evidence/t1-3/remediation-matrix.md` | ausente | 7ad283f | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-3/residual-risks.md` | ausente | 2e3f8c1 | 2026-12-24 | Publicação bloqueada por autorização | — |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-3/results.csv` | ausente | 7ad283f | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Evidência técnica (imagem) | não declarada | B: `docs/evidence/t1-3/screenshots/01-init-onboarding.png` | ausente | 50d041c | 2026-12-24 | Publicação bloqueada por autorização | — |
| T1 | Evidência técnica (imagem) | não declarada | B: `docs/evidence/t1-3/screenshots/02-workspace-project-open.png` | ausente | 50d041c | 2026-12-24 | Publicação bloqueada por autorização | captura mostra nome da máquina |
| T1 | Evidência técnica (imagem) | não declarada | B: `docs/evidence/t1-3/screenshots/03-navigation-session-provider.png` | ausente | 50d041c | 2026-12-24 | Publicação bloqueada por autorização | captura mostra nome da máquina |
| T1 | Evidência técnica (imagem) | não declarada | B: `docs/evidence/t1-3/screenshots/04-message-full-turn.png` | ausente | 50d041c | 2026-12-24 | Publicação bloqueada por autorização | captura mostra nome da máquina |
| T1 | Evidência técnica (imagem) | não declarada | B: `docs/evidence/t1-3/screenshots/05-terminal-conpty.png` | ausente | 50d041c | 2026-12-24 | Publicação bloqueada por autorização | captura mostra nome da máquina |
| T1 | Evidência técnica (imagem) | não declarada | B: `docs/evidence/t1-3/screenshots/06-persistence-after-restart.png` | ausente | 50d041c | 2026-12-24 | Publicação bloqueada por autorização | captura mostra nome da máquina |
| T1 | Evidência técnica (imagem) | não declarada | B: `docs/evidence/t1-3/screenshots/07-error-recovery.png` | ausente | 50d041c | 2026-12-24 | Publicação bloqueada por autorização | captura mostra nome da máquina |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-3/visual-inspection.md` | ausente | 7ad283f | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-3/windows-validation.md` | ausente | 7ad283f | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-4/execution-provenance.md` | ausente | 9990a94 | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-4/p1-r04-sa-remediation.md` | ausente | 9990a94 | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-4/p2-r01-baseline-ab.md` | ausente | 4ff6997 | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Matriz | não declarada | B: `docs/evidence/t1-4/p3-windows-validation-and-ci-matrix.md` | ausente | 4ff6997 | 2026-12-24 | Publicação bloqueada por autorização | — |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-4/results.csv` | ausente | 4ff6997 | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1-GOV | Prompt executivo | não declarada | B: `docs/evidence/t1-gov/PROMPT_INICIO_T2.md` | ausente | 833ddc0 | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1-GOV | Evidência técnica | não declarada | B: `docs/evidence/t1-gov/by-bypass-map.md` | ausente | bb47ceb | 2026-12-26 | Publicação bloqueada por autorização | — |
| T1-GOV | Evidência técnica | não declarada | B: `docs/evidence/t1-gov/execution-provenance.md` | ausente | d3b70fc | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1-GOV | Evidência técnica | não declarada | B: `docs/evidence/t1-gov/governance-inventory-and-reconciliation.md` | ausente | 6cfb9ca | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1-GOV | Plano | não declarada | B: `docs/evidence/t1-gov/hc3-persistence-trials-plan.md` | ausente | c9cb9a0 | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1-GOV | Relatório de auditoria | concluded | B: `docs/evidence/t1-gov/pr19-reconciliation/PARECER_PR19_ENCERRAMENTO_B2.md` | ausente | 484902c | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1-GOV | Evidência técnica | não declarada | B: `docs/evidence/t1-gov/pr19-reconciliation/pr19-local-uncommitted-rs1-rs5.patch` | ausente | 484902c | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1-GOV | Evidência técnica | não declarada | B: `docs/evidence/t1-gov/privacy-and-publication-proposal.md` | ausente | c7a528f | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1-GOV | Evidência técnica | não declarada | B: `docs/evidence/t1-gov/results.csv` | ausente | 340501c | 2026-12-26 | Publicação bloqueada por autorização | — |
| T1-GOV | Estado e próximos passos | não declarada | B: `docs/evidence/t1-gov/t2-continuity-manifest.md` | ausente | d5c7117 | 2026-12-26 | Publicação bloqueada por autorização | — |
| T1-GOV | Plano | não declarada | B: `docs/evidence/t1-gov/t2-executable-plan.md` | ausente | c9cb9a0 | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1-GOV | Decisão humana | não declarada | B: `docs/evidence/t1-gov/t2-executive-authorization-2026-12-25.md` | ausente | 8ec48b1 | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1-GOV | Matriz | não declarada | B: `docs/evidence/t1-gov/t2-readiness-matrix.md` | ausente | d5c7117 | 2026-12-26 | Publicação bloqueada por autorização | — |
| T1-GOV | Decisão humana | não declarada | B: `docs/evidence/t1-gov/t2-stage0-hc3-decision-dossier.md` | ausente | d3b70fc | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1 | Decisão humana | não declarada | B: `docs/evidence/t1-terminal/authorization-request.md` | ausente | f71c82e | 2026-12-25 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-terminal/exec-validation-report.md` | ausente | 38a5eff | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-terminal/execution-provenance.md` | ausente | 38a5eff | 2026-12-25 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Decisão humana | não declarada | B: `docs/evidence/t1-terminal/policy-decisions-rr01-rr16-rr18.md` | ausente | f71c82e | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-terminal/results.csv` | ausente | 86f409f | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1 | Matriz | não declarada | B: `docs/evidence/t1-terminal/s1-traceability-matrix.md` | ausente | 38a5eff | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1 | Evidência técnica (imagem) | não declarada | B: `docs/evidence/t1-terminal/screenshots/01-init-onboarding.png` | ausente | 590f0ae | 2026-12-24 | Publicação bloqueada por autorização | — |
| T1 | Evidência técnica (imagem) | não declarada | B: `docs/evidence/t1-terminal/screenshots/02-workspace-project-open.png` | ausente | 590f0ae | 2026-12-24 | Publicação bloqueada por autorização | captura mostra nome da máquina |
| T1 | Evidência técnica (imagem) | não declarada | B: `docs/evidence/t1-terminal/screenshots/03-navigation-session-provider.png` | ausente | 590f0ae | 2026-12-24 | Publicação bloqueada por autorização | captura mostra nome da máquina |
| T1 | Evidência técnica (imagem) | não declarada | B: `docs/evidence/t1-terminal/screenshots/04-message-full-turn.png` | ausente | 590f0ae | 2026-12-24 | Publicação bloqueada por autorização | captura mostra nome da máquina |
| T1 | Evidência técnica (imagem) | não declarada | B: `docs/evidence/t1-terminal/screenshots/05-terminal-conpty.png` | ausente | 590f0ae | 2026-12-24 | Publicação bloqueada por autorização | captura mostra nome da máquina |
| T1 | Evidência técnica (imagem) | não declarada | B: `docs/evidence/t1-terminal/screenshots/06-persistence-after-restart.png` | ausente | 590f0ae | 2026-12-24 | Publicação bloqueada por autorização | captura mostra nome da máquina |
| T1 | Evidência técnica (imagem) | não declarada | B: `docs/evidence/t1-terminal/screenshots/07-error-recovery.png` | ausente | 590f0ae | 2026-12-24 | Publicação bloqueada por autorização | captura mostra nome da máquina |
| T1 | Evidência técnica | não declarada | B: `docs/evidence/t1-terminal/shutdown-and-validation-report.md` | ausente | 590f0ae | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T2 | Especificação | não declarada | B: `docs/evidence/t2/delivery-revision-contract.md` | ausente | 86aca8b | 2026-12-26 | Publicação bloqueada por autorização | — |
| T2 | Matriz | não declarada | B: `docs/evidence/t2/parity-and-acceptance-matrix.md` | ausente | 1b1e238 | 2026-12-26 | Publicação bloqueada por autorização | — |
| T2 | Dossiê de homologação | não declarada | B: `docs/evidence/t2/t2-homologation-dossier.md` | ausente | d5c7117 | 2026-12-26 | Publicação bloqueada por autorização | — |
| T2 | Especificação | não declarada | B: `docs/evidence/t2/threat-model-t2.md` | ausente | 1b1e238 | 2026-12-26 | Publicação bloqueada por autorização | — |
| T2 | Evidência técnica | não declarada | B: `docs/evidence/t2/upstream-touchpoints.md` | ausente | 1b1e238 | 2026-12-26 | Publicação bloqueada por autorização | — |
| T3 | Estado e próximos passos | não declarada | B: `docs/evidence/t3/t3-continuity-manifest.md` | ausente | bb47ceb | 2026-12-26 | Publicação bloqueada por autorização | — |
| T3 | Decisão humana | não declarada | B: `docs/evidence/t3/t3-executive-authorization-2026-12-26.md` | ausente | 6eb53a5 | 2026-12-26 | Publicação bloqueada por autorização | — |
| T3 | Decisão humana | não declarada | B: `docs/evidence/t3/t3-homologation-decision-2026-12-26.md` | ausente | d73c3f8 | 2026-12-26 | Publicação bloqueada por autorização | — |
| T3 | Evidência técnica | não declarada | B: `docs/evidence/t3/upstream-touchpoints-t3.md` | ausente | c277a69 | 2026-12-26 | Publicação bloqueada por autorização | — |
| T3 | Evidência técnica | não declarada | B: `docs/evidence/t3/wave0-by11-and-debt-closure.md` | ausente | 994754e | 2026-12-26 | Publicação bloqueada por autorização | — |
| T3 | Evidência técnica | não declarada | B: `docs/evidence/t3/wave1-management-ui-and-nba03.md` | ausente | 32db7f1 | 2026-12-26 | Publicação bloqueada por autorização | — |
| T3 | Evidência técnica | não declarada | B: `docs/evidence/t3/wave2-context-builder-and-two-provider-briefing.md` | ausente | 29c9830 | 2026-12-26 | Publicação bloqueada por autorização | — |
| T3 | Estado e próximos passos | não declarada | B: `docs/evidence/t3/wave3-continuity-handoff-fatigue-and-e2e.md` | ausente | c277a69 | 2026-12-26 | Publicação bloqueada por autorização | — |
| T4 | Estado e próximos passos | não declarada | B: `docs/evidence/t4/t4-continuity-checkpoint.md` | ausente | não versionado (sha256 0844bf2dba9c) | 2026-12-26 | Publicação bloqueada por autorização | — |
| T4 | Matriz | não declarada | B: `docs/evidence/t4/t4-readiness-and-acceptance-matrix.md` | ausente | 340501c | 2026-12-26 | Publicação bloqueada por autorização | — |
| T1–T2 | ADR | accepted | B: `vault/03 - Decisions/ADR-HC-001-PIVOT-MODULARITY.md` | ausente | 8ec48b1 | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1–T2 | ADR | accepted | B: `vault/03 - Decisions/ADR-HC-002-IDENTITY-AUTHORIZATION.md` | ausente | 8ec48b1 | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1–T2 | ADR | accepted | B: `vault/03 - Decisions/ADR-HC-003-PERSISTENCE-RECOVERY.md` | ausente | 4011933 | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1–T2 | ADR | accepted | B: `vault/03 - Decisions/ADR-HC-004-SESSIONS-EVIDENCE-APPROVAL.md` | ausente | 8ec48b1 | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1–T2 | ADR | accepted | B: `vault/03 - Decisions/ADR-HC-005-UPSTREAM-CONTINUITY.md` | ausente | 8ec48b1 | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1–T2 | Índice de ADRs | active | B: `vault/03 - Decisions/HC_ADRS.md` | ausente | bb47ceb | 2026-12-26 | Publicação bloqueada por autorização | — |
| T1 | Relatório de auditoria | concluded | B: `vault/06 - Audits/AUDITORIA_ARQUITETURA_HERMES_T3.md` | ausente | 484902c | 2026-12-25 | Publicação bloqueada por autorização | — |
| T1 | Dossiê de homologação | final-reviewed / HOMOLOGADA | B: `vault/06 - Audits/DOSSIE_HOMOLOGACAO_T1.md` | ausente | 38a5eff | 2026-12-25 | Publicação bloqueada por autorização | — |
| T2 | Dossiê de homologação | final-reviewed / HOMOLOGADA | B: `vault/06 - Audits/DOSSIE_HOMOLOGACAO_T2.md` | ausente | d5c7117 | 2026-12-26 | Publicação bloqueada por autorização | — |
| T3 | Dossiê de homologação | final-reviewed / HOMOLOGADA | B: `vault/06 - Audits/DOSSIE_HOMOLOGACAO_T3.md` | ausente | bb47ceb | 2026-12-26 | Publicação bloqueada por autorização | — |
| T1-GOV | Dossiê de transição | final-reviewed / T1_HOMOLOGADA_T2_BLOQUEADA | B: `vault/06 - Audits/DOSSIE_T1_GOV_TRANSICAO_T2.md` | ausente | 833ddc0 | 2026-12-25 | Publicação bloqueada por autorização | — |
| T3 (transição) | Dossiê de transição | final-reviewed / T2_HOMOLOGADA_T3_BLOQUEADA | B: `vault/06 - Audits/DOSSIE_TRANSICAO_T3.md` | ausente | d5c7117 | 2026-12-26 | Publicação bloqueada por autorização | — |
| T4 (transição) | Dossiê de transição | final-reviewed / T3_HOMOLOGADA_T4_BLOQUEADA | B: `vault/06 - Audits/DOSSIE_TRANSICAO_T4.md` | ausente | 340501c | 2026-12-26 | Publicação bloqueada por autorização | — |
| T1 | Relatório de auditoria | revised-after-review | B: `vault/06 - Audits/PARECER_T1_2.md` | ausente | b52df4b | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Relatório de auditoria | final-reviewed | B: `vault/06 - Audits/PARECER_T1_3.md` | ausente | 2e3f8c1 | 2026-12-24 | Publicação bloqueada por autorização | nome de usuário do Windows |
| T1 | Relatório de auditoria | final-reviewed | B: `vault/06 - Audits/PARECER_T1_4.md` | ausente | 9990a94 | 2026-12-24 | Publicação bloqueada por autorização | — |

---

> **Cópia publicada e sanitizada.** 8 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
