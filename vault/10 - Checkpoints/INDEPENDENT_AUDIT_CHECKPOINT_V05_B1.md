# Checkpoint — auditoria independente v0.5 B1

> A seção inicial registra a rodada publicada em `fab2e56`. A seção **Continuação** traz a avaliação vigente.

- Branch: `audit/v0.5-g1-core`, criada no commit de referência `727e36f7671686939da66ea6a02844ab5049bcd7`.
- Branch remota verificada no início: `feature/v0.5-agent-integration` aponta para esse commit. PR #13 OPEN contra main, mesmo head.
- Base: `7d3bc86d39b704cfa14ae5c4a10fcc5c320dec96`.
- Ambiente: Linux Cloud, Node 24.22.3 / npm 11.19.1.
- `npm ci` e `npm test` passaram; E2E bloqueado pela ausência de msedge; smoke Chromium passou.
- Executor de mutações foi interrompido antes do fim; permission-table restaurada e checkout sem alterações ao fechar o checkpoint.
- Parecer provisório: NÃO APTO por evidência incompleta, sem exploração crítica confirmada.

## Retomada

Reinstale com `npm ci --cache /tmp/hermes-npm-cache`. Use ambiente com Chrome compatível com Playwright. Reexecute `npm run test:browser`, smoke do workflow e campanha integral `node scripts/meta-audit/table-mutations.mjs /tmp/hermes-audit-mutations-complete`. Não sobrescreva `docs/evidence/v05-b1/`; adicione os novos resultados em `docs/evidence/independent-audit-v05-b1/`. Revise as 21 equivalências uma a uma e complemente testes independentes antes de alterar o parecer.

## Continuação em 2026-12-01

| Marco | Commit ou evidência |
|---|---|
| Base da retomada | `fab2e56` |
| Contratos, ambiente, CI e configuração Chromium | `922aa23` |
| Navegador e revisão das 21 equivalências | `3362577` |
| Checkpoint dos três primeiros lotes de tabela | `8224d16` |
| Consolidação de todos os lotes | `0352f02` |

Em `docs/evidence/independent-audit-v05-b1/`, `cobertura.tsv` reúne os 855 identificadores e a origem da evidência local. Os TSV originais permanecem disponíveis. `pendentes.ids` está vazio. Os lotes novos usaram cópias isoladas do SHA auditado, com registro de restauração do servidor e do cliente. Não é necessário repetir os 855 IDs para retomar a análise.

O que permanece pendente é específico: resolução da equivalência `codigo:11:completude` quanto ao contrato de erro, validação de enum e estrutura aninhada através de sincronização, importação e restauração, e ampliação da cobertura independente por campo além dos três campos de documentos. A retomada deve usar novos diretórios de evidência. Para um novo lote, use `executar-lote.sh` a partir da raiz com diretório absoluto de saída e manifesto de IDs, e rode `consolidar.py` após verificar a restauração.
