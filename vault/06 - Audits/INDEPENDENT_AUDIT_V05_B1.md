# Auditoria independente v0.5 / B1 — Default Deny

**Estado:** parcial/inconclusivo; **parecer: NÃO APTO nesta execução** para o G1 parcial: núcleo. Este parecer não declara defeito confirmado nem aprova o G1 integral. A campanha autoral inteira e os testes browser obrigatórios não puderam ser concluídos neste ambiente; resultado positivo seria prematuro.

## Resumo e baseline

- Remoto consultado em 2026-12-01: `feature/v0.5-agent-integration` = `727e36f7671686939da66ea6a02844ab5049bcd7`; PR #13 aberto, base `main`, mesmo head.
- Base da auditoria: `7d3bc86d39b704cfa14ae5c4a10fcc5c320dec96`. Branch independente `audit/v0.5-g1-core` criada nesse commit.
- Linux Cloud, Node `v24.22.3`, npm `11.19.1`. `npm ci --cache /tmp/hermes-npm-cache`: passou. Cache fora do HOME foi necessário.
- `npm test`: 352 aprovados, 0 falhas, 0 ignorados nesta execução. O número diverge do checkpoint (350 aprovados, 2 ignorados).
- `npm run test:browser`: não executável com configuração padrão; Playwright tenta canal `msedge`, indisponível. Falha reproduzida nos testes iniciais; execução interrompida para evitar repetir falha de bootstrap. O pacote não alterou a configuração de teste.
- Smoke do workflow `ATLAS_BROWSER_EXECUTABLE=/usr/bin/chromium node scripts/v03-browser-smoke.mjs`: passou.
- Windows, DPAPI, SSD, cifragem de volume, Notion real, B2/B3 não homologados.

## Inspeção e limites

Os documentos requeridos foram lidos a partir do checkout, assim como ADRs, auditorias anteriores e evidências do implementador. A leitura confirma que o pacote define 11 riscos explícitos. Os testes E1 não importam a permission table (verificação de dependência estática), mas foram criados pelo mesmo implementador: independência de autoria não está demonstrada.

Inspecionei esquema, tabela e verificador. O esquema declara 16 coleções; `presets` é vazia e explicitamente negada. A autorização percorre campos alterados, rejeita caminhos aninhados não declarados e carimba autoria no servidor. `SERVER_AUTHORITY` é um símbolo interno. A inspeção estática não substitui prova de todas as rotas, condições e mutações.

## Mutações independentes / equivalências

A execução do executor existente foi iniciada em `/tmp/hermes-audit-mutations`. O executor sequencial altera temporariamente `server/auth/permission-table.mjs`; interrompi-o após aproximadamente 180 casos porque a campanha integral excedia o tempo útil desta sessão. O arquivo foi restaurado do commit de referência e `git status` ficou limpo. O TSV parcial está em `docs/evidence/independent-audit-v05-b1/table-mutations-partial.tsv`; não há resumo final, e estes resultados não podem ser extrapolados para as 855.

As equivalências observadas até a interrupção: transições de decisões já decididas passam pela trava `decisionDecided` com papéis de aprovação; ampliações de snapshots para observador/agente permanecem protegidas pela trava `always` que requer owner/admin. Isso sustenta apenas esses casos. As outras equivalências não foram individualmente reproduzidas; as 21 não ficam confirmadas nesta auditoria.

## Riscos do pacote (estado independente)

| # | Avaliação nesta auditoria |
|---|---|
| 1 carimbo com edição pendente | Parcialmente confirmado como comportamento de cliente descrito; sem impacto de autorização demonstrado. Requer teste de concorrência/recarga próprio. |
| 2 sessões anteriores sem ownerAccount | Modelo e regra permitem que humano escreva, agente não prove propriedade antiga; risco legado confirmado pelo desenho. Migração/compatibilidade não auditada exaustivamente. |
| 3 sessão interrompida não selada | Mudança documentada como deliberada para B2; não homologada aqui. |
| 4 imported → declared por colaborador | A tabela permite; compatibilidade v0.4 confirmada. A decisão de papel não está demonstrada por teste externo independente. |
| 5 exclusão de projeto bloqueada no repositório | Parcialmente confirmado no pacote; comportamento de substituição e impactos precisam teste dedicado. |
| 6 condições são código | Confirmado: `CONDITIONS` implementa a semântica. Campanha completa e cobertura de cada condição pendentes. |
| 7 sync não usa verificador de nested | Confirmado como fronteira privilegiada descrita; exige prova de normalização/validação dos dados importados. Sem teste malformado independente, não resolvido. |
| 8 ampliação por coleção | Confirmado no executor; deixa lacuna potencial para autorização por campo. A campanha parcial não cobriu todos os campos. |
| 9 grupos HTTP condicionados à sobrevivência | Confirmado no executor; adequado a custo, mas não comprova bypass HTTP para cada mutação da tabela. |
| 10 autoria compartilhada E1 | Confirmado. Este auditor é independente, mas a campanha incompleta impede conclusão do controle. |
| 11 REM-004 | Continua aberto e fora do B1, segundo registro. |

## Achados e parecer

**A-01 — Alto, cobertura de auditoria incompleta (processo, não defeito de produto).** Requisitos E1–E3/E2 e pacote exigem browser, campanha completa e avaliação de equivalências. Evidência: o runner browser tenta `msedge` e não inicia; campanha interrompida antes de 855, sem arquivo summary. Impacto: não há base suficiente para atestar Default Deny contra mutações relevantes. Recomendação: repetir em runner Linux configurado com Chrome e reservar tempo para campanha integral; revisar as 21 equivalências com evidência específica.

**A-02 — Médio, validação de dados privilegiados não demonstrada.** ADR-V05-001 exige completude e fronteiras confiáveis; `SERVER_AUTHORITY` ignora o verificador de cliente e o próprio pacote reconhece que sincronização/importação não valida aninhados. Não foi produzido payload explorável nesta auditoria, portanto não classifico como vulnerabilidade confirmada. Recomendação: validar esquema/enums em cada ingestão interna ou documentar e testar validação equivalente anterior ao repositório, com fixtures malformadas.

**A-03 — Médio, confiança insuficiente na matriz E1.** Os testes não importam a tabela, mas foram escritos pelo mesmo autor que escreveu política e implementação. Isso não invalida testes; limita independência. Recomendação: manter casos de abuso derivados diretamente do ADR e acrescentar mutações por campo, propriedade, autoria, sessão e isolamento com expectativas fixas externas.

**Parecer:** NÃO APTO para aprovação do G1 parcial: núcleo até completar as validações pendentes. Não é reprovação definitiva da implementação. Não há achado crítico de exploração confirmado nesta execução.

## Riscos residuais e dependências

R-02, R-04 a R-10 continuam bloqueios conforme registro; R-13 depende da propriedade autenticada em B2/B3. Windows físico, DPAPI, portabilidade SSD, cifragem de volume, conectores Notion reais e funcionalidades B2/B3 permanecem sem homologação. O CI remoto não foi usado como substituto de resultados locais nesta rodada.

## Remediação sugerida ao implementador

1. Disponibilizar configuração Linux com Chrome compatível com o canal configurado e repetir os 37 E2E e smoke.
2. Reexecutar todas as 855 mutações em diretório novo, manter logs e resumo; revisar individualmente cada equivalente com caso concreto.
3. Acrescentar mutações por campo para observer/agent e casos de API contra ingestão privilegiada malformada, autoria, selos, propriedade e cross-project.
4. Aguardar parecer de reauditoria antes de habilitar credenciais reais.
