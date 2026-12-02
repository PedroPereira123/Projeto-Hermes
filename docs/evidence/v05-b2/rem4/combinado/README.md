# Evidências do candidato combinado (B2R-01a)

Candidato: merge do PR-B remediado (`ccr-04ae2f27-z5c957`, código `2d41a07`/`543e544`) sobre o combinado auditado `630aa95` (PR-A `813dac7` + PR-B `b0907c5` + correções de teste do Windows). Merge sem conflito de código. Executado no commit de merge `1eea6dc` (mesma árvore de código deste commit; só documentação mudou depois). Linux, Node via `npx node@<versão>`.

| Verificação | 22.13.0 | 24.23.0 | 26.14.0 |
|---|---|---|---|
| `npm test` (`npm-test-*`) | 762/762 | 762/762 | 762/762 |
| Contratos dirigidos (`contratos-dirigidos-*`) | 44/45 (¹) | 45/45 | 45/45 |
| Mutações B2R-01a (`mutacoes-*`) | 12/12 mortas | 12/12 | 12/12 |

Navegador 37/37 (`navegador.txt`) e smoke aprovado (`smoke.txt`), Node do sistema v22.23.5 com o Chromium pré-instalado.

(¹) `independent-reaudit2-v05-b2/fechamento-falhas.test.mjs` › `falha sem conexão SQLite aberta ...`: premissa superada pela reauditoria 3, não editado; ver a seção 6 de `../RELATORIO_B2R01A.md`.

O SHA final deste candidato e o workflow do CI nele ficam no comentário de evidências do PR e no handoff da quarta reauditoria; o CI do PR-B não substitui o deste candidato.
