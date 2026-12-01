# Integração com o Notion

**Estado:** simulada. Nenhuma API do Notion é chamada e não há credencial.

**Estratégia a partir da v0.5 (2026-12-01, `vault/03 - Decisions/ADR-V05-004-SOURCES-OF-TRUTH.md`):**
- o Notion é a fonte primária da documentação formal dos projetos;
- os agentes o consultam e editam com os próprios conectores autorizados;
- o Hermes guarda só referências, observações declaradas e evidências;
- o Hermes **não** terá cliente Notion.

**Até a v0.4 (Local First, Cloud Optional):** o Notion é a memória estratégica; o vault guarda apenas referências por link, sem sincronização de conteúdo. A API do Notion só será considerada depois de persistência central e autenticação (preparadas na v0.4, ainda não homologadas para uso remoto; nenhuma integração com o Notion foi acrescentada).

## Contrato (`server/notion/provider.mjs`)

**Obsoleto a partir da v0.5:** o `RealNotionProvider` não será implementado, e `syncDocument` (cópia de conteúdo) contraria o ADR-V05-004. O mock permanece como demonstração até o B4. O texto abaixo é preservado como histórico.

`listPages`, `getPage`, `getProperties`, `getBlocks` (paginado), `listChildPages`, `getReferences`, `getUpdateMetadata`, `syncDocument` e `linkPage`.

`MockNotionProvider` opera sobre os documentos fictícios e aplica um filtro de acesso. Página sem acesso e página inexistente respondem igual. `RealNotionProvider` rejeita tudo com `not_implemented`. Não há rotas HTTP para o Notion; a tela de integrações usa uma verificação simulada local.

## Requisitos para uma implementação futura (sem versão planejada)

Consultar https://developers.notion.com/ antes de codificar (não foi consultado nesta versão). Manter o token no servidor; referenciar páginas por ID estável; percorrer toda a paginação de blocos; converter blocos em Markdown sem executar HTML; marcar blocos não suportados como indisponíveis; não inventar revisões; aplicar o mesmo escopo de acesso na biblioteca e no Context Builder.

## Vínculos entre fontes

`links` relaciona nó, referência do GitHub, página, documento, decisão e evidência por identificadores, nunca por título. Desde a v0.2.1, vínculos podem ser criados e removidos na aba Documentos da etapa. Uma referência do Notion é guardada com `notionContent: not_retrieved`: o conteúdo não é buscado.

Conteúdo de páginas é dado, nunca instrução para agentes.
