---
id: ADR-LOCAL-FIRST-001
title: Local First, Cloud Optional
type: architectural-decision
status: superseded-in-part
superseded_in_part_by: [ADR-V05-004]
previous_status: accepted
authors: [claude]
created: 2026-11-30
related_documents: [STRATEGIC-POLICY, MEMORY-ARCH, SECURITY-V03, HANDOFF-CLA-AUDIT-V030]
---

# Local First, Cloud Optional

> **Substituído em parte por [[ADR-V05-004]] (2026-12-01).** Continuam vigentes o Local First do núcleo, o Obsidian opcional e a ausência de sincronização de conteúdo. Ficam substituídos o papel do Notion como "memória estratégica" e a condição "a API do Notion depois de persistência central e autenticação". O texto original abaixo é preservado como histórico.

## Problema

O roadmap indicava "Notion real" como próximo passo, em conflito com a política do vault, que trata o Notion apenas como referência externa (CLA-AUD-015).

## Alternativas

Sincronizar conteúdo com o Notion exigiria credenciais, resolução de conflitos e persistência central, que não existem. Duplicar a documentação nas duas ferramentas criaria duas fontes da verdade.

## Decisão

- **Memória técnica primária:** Markdown versionado no repositório de cada projeto, compatível com o Obsidian. O Atlas o lê em somente leitura.
- **Memória estratégica:** Notion. O vault registra título, URL e relação em `strategic_references`; o conteúdo não é copiado nem sincronizado.
- **Nuvem opcional:** nenhum serviço externo é necessário para usar o Atlas. A integração com o GitHub continua opcional e somente leitura.
- A API do Notion só será considerada depois de persistência central e autenticação.

## Consequências

A documentação técnica funciona sem rede e acompanha o histórico do Git. A consolidação no Notion é uma atualização manual e autorizada, feita a partir de um resumo exportado e revisado. O Obsidian não é dependência: qualquer editor de Markdown serve.

## Substituição parcial (2026-12-01)

Decisão do proprietário na especificação da v0.5 (Q63–Q66, DA-07), registrada em [[ADR-V05-004]]:

| Trecho deste ADR | Situação |
|---|---|
| Nuvem opcional; nenhum serviço externo necessário para o núcleo | **vigente** |
| Obsidian não é dependência; qualquer editor de Markdown serve | **vigente** |
| Conteúdo do Notion não é copiado nem sincronizado | **vigente** |
| "Memória estratégica: Notion" | **substituído**: o Notion é a fonte primária da **documentação formal** dos projetos (PRD, Design System, especificações, relatórios, materiais visuais), acessada pelas ferramentas dos agentes |
| "Memória técnica primária: Markdown versionado" | **refinado**: o vault é a **memória operacional** (notas, dificuldades, aprendizados, troubleshooting, checkpoints, handoffs); contratos, ADRs técnicos e artefatos de reprodução ficam no repositório |
| "A API do Notion só será considerada depois de persistência central e autenticação" | **substituído**: o Hermes não tem cliente Notion nesta versão, em nenhuma condição |
| Consolidação manual no Notion a partir de resumo exportado | **substituído**: os agentes editam o Notion com os próprios conectores autorizados; o Hermes registra referência e evidência |

Exceção registrada (DA-07): o PRD e a especificação do próprio Hermes permanecem no repositório.
