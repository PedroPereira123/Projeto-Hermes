---
id: PARECER-T1-4
title: "T1.4 — Fechamento de pendências locais e matriz externa para a homologação"
type: audit
status: final-reviewed
created: 2026-12-24
baseline_sha: 40c2f88e9d3b7fdb0d60d64d1825a09b99f99009
t13_integrated_sha: 793cc84a79f143f241fe16b0f918c8a9331ca8c8
t14_integrated_sha: 90d218f8a7eedf141cf1dce6e50ea66591424030
related_documents: [PARECER-T1-3]
authors: [antigravity-orchestrator-neon, claude-opus-5-6, claude-sonnet-5-6, claude-haiku-5-5]
---

# T1.4 — Parecer

24/12/2026 · **T1 permanece `RETIDO`. T2 permanece `BLOQUEADA`. Nenhuma dispensa de requisito S1 foi concedida.**

*(Status `pending-grok-audit`: a auditoria independente da T1.4 ainda não ocorreu.)*

Este parecer complementa o `PARECER-T1-3`, que não foi alterado. Evidências em results.csv (não publicado), p1-r04-sa-remediation.md (não publicado), p2-r01-baseline-ab.md (não publicado), p3-windows-validation-and-ci-matrix.md (não publicado) e execution-provenance.md (não publicado).

## 1. Pendências resolvidas na T1.4

| Pendência | Resultado | Limite da conclusão |
|---|---|---|
| `R04 S-A` / `RR-03` | `PASS` no `t3.exe` real (`childExit=0`, `896 ms`; Claude falso 5/5) | um host; riscos `T14-R1` a `T14-R3` abertos |
| Comparação com a baseline (33 testes R01) | 0 regressões T1: 29 ambientais/preexistentes, 3 `PASS` no integrado, 1 política `C2`/`RR-16` | não são as suítes completas; testes que param cedo não exercitam o código posterior |
| Formato, lint e tipos | `vp fmt` e `effect-tsgo vp check` `EXIT=0` nos 27 arquivos | não é o check global; `vp lint` puro falha na configuração |
| Suítes integradas | `7/7`, `75/75` | 227 testes pulados |
| `RR-04` | esclarecido: MSVC e SDK presentes; falta o target MSVC no `rustup` (e `as.exe` no `gnu`) | o build nativo continua não executado |

## 2. Por que T1 continua `RETIDO` e T2 `BLOQUEADA`

**Pendências externas:**

1. Build de `native/resource-monitor` a partir da fonte e assinatura.
2. CI Windows: suíte completa, `pwsh` 7 e check global.
3. Instalador NSIS.
4. Turno visual/E2E com provedor LLM autenticado.
5. `schtasks /Create` em VM descartável.

**Decisões humanas:**

1. `RR-01`: política para rename com índice igual ao `HEAD`.
2. `RR-16` (`C2`): aceitar a recusa de remover worktrees symlink/junction ou reimplementar.
3. `RR-18`: semântica `-NoProfile -NonInteractive` dos scripts de setup.
4. Autorização de push e disparo de CI.
5. Autorização de `rustup target add x86_64-pc-windows-msvc`.
6. PR #19 (`96e80ec`, aberto).
7. Issue #15 (aberta).
8. Aceite dos ADRs `HC-001` a `HC-005` (`proposed`).

## 3. Auditoria independente Grok 4.7

**Veredito: `APTO COM RESSALVAS` (`0 bloqueantes`).** Concordância integral com T1 `RETIDO` e T2 `BLOQUEADA`.

Ressalvas não bloqueantes:
- `T14-R1`: o flush síncrono do compile cache no startup pode atrasar o stop; não remedido com a correção real.
- `T14-R3`: corrida na fase `launching`. Se o stop ocorrer após `write+end` e antes de o `"spawn"` entregar `child.pid`, o filho não entra na lista `live` (`SpawnWorker.ts:542-549`), e `worker.terminate()` pode reencontrar o bloqueio `FlushFileBuffers`. Não há teste dessa corrida.
- `T14-R2`: o timeout de 1 s do `killTree` normal pode deixar netos vivos em máquina carregada.
- Limites de cobertura do P2 e pendências externas (matriz de homologação e Issue #15).

Rastreabilidade: `results.csv` `T14-CTX-01` aponta para `2e3f8c19…` (T1.3), enquanto o pacote T1.4 está em `t1/remediation/t1-4-homologation`.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 5 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
