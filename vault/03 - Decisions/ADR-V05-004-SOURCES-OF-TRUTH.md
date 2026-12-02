---
id: ADR-V05-004
title: "Fontes de verdade: documentação formal, memória operacional e núcleo"
type: architectural-decision
status: accepted
previous_status: proposed
accepted_at: 2026-12-01
accepted_by: proprietário (merge do PR #12, gate G0, commit 7d3bc86)
supersedes_in_part: [ADR-LOCAL-FIRST-001]
related_documents: [ADR-LOCAL-FIRST-001, STRATEGIC-POLICY, PRD-V05, AGENT-INT-ARCH]
authors: [claude]
created: 2026-12-01
---

# ADR-V05-004 · Fontes de verdade: documentação formal, memória operacional e núcleo

- **Estado:** proposto como **sucessor parcial** do ADR-LOCAL-FIRST-001.
- **Origem:** Q14, Q21, Q30–Q37, Q52, Q60–Q61, Q63–Q66, DA-06, DA-07. Auditoria A-03, A-10.

**Problema.** O ADR-LOCAL-FIRST-001 trata o Notion como "memória estratégica" e condiciona a API do Notion a "persistência central e autenticação". Essa condição foi cumprida na v0.4, o que hoje abriria a porta a um cliente Notion vedado pela Q21/Q63. O código e a semente mantêm um contrato `NotionProvider.syncDocument` que copia conteúdo, e `docs[]` com `source: 'Notion'` e `content` Markdown.

**Decisão.**
1. **Notion** é a fonte primária da documentação formal dos projetos (PRD, Design System, especificações, relatórios e materiais visuais).
2. **Vault Obsidian/Markdown** é a memória operacional.
3. **Repositório:** código, contratos, ADRs técnicos e artefatos de reprodução.
4. **Hermes:** estado operacional, permissões, evidências, sessões e relações.
5. **Sem cliente Notion no Hermes, em qualquer condição desta versão.** Os agentes usam os próprios conectores. O Hermes mantém referência, observação temporal declarada e evidência, nunca cópia canônica.
6. **Documento por referência:** novo tipo no domínio, sem `content` canônico, com `ref`, `observedAt`, `declaredBy` e estado declarado ou verificado. O Context Builder emite referência e instrução de consulta.
7. **Conhecimento institucional:** projeto institucional com associação explícita; promoção = novo registro sanitizado, aprovado por humano.
8. **Skills:** propostas pelo supervisor, aprovadas por humano e versionadas no repositório ou na memória do projeto. O Hermes referencia; skill não é autorização.
9. **Retenção** configurável por categoria; nunca expurga histórico de atos nem registros selados (DA-06).
10. **Exceção registrada (DA-07):** o PRD e a especificação do próprio Hermes permanecem no repositório.
11. **Vault:** o Hermes não escreve conteúdo no vault. A criação da estrutura inicial (`INDEX.md` e pastas), hoje feita por `server/memory/api.mjs`, fica restrita a ação explícita do proprietário pela interface, registrada como exceção, ou é removida no B4.

**Alternativas.** Sincronização integral Notion–vault; integração Notion própria do Hermes; manter o Notion exclusivamente estratégico.

**Razão.** Aproveitar os conectores autorizados dos agentes e a organização visual do Notion; preservar a portabilidade e o versionamento local da memória; evitar cliente adicional, duplicação canônica e dependência de nuvem no núcleo.

**Consequências.**
- O Notion depende de rede para consulta atual.
- Cada cliente configura e homologa a própria conexão (EXT-01).
- O acesso externo não é controlado pelo Hermes.
- A classificação de documentos híbridos segue a tabela do PRD.

**Substitui (em parte) e torna obsoletos:**

| Documento | Efeito |
|---|---|
| ADR-LOCAL-FIRST-001 | `superseded-in-part`. Continuam vigentes Local First do núcleo, Obsidian opcional e "sem sincronização de conteúdo". Ficam substituídos "Notion = memória estratégica" e "a API do Notion depois de persistência e autenticação" |
| STRATEGIC_KNOWLEDGE_POLICY | superada; recebe nota apontando para este ADR |
| NOTION_INTEGRATION.md | estratégia de importação por API superada |
| `docs/HANDOFF_V03.md`, seções "Contrato do provedor Notion" e "Estratégia sugerida" | superadas; preservadas como histórico |
| `server/notion/provider.mjs` (`RealNotionProvider`, `syncDocument`) | contrato obsoleto; o mock fica como demonstração até a remoção, no B4 |
| DATA_MODEL ("Notion (memória estratégica)") e ROADMAP (linhas 6, 9 e 21) | redação atualizada no B0 |

## Histórico de estado

| Data | Estado | Registro |
|---|---|---|
| 2026-12-01 | proposed | Registrado pelo B0 (PR #12) |
| 2026-12-01 | accepted | Aceito pelo proprietário com o merge do PR #12 (G0, `7d3bc86`); CI pós-merge 6/6. Texto da decisão inalterado. |
