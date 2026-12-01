# Testes da auditoria independente v0.5 B1

> A seção inicial registra a rodada publicada em `fab2e56`. A seção **Continuação** traz a avaliação vigente.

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

## Continuação em 2026-12-01

A implementação permaneceu em `727e36f7671686939da66ea6a02844ab5049bcd7`. Confira `docs/evidence/independent-audit-v05-b1/ambiente.txt` para as versões desta execução.

| Verificação local | Resultado |
|---|---|
| `npm ci --cache /tmp/hermes-npm-cache` | Aprovada |
| `npm run test:browser -- --config docs/evidence/independent-audit-v05-b1/playwright.chromium.config.mjs` | 37/37. Configuração importou a original e trocou o canal pelo caminho do Chromium local. |
| `ATLAS_BROWSER_EXECUTABLE=/usr/bin/chromium node scripts/v03-browser-smoke.mjs` | Aprovado |
| `node --test docs/evidence/independent-audit-v05-b1/contratos.test.mjs` | 8/8. Inclui entrada interna com vínculo divergente, isolamento, propriedade, selo, transição, autoria e recarga concorrente. |
| `node --test docs/evidence/independent-audit-v05-b1/sensibilidade.test.mjs` | 4/4. O controle passa e cada ampliação em um campo faz a asserção correspondente falhar. As três falhas foram injetadas somente no processo de teste e desfeitas. |
| Campanha do executor existente, consolidada | 834 detectadas e 21 equivalentes segundo o executor. Sem timeout, inválida ou sobrevivente classificada. Uma equivalência foi contestada na revisão. |

A cobertura de A-02 nesta rodada é a rejeição atômica de incoerência de vínculo ao gravar internamente. Enums e metadados aninhados nas três entradas privilegiadas ainda precisam de evidência independente. A-03 tem expectativas derivadas de decisões e aplicadas individualmente aos casos selecionados.

O `npm test` de `fab2e56` registrou 352 aprovados no Linux. CLA-AUD-001 e CLA-AUD-002 são condicionados a skip no Windows em `tests/claude-audit-v030.test.mjs`, explicando a distribuição 350/2 do implementador. O CI externo está documentado separadamente em `ci-46740260960.json`.
