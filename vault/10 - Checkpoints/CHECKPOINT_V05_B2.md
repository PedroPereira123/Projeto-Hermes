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
| T2–T8 | sub-branches | em andamento (onda 2) |
| T9 consolidação, T10 homologação | — | pendentes |

## Lições operacionais deste bloco

- **Nunca importe `scripts/meta-audit/table-mutations.mjs`** para inspecionar: ele executa a campanha e reescreve a tabela no lugar. Para listar, use `MUTATION_LIST=1 node scripts/meta-audit/table-mutations.mjs <pasta>`. Em 2026-12-02 isso aconteceu uma vez no worktree do integrador; o processo foi interrompido e a tabela restaurada do commit (conferida idêntica em todos os worktrees).
- O smoke (`scripts/v03-browser-smoke.mjs`) precisa do histórico completo (`git fetch --unshallow`).
