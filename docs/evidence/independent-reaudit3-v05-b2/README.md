# Evidências reproduzíveis da terceira reauditoria B2

Os sufixos `B` e `AB` identificam os SHAs `b0907c5a78191188b7359af1a0a99052b802bafc` e `630aa95b4ebc92d26910a6df5e37de0c7fd7b873`. Cada candidato foi exportado para uma pasta isolada e recebeu `npm ci`. Os logs `testes-*.txt` contêm 35 testes por par de alvo e versão, incluindo sete casos independentes anteriores e os casos de compatibilidade. `contrato-*.txt` contém quatro casos complementares. Dois caracterizam o comportamento observado da abertura falha e da perda de diagnóstico da ponte. A saída verde desses dois casos documenta a observação.

Para repetir, rode em cada checkout isolado. Os contratos anteriores já pertencem às árvores auditadas. Copie somente `contrato-complementar.test.mjs` para o mesmo caminho relativo para repetir a segunda execução. O campo `connectionRemained` registra a diferença de versão após uma abertura inválida de SQLite.

```sh
npm ci
for version in 22.13.0 24.23.0 26.14.0; do
  CI=1 npx --yes --package="node@$version" node --test --test-concurrency=2 \
    docs/evidence/independent-reaudit-v05-b2/ordem-falha-listen.test.mjs \
    docs/evidence/independent-reaudit2-v05-b2/fechamento-falhas.test.mjs \
    tests/v05-b2-rem2-ciclo-vida.test.mjs tests/v05-b2-rem3-f-import-url.test.mjs \
    tests/v05-b2-c-portatil.test.mjs tests/v05-b2-c-raiz.test.mjs \
    tests/v05-b2-c-revisao.test.mjs tests/v05-b2-d-desligamento-checkpoint.test.mjs
  npx --yes --package="node@$version" node --test \
    docs/evidence/independent-reaudit3-v05-b2/contrato-complementar.test.mjs
done
```

- `baseline.txt` contém ambiente, refs remotas, ancestralidade e identidade dos contratos.
- `ci-46950463560.json` contém o SHA e os jobs, incluindo etapas e conclusões.
- `checks-*.json` e `runs-*.json` preservam a consulta por SHA para o combinado e o PR-A.
