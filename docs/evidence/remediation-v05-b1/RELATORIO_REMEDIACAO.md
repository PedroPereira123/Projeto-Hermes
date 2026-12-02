# Relatório de remediação dirigida do B1 — v0.5 / G1 parcial: núcleo

**Estado:** remediação concluída e publicada para **reauditoria dirigida do Codex**. O parecer vigente continua **NÃO APTO para o G1 parcial: núcleo** até essa reauditoria. Este relatório **não** declara aprovado o G1 integral, não faz merge, não inicia o B2 e não habilita credenciais reais.

- Branch de implementação: `feature/v0.5-agent-integration` · PR #13 · base auditada `727e36f` · auditoria `audit/v0.5-g1-core` (`78c3238`).
- **Versão final candidata (código):** `2f329bf` — `server/`, `dist/`, `tests/` e `scripts/` não mudam depois dele (somente documentação e evidência). A campanha completa de mutações foi executada nesse commit.
- Ambiente: Linux (Cloud), Node v22.23.5, npm 10.9.9, Chromium 158 (Chrome for Testing).
- Commits: `f33fdaa` (incorpora a auditoria, autoria original) · `8f155cf` (A-02/A-03/A-04) · `2f329bf` (matriz estendida e equivalências executáveis).

## 1. Rastreabilidade A-01 a A-04

| Achado | Pedido da auditoria | O que foi feito | Evidência | Situação |
|---|---|---|---|---|
| **A-01** execução (processo) | Browser, smoke, campanha integral, equivalências individuais | Browser 37/37, smoke, `npm test` 518/518, campanha integral de **2.787** mutações no commit final, cada equivalência revisada individualmente | `browser-chromium.log`, `smoke.txt`, `npm-test.txt`, `campanha-final/` | Encerrado (já estava para execução; reexecutado na versão final) |
| **A-02** ingestões privilegiadas | Inventariar, medir por propriedade, fixtures malformadas antes da correção, corrigir o mínimo | 6 entradas inventariadas; 133 de 142 testes **falhavam** no `727e36f`; correção mínima em 4 pontos; autorização e integridade mantidas separadas | `A02-inventario.md`, `A02-vermelho.txt`, `A02-verde.txt`, `tests/v05-ingestion-integrity.test.mjs` | **Defeito de validade confirmado e corrigido**; reauditar |
| **A-03** cobertura independente | Incorporar testes do Codex sem reescrever; mutações por campo e papel | Testes do Codex executados no lugar, byte a byte; matriz golden de 6.680 decisões; 1.932 mutações novas por campo/papel | `A03-cobertura.md`, `testes-independentes-codex.txt`, `campanha-final/` | Ampliado; reauditar |
| **A-04** equivalência contestada | Demonstrar ou detectar `codigo:11:completude` | **Não equivalente** (reproduzido); teste detecta a mutação; rótulo retirado. Revisão das 21 equivalências refutou uma segunda | `A04-equivalencia.md`, `A04-sonda-*.txt`, `A04b-sonda.*`, `A04-teste-sob-mutacao.txt` | Resolvido; reauditar |

## 2. Defeitos confirmados (separados dos demais)

Nenhum defeito de **autorização** no produto foi confirmado; nenhum payload explorável para ganho de privilégio foi produzido. Foram confirmados:

| ID | Onde | Defeito | Alcance real | Correção |
|---|---|---|---|---|
| D-1 | `repository.insertRecords`, `migration.parse`, `applyChanges` com `SERVER_AUTHORITY` | **Validade estrutural ausente nas ingestões privilegiadas**: enum fora do domínio, campo e aninhado desconhecidos, tipo errado e chave própria `__proto__` eram aceitos e gravados em restauração, migração/importação, gravação em bloco e sincronização. O esquema declarado só era consultado no caminho do cliente. | Restauração e migração: só o proprietário; sincronização: dados normalizados do provedor. Integridade de dados, não escalada de papel. Severidade: média/baixa. | `schemaIssues` (domínio) aplicado nas três fronteiras |
| D-2 | `migration.applyMigration` | Forma inesperada (ex.: `docs.nodes` escalar) derrubava o leitor com `TypeError` → **500** em vez de recusa | Só o proprietário | Qualquer falha de leitura do arquivo vira 422 `invalid_backup` |
| D-3 | `dist/domain/schema.mjs` | Quatro campos declarados com forma diferente da usada pelo produto: `agentRuns.context`, `nodes.fields`, `syncRuns.changes`, `connections.errors` | Declaração; descoberto pela regressão da sincronização real | Esquema corrigido (não se afrouxou o validador) |
| D-4 | variante `codigo:11:completude` | Sem a guarda, campo do esquema sem linha na tabela dá `TypeError`/500 ou é aceito em silêncio (`undefined`) | Só na **variante mutada**; o commit auditado tem a guarda | Teste de contrato; rótulo "equivalente" retirado |
| D-5 | variante `min:approvals.history:historico` | Equivalência declarada "sustentada" é falsa (colaborador grava entrada de histórico em solicitação sem `status`) | Só na **variante mutada** | Coberta pela matriz golden; rótulo retirado |

## 3. Lacunas de evidência resolvidas

| Lacuna | Como foi resolvida |
|---|---|
| A-04 equivalência não demonstrada | Reprodução por sonda (original × mutado), teste vermelho/verde, campanha final marca `MORTA` |
| Validação de enum, aninhados, tipos, desconhecidos, isolamento, referências e atomicidade por entrada | 142 testes com fixtures malformadas × I1–I4, I5, I6 e HTTP ponta a ponta; tabela "antes → depois" medida em `A02-inventario.md` |
| Cobertura de ampliação só por coleção (risco 8) | 1.932 mutações de um papel por vez; 508 detectadas **apenas** pela nova matriz |
| Independência da matriz E1 (risco 10) | Testes do Codex inalterados no `npm test` e no executor; matriz golden com invariantes escritas à mão do ADR |
| Equivalências sem prova (21) | 2 refutadas; 19 restantes reconferidas na campanha; 150 novas com medição + precondição estrutural executável (`equivalences.mjs`, teste) |
| Navegador e smoke | 37/37 e smoke aprovados no commit final (configuração local sem `msedge`) |

## 4. Mudanças realizadas

**Produto (`server/`, `dist/`):**
- `dist/domain/schema.mjs`: `schemaIssues(coleção, registro)` — puro, sem DOM nem rede, **não decide permissão**; quatro correções de forma no esquema; tipos `mapOrList` e `mapOrText` para formas abertas legítimas.
- `server/persistence/repository.mjs`: `insertRecords` valida tudo **antes** de gravar (dentro da transação); `checkRecord` valida a criação inteira e, na alteração, só os campos tocados.
- `server/persistence/migration.mjs`: `assertStructure` sobre o arquivo migrado; falha de leitura → 422.
- `server/auth/permissions.mjs`, `permission-table.mjs`: **inalterados** (a autorização e a tabela Default Deny não mudaram).

**Testes e ferramentas:** `tests/v05-ingestion-integrity.test.mjs` (142), `tests/v05-authorization-golden.test.mjs` (9) + fixture, `tests/v05-equivalence-preconditions.test.mjs` (2) + lista, `tests/v05-default-deny.test.mjs` (+1); `scripts/test.mjs` executa os testes do Codex no lugar; `scripts/meta-audit/`: `golden-authorization.mjs`, `equivalences.mjs`, `table-mutations.mjs` (grupos novos, `MUTATION_LIST`, `MUTATION_EQUIV`).

**O que não mudou de propósito:** autorização, rotas, `SERVER_AUTHORITY`, formato do banco (nenhuma migração SQLite foi necessária: o esquema do banco não mudou) e estado (nenhuma migração de estado: só validação).

## 5. Resultados de execução

| Comando | Resultado |
|---|---|
| `npm test` | **518 aprovados, 0 falhas, 0 ignorados** (352 do commit auditado + 154 novos + 12 do Codex) |
| `npm run test:browser` (config local) | **37/37** |
| `scripts/v03-browser-smoke.mjs` | aprovado |
| Testes independentes do Codex | 12/12 (e dentro do `npm test`) |
| Mutações direcionadas | `codigo:11:completude` MORTA; `min:approvals.history:historico` MORTA; 71 mutações antes sobreviventes mortas pela matriz estendida |
| **Campanha completa** (`2f329bf`) | **2.787 identificadores únicos: 2.618 mortas, 169 equivalentes, 0 sobreviventes, 0 tempo esgotado, 0 inválidas**; controle sem mutação aprovado; restauração conferida |

O CI remoto do PR é complementar e não substitui estes resultados (ver o PR para o status após a publicação).

## 6. Riscos residuais (nenhum bloqueia a reauditoria; vários bloqueiam o G1 integral)

1. **R-A02-1 — dados antigos já gravados.** Bancos criados antes da remediação e arquivos restaurados por `restoreDatabase` (CLI) não são reexaminados; um registro com campo fora do esquema permanece legível e só é revalidado nos campos que uma operação tocar. Sugestão (não feita): varredura de leitura que liste registros fora do esquema.
2. **R-A02-2 — sincronização real.** A mudança torna uma divergência entre o mapeador do GitHub e o esquema declarado uma **recusa ruidosa e atômica** (comportamento desejado). Cobertura por fixtures e demonstração; GitHub real não foi exercitado (e nenhuma credencial real foi usada).
3. **Matriz golden é fotografia.** Detecta qualquer mudança de comportamento por campo/papel, mas a correção da política é julgamento do revisor; as invariantes do ADR cobrem o essencial, não tudo.
4. **Equivalências são "dupla defesa".** 169 mutações seguem equivalentes por haver outra camada; se uma das camadas for removida no futuro, a outra passa a sustentar sozinha — o teste de precondições falha nesse caso.
5. **Riscos do pacote inalterados:** 1 (carimbo com edição pendente — só exibição), 2 e 3 (sessões legadas e interrompidas), 4 (`imported → declared` por colaborador: decisão de política em aberto), 5 (exclusão de projeto), 6 (condições em código), 9 (grupos HTTP só para sobreviventes) e 11 (**REM-004 continua aberto**).
6. **Fora do B1:** Windows físico, DPAPI, SSD, cifragem de volume, conectores Notion reais, rotas `agents/v1`, identidade e propriedade por credencial (B2/B3). Credenciais reais de agente seguem bloqueadas.

## 7. Como reproduzir

```
npm ci
npm test
npm run test:browser -- --config docs/evidence/remediation-v05-b1/playwright.chromium.config.mjs --trace off
ATLAS_BROWSER_EXECUTABLE=/opt/pw-browsers/chromium node scripts/v03-browser-smoke.mjs
node --test tests/v05-ingestion-integrity.test.mjs tests/v05-authorization-golden.test.mjs tests/v05-equivalence-preconditions.test.mjs
MUTATION_LIST=1 node scripts/meta-audit/table-mutations.mjs /tmp/x            # lista os 2.787 IDs, sem alterar nada
docs/evidence/remediation-v05-b1/executar-lote.sh <sha> <saida-absoluta> <ids>  # lote numa CÓPIA isolada do commit
```

**Nunca** rode `table-mutations.mjs` na árvore de trabalho: ele reescreve `server/auth/permission-table.mjs` e o verificador (restaura ao fim; se for interrompido, `git checkout -- server dist`).
