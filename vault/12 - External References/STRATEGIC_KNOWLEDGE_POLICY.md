---
id: STRATEGIC-POLICY
title: Política de memória estratégica
type: policy
status: superseded
superseded_by: [ADR-V05-004]
---

# Política de memória estratégica

> **Superada por [[ADR-V05-004]] (2026-12-01).** O Notion passou a ser a fonte primária da documentação formal dos projetos, e o vault a memória operacional. O campo `strategic_references` continua aceito pelo índice e serve para referências a documentos formais no Notion, até o B4 da v0.5 revisar o nome. O texto abaixo é preservado como histórico.

A estratégia é Local First, Cloud Optional ([[ADR-LOCAL-FIRST-001]]): o vault Markdown, compatível com o Obsidian, é a memória técnica primária, e o Notion é a memória estratégica.

Registre no vault arquitetura, decisões técnicas, evidências, testes e handoffs. Quando existir uma referência estratégica aprovada, registre título, URL e relação no campo YAML `strategic_references`. Trate a URL como referência externa.

Para uma mudança candidata à consolidação estratégica, registre um resumo explícito e a relação com a fonte oficial. Use o perfil **Consolidação estratégica** na exportação, revise o manifesto e encaminhe o material para atualização autorizada da fonte estratégica.

Em cada execução de agente, consulte o estado do projeto e as Issues existentes, registre decisões duráveis, testes, evidências e bloqueios. Atualize o checkpoint com commit recuperável, próximo passo e estado de publicação conferido. Preserve registros anteriores e descreva o que foi observado e o que foi declarado.
