---
id: STRATEGIC-POLICY
title: Política de memória estratégica
type: policy
---

# Política de memória estratégica

A estratégia é Local First, Cloud Optional ([[ADR-LOCAL-FIRST-001]]): o vault Markdown, compatível com o Obsidian, é a memória técnica primária, e o Notion é a memória estratégica.

Registre no vault arquitetura, decisões técnicas, evidências, testes e handoffs. Quando existir uma referência estratégica aprovada, registre título, URL e relação no campo YAML `strategic_references`. Trate a URL como referência externa.

Para uma mudança candidata à consolidação estratégica, registre um resumo explícito e a relação com a fonte oficial. Use o perfil **Consolidação estratégica** na exportação, revise o manifesto e encaminhe o material para atualização autorizada da fonte estratégica.

Em cada execução de agente, consulte o estado do projeto e as Issues existentes, registre decisões duráveis, testes, evidências e bloqueios. Atualize o checkpoint com commit recuperável, próximo passo e estado de publicação conferido. Preserve registros anteriores e descreva o que foi observado e o que foi declarado.
