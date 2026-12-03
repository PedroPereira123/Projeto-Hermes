# Evidências da quarta reauditoria dirigida do B2

`B` identifica o PR #17 em `810a2dd4463190cc22ea39acdd212030e0e07ab4`. `AB` identifica o PR #18 em `2c7aa63a7fa3697c60e9c9ad4c654300f21ac982`. `baseline.txt` registra as refs e a identidade das evidências históricas. `ci-*.json` contém a coleta do GitHub e `pr-18.json` registra o estado de rascunho. `fonte-node.txt` indexa as implementações consultadas do runtime.

Os alvos foram extraídos com `git archive` em diretórios distintos, com `npm ci` em ambos. Rode a partir de cada exportação, usando Node 22.13.0, 24.23.0 e 26.14.0. Os contratos históricos já constam da árvore do candidato. Para o contrato independente novo, copie os dois arquivos `.mjs` deste diretório para o mesmo caminho relativo na exportação.

```sh
CI=1 node --test --test-concurrency=2 \
  docs/evidence/independent-reaudit-v05-b2/ordem-falha-listen.test.mjs \
  docs/evidence/independent-reaudit2-v05-b2/fechamento-falhas.test.mjs \
  docs/evidence/independent-reaudit3-v05-b2/contrato-complementar.test.mjs \
  tests/v05-b2-rem4-abertura-sqlite.test.mjs tests/v05-b2-rem2-ciclo-vida.test.mjs
node --test docs/evidence/independent-reaudit4-v05-b2/contrato-abertura.test.mjs
```

`contratos-*.txt` registra as expectativas históricas superadas com seus erros efetivos. `independentes-*.txt` contém a execução verde dos casos novos. Os filhos usam loopback, modo demo e bancos sintéticos. O observador não fecha o SQLite no ponto de remoção de `hermes.lock`.

Mutações foram executadas somente na exportação descartável. O verificador guarda o TAP bruto na pasta informada. Os resumos publicados registram falhas de casos, cancelamentos e códigos de asserção. O TSV registra os totais de ambos os grupos e o hash restaurado por mutante.

```sh
python3 conferir-mutacoes.py /caminho/node22.13.0 /exportação-pr-b /tmp/mutacoes-pr-b
python3 conferir-mutacoes.py /caminho/node22.13.0 /exportação-combinado /tmp/mutacoes-ab M03 M04 M05 M10
```

[Relatório](../../../vault/06%20-%20Audits/INDEPENDENT_REAUDIT4_V05_B2.md)
