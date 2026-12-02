# Handoff — auditoria independente v0.5 B1

> A seção inicial registra a rodada publicada em `fab2e56`. A seção **Continuação** traz a avaliação vigente.

## Objetivo

Revisar independentemente Default Deny do B1, sem modificar lógica, sem merge, credenciais ou B2.

## Estado

Os documentos exigidos foram consultados no checkout. PR #13 aberto e branch remota confirmada no SHA solicitado. Branch de auditoria criada com base exata no commit de referência. `npm ci`, 352 testes unitários e smoke Chromium passaram. Playwright E2E exige msedge ausente. A campanha de mutações foi iniciada e interrompida antes do fim; o arquivo de política foi restaurado e o working tree estava limpo antes dos entregáveis.

## Evidências e próximo passo

Leia `vault/06 - Audits/INDEPENDENT_AUDIT_V05_B1.md`, `vault/05 - Tests/INDEPENDENT_AUDIT_TESTS_V05_B1.md` e o checkpoint correspondente. Para concluir: ambiente Chrome, E2E, campanha completa e avaliação manual individual das 21 equivalências. Parecer provisório NÃO APTO até completar essas evidências. Não habilitar credenciais reais e não declarar G1 integral.

## Continuação em 2026-12-01

A execução do navegador e do smoke está concluída com Chromium. A matriz do GitHub Actions registrou 7/7 para o PR #13, com SHA de origem `727e36f`. Os 855 IDs do executor estão consolidados sem duplicatas em `docs/evidence/independent-audit-v05-b1/cobertura.tsv`. Oito contratos independentes passaram e três ampliações pontuais de permissão foram detectadas.

O parecer vigente segue **NÃO APTO para G1 parcial: núcleo**. Para a remediação, Claude Opus deve começar pela equivalência contestada `codigo:11:completude` e pelas validações de esquema nas entradas privilegiadas. Depois amplie as mutações por campo e solicite revisão independente das novas evidências. Os casos concluídos e as pendências de cobertura estão discriminados no checkpoint. REM-004 segue aberto.
