# Evidências reproduzíveis da reauditoria B2

Usamos exportações separadas com `git archive` dos SHAs `813dac7`, `6de39ed`, `021dbe9`, seguidas de `npm ci --cache /tmp/hermes-npm-cache`. Os bancos são sintéticos. Os arquivos em `core/` e `infra/` contêm os comandos das respectivas revisões e seus contratos.

- Regredir um candidato: `npm test`. Para reproduzir a segunda execução do combinado use `CI=1 npm test -- --test-concurrency=2`, com o limite externo de 180 segundos usado nesta rodada. A primeira tentativa e o diagnóstico de processo estão registrados separadamente.
- Navegador no combinado: `npm run test:browser -- --config docs/evidence/independent-audit-v05-b1/playwright.chromium.config.mjs`. Smoke no mesmo SHA em clone com histórico Git: `ATLAS_BROWSER_EXECUTABLE=/usr/bin/chromium node scripts/v03-browser-smoke.mjs`.
- Coloque `exclusao-combinado.test.mjs` no mesmo caminho relativo no combinado exportado e rode com `node --test`. Confirma a exclusão de reset e emissão e caracteriza E2-05/E2-06 com um banco fechado.
- Coloque `ordem-falha-listen.test.mjs` e `observar-encerramento.mjs` no mesmo caminho relativo em B ou no combinado e rode `node --test docs/evidence/independent-reaudit-v05-b2/ordem-falha-listen.test.mjs`. Nesta versão o teste fica vermelho. A porta é ocupada por um listener efêmero em loopback, e a trilha observa apenas SQLite e a trava. Nenhuma corrida com outro escritor é executada.
- Mutações: em uma exportação exclusiva do PR-A, use `node scripts/meta-audit/table-mutations.mjs <pasta> <IDs separados por vírgula>` com `lote.ids`. Use `MUTATION_EQUIV=1` com `equivalencias.ids` para a medição em memória. O lote completo modifica temporariamente a cópia. As árvores foram conferidas após a restauração.
