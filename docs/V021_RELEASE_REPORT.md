# Relatório de release · v0.2.1

Base local para uso e desenvolvimento. **Não está pronta para publicação na internet.**

## Resumo
A v0.2.1 completa a leitura do GitHub, corrige defeitos de reconciliação (um deles fazia o estado parecer perdido), fecha lacunas de interface e passa a ter testes de navegador. Continua local, sem escrita no GitHub e sem Notion real.

## Problemas e correções
28 itens na [auditoria](V021_AUDIT.md): 27 corrigidos e 1 medido, mas não resolvido (H01, espaço do `localStorage`). O mais grave, S01: um campo do Project chamado `target`, `doc` ou `p` fazia o estado salvo ser tratado como corrompido ao recarregar.

## Funcionalidades acrescentadas
Ver [CHANGELOG](../CHANGELOG.md).

## Decisões
ADR-002 (consulta GraphQL consolidada) e ADR-003 (Playwright com navegador instalado), em [ARCHITECTURE](../ARCHITECTURE.md). Outras: aceite invalidado preserva histórico; itens inativos saem do progresso; dependência interna segue exigindo revisão, e a externa usa o estado da Issue; sem GitHub App, banco ou webhooks.

## Segurança
Validação de `Host` também em demo local; lista opcional de repositórios (aplicada a itens, pais, bloqueios, PRs e commits, depois da consulta); remoção de padrões de credenciais no contexto exportado; checagem de identificadores restrita ao modelo. O token configurado foi procurado nos arquivos versionáveis e em todo o histórico do Git, sem ocorrências; `.env` não é rastreado. Não houve auditoria independente.

## Testes
Antes: 74 em Node. Depois: 114 em Node e 21 de navegador. Detalhes e o que foi real ou sintético em [TEST_REPORT](../TEST_REPORT.md).

## Desempenho (sintético, `npm run bench`)
Node 26.13.1, Windows 10, i3-6006U, 4 GB. Medianas em ms; renderização é a geração do HTML em Node, **sem** o tempo de layout do navegador. Uma execução; os valores oscilam entre execuções.

| Nós | Normalização | Importação | Ressincronização | Progresso | Ações | Roadmap | Árvore | Portfólio | Salvar | Estado | Heap (aprox.) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 100 | 0,2 | 46 | 39 | 0,8 | 3,5 | 14 | 9 | 87 | 7 | 401 KB | 12 MB |
| 500 | 1,4 | 113 | 125 | 1,8 | 7,6 | 50 | 45 | 94 | 21 | 1.266 KB | 27 MB |
| 1.000 | 2,2 | 334 | 450 | 2,2 | 11 | 85 | 82 | 94 | 30 | 2.354 KB | 34 MB |

Antes das otimizações, com 1.000 nós: ações 184 ms, árvore 887 ms, roadmap 417 ms. A "normalização" medida é o filtro de repositórios no servidor. A API real não recebeu teste de carga: com 6 itens, a consulta custou 2 pontos.

## Estado da integração GitHub
Somente leitura. Verificada com a API real por domínio, servidor e interface **nos casos presentes no Project de teste**. Os demais casos têm só fixtures. **A homologação real completa está pendente.**

## Limitações
- O estado fica no navegador, sem criptografia e com espaço limitado; é salvo por inteiro, e duas abas podem sobrescrever uma à outra.
- Sem autenticação de usuários, fila de conflitos, GitHub App ou webhooks.
- A atualização automática depende da página aberta e do servidor local.
- Limites por item e PRs apenas citados: ver GITHUB_INTEGRATION.md.
- Não há tela para criar documentos ou registrar AgentRun; marcos não têm fluxo de aprovação local.
- O minimapa marca execução de agente (hoje, só registros demonstrativos); em projetos do GitHub não há um marcador de "etapa operacional atual" além do estado de cada segmento.
- Filtro de acesso por documento existe no domínio, sem usuários na interface.
- Duplicidade no contexto: só parágrafos iguais após normalização.

## Pendências de homologação
Lista em "Não testado com dados reais" no TEST_REPORT. Procedimento simplificado: acrescente ao Project de teste uma Issue com descrição, um PR que a encerre, um commit citando outra, um campo numérico e um de iteração; depois abra Integrações → Sincronizar agora e confira o detalhe de cada item.

## Branch, commits e push
Branch `release/v0.2.1-stabilization`, a partir de `62598fd`. Commits: `78da9d4`, `d7a8da9`, `1bd6b19`, `cb58639`, `3f5afca`, `8ee817d` e o commit de documentação e versão. O último commit é o topo da branch (`git log -1`). A branch é enviada a `origin`; **não houve merge na main**. Descrição para o Pull Request: [PR_V021.md](PR_V021.md).

## Como executar
```sh
npm start              # demo em http://127.0.0.1:8000
npm run start:env      # lê o .env (readonly se configurado)
npm test
npm install && npm run test:browser
npm run bench
```
Quem já importou um Project na v0.2 deve usar "Sincronizar agora" para preencher os dados novos. Essa primeira sincronização não invalida aceites antigos, porque não há texto anterior para comparar.

## Próximos passos para a v0.3
Ver [HANDOFF_V03](HANDOFF_V03.md). Primeiro a decisão de persistência; depois o Notion somente leitura.
