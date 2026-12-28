---
id: ADR-HC-004
title: "Sessões, contexto, evidências, revisão e aprovação"
type: architectural-decision
status: accepted
previous_status: proposed
accepted_at: 2026-12-25
accepted_by: Pedro (Ordem Executiva T2, D1)
direction_approved_at: 2026-12-24
direction_approved_by: Pedro (Plano de Transição v0.2, D-HC04)
supersedes_in_part: [ADR-V05-004]
related_documents: [ADR-V05-001, ADR-HC-002, ADR-HC-003, AUDIT-ARCH-HERMES-T3]
authors: [claude]
created: 2026-12-24
---

# ADR-HC-004 · Sessões, contexto, evidências, revisão e aprovação

> **Aceito em 2026-12-25 (Ordem Executiva T2, D1).** Aceito com as definições vinculantes de canonicalização RFC 8785 (ordenação UTF-16, `trim` + LF, sem NFC), identificação de entregas (`deliveryContentHash` / `deliveryRevision`, porta `DigestPort`), mudanças materiais de folhas e grupos, exceções (`weight` e `dependencies`), regras de aceite e confirmação dos donos nominais de `BY-01..BY-12`. Ver seção `## Definições vinculantes do aceite (2026-12-25, D1)` abaixo. A implementação funcional na T2 permanece condicionada à ratificação do `ADR-HC-003`.

- **Estado:** aceito (o texto original abaixo, incluindo `## Proposto, sem aprovação explícita` e `## Em aberto`, é preservado integralmente como histórico).

## Contexto

No standalone, AgentRun é registro declarado, o Context Builder exporta pacotes e o aceite local não é invalidado pelo servidor quando o conteúdo muda. No T3, threads e runs são reais, podem ser excluídas, revertidas ou movidas, e o log de eventos tem janela limitada.

## Decisão

### Autoridade e sessões

1. **Hermes** manda em nós de trabalho e aceites. **T3** manda em threads e runs. O Hermes guarda referências, sem duplicar conversas.
2. Uma atividade pode ter várias threads e runs, com vínculo principal e referências adicionais.
3. Fim de sessão, commit, teste ou handoff geram **evidência candidata**. Não concluem atividade nem concedem aceite.
4. Evidência guarda cópia própria do que importa (origem, hash, referência temporal, grau) e continua legível se a fonte sumir.

### Contexto

5. Context Builder determinístico, quatro perfis, prévia, consentimento explícito, manifesto com hash e versão, omissões declaradas e redação de segredos.
6. Saída por categoria (DA-02, RF-17): fonte não autorizada não é servida. R-10 tratado antes de dados reais (DA-10).
7. O hash registra o que foi **enviado**, não o que foi lido. Histórico entregue como texto de usuário não é barreira de autoridade.

### Evidência, revisão e aprovação

8. Evidência **declarada**, **importada** e **verificada** são distintas.
9. Execução, revisão, aprovação e bloqueio são independentes.
10. A aprovação registra decisor, **revisão da entrega**, hora, evidências e histórico, e vale só para essa revisão.
11. **Geram nova revisão:** título, descrição, critérios, alterações de escopo e evidências submetidas para aprovação.
    **Não geram:** responsável, prazo, prioridade e tags administrativas.
    Evidência nova fora da submissão gera aviso, sem invalidar.
12. No MVP, corrigir ortografia de campo material **também** gera revisão. Nenhum classificador dispensa revisão.
13. A invalidação em item local é **evolução do Hermes Code**. O standalone não recebe essa regra.

### Execução e conclusão formal

14. **Progresso de execução** é quantitativo e ponderado. **Conclusão formal** é um estado derivado dos requisitos, não um segundo percentual do grupo.
15. Grupo com todas as filhas executadas tem 100% de execução. Aprovação obrigatória pendente ou rejeitada impede a conclusão formal.
16. Aprovação de grupo é configurável e existe só no Hermes Code. Não exigida não significa concedida.
17. A métrica histórica de **conclusão ponderada das atividades** permanece para compatibilidade (duas atividades de pesos 3 e 1, só a menor aprovada: execução 100%, conclusão ponderada 25%). A interface não pode apresentar essa métrica como estado formal do grupo: ela pode marcar 100% com o grupo ainda não concluído.

### Proposto, sem aprovação explícita

- Grupo não concluído não satisfaz dependências e mantém os ancestrais não concluídos.
- Mudança em uma filha após a aprovação do grupo é alteração de escopo e invalida a aprovação do grupo.
- Nova revisão reinicia revisão técnica e aprovação, como faz hoje `resetAcceptance`.

## Justificativa

Um aceite só tem sentido para o conteúdo que o decisor viu. A execução técnica é evidência, não decisão. Separar estado formal de percentual evita ler "100%" como "aprovado".

## Alternativas

| Alternativa | Por que não |
| --- | --- |
| Concluir pela telemetria do T3 | confunde execução com aceite |
| Invalidar só em mudanças "relevantes" julgadas por IA | decisão não determinística |
| Correção administrativa que mantém o aceite | adiada: o plano adotou a regra conservadora |
| Aprovação reduzir o percentual de execução | mistura dimensões |
| Duplicar transcrições no Hermes | duas fontes de verdade |

## Consequências

- Mais invalidações, inclusive por correção pequena.
- A aprovação precisa de revisão canônica e hash.
- Estados antigos sem revisão precisam de regra de importação; nunca inferir aceite.

## Riscos

| Risco | Tratamento |
| --- | --- |
| Fadiga de reaprovação | medir na T3; rever a regra conservadora por ADR |
| Normalização mudar o hash sem mudança de conteúdo | definir forma canônica e testar |
| Agente não ler o briefing anexado (hipótese) | registrar como enviado; homologar em dois provedores |
| Canais fora do briefing vazarem dados | categorias, consentimento; bloquear envio sensível sem controle |
| Evidência perder a fonte | cópia própria dos identificadores e hashes |

## Critérios de validação

1. Contrato da revisão: campos canônicos, normalização, hash e efeito de inclusão, alteração e remoção.
2. Fixtures: 100/25 e 100/100; título, descrição, critério incluído, alterado e removido; campo administrativo; evidência submetida e incidental.
3. Grupo: pendente, rejeitado, aprovado e não exigido, com dependentes.
4. Repetição e alteração concorrente (R2-D) sem duplicar evidência nem avançar aceite.
5. Encerrar sessão não muda aprovação nem conclusão.
6. Briefing demonstrado com Codex e com Claude Code, conforme o acesso existente.
7. Matriz de contornos (BY-01 a BY-12) com responsável e teste, ou aceite explícito, antes da integração ativa.

## Relação com decisões anteriores

| Decisão | Efeito proposto, só após o aceite |
| --- | --- |
| ADR-V05-004, item 4 (Hermes guarda "sessões") | refinado: a execução é do T3; o Hermes guarda referências e fatos de governança |
| ADR-V05-004, demais itens (Notion, vault, sem cliente Notion, documento por referência) | mantidos |
| ADR-V05-001 (selos e históricos escritos pelo servidor) | mantido |
| ADR-V05-002, item 7 (categorias e redação) | mantido |
| `ARCHITECTURE.md`, regra de conclusão de grupo | vale para o standalone; no Hermes Code é substituída pelos itens 14 a 16 |
| `DATA_MODEL.md`, invalidação em itens do GitHub | mantida e estendida no Hermes Code |
| RF-06, RF-09, RF-17 | intenção preservada, adaptada ao compositor e às threads do T3 |

## Em aberto

Forma canônica e hash; o que conta como "alteração de escopo"; se **peso** e dependências geram revisão (não constam de nenhuma das duas listas); se marcar ou desmarcar um critério atendido gera revisão; composição da revisão de um grupo.

## Definições vinculantes do aceite (2026-12-25, D1)

Registradas conforme a Ordem Executiva T2 (`docs/evidence/t1-gov/t2-executive-authorization-2026-12-25.md`), resolvendo os pontos anteriormente listados em `## Proposto, sem aprovação explícita` e `## Em aberto` sem apagar o histórico anterior.

### Canonicalização

- JSON canônico segundo **RFC 8785**.
- Ordenação de chaves por **unidades de código UTF-16**, compatível com `Array.prototype.sort`, **não** por ponto de código Unicode.
- `trim` e normalização de quebras de linha para **LF** nos campos textuais definidos pelo contrato (aplicados antes da serialização).
- **Sem normalização NFC.**
- **Exclusão de campos voláteis.**
- Listas em ordem definida: critérios na ordem do domínio; evidências submetidas e filhas ordenadas por ID.
- **Vetores de teste obrigatórios** para diferenças de Unicode (emoji, `U+FF5E`, acento composto contra decomposto, substituto UTF-16 isolado), espaços nas pontas, quebras de linha (CRLF contra LF), campos ausentes e valores nulos.

### Identificação de entregas

- `deliveryContentHash`: SHA-256 (UTF-8) do conteúdo material canônico.
- `deliveryRevision`: SHA-256 da representação canônica de `{projectId, nodeId, sequence, deliveryContentHash}`.
- **`DigestPort`** confirmada como quarta porta pura do núcleo, ao lado de `ClockPort`, `IdPort` e `HermesRepositoryPort`.

### Mudanças materiais

- **Em folhas:** geram nova revisão mudanças de título, descrição, texto, critérios ou conjunto de evidências submetidas.
- **Em grupos:** geram nova revisão mudanças próprias, inclusão, remoção ou movimentação de filhas, ou mudanças materiais em descendentes.

### Exceções

- `weight` **não** gera nova revisão; recalcula progresso.
- `dependencies` **não** gera nova revisão; reavalia bloqueios e ciclos.

### Aceites

- `criterion.met: false → true` **não** invalida aceite.
- `criterion.met: true → false` **invalida** aprovação e reinicia aceite.
- Grupo não concluído **não** satisfaz dependências.
- Grupo não concluído mantém ancestrais não concluídos.
- Mudança material em filha após aprovação do grupo invalida a aprovação do grupo.
- Nova revisão reinicia revisão técnica e aprovação por `resetAcceptance`.

### Responsáveis nominais de `BY-01..BY-12`

- Confirmados os responsáveis nominais propostos em `docs/evidence/t1-gov/by-bypass-map.md`, preservando o mapeamento documentado sem inventar novos responsáveis.

## Histórico de estado

| Data | Estado | Registro |
| --- | --- | --- |
| 2026-12-24 | proposed | Formalizado a partir do Plano v0.2 e da auditoria |
| 2026-12-25 | accepted | Aceito formalmente por Pedro na Ordem Executiva T2 (`D1`), com definições vinculantes de canonicalização UTF-16 (RFC 8785, `trim` + LF, sem NFC), `deliveryContentHash`/`deliveryRevision` (`DigestPort`), mudanças materiais, exceções, regras de aceite e confirmação de `BY-01..BY-12`. Nota de substituição parcial aplicada em `ADR-V05-004` (apenas Hermes Code; standalone preservado). |

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
