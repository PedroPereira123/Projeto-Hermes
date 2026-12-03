---
id: CP-V05-B2
title: "Checkpoint do B2 da v0.5: Agent Core e modo portátil"
type: checkpoint
status: active
authors: [claude]
created: 2026-12-02
base_commit: 5bfad906473f84ca1fe28c73211b64c2706d6c58
related_documents: [PLAN-V05-B2, CONTRACTS-V05-B2, CLOSE-V05-B1, ACCEPT-V05, HOMOLOG-V05]
---

# Checkpoint do B2 — Agent Core e modo portátil

**Autorização:** proprietário, 2026-12-02 (D-B2-1 a D-B2-8). Issue #15. PR documental do B1: #14.
**Limites:** sem credenciais reais, sem `agents/v1`, sem MCP, sem exposição remota, sem escrita externa, sem merge na `main`. G1 integral **não** aprovado.

## Retomada

```
git fetch origin
git switch feature/v0.5-b2-agent-core      # PR-A
git switch feature/v0.5-b2-portability     # PR-B
npm ci && npm test && npm run test:browser
```

Leia, nesta ordem: [[PLAN-V05-B2]], [[CONTRACTS-V05-B2]] (C0–C11) e este checkpoint.

## Branches

| Branch | Papel | Base |
|---|---|---|
| `feature/v0.5-b2-agent-core` | PR-A (integração) | `5bfad90` |
| `feature/v0.5-b2-portability` | PR-B (integração) | `81ec938` (contratos) |
| `b2/a-identidade` | Agente A: T2, T3 | `6d8b3a6` |
| `b2/b-agentrun` | Agente B: T4 | `6d8b3a6` |
| `b2/d-r11-r12` | Agente D: T5 | `6d8b3a6` |
| `b2/c-portatil` | Agente C: T6, T8 | `81ec938` |
| `b2/d-r02` | Agente D: T7 | `81ec938` |

Só o integrador mescla nas branches de PR, em ordem de dependência: PR-A ← D (R-11/R-12) ← A ← B; PR-B ← D (R-02) ← C.

## Progresso

| Etapa | Commit | Situação |
|---|---|---|
| T0 Contratos | `81ec938` | feito |
| T1 Fundação | `6d8b3a6` | feito: `npm test` 574/574, navegador 37/37; C0 (1.336 casos do B1 idênticos) |
| T9 preparação: E1-B2 e mutações novas | `3f2b40d` | feito: 10 enunciados à mão; 3.192 mutações listadas (2.788 no B1) |
| T2/T3 (Agente A) | `1a35583` | integrado no PR-A |
| T4 (Agente B) | `3a270ba` | integrado no PR-A |
| T5 (Agente D) | `153f957` | integrado no PR-A |
| T6/T8 (Agente C), T7 (Agente D) | `4eb6b85`, `93c8a8d` | integrados no PR-B |
| Revisão interna (Agente E) | — | 14 achados, 0 bloqueantes; corrigidos ou decididos (C12) |
| T9 consolidação | `08f579f` | E1-B2, trava `runOfIdentity`, contexto da rota provado, 978 mutações novas sem sobrevivente |
| T10 homologação | este commit | relatório `docs/evidence/v05-b2/RELATORIO_B2.md`; handoff [[HANDOFF-AUDIT-V05-B2]] |

**Último commit de código válido:** PR-A `08f579f`, PR-B `93c8a8d`. Mescla de verificação: `b2/integracao-ab` (678/678, navegador 37/37).

## Próximas ações

1. CI integral dos PRs (PR-A inclui a campanha completa de mutações).
2. Auditoria independente do Codex ([[HANDOFF-AUDIT-V05-B2]]).
3. Merge só por decisão do proprietário: #14, PR-A, PR-B (resolução de `server/cli.mjs` em `b2/integracao-ab`).
4. B3 para o G1 integral.

## Worktrees locais desta sessão (descartáveis)
`/home/user/wt/{a-identidade,b-agentrun,c-portatil,c-revisao,d-r02,d-r11-r12,mut,ab,e-a,e-b,e-m}`.

## Lições operacionais deste bloco

- **Nunca importe `scripts/meta-audit/table-mutations.mjs`** para inspecionar: ele executa a campanha e reescreve a tabela no lugar. Para listar, use `MUTATION_LIST=1 node scripts/meta-audit/table-mutations.mjs <pasta>`. Em 2026-12-02 isso aconteceu uma vez no worktree do integrador; o processo foi interrompido e a tabela restaurada do commit (conferida idêntica em todos os worktrees).
- O smoke (`scripts/v03-browser-smoke.mjs`) precisa do histórico completo (`git fetch --unshallow`).

## Remediação após a auditoria independente (2026-12-02)

- Parecer do Codex `9e5bb33`: **NÃO APTO**, 13 achados. Remediação autorizada pelo proprietário (com `566307a`).
- Contratos: [[CONTRACTS-V05-B2-REM]] (R0–R7). Relatório e matriz: `docs/evidence/v05-b2/REMEDIACAO_B2.md`. Reauditoria: [[HANDOFF-REAUDIT-V05-B2]].
- Código final: PR-A `966e9e7`, PR-B `6de39ed`, combinado `b2/integracao-ab` (merge dos dois). Sub-branches: `b2r/a-core`, `b2r/b-identidade`, `b2r/c-exclusao`, `b2r/d-backup`; salvaguardas `b2r/base-pr-a`, `b2r/base-pr-b`.
- Homologação local: PR-A 659/659, PR-B 636/636, combinado 740/740; contratos do Codex 7/7, 3/3, 11/11; navegador 37/37 e smoke nos três.
- Mutações: inventário do PR-A 3.202 IDs (3.201 + `autoria:learningLog.defaults`); campanha dirigida 307 → 284 detectadas, 23 equivalentes, 0 sobreviventes.
- Condições: G1 integral (credenciais restauradas) e G3 (resíduos e volume cifrado).
- Interrupção operacional: as quatro frentes pararam uma vez por limite de uso da API e foram retomadas sem perda.
- **Próximo:** CI integral nos SHAs finais; reauditoria dirigida; merge só por decisão do proprietário (#14, #16, #17 com a resolução do combinado).

## Reauditorias do Codex e encerramento de B2R-01 (2026-12-02)

- Reauditoria `11bb7ac`: PR-A **APTO COM RESSALVAS** (sujeito a CI); PR-B e combinado NÃO APTOS (B2R-01; B2R-02 baixa).
- Segunda reauditoria `fa68c01`: B2R-02 resolvido; B2R-01 restante em 01a, 01b, 01c.
- Encerramento: contrato único de encerramento da persistência (`server/persistence/closing.mjs`); trava liberada só em `not-opened` ou `closed`. Correções de CI (Windows `--import`; teste do checkpoint no Node 22.13.0). Relatório: `docs/evidence/v05-b2/rem3/RELATORIO_B2R01_FINAL.md`; reauditoria: `vault/09 - Handoffs/HANDOFF_REAUDIT3_V05_B2.md`.
- SHAs: **PR-A `813dac7` (congelado)** · **PR-B `7c00a14`** · **combinado: head de `b2/integracao-ab`**.
- Homologação local: PR-B 652/652 e combinado 752/752 no Node 22.13.0, 24.23.0, 26.14.0 e no sistema (`CI=1`, concorrência 2); contratos independentes 12/12 (PR-B) e 25/25 (combinado); navegador 37/37 e smoke nos dois.
- CI do PR-A: sem run do Actions para `813dac7` (incidente do GitHub de 2026-12-02); depende do processamento pendente do GitHub ou de ação do proprietário no PR.
- **Próximo:** CI do PR-B no SHA `7c00a14`; reauditoria dirigida; merge só por decisão do proprietário (#14, #16, #17 com a resolução do combinado).

## Integração e encerramento do B2 (2026-12-03)

- Quarta reauditoria `163e75a`: B2R-01a encerrado; PR-A `813dac7`, PR-B `810a2dd` e combinado `2c7aa63` **APTOS COM RESSALVAS** no escopo de sandbox.
- A sequência "#16 e depois #17" foi simulada e **conflitou** (`server/hermes/api.mjs`, `server/cli.mjs`, contratos da remediação), e a árvore divergiria do combinado. O procedimento foi interrompido. Por decisão do proprietário, a `main` avançou por **fast-forward** até `2c7aa63` (árvore `85eebb1`, idêntica à auditada). #14, #16, #17 e #18 constam como mesclados.
- Pós-integração: `npm test` 762/762 em 22.13.0, 24.23.0 e 26.14.0; contrato da reauditoria 4 2/2; mutações do ciclo de vida 12/12 nas três versões; mutações da autorização 3.202 (3.006 mortas, 196 equivalentes, 0 sobreviventes; execução em duas partes, ver `docs/evidence/v05-b2/encerramento/README.md`); navegador 37/37; smoke. CI da `main` [47112307532](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/47112307532): 6/6 executados (mutações só em PR: lacuna coberta pelo run 46987393902 no mesmo SHA e pela campanha local).
- **B2 encerrado em sandbox, com ressalvas:** [[CLOSE-V05-B2]]. Riscos RB2-R01 a R10. **G1 integral e G3 pendentes.**
- **Próximo:** planejamento executivo do B3, se o proprietário autorizar ([[HANDOFF-PLAN-V05-B3]]). B3 não iniciado.
