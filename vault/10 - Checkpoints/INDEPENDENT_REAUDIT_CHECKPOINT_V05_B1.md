# Checkpoint da reauditoria independente do B1

- Branch `audit/v0.5-g1-core-reaudit`, derivada de `a10ff31`. Código candidato `2f329bf`, PR #13.
- Checkpoint anterior `78c3238`. Evidência nova em `docs/evidence/independent-reaudit-v05-b1/`.
- Baseline, regras de retomada e revisão das equivalências documentadas no relatório da reauditoria. Os testes anteriores permanecem nos blobs originais.
- Parecer técnico em Linux APTO COM RESSALVAS. Gate condicionado à homologação do SHA final corrigido em Windows e aos jobs dependentes.

## Retomada

Confirme o novo SHA do PR e compare as árvores de código com `2f329bf`. Prossiga com as verificações afetadas pela diferença. Para um novo lote, use `executar-lote.sh` do diretório de remediação com o SHA, saída absoluta inédita e lista de IDs. A lista completa emitida pelo executor está em `inventario-executor.tsv`. Os resultados autorais permanecem em `campanha-final/` e os resultados locais em diretórios `lote-*`. Preserve os TSVs e os registros de restauração. Use `revisao-169.tsv` para recuperar o parecer por ID sem repetir a medição.

## Lotes fechados

O executor completo repetiu 26 IDs distintos nos três lotes locais. Os dois casos refutados e três mutantes da amostra foram detectados. Os dois redundantes da amostra e os 19 retidos mantiveram a classificação. Os 150 casos novos foram medidos no modo em memória, incluindo os dois da amostra, e todos os 169 receberam revisão por ID. Cada lote completo tem manifesto, TSV, resumo e confirmação de restauração. A reauditoria dirigida não requer repetir os IDs já verificados ao retomar a homologação.
