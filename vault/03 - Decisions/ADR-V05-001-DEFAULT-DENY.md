---
id: ADR-V05-001
title: Autorização Default Deny por campo e transição (requisito obrigatório da v0.5)
type: architectural-decision
status: accepted-requirement
authors: [claude-independent-review]
created: 2026-12-01
related_documents: [IND-AUDIT-V04, ADR-V04-002, AUTH-ARCH, HANDOFF-V05, RISKS-V04]
---

# Autorização Default Deny (requisito obrigatório da v0.5)

**Estado:** requisito aceito pelo responsável em 2026-12-01. **Não implementado na v0.4.** A v0.5 não habilita credenciais reais de agentes antes de cumpri-lo.

## Problema

`server/auth/permissions.mjs` é uma lista de regras por coleção em que o padrão, para quem escreve, é **permitir**. Toda brecha de autorização da v0.4 encontrada depois da implementação foi um campo ou transição não classificado: V04-SEC-001 a 004, REM-009, REM-010 e IND-V04-001 a 003 ([[IND-AUDIT-V04]]). Cada coleção ou campo novo nasce liberado até alguém lembrar de classificá-lo. Com credenciais de agente, que escrevem em volume e sem revisão humana a cada envio, esse padrão deixa de ser aceitável.

## Decisão

1. **Negar por padrão.** Uma alteração vinda da interface ou de um agente só é aceita se o par (coleção, campo) e, para campos de estado, a transição (de → para) constarem de uma tabela explícita de permissões por papel. Campo, coleção ou transição ausentes da tabela são recusados para todos os papéis, exceto pela autoridade do servidor (sincronização, importação, restauração).
2. **Tabela única e declarativa**, separada do código de verificação, com o papel mínimo por (coleção, campo, transição) e as condições de selo (registro aprovado, decidido, verificado ou encerrado).
3. **Históricos de atos** (`approvals.history`, `nodes.acceptanceHistory`, eventos de natureza do servidor) só são escritos pelo próprio servidor a partir do ato autenticado, com a conta real como autor, nunca copiados do cliente.
4. **Identidade de agente** amarrada à sessão que criou: um agente só altera `agentRuns` e declarações próprias.
5. **Teste de completude:** um teste percorre a semente e as coleções de `COLLECTIONS` e falha se existir campo sem classificação; outro gera, para cada entrada da tabela, um caso permitido e um negado por papel.
6. **Mutações obrigatórias:** cada regra da tabela entra no conjunto de mutação; remover qualquer entrada deve derrubar um teste.

## Consequências

- Campos novos passam a exigir uma linha na tabela antes de serem editáveis; o custo é deliberado.
- Fluxos legítimos que hoje dependem do padrão permissivo (por exemplo `docs`, `links`, `presets`, verificação simulada) precisam ser declarados.
- A v0.4 permanece com o modelo atual, corrigido nos pontos encontrados; o risco residual está em [[RISKS-V04]].

## Critério de aceite na v0.5

Credenciais reais de agente só são habilitadas quando: (a) a tabela cobre 100% dos campos da semente e das coleções; (b) o teste de completude e o de pares permitido/negado passam no CI da matriz completa; (c) as mutações das regras são todas detectadas; (d) há revisão independente da tabela.
