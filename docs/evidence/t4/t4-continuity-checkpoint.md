# Checkpoint de continuidade — T4

- **Data:** 2026-12-26
- **Onda:** T4-1/T4-2 em revalidação CI
- **Branch:** `t4/hermes-evidence-governance`
- **SHA anterior (CI falhou):** `30ab763b678c8aa5fc9183dd4b3d9df692c2ae70` — run [52015462566](https://github.com/PedroPereira123/hermes-code/actions/runs/52015462566)
- **SHA atual:** `005ac4024631f73d42f31e74a066ce0e58f2b521`
- **T4-0:** `afe840b3ab419ba563e83c4a589f8634dbcf2894`, CI verde, auditoria APTO
- **Estado:** `T4 = EM EXECUÇÃO — REMEDIAÇÃO DE CI ENVIADA`
- **Não homologar.**

## Falhas remedidas

- Parse do teste Git (template não fechado no gitlink)
- knip: constantes de cifra não exportadas
- i18n: UI passou a usar só chaves já catalogadas
- Teste de capacidade: tag `HermesUnavailableError`
- Captura T4 na reconciliação: worktree por `externalId`, falhas isoladas

## Próxima ação

Aguardar CI de `005ac40246`, remediar o que restar, auditar e seguir T4-3.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
