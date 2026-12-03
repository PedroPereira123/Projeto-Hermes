# Homologação pós-integração do B2 (`main` = `2c7aa63`)

Executada numa worktree isolada exatamente no SHA `2c7aa63a7fa3697c60e9c9ad4c654300f21ac982` (árvore `85eebb1`, ver `00-identidade.txt`), Linux, Node via `npx node@<versão>`. O contrato independente da reauditoria 4 (`docs/evidence/independent-reaudit4-v05-b2/*.mjs`) foi copiado para a worktree só durante a execução, como manda o README da auditoria.

| Arquivo | Conteúdo |
|---|---|
| `01-npm-test-node*.txt` | `npm test` (`CI=1`): 762/762 nas três versões |
| `02-contratos-historicos-node*.txt` | contratos históricos das reauditorias 1–3 e testes de ciclo de vida e compatibilidade: 48/50 (22.13.0) e 49/50 (24, 26). As falhas são as premissas superadas registradas pela reauditoria 4 |
| `03-contrato-reaudit4-node*.txt` | contrato independente da reauditoria 4: 2/2 |
| `04-mutacoes-ciclo-vida-node*.tsv` | 12/12 mortas nas três versões |
| `05-navegador.txt`, `06-smoke.txt` | 37/37; smoke aprovado |
| `07-mutacoes-autorizacao/` | campanha Default Deny no SHA da `main` (o push na `main` não a dispara no CI), Node 24.23.0: **3.202 mutações, 3.006 mortas, 196 equivalentes, 0 sobreviventes, 0 tempo esgotado, 0 inválidas**. Executada em duas partes (ver abaixo) |
| `resumo-homologacao.txt` | saída resumida do roteiro |

### Campanha da autorização em duas partes

A primeira execução foi interrompida pelo limite de tempo do ambiente depois de registrar 3.116 mutações (2.932 mortas, 184 equivalentes, nenhum outro resultado). A mutação em andamento no momento da interrupção não chegou a ser registrada. A worktree ficou com a tabela mutada: ela foi restaurada com `git checkout` e a worktree voltou a ficar limpa. As 86 mutações restantes (a diferença entre `MUTATION_LIST=1` e as já registradas, incluindo a interrompida) rodaram pelo filtro de identificadores do próprio `table-mutations.mjs`: 74 mortas e 12 equivalentes (`parte2-86-restantes-summary.json`, saída original do roteiro, com as justificativas das equivalentes). `table-mutations.tsv` e `table-mutations-summary.json` consolidam as duas partes: cada um dos 3.202 identificadores da lista aparece exatamente uma vez. No resumo consolidado, `equivalent` associa cada identificador à justificativa, como no resumo do CI.

Integridade (`verificacao-integridade.txt`): o conjunto bate com a lista gerada numa worktree nova em `2c7aa63`, sem duplicidade. As 196 justificativas estão em `equivalentes-justificativas.tsv`, geradas pela mesma regra do roteiro. As 196 equivalentes foram reexecutadas e se confirmaram equivalentes (`reexecucao-equivalentes.*`).

Relatório: `vault/06 - Audits/ENCERRAMENTO_B2_V05.md`.
