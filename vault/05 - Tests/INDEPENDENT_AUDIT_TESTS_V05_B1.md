# Testes da auditoria independente v0.5 B1

## Execução registrada

Ambiente: Linux Cloud, Node 24.22.3, npm 11.19.1, commit auditado `727e36f7671686939da66ea6a02844ab5049bcd7`.

| Comando | Resultado |
|---|---|
| `npm ci --cache /tmp/hermes-npm-cache` | Passou; lockfile respeitado. |
| `npm test` | 352 pass, 0 fail, 0 skip. |
| `npm run test:browser` | Falha de bootstrap: canal `msedge` não instalado. Interrompido após falhas iniciais repetidas. |
| `ATLAS_BROWSER_EXECUTABLE=/usr/bin/chromium node scripts/v03-browser-smoke.mjs` | Passou: associação, links, histórico, exportação, diffs, aprovação, recarga, projeto, tema, menu móvel. |
| `node scripts/meta-audit/table-mutations.mjs /tmp/hermes-audit-mutations` | Parcial, interrompido antes do fim por duração; ver TSV parcial em `docs/evidence/independent-audit-v05-b1/`. Não representa campanha concluída. |

## Independência E1

`tests/v05-authorization-expectations.test.mjs` e `tests/v05-authorization-behavior.test.mjs` não importam `permission-table.mjs`; isso evita derivar expectativas em runtime da implementação. A autoria compartilhada com o implementador continua uma limitação epistemológica. A inspeção da auditoria não constitui teste próprio automatizado completo: a campanha própria foi executada apenas parcialmente.

## Próximos testes necessários

- Repetir 37 E2E com Chrome e executar smoke no mesmo commit.
- Testar ingestões internas com campos aninhados desconhecidos, enum inválido, estado de projeto cruzado e autoria forjada.
- Testar cada sessão: própria/alheia, started/interrupted/finished, legado sem proprietário; conferir concorrência e reload após carimbo.
- Gerar mutações independentes de ampliação de papel por campo, remoção de condições de propriedade, selo, autoria e isolamento.
- Validar individualmente as 21 equivalências; tempo esgotado nunca é detecção.
