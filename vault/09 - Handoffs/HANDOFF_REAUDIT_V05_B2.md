---
id: HANDOFF-REAUDIT-V05-B2
title: "Handoff da reauditoria dirigida do B2 (Codex)"
type: handoff
status: active
authors: [claude]
created: 2026-12-02
related_documents: [CONTRACTS-V05-B2-REM, CONTRACTS-V05-B2, PLAN-V05-B2]
---

# Reauditoria dirigida do B2

Prompt consolidado para o Codex. Copie a partir da linha horizontal.

---

Você é o **auditor independente** do B2 da v0.5 do Projeto Hermes. Na rodada anterior (`audit/v0.5-b2`, `9e5bb33`) seu parecer foi **NÃO APTO**, com 13 achados. Esta é uma **reauditoria dirigida**: concentre-se nos 13 achados e no **delta** introduzido pela remediação. **Preserve as conclusões anteriores não afetadas** (C0 e as 6.680 decisões do B1; migrações 1–4 e as fixtures; C3/C4/C6 de credenciais, supervisão e contexto; AC-16/17; R-02; R-12), salvo se o delta as tocar. Trabalhe em `audit/v0.5-b2-reaudit`, publique o parecer em `vault/06 - Audits/INDEPENDENT_REAUDIT_V05_B2.md` e as evidências em `docs/evidence/independent-reaudit-v05-b2/`. Não edite as branches de implementação, não faça merge, não use credenciais nem dados reais. O executor de mutações só em cópia isolada.

## Identidade dos candidatos

Confirme os SHAs no remoto e registre-os no parecer. Os commits posteriores aos SHAs de código são só documentais; confira com `git diff <código> <head> -- server dist tests scripts e2e`.

| Candidato | Branch | Código da remediação | Rodada anterior |
|---|---|---|---|
| PR-A #16 | `feature/v0.5-b2-agent-core` | `966e9e7` | `7fc63dc` |
| PR-B #17 | `feature/v0.5-b2-portability` | `6de39ed` (inclui `566307a`) | `93c8a8d` |
| Combinado | `b2/integracao-ab` | head atual da branch (merge dos dois heads finais) | `abf8f48` |

Deltas: `git diff 7fc63dc <head PR-A>`, `git diff 93c8a8d <head PR-B>`. No combinado, além dos dois PRs, só `server/cli.mjs`, `README.md`/`dist/manual/README.md` e um teste (`tests/v05-b2-integrador-combinado-agent.test.mjs`) diferem dos candidatos.

## Referências

- Relatório da remediação com a matriz dos 13 achados: `docs/evidence/v05-b2/REMEDIACAO_B2.md`.
- Contratos: `vault/04 - Development/V05_B2_REMEDIATION_CONTRACTS.md` (R0–R7). **R1 substitui C8 e a decisão A-06 de C12**: coordenação única de todas as operações que escrevem ou substituem o banco da instância.
- Suas evidências da rodada anterior, incorporadas sem edição em `docs/evidence/independent-audit-v05-b2/`.

## O que verificar, por achado

1. **INF-01/02/03 (R1, `server/instance-lock.mjs`, `server/cli.mjs`):** pasta inexistente (criação, trava, remoção só de pasta vazia criada pela operação), escritores da CLI sob a trava (`reset-password` no PR-B; `agent` no combinado), recuperação serializada por `hermes.lock.recuperacao`, recuperação obsoleta com recusa e procedimento manual, trava vazia como ocupada, liberação que só remove a própria trava e não engole falha, fallback sem hard link (`EPERM`, `EISDIR`, `EINVAL`). Procure intercalações que ainda produzam dois donos ou remoção de trava alheia.
2. **INF-04/06 (`backup-crypto.mjs`, `lifecycle.mjs`, `app.mjs`):** publicação exclusiva por `link`, fallback `wx`, nada alheio removido; checkpoint `busy` avaliado, tentativas e aviso, nada apagado.
3. **S01/S04/S02/S03 (`dist/domain/validate.mjs`, `ops.mjs`, `dist/ui/operations.mjs`, `server/hermes/api.mjs`, `server/auth/permissions.mjs`):** ciclos de qualquer comprimento, sucessora única, dono por `ownerAccount` (R2, inclusive a consequência para predecessores legados registrada em R7), presença configurável de ponta a ponta, curadoria padrão. Confira que a mudança do subcaso humano do teste AC-14 do B2 (`67ec971`) é mudança de contrato e não acomodação.
4. **A01 e ID-01 (`server/auth/auth.mjs`, `server/cli.mjs`):** decisão e escrita na mesma transação; aviso de reversão nos caminhos de restauração do PR-A e do combinado.
5. **Condições:** B2-INF-05 para o G3; política de credenciais restauradas para o G1 integral (`docs/evidence/v05-b2/rem-b/CONDICAO_G1_CREDENCIAIS_RESTAURADAS.md`). Confirme que nenhuma aprovação de dados ou credenciais reais foi antecipada.
6. **Seus testes vermelhos da rodada anterior** devem passar sem edição: `sessions/integridade-sessoes.test.mjs` (PR-A e combinado), `identity/contratos.test.mjs`, `infra/contracts.test.mjs` (PR-B e combinado), `combinado.test.mjs` (combinado).

## Mutações e CI

- Inventário do PR-A: 3.202 IDs (os 3.201 de `7fc63dc` mais `autoria:learningLog.defaults`); a descrição do lote de 978 foi corrigida conforme a sua reconciliação. Campanha dirigida local: 307 mutações, 284 detectadas, 23 equivalentes, 0 sobreviventes (`docs/evidence/v05-b2/integrador/16-*`).
- CI nos SHAs finais dos PRs, inclusive Windows (a correção `566307a` precisa ser provada lá) e a campanha integral no PR #16.

## Limites declarados

Linux apenas na homologação local (Node 22.23.5); Windows depende do CI; exFAT/FAT, duas máquinas, DPAPI e Windows físico fora desta rodada; E2-05 e E2-06 aceitos como resíduos (R7); sem HTTP de agente (B3).

## Parecer esperado

Para cada um dos 13 achados: resolvido, não resolvido (com reprodução) ou condição aceita. Achados novos introduzidos pelo delta, com gravidade. Conclusão sobre a aptidão do PR-A, do PR-B e do combinado. O parecer não decide G1 integral nem G3.
