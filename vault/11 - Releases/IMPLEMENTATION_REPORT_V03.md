---
id: REPORT-V03
title: Relatório de implementação da v0.3
type: release
status: released
related_documents: [TEST-V03, INTEGRATION-V03, CP-HERMES-V03]
---

# Relatório de implementação da v0.3

O Atlas passou a associar raízes Markdown autorizadas por projeto e consultar alterações entre referências Git locais. A biblioteca indexa YAML, Markdown, links, backlinks e vínculos de Issues. Branch Intelligence exibe estado, referências e worktrees, compara snapshots e contribuições, e permite investigar diffs de código e documentos. Contextos de revisão são exportáveis em Markdown, JSON, manifesto e ZIP.

O serviço usa sessão local e uma lista de raízes autorizadas pelo operador. A demonstração existente continua disponível na área Documentação. Arquivos de longo prazo permanecem em Markdown e revisões históricas usam objetos Git. Notion é representado por referências externas.

## Limites da versão

- A visualização de relações documentais é orientada pela nota e pelo painel de relações. A topologia Git é apresentada por seus vínculos entre commits.
- Mermaid e anexos aparecem como código ou referência. O diff de código é unificado. O leitor alterna as versões documentais.
- As abas temáticas usam o tipo do frontmatter em alterações das raízes autorizadas, até o limite de consulta, e convenções de caminhos. O detalhe usa frontmatter e texto das duas revisões. Contradições conceituais dependem de revisão.
- O Context Builder abre o fluxo por revisão na biblioteca. Os perfis compartilham a seleção de notas e o formato de proveniência.
- A leitura remota e o acesso a Notion ficam fora deste incremento. A referência remota exibida vem da cópia Git local.
- A integração com a estabilização seguiu [[INTEGRATION-V03]], com testes conjuntos, e foi publicada como versão 0.3.0.
