# Backlog da v0.2.1

Critérios de aceite: os testes citados na [auditoria](V021_AUDIT.md).

| Bloco | Itens | Situação | Commits |
|---|---|---|---|
| A · Baseline | branch, auditoria, checkpoint | concluído | `78da9d4` |
| B · GitHub | S01, G01–G07, SEC01, SEC02 | concluído; homologação real parcial | `d7a8da9`, `8ee817d` |
| C · Reconciliação | C01, C03, C05, C06, auto-sync, desempenho | concluído | `d7a8da9`, `1bd6b19`, `3f5afca` |
| D · Domínio | D01, D03, registros locais | concluído | `cb58639` |
| E · Interface | U01–U07, A01, A02 | concluído | `3f5afca` |
| F · Contexto | descrições, vínculos, deduplicação, histórico | concluído | `cb58639`, `3f5afca` |
| G · Homologação | T01, segurança, GitHub real | concluído no que era possível | `3f5afca`, `8ee817d` |
| H · Release | documentação, versão, push | concluído | último commit da branch |

## Pendências

| Item | Critério de aceite |
|---|---|
| H01: persistência com espaço suficiente | 1.000 Issues com descrições grandes salvam e recarregam; gravação por operação |
| Homologação real dos casos ausentes no Project de teste | cada caso registrado como testado na API real e na interface |
| Aparelhos físicos e leitor de tela | roteiro executado e achados registrados |
| Issue transferida | comportamento observado e documentado |
| Revisão e merge da branch | decisão humana |
