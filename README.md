# Project Atlas (Projeto Hermes)

Gestão de projetos para trabalho conduzido por agentes de IA: o humano dirige, supervisiona e decide. A interface é em português brasileiro. O objetivo do repositório continua sendo rastrear e documentar outros projetos.

Versão 0.4.0, **em preparação** (não integrada à `main`): persistência central, contas, controle de concorrência e ponte local. Veja o [relatório da 0.4](vault/11%20-%20Releases/RELEASE_REPORT_V04.md). A última versão integrada é a 0.3.2 (`9e12b6c`); a tag `v0.3.2` está preparada e aguarda autorização para ser publicada. **Não é um sistema pronto para ser publicado na internet.** Os quatro projetos iniciais (Atlas ERP, Orion, Alexandria e Horizon) são **fictícios**. Nenhum agente real está conectado.

## Executar

Requer Node.js 22.13 ou superior ([por quê](vault/03%20-%20Decisions/ADR-V04-009-NODE.md)); o CI testa 22.13.0, 24 e 26 no Linux, e 22.13.0 e 24 no Windows. No Node 22 o SQLite embutido emite um aviso de recurso experimental. Instale as dependências com `npm ci`; o Playwright é só de desenvolvimento.

```sh
npm start        # http://127.0.0.1:8000, com persistência central em ~/.hermes
npm test
```

No primeiro acesso, informe o **código de configuração** impresso no terminal e crie a conta proprietária. Depois escolha entre migrar os dados deste navegador, importar um backup ou carregar a demonstração. Os dados antigos do navegador não são apagados.

Para o modo anterior, só no navegador, defina `ATLAS_PERSISTENCE=off`. Manutenção, com o servidor parado para restaurar: `npm run hermes -- backup | restore <arquivo> | reset-password <usuário>`. Para ler repositórios pela ponte local: gere um código em Infraestrutura e use `npm run bridge -- pair <url> <código>` e `npm run bridge -- run` (veja a [arquitetura da ponte](vault/02%20-%20Architecture/LOCAL_BRIDGE_ARCHITECTURE.md)).

O CI do GitHub Actions roda em Pull Requests e na `main`, sem credenciais. Para os testes de navegador: `npm install` e `npm run test:browser` (usa o Edge instalado; `ATLAS_BROWSER=chrome` troca). `npm run bench` mede com dados sintéticos.

Só para a demonstração, um servidor estático também funciona: `python -m http.server 8000 --directory dist`. Sem o servidor Node não há conexão com o GitHub.

Para ler Projects reais, siga [GITHUB_INTEGRATION.md](GITHUB_INTEGRATION.md) e use `npm run start:env`.

## O que há

- **Navegação:** minimapa hierárquico, anterior/próxima/pai, roadmap segmentado, árvore, dependências, mapa geral e modo Focus.
- **Operações:** execução, revisão, aprovação e bloqueio independentes; próximas ações explicadas; evidências declaradas, importadas ou verificadas; central de aprovações.
- **Memória:** 96 documentos fictícios, biblioteca com filtros, modo de leitura, linhagem de decisões, linha do tempo e checkpoints.
- **Registros locais:** solicitações, decisões, vínculos, critérios e evidências, sem escrever em sistemas externos.
- **Contexto:** Context Builder com quatro perfis e exportação em Markdown, JSON, manifesto e ZIP.
- **Atlas Memory e Branch Intelligence:** vault Markdown local autorizado por projeto, comparação entre referências Git e contexto de revisão com proveniência. Veja a seção abaixo.
- **Integrações:** importação do GitHub em somente leitura, com modo demonstrativo e resultados de CI como evidência importada. Notion apenas simulado.
- **Infraestrutura (v0.4):** estado em SQLite, contas e papéis por projeto, sessões revogáveis, versão por registro com conflitos explícitos, migração com prévia, backup verificado e Hermes Local Bridge somente leitura.

## Percurso de demonstração

1. Atlas ERP → Roadmap → Planejamento → PRD → Entrevista de requisitos → Rodada 01 → Q01. Acompanhe os níveis no minimapa.
2. Em Design → Biblioteca de componentes, abra o modo Focus.
3. Em Aprovações, decida com justificativa e confira a Linha do tempo.
4. No Context Builder, troque de perfil e reduza o limite para ver o que é omitido.
5. Em Integrações, abra o assistente, use a demonstração e importe. Repita: nada é duplicado.

## Estratégia de memória: Local First, Cloud Optional

O Markdown versionado de cada projeto (compatível com o Obsidian) é a **memória técnica primária**. O Notion é a **memória estratégica**: o vault guarda só referências por link, sem copiar nem sincronizar conteúdo. Nenhum serviço em nuvem é necessário para usar o Atlas. Veja a [decisão registrada](vault/03%20-%20Decisions/ADR-LOCAL-FIRST-001.md).

## Vault local e comparação Git

Veja [Atlas Memory e Branch Intelligence](vault/00%20-%20Overview/ATLAS_MEMORY_V03.md) para autorizar o vault e consultar revisões.

## Limitações

O servidor só atende em endereço local: **celular e outros computadores não acessam** o Hermes, e a ponte foi testada apenas em conexão local. Não há TLS, segundo fator, adaptador PostgreSQL nem revisão de segurança independente. No modo do navegador continua valendo a última gravação. A leitura real do GitHub foi homologada só em parte, e as consultas novas da 0.4 não foram validadas na API real. Riscos e pendências no [relatório da 0.4](vault/11%20-%20Releases/RELEASE_REPORT_V04.md) e na [revisão de segurança](vault/06%20-%20Audits/SECURITY_REVIEW_V04.md). Os arquivos [IMPLEMENTATION_REPORT.md](IMPLEMENTATION_REPORT.md) e [TEST_REPORT.md](TEST_REPORT.md) são registros históricos.
