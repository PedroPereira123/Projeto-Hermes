# T5-3 — `R8` não ativado, e obrigações condicionadas ao sync

- **Data:** 2026-12-27
- **Base:** `T5-D2` = adiar `R8`; `T5-D3` = adiar sync; `T5-D5` = recusar escrita externa.
- **Estado da onda `T5-3`:** condicionalmente **não ativada**. Nada foi implementado, aprovado ou dispensado, e nenhum teste foi pulado para esconder a obrigação.

## `T5-A9` / `R8` — identidade de projeto entre ambientes

| Item | Registro |
| --- | --- |
| Obrigação | ID Hermes próprio ligado a `(environmentId, ProjectId)` **e** à identidade do repositório |
| Situação hoje | O projeto Hermes já tem ID próprio. `ProjectId` do T3 continua local ao ambiente, e os vínculos com threads e runs são observacionais |
| Risco enquanto adiado | O mesmo repositório em dois ambientes aparece como dois projetos operacionais sem relação declarada. Um vínculo restaurado em outro ambiente fica órfão ou indisponível, nunca ativo por suposição |
| Dependências | Segundo ambiente real de uso; regra para identidade de repositório (remoto, clone, fork); decisão sobre quem reconcilia |
| Critérios futuros | Dois ambientes sintéticos com o mesmo repositório; fork e clone distintos não se confundem; troca de ambiente não ativa vínculo sozinha; negativos de ID forjado |
| Ativação | Nova decisão de Pedro que substitua `T5-D2` |

## `T5-A8` — redação antes de `applyImport`

Obrigação **futura**, não exercitada na T5. Se uma sincronização for autorizada, o snapshot tem de ser redigido antes de `applyImport`. Hoje nenhum módulo do servidor Hermes importa `applyImport`, `autosync` ou cliente de rede, e um teste da T5 confirma isso. Esse teste prova a ausência do sync, não a redação.

## Residuais que continuam abertos

`BY-06`, `BY-08` e `R11` (`receivedStatus: "unverified"`, sem recibo não há leitura verificada), `DA-05`, `DA-01`, `RR-04`, cifragem do banco vivo e do WAL (T6). Também permanecem os limites da T4: Service Worker não intercepta WebSocket; backup sem frase válida fica em claro; a restauração conserva `.before-restore-*` em claro.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
