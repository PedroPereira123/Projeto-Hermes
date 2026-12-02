---
id: HANDOFF-REAUDIT2-V05-B2
title: "Reauditoria estritamente dirigida a B2R-01 e B2R-02 (Codex)"
type: handoff
status: active
authors: [claude]
created: 2026-12-02
related_documents: [CONTRACTS-V05-B2-REM]
---

# Reauditoria dirigida a B2R-01 e B2R-02

Prompt para o Codex. Copie a partir da linha horizontal.

---

Você é o auditor independente do B2. Esta rodada é **estritamente dirigida** aos achados **B2R-01** e **B2R-02** da sua reauditoria (`audit/v0.5-b2-reaudit`, `11bb7ac`). **Não repita a campanha anterior**: preserve todas as conclusões de `11bb7ac` que o delta não toca (inclusive o parecer do PR-A, congelado em `813dac7`). Publique em `audit/v0.5-b2-reaudit2`, parecer em `vault/06 - Audits/INDEPENDENT_REAUDIT2_V05_B2.md`, evidências em `docs/evidence/independent-reaudit2-v05-b2/`. Sem merge, sem dados ou credenciais reais.

## Alvos

| Candidato | Branch | O que mudou desde `11bb7ac` |
|---|---|---|
| PR-A #16 | `feature/v0.5-b2-agent-core` | **nada** (`813dac7`) |
| PR-B #17 | `feature/v0.5-b2-portability` | `6de39ed..<head>`: código em `48c7d08` |
| Combinado | `b2/integracao-ab` | merge do PR-B novo; conflito em `server/hermes/api.mjs` resolvido incluindo os serviços de agentes do PR-A no bloco protegido |

Confirme os SHAs no remoto e que o PR-A continua ancestral inalterado do combinado.

## Delta a revisar

- `server/index.mjs` (`abort`), `server/lifecycle.mjs` (`confirmClosed`, `closeStorageThenRelease`, `gracefulStop`), `server/app.mjs` (`shutdownStorage`), `server/hermes/api.mjs` (`createHermes` fecha o banco em falha pós-abertura).
- `tests/helpers/v05-b2-c.mjs` (`ready`, `track`, `execArgv`), `tests/v05-b2-c-lock.test.mjs` (AC-24), testes novos `tests/v05-b2-rem2-*.test.mjs` e auxiliares `tests/helpers/v05-b2-rem2-*.mjs`.

## O que verificar

1. **B2R-01:** em todo caminho excepcional de inicialização (escuta, inclusive `EADDRINUSE`; falha do `createApp` antes e depois de abrir o banco) e no desligamento por sinal, o SQLite é fechado **e o fechamento confirmado** antes da liberação; falha da limpeza **mantém** a trava; diagnóstico original preservado; saída coerente. Seu teste `ordem-falha-listen.test.mjs` deve passar sem edição no PR-B e no combinado.
2. **B2R-02:** prontidão pelo sinal específico, limpeza registrada antes das asserções, sem relaxar expectativas nem aumentar timeouts; estabilidade sob repetição e sob `CI=1 --test-concurrency=2`.
3. **CI:** a ausência de runs para `813dac7` e `6de39ed` foi atribuída ao incidente do GitHub "Incident with Webhooks and Actions" (2026-12-02, a partir de 16:26 UTC). Confira os runs dos heads atuais quando existirem.

Relatório da implementação: `docs/evidence/v05-b2/rem2/RELATORIO_B2R.md`.

## Parecer esperado

B2R-01 e B2R-02: resolvidos ou não, com reprodução. Achados novos do delta. Aptidão do PR-B e do combinado; PR-A apenas confirmado como inalterado.
