---
id: ADR-HC-001
title: "Pivot arquitetural, modularidade e destino do standalone"
type: architectural-decision
status: accepted
previous_status: proposed
accepted_at: 2026-12-25
accepted_by: Pedro (Ordem Executiva T2, D1)
direction_approved_at: 2026-12-24
direction_approved_by: Pedro (Plano de Transição v0.2, D-HC01)
supersedes_in_part: [ADR-V05-002]
related_documents: [ADR-HC-002, ADR-HC-003, ADR-HC-004, ADR-HC-005, AUDIT-ARCH-HERMES-T3]
authors: [claude]
created: 2026-12-24
---

# ADR-HC-001 · Pivot arquitetural, modularidade e destino do standalone

> **Aceito em 2026-12-25 (Ordem Executiva T2, D1).** Confirmadas as fronteiras `packages/hermes-core` (domínio puro e independente, com quatro portas puras incluindo `DigestPort`), `packages/contracts` (contratos explícitos por subpath), `apps/server/src/hermes` (integração e adaptadores), continuidade do standalone e separação entre gestão de projetos e orquestração de agentes (o Hermes não é um novo orquestrador concorrente). A implementação funcional na T2 permanece condicionada à ratificação do `ADR-HC-003`. Registro completo em `docs/evidence/t1-gov/t2-executive-authorization-2026-12-25.md`.

- **Estado:** aceito (o texto original abaixo é preservado como histórico).

## Contexto

A v0.5 definiu o Hermes como gestor, não orquestrador, de agentes iniciados externamente (ADR-V05-002). O T3 Code (referência `40c2f88`) já oferece projetos, conversas, provedores, execução, persistência e MCP. Construir o equivalente no Hermes duplicaria esse trabalho. O standalone está na `main` em `2c7aa63`, com o B2 integrado em sandbox e G1 integral e G3 pendentes.

## Decisão

1. **Hermes Code** é um produto integrado: o domínio de gestão e governança do Hermes sobre um fork do T3 Code.
2. **O domínio é independente do runtime.** O núcleo não importa React, Effect, drivers de modelo, `apps/server`, rede, sistema de arquivos nem SQLite. Relógio, IDs e repositório entram por portas tipadas. Deve poder ser usado fora do T3.
3. **Sem segundo orquestrador,** gateway de modelos, autenticação paralela ou proxy de assinaturas. No MVP, o serviço Hermes é interno ao servidor do fork; outro processo não é exigido.
4. **Standalone:** preservado como referência dos comportamentos mantidos e como rota de retorno. Sem data de desligamento. Sem funcionalidades nem regras de negócio novas.
5. **Exceção ao congelamento:** corrigir apenas defeitos reproduzidos que contrariem especificação vigente, com teste que falha antes e passa depois, em escopo autorizado à parte.
6. **B3 standalone suspenso,** sem aprovação de seus gates.

Nomes candidatos, a confirmar: `packages/hermes-core`, `apps/server/src/hermes`, contratos em `packages/contracts`.

## Justificativa

Reaproveitar execução e interface concentra o esforço na governança, que é o que o Hermes tem de próprio. Um núcleo sem dependência do runtime limita o custo de um upstream em movimento e mantém aberta a saída.

## Alternativas

| Alternativa | Por que não agora |
| --- | --- |
| Manter o standalone com MCP (plano da v0.5) | reconstrói execução, sessões e interface |
| Biblioteca ou extensão sem fork | não há mecanismo de extensão verificado no T3 |
| Processo auxiliar (sidecar) mínimo | continua opção de saída; exige segundo processo e integração |
| Transplantar o servidor do Hermes para o fork | cria segundo backend, login e persistência paralelos |

## Consequências

- Duas bases coexistem, com manutenção limitada no standalone.
- Servidor, login, credenciais `hag_`, `agents/v1`, ponte, CLI e interface Atlas não são transplantados (categoria X da matriz de paridade, ver ADR-HC-005). Código e histórico permanecem.
- Testes de arquitetura passam a proteger as fronteiras do núcleo.
- As ressalvas RB2-R01 a R10 e os gates G1 e G3 continuam valendo para o standalone. Trocar de stack não os resolve.

## Riscos

| Risco | Tratamento |
| --- | --- |
| O domínio acabar acoplado ao T3 | portas e testes de arquitetura; revisão a cada vertical |
| Perder comportamento na portagem | matriz de paridade e testes de equivalência |
| Dupla manutenção crescer | exceção restrita a defeitos reproduzidos |
| Upstream tornar o fork inviável | critérios de suspensão do ADR-HC-005 |

## Critérios de validação

1. O núcleo compila e é testado sem importar nada do T3 (verificação automatizada).
2. Cada linha da matriz de paridade tem categoria e evidência de saída definidas.
3. Toda API, CLI ou ponte não portada consta como X neste ADR ou em ADR própria.
4. Plano de retorno ao standalone descrito: dados preservados e módulo desativável.
5. Fork e standalone usam dados e perfis isolados durante os testes.

## Relação com decisões anteriores

| Decisão | Efeito proposto, só após o aceite |
| --- | --- |
| ADR-V05-002, item 1 (não iniciar processos de clientes) | substituído **no Hermes Code**: o runtime do T3 inicia os agentes; o domínio Hermes continua sem orquestrar |
| ADR-V05-002, itens 2, 3, 5 e 6 (`agents/v1`, MCP stdio, fila, ferramentas) | não implementados no MVP; MCP futuro é opcional e exige ADR |
| ADR-V05-002, item 4 (fronteiras HTTP da API de agentes) | sem objeto no MVP; tratado no ADR-HC-002 |
| ADR-V05-002, itens 7 e 8 (categorias de saída, versionamento) | mantidos (ADR-HC-004 e ADR-HC-005) |
| ADR-V05-002 no standalone | continua como registro; sua execução (B3) está suspensa |
| ADR-LOCAL-FIRST-001, ADR-GIT-001, ADR-MEMORY-001 | mantidos para os adaptadores de memória e Git |

Os ADRs anteriores não foram editados. As notas de substituição entram no aceite (ver `HC_ADRS.md`).

## Histórico de estado

| Data | Estado | Registro |
| --- | --- | --- |
| 2026-12-24 | proposed | Formalizado a partir do Plano v0.2 e da auditoria |
| 2026-12-25 | accepted | Aceito formalmente por Pedro na Ordem Executiva T2 (`D1`), confirmando `packages/hermes-core` (com `DigestPort`), `packages/contracts`, `apps/server/src/hermes`, continuidade do standalone e separação gestão × orquestração. Nota de substituição parcial aplicada em `ADR-V05-002` (apenas Hermes Code; standalone preservado). |

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
