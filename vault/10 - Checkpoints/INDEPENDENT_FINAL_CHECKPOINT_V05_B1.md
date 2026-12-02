# Checkpoint da homologação independente final do B1

Branch `audit/v0.5-g1-core-final`, criada em `aef7ca4`, com código candidato `9e8bc18`. Retoma `audit/v0.5-g1-core-reaudit` em `e85573d`. PR #13.

- Parecer do SHA auditado: NÃO APTO para G1 parcial: núcleo. A integração não é recomendada.
- Evidências em `docs/evidence/independent-final-v05-b1/`. Os lotes `lote-dirigido` e `lote-colecoes-adicionais` têm manifestos, TSVs, resumos e confirmação de restauração.
- Política DA-V05-B1-01 e correção estrutural da golden confirmadas. Reutilize a comparação por SHA e os testes já publicados se o código correspondente continuar igual.
- O registro `ci-head-final.json` fixa o SHA e o estado observado do run 46777462636. A homologação exige confirmar o CI integral no SHA corrigido.
- Retome pelos dois testes de `verificar-sqlite.test.mjs`, executados diretamente com `node --test`. Eles falham neste SHA e ficam fora do runner normal como evidência. O caso bloqueante deixa auxiliares em WAL fechado. O outro reproduz erro de relatório em tabela ausente.
