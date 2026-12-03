# Homologação pós-integração do B2 (`main` = `2c7aa63`)

Executada numa worktree isolada exatamente no SHA `2c7aa63a7fa3697c60e9c9ad4c654300f21ac982` (árvore `85eebb1`, ver `00-identidade.txt`), Linux, Node via `npx node@<versão>`. O contrato independente da reauditoria 4 (`docs/evidence/independent-reaudit4-v05-b2/*.mjs`) foi copiado para a worktree só durante a execução, como manda o README da auditoria.

| Arquivo | Conteúdo |
|---|---|
| `01-npm-test-node*.txt` | `npm test` (`CI=1`): 762/762 nas três versões |
| `02-contratos-historicos-node*.txt` | contratos históricos das reauditorias 1–3 e testes de ciclo de vida e compatibilidade: 48/50 (22.13.0) e 49/50 (24, 26). As falhas são as premissas superadas registradas pela reauditoria 4 |
| `03-contrato-reaudit4-node*.txt` | contrato independente da reauditoria 4: 2/2 |
| `04-mutacoes-ciclo-vida-node*.tsv` | 12/12 mortas nas três versões |
| `05-navegador.txt`, `06-smoke.txt` | 37/37; smoke aprovado |
| `07-mutacoes-autorizacao/` | campanha Default Deny no SHA da `main` (o push na `main` não a dispara no CI) |
| `resumo-homologacao.txt` | saída resumida do roteiro |

Relatório: `vault/06 - Audits/ENCERRAMENTO_B2_V05.md`.
