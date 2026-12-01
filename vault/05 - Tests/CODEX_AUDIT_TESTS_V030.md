---
id: COD-AUDIT-TESTS-V030
title: Testes da auditoria cruzada da v0.3.0 — Frente A
type: test-report
status: recorded
authors: [claude]
created: 2026-11-30
base_commit: e833c92052ca8039f344b82042ff3809436ba23a
related_documents: [COD-AUDIT-V030, CP-COD-AUDIT, CLA-AUDIT-TESTS-V030]
---

# Testes da auditoria cruzada da v0.3.0 — Frente A

Resultados observados nesta execução. Os números históricos (114 testes na v0.2.1, 120 na integração) não foram reaproveitados.

## Ambientes

| Ambiente | Node | Git | Navegador |
|---|---|---|---|
| A — VM Linux na máquina do usuário | 22.23.5 | 2.34.1 | indisponível (download bloqueado) |
| B — Linux em nuvem | 22.23.5 | 2.43.0 | Chromium (Chrome for Testing 158) |

Sem token do GitHub e sem `.env`. Testes de navegador com `ATLAS_BROWSER=chrome`. Smoke com `ATLAS_PLAYWRIGHT_MODULE=node_modules/playwright/index.mjs` e `ATLAS_BROWSER_EXECUTABLE=/opt/pw-browsers/chromium`.

## Baseline em `e833c92`

| Comando | Resultado (B) |
|---|---|
| `npm ci` | ok, 0 vulnerabilidades |
| `npm test` | 126/126 (≈3,3 s) |
| `npm run test:browser` | 21/21 (≈35 s) |
| `node scripts/v03-browser-smoke.mjs` | passa |
| `npm run bench` | ok (tabela abaixo) |

## Testes novos e resultado antes/depois

| Teste | Base `e833c92` | Branch |
|---|---|---|
| COD-AUD-001 estados de PR | falha | passa |
| COD-AUD-002 pai fora do escopo (domínio) | falha | passa |
| COD-AUD-003 falha isolada por Project | falha* | passa |
| CLA-AUD-011 logout | falha | passa |
| CLA-AUD-011 expiração e limite | falha | passa |
| Coexistência GitHub readonly + Memory | — (novo cenário) | passa |
| COD-AUD-008 texto de PR no painel (`claude-github-audit-ui.test.mjs`) | falha | passa |
| COD-AUD-002 aviso no painel | falha | passa |
| e2e: duas abas (COD-AUD-004) | falha (Project importado apagado) | passa |

\* Na base não existe `syncAll`; o teste foi executado com um substituto equivalente ao laço original (`for … await run(p)`), que reproduz a interrupção.

## Resultado final na branch

| Comando | A (Git 2.34) | B (Git 2.43) |
|---|---|---|
| `npm test` | 134/134 | 134/134 |
| `npm run test:browser` | não executado | 22/22 |
| `node scripts/v03-browser-smoke.mjs` | não executado | passa |

## Benchmark sintético (`npm run bench`, ambiente B)

| Nós | Importação ms | Ressinc. ms | Ações ms | Roadmap ms | Árvore ms | Salvar ms | Estado KB |
|---|---|---|---|---|---|---|---|
| 100 | 7,5 | 5,4 | 0,4 | 2,7 | 1,9 | 1,1 | 401 |
| 500 | 18,9 | 18,2 | 1,3 | 13,3 | 10,3 | 3,6 | 1.266 |
| 1.000 | 45,4 | 61,2 | 2,5 | 27,5 | 21,1 | 6,1 | 2.354 |

Comparação com a v0.2.1: só o tamanho do estado é comparável (2.354 KB nos dois). Os tempos foram medidos em outra máquina. "Roadmap" e "árvore" medem a geração de HTML, não o layout do navegador.

## Sondagens exploratórias (scripts temporários, não versionados)

- Servidor readonly com fixtures, três configurações (sem filtro, proprietário não permitido, repositório não permitido): status, ausência do token nas respostas, `no-store`, rotas inexistentes e IDs inválidos.
- Reconciliação com o fixture rico: idempotência, campos manuais, snapshot parcial, falha e recuperação, arquivado, Project encerrado, validação.
- XSS: 480 renderizações em Node com dados externos maliciosos; detector restrito a tags ativas e atributos de evento ou `javascript:` reais (o texto escapado não conta).
- Busca estática por APIs posteriores ao Node 20.6.

## Não executado

- Consultas reais ao GitHub (sem token nem Project autorizado nesta sessão).
- Node 20.6 (download bloqueado), Edge e Windows.
- Teste de quota real do `localStorage`.
