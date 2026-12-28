# Decisão Formal de Homologação Humana — Hermes Code T4

- **Data da decisão:** `2026-12-27`
- **Autoridade:** Pedro — proprietário do Projeto Hermes
- **Estado registrado:** **`T4 = HOMOLOGADA`**
- **SHA candidato vinculante (`github/t4/hermes-evidence-governance`):** `be798a869033c54d82ea5be300889685d2bb7332`
- **Candidato histórico preservado:** `5140a228e592a3ddf3681d01cfc05e3a685dcb2e` (não é o candidato definitivo)
- **CI Run vinculante:** [`52147862659`](https://github.com/PedroPereira123/hermes-code/actions/runs/52147862659) (`14/14` jobs ativos `success`, `Refresh lockfile` `skipped`)
- **Mutações:** T2 `22/22`, T3 `49/49`, T4 `14/14`, `targetsUnchanged: true`
- **Parecer independente final (`codex` / `gpt-6.3-astra`, `reasoningEffort: "high"`):** **`APTO`** (`0` bloqueantes, `0` não bloqueantes)
- **Dossiê terminal associado:** [DOSSIE_HOMOLOGACAO_T4.md](../../../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T4.md)
- **Transição documental autorizada:** [DOSSIE_TRANSICAO_T5.md](../../../vault/06%20-%20Audits/DOSSIE_TRANSICAO_T5.md) e [t5-readiness-and-acceptance-matrix.md](../t5/t5-readiness-and-acceptance-matrix.md)

## 1. Teor vinculante da decisão

1. **Homologação formal da T4:** a T4 do Hermes Code fica formalmente **`HOMOLOGADA`** no candidato `be798a869033c54d82ea5be300889685d2bb7332`, associado ao CI Run [`52147862659`](https://github.com/PedroPereira123/hermes-code/actions/runs/52147862659) e ao parecer independente final **`APTO`** (`0` bloqueantes, `0` não bloqueantes).
2. **Candidato histórico:** `5140a228e592a3ddf3681d01cfc05e3a685dcb2e` permanece registro da conclusão técnica anterior, com duas ressalvas depois encerradas. Não se confunde com o candidato definitivo.
3. **Encerramento reconhecido das duas ressalvas:** identidade de terminais `(threadId, terminalId)` e cobertura `BY-11` do Service Worker, inclusive a prova de que não há endpoint HTTP de decisão e de que o timeout do WebSocket reprova o teste.
4. **Limites arquiteturais residuais reconhecidos, sem dispensa:**
   - O Service Worker não intercepta WebSocket; a decisão real permanece protegida pela barreira de origem.
   - `DA-01`, `DA-05`, Electron empacotado, `BY-09`, canais fora do briefing, `receivedStatus: "unverified"`, standalone/`D4`/`D5` e dados reais seguem nas fases atribuídas.
   - Residual `T4-A9`: backup sem frase válida permanece em claro; a restauração conserva `.before-restore-*` em claro; a cifragem do backup não protege o banco vivo nem o WAL. A homologação não dispensa `DA-05`.
5. **Autorização exclusiva de preparação da transição T5:** fica autorizada a preparação documental e técnica integral da transição T4 → T5. **Não** está autorizado iniciar a implementação da T5 nem criar branch de implementação.
6. **Proibições mantidas:** `D4`, `D5`, merge, PR, tag, release, deploy, dados ou credenciais reais, alteração do standalone Hermes, início da T6 e pushes não autorizados.

## 2. Verificação de preservação

- Branch de código T4 (`github/t4/hermes-evidence-governance`) permanece em `be798a869033c54d82ea5be300889685d2bb7332`.
- Dossiês congelados de T1, T2 e T3 permanecem inalterados.
- `t1-gov/transition-readiness` permanece estritamente local, sem push.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
