# Auditoria independente v0.5 / B1 — Default Deny

> A seção inicial registra a rodada publicada em `fab2e56`. A seção **Continuação** traz a avaliação vigente.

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

## Continuação em 2026-12-01

**Parecer vigente para o G1 parcial: núcleo — NÃO APTO.** A-01 está encerrado quanto à execução do navegador e à cobertura dos 855 IDs. A prova exigida pelo ADR-V05-001, item 6, ainda depende da resolução de uma equivalência contestada. A-02 continua como lacuna de evidência para a validação integral de ingestões internas. A-03 foi reduzido com oito testes de contrato independentes e três mutações pontuais detectadas. A evidência segue limitada aos campos e fluxos testados.

| Fonte | Evidência |
|---|---|
| Checkpoint `fab2e56` | 352 aprovados no Linux, smoke Chromium aprovado, 662 IDs de mutação aproveitáveis. |
| Continuação local, implementação `727e36f` | 37 E2E e smoke aprovados com Chromium. Oito contratos próprios aprovados. Três ampliações individuais detectadas, com controle positivo. |
| CI do PR #13, run `46740260960` | Metadados do GitHub confirmam 7/7 jobs e SHA de origem `727e36f7671686939da66ea6a02844ab5049bcd7`. Inclui Chrome e smoke, matriz Linux/Windows e mutações. Os logs detalhados retornaram Forbidden no download. A verificação do CI está limitada aos metadados do run e dos jobs. |
| Campanha consolidada local | 855 IDs distintos, dos quais 834 detectados, 21 rotulados equivalentes pelo executor, zero sobreviventes classificados, zero timeouts e zero inválidas. Foram reexecutados 203 IDs na continuação, com 10 já presentes no checkpoint para completar a rodada das equivalências. |

A diferença entre 352 e 350/2 é compatível com o código. `tests/claude-audit-v030.test.mjs:31,49` marca CLA-AUD-001 e CLA-AUD-002 com `skip: process.platform === 'win32'`. Esses dois testes executam no Linux e são ignorados no Windows, ambiente registrado pelo implementador. O resultado do CI no Windows é evidência complementar da matriz, sem homologação física.

### Onze riscos do pacote

| Nº | Resolução nesta rodada |
|---|---|
| 1 | Confirmado com teste do cliente e transporte simulado. Com edição pendente, o resumo é salvo e a autoria provisória permanece na UI até leitura explícita. O teste de integração do repositório confirmou carimbo e preservação de uma gravação independente. Risco de exibição residual. |
| 2 | Confirmado no verificador. Agente não altera sessão legada sem proprietário. Humanos com escrita continuam regidos pelos selos e permissões comuns. |
| 3 | Confirmado em teste. Agente titular edita sessão interrompida sem `end`. Encerrada é selada. A distinção está prevista no ADR, nota de aplicação 5. |
| 4 | Confirmado. Colaborador reclassifica `imported → declared`. O teste preserva origem e título. O papel dessa reclassificação continua decisão de política. |
| 5 | Confirmado. O repositório rejeita exclusão direta de projeto mesmo com autoridade interna. A mensagem direciona à substituição explícita. |
| 6 | Confirmado. `CONDITIONS` contém a semântica executável das travas. As mutações desses predicados foram detectadas pelo executor. |
| 7 | Confirmado por inspeção. `checkRecord` valida identidade e projeto no caminho incremental. O teste confirmou recusa atômica com projeto divergente. `insertRecords` recebe o estado preparado por substituição e importação, sem aplicar o verificador de permissões. A validação de enum e estrutura aninhada para todas as origens privilegiadas segue sem demonstração. |
| 8 | Confirmado. As ampliações do executor por coleção não medem toda ampliação unitária. A auditoria detectou três alterações independentes para observador em `docs`. |
| 9 | Confirmado. No executor, HTTP e regressões adicionais são condicionais à ausência de detecção pelos grupos iniciais. |
| 10 | Confirmado quanto à autoria do E1 original. Os novos contratos derivam expectativas do ADR e do pacote, sem usar a tabela como oráculo. A tabela é usada apenas para injetar falhas no experimento de sensibilidade. |
| 11 | REM-004 continua aberto. A passagem do E2E nesta rodada não estabelece resolução de uma falha intermitente. |

### Achados vigentes e remediação

- **A-02, médio, lacuna de evidência.** O ADR distingue a confiança na origem da aplicação da tabela. `server/persistence/repository.mjs:152` e `:301` usam caminhos diferentes para gravar. O contrato independente de vínculo diverge dos casos de enum e estrutura aninhada, que seguem sem cobertura suficiente. Opus deve inventariar as validações de normalização, restauração e migração separadamente e verificar rejeição atômica das formas inválidas em cada entrada. Nenhuma vulnerabilidade de ingestão foi confirmada.
- **A-03, médio, cobertura parcial.** A autoria dos testes passou a ser independente para oito contratos. O oráculo de leitura detectou ampliações em `docs.title`, `docs.summary` e `docs.version`. Opus deve estender essa análise a outros campos e papéis, inclusive aos campos que dependem de travas e à identidade vinculada a credencial quando a integração correspondente estiver disponível.
- **A-04, médio, equivalência contestada.** A justificativa de `codigo:11:completude` depende de `dist/domain/schema.mjs:89` e da guarda em `server/auth/permissions.mjs` na criação. A comparação textual dos caminhos não demonstra equivalência de estrutura ou do contrato de recusa. A mutação sobreviveu à suíte existente e recebeu o rótulo predefinido de equivalente. Esta é uma diferença potencial na variante, identificada por inspeção, sem vulnerabilidade confirmada no produto. Opus deve demonstrar a equivalência ou ampliar a cobertura para detectar a retirada da guarda. A revisão individual dos 21 casos está em `docs/evidence/independent-audit-v05-b1/equivalencias.md`.

As condições do G1 integral seguem dependentes de B2/B3, incluindo identidade e propriedade persistidas por credencial, isolamento e autoria no transporte, ausência de escrita livre pelas rotas de agentes e repetição das mutações com o esquema ampliado. Continuam abertos os riscos de exposição remota e as homologações físicas já enumeradas.
