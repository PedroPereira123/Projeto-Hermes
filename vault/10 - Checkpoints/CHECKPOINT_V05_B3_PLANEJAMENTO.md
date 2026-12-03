---
id: CP-V05-B3-PLAN
title: "Checkpoint do planejamento executivo do B3 (v0.5)"
type: checkpoint
status: active
authors: [claude]
created: 2026-12-03
base_commit: 96e80ecb86815a5e7e5d1e8bc90f1905b6b24f76
related_documents: [PLAN-V05-B3, TRACE-V05-B3, CONTRACTS-V05-B3, ACCEPT-V05-B3, RISKS-V05-B3, HANDOFF-REVIEW-PLAN-V05-B3, CP-V05-B2, CLOSE-V05-B2]
---

# Checkpoint · planejamento executivo do B3

**Autorização:** o proprietário autorizou em 2026-12-03 **exclusivamente** a elaboração do planejamento executivo do B3, sem implementação funcional.

**Limites:**
- sem código funcional, sem alteração da `main`, sem interferência no PR #19;
- sem Issue, merge ou tag;
- sem credencial ou dado real;
- sem aprovação de gate;
- B4 e seguintes não iniciados.

## Situação

| Item | Valor |
|---|---|
| Ramo documental | `ccr-33c1a2a4-e32j7t` (ramo da sessão), a partir de `96e80ec` (head do PR #19) por avanço direto desde `2c7aa63` |
| `main` | `2c7aa63` (inalterada) |
| PR #19 | Aberto; CI `47150318965` em andamento na verificação; não modificado |
| Entrevista | `vault/01 - Requirements/INTERVIEW_V05_B3.md`, idêntica ao anexo (SHA-256 `b780c56e…c013`), com 38 decisões |
| Produto | Plano, matriz, contratos, critérios, riscos, este checkpoint e o handoff para o Codex |
| Natureza | **Candidato documental** dependente do PR #19 |

## Retomada

```
git fetch origin
git switch ccr-33c1a2a4-e32j7t
```

Ler, nesta ordem:
1. [[INTERVIEW-V05-B3]];
2. [[PLAN-V05-B3]];
3. [[CONTRACTS-V05-B3]];
4. [[ACCEPT-V05-B3]];
5. [[TRACE-V05-B3]];
6. [[RISKS-V05-B3]];
7. [[HANDOFF-REVIEW-PLAN-V05-B3]].

## Reconciliação com a `main` (obrigatória antes da publicação definitiva)

1. Depois da integração autorizada do PR #19, confirmar que a `main` contém `96e80ec`, ou a sua árvore. Se o #19 for integrado por fast-forward, este ramo já descende da `main` e não exige ação.
2. Se o #19 receber commits novos antes da integração: `git merge` do head final do #19 neste ramo (sem rebase) e revisão das referências a `96e80ec` no plano e neste checkpoint.
3. Se o #19 for integrado com outro SHA (squash ou merge): merge da `main` neste ramo e conferência de que os arquivos do vault do #19 são idênticos.
4. Reexecutar a checagem de links do vault (`scripts/meta-audit/vault-links.mjs`, se aplicável) e registrar o SHA final.

## Próximas ações

1. Revisão independente do plano pelo Codex ([[HANDOFF-REVIEW-PLAN-V05-B3]]).
2. Respostas do proprietário às questões Q-B3-01 a Q-B3-13 (plano §17).
3. Integração do PR #19 e reconciliação desta base.
4. Autorização explícita do proprietário para o B3-A. Até lá, **nenhuma implementação funcional**.

## Lições operacionais desta sessão

- O anexo da entrevista não chegou na primeira mensagem: o trabalho parou e o arquivo foi pedido, sem reconstruir decisões por suposição.
- O plano foi escrito em ramo documental isolado. O PR #19 e o seu CI não foram tocados.

## Revisão 1 (2026-12-03)

- Entrada: auditoria revisada do Codex (`audit/v0.5-b3-plan`, `aa5d61b`) e a orientação do proprietário (menor prazo, gates vigentes).
- Saída: [[PLAN-V05-B3-R1]] (delta) e [[PEND-V05]] (pendências consolidadas). Notas de revisão nos cabeçalhos do plano, dos contratos, dos critérios e da EOM-1. Nenhum texto anterior foi apagado.
- Próximo: revisão dirigida do Codex (§9 da revisão), decisões OD-01 e OD-02, autorização do B3 (OD-08).

## Revisão 2 (2026-12-03)

- Entrada: reauditoria dirigida `bec5639` (R1-01 a R1-04).
- Saída: [[PLAN-V05-B3-R2]] e a atualização de [[PEND-V05]] (P01, P02 e P05; PEND-B3-05).
- Próximo: revisão dirigida da R2; preparação de M1 em paralelo, com autorização.
