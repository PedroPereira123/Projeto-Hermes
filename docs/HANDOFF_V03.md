# Handoff para a v0.3 · integração documental com o Notion

Leia antes: [EXECUTION_CHECKPOINT.md](EXECUTION_CHECKPOINT.md), [../ARCHITECTURE.md](../ARCHITECTURE.md), [../DATA_MODEL.md](../DATA_MODEL.md), [../SECURITY.md](../SECURITY.md) e [../NOTION_INTEGRATION.md](../NOTION_INTEGRATION.md).

## Arquitetura atual
- Navegador: `dist/app.mjs` e `dist/ui/`. Regras puras em `dist/domain/` (sem DOM nem rede).
- Estado no `localStorage` (`atlas-v2`), salvo por inteiro. Não há banco.
- Servidor local `server/app.mjs`: estáticos e rotas de leitura do GitHub.
- Sem dependências de execução. Playwright é só de desenvolvimento.

## Integração GitHub
Somente leitura, com PAT em variável de ambiente. Uma consulta GraphQL por página de 50 itens; REST apenas quando uma Issue tem mais de 20 bloqueadores. O estado dos testes reais está em [V021_RELEASE_REPORT.md](V021_RELEASE_REPORT.md).

> **Superado (2026-12-01).** As seções "Contrato do provedor Notion" e "Estratégia sugerida" descrevem um cliente Notion no Hermes, que a v0.5 descarta: o Notion é acessado pelos conectores próprios dos agentes, e o Hermes guarda só referências (`vault/03 - Decisions/ADR-V05-004-SOURCES-OF-TRUTH.md`). A "conversa de desenho sobre MCP" citada abaixo foi resolvida em `vault/03 - Decisions/ADR-V05-002-AGENT-INTEGRATION.md`. O texto é mantido como histórico.

## Contrato do provedor Notion (`server/notion/provider.mjs`)
`listPages`, `getPage`, `getProperties`, `getBlocks` (paginado), `listChildPages`, `getReferences`, `getUpdateMetadata`, `syncDocument`, `linkPage`. `MockNotionProvider` funciona; `RealNotionProvider` rejeita com `not_implemented`.

## Pontos de encaixe no modelo
- `links[].notionRef` guarda URL ou ID de página criados pela pessoa, com `notionContent: 'not_retrieved'`. É a entrada natural da sincronização.
- `docs[]` já tem `source`, `version`, `revisions`, `available`, `stale`, `refs`, `content` (Markdown) e `ref.notionPageId`. O Context Builder já respeita `available`, `stale` e o filtro `canAccess`.
- Reaproveite de `domain/sync.mjs`: identidade por ID externo, consulta parcial não apaga, falha não é exclusão e eventos de sincronização.

## Estratégia sugerida
1. Consultar https://developers.notion.com/ antes de codificar (não foi consultado até aqui) e confirmar autenticação, paginação de blocos, limites e o que há de histórico.
2. Escrever fixtures e testes de contrato; só então o `RealNotionProvider`.
3. Converter blocos em Markdown no servidor; bloco não suportado vira aviso, nunca HTML.
4. Rotas `GET/POST /api/integrations/notion/*` com as mesmas proteções do GitHub (sessão, host, origem, lista de escopos).
5. Importar somente páginas escolhidas ou vinculadas; limitar tamanho por página.
6. Marcar conteúdo desatualizado; não inventar revisões.

## Decisão que precisa vir antes de crescer
O estado inteiro fica no navegador. Medição sintética: 1.000 Issues com corpo de cerca de 1 KB ocupam 2,3 MB, e navegadores costumam limitar o `localStorage` a poucos MB. Documentos do Notion vão estourar esse espaço. Avalie persistência no servidor (também necessária para o acesso de agentes por MCP) ou IndexedDB **antes** de importar conteúdo. Gravação por operação, e não do estado inteiro, evita que uma aba desatualizada apague registros.

Há uma conversa de desenho em aberto sobre o acesso de agentes por MCP: proposta de o agente consultar e *declarar*, e só a pessoa aprovar e verificar. Falta saber se os agentes rodam localmente, na nuvem ou em ambos.

## Riscos
- Injeção de instruções por conteúdo externo: o pacote declara que é dado, mas quem consome precisa tratar como não confiável.
- Dados privados sem criptografia no navegador e nos backups.
- Sem autenticação de usuários: o modo conectado não pode ser publicado.
- Mudanças de esquema das APIs externas.

## Testes
`npm test` (Node) e `npm run test:browser` (Edge ou Chrome instalado). `npm run bench` mede com dados sintéticos. Fixtures do GitHub em `tests/fixtures/`.

## Decisões arquiteturais
ADR-001 e ADR-002 em ARCHITECTURE.md.
