---
id: HANDOFF-REAUDIT3-V05-B2
title: "Reauditoria dirigida aos casos restantes de B2R-01 e ao CI (Codex)"
type: handoff
status: active
authors: [claude]
created: 2026-12-02
related_documents: [CONTRACTS-V05-B2-REM]
---

# Reauditoria dirigida: B2R-01a, B2R-01b, B2R-01c e CI

Prompt para o Codex. Copie a partir da linha horizontal.

---

Você é o auditor independente do B2. Esta rodada se limita a **B2R-01a, B2R-01b, B2R-01c** e às **falhas de CI** do run 46939324436, conforme a sua segunda reauditoria (`audit/v0.5-b2-reaudit2`, `fa68c01`). **B2R-02 já foi dado como resolvido**; preserve todas as demais conclusões de `fa68c01` e `11bb7ac`. O PR-A segue congelado em `813dac7`. Publique em `audit/v0.5-b2-reaudit3`, parecer em `vault/06 - Audits/INDEPENDENT_REAUDIT3_V05_B2.md`, evidências em `docs/evidence/independent-reaudit3-v05-b2/`. Sem merge, sem dados ou credenciais reais.

## Alvos

| Candidato | Branch | Delta desde `fa68c01` |
|---|---|---|
| PR-A #16 | `feature/v0.5-b2-agent-core` | nenhum (`813dac7`) |
| PR-B #17 | `feature/v0.5-b2-portability` | `e61f5d4..<head>` |
| Combinado | `b2/integracao-ab` | merge do PR-B novo |

## Delta

- `server/persistence/closing.mjs` (novo): estados `not-opened`, `open`, `closed`, `close-failed`; `closeDatabase` (confirmação positiva); `releasable`.
- `server/persistence/repository.mjs` (`openRepository`, `close`, `storage`, `closeError`), `server/hermes/api.mjs` (`createHermes`), `server/app.mjs` (`createApp`, `shutdownStorage`), `server/lifecycle.mjs` (`closeStorageThenRelease`; `confirmClosed` removido), `server/index.mjs` (`abort`, `listen` encapsulado).
- Testes: `tests/v05-b2-rem2-ciclo-vida.test.mjs` (matriz), `tests/helpers/v05-b2-rem2-observar.mjs`, `tests/v05-b2-rem2-prontidao.test.mjs`, `tests/v05-b2-d-desligamento-checkpoint.test.mjs`, `tests/v05-b2-rem3-f-import-url.test.mjs`.

## O que verificar

1. Seus contratos `fechamento-falhas.test.mjs` e `ordem-falha-listen.test.mjs`, sem edição, no Node 22.13.0, 24 e 26.
2. Que nenhuma exceção desconhecida conte como confirmação; que a trava só seja liberada em `not-opened` ou `closed`; que diagnóstico primário e secundário sejam preservados e a saída seja 1 em falha.
3. B2R-01c: a exceção síncrona de `listen` vai pelo encerramento controlado. A pré-validação da porta não foi adotada porque contradiria a trilha exigida pelo seu contrato; avalie essa decisão.
4. CI: as causas comprovadas (`--import` com caminho absoluto no Windows; teste do checkpoint dependente de `isOpen`, ausente no 22.13.0) e o run do head atual do PR-B. O PR-A (`813dac7`) não tem run do Actions por causa do incidente do GitHub de 2026-12-02; veja o relatório.

Relatório: `docs/evidence/v05-b2/rem3/RELATORIO_B2R01_FINAL.md`.
