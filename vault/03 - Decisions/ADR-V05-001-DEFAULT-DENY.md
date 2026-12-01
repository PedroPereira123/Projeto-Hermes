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

## Nota de aplicação (2026-12-01, não altera a decisão)

**Registro:** 2026-12-01, a partir de DA-03 e dos achados A-06, A-15 e A-16 da auditoria. Este texto entra no ADR-V05-001 como seção datada. Ele **restringe** a forma de cumprir o ADR e não relaxa nenhum item.

1. **Sem exceção por origem.** A exceção "autoridade do servidor (sincronização, importação, restauração)" do item 1 é implementada como lista fechada de origens internas, que nunca são alcançáveis por requisição HTTP de cliente. Hoje `if (origin !== 'ui') return` em `server/auth/permissions.mjs` libera qualquer origem diferente de `ui`. Isso é substituído, e um teste chama a API de agentes com outras origens. A remoção da lista entra no conjunto de mutações.
2. **Completude por esquema declarado.** O teste do item 5 percorre um esquema declarado de todas as coleções de `COLLECTIONS`, além da semente. Medição S3: `syncRuns`, `connections` e `presets` estão vazias na semente, de modo que um teste baseado só nela passaria em vão. São 149 campos de primeiro nível na semente, e 71 deles não são citados nas regras atuais.
3. **Transições a partir dos enums do domínio** (`dist/domain/states.mjs` e equivalentes), não dos valores observados na semente, que mostra só 49 valores.
4. **"Credencial real"** é qualquer credencial de agente emitida em instância que contenha dados não fictícios. Antes do G1 são permitidas: instância de sandbox com `ATLAS_DATA_DIR` isolado, só dados da semente demonstrativa ou sintéticos, e tokens descartáveis. Clientes reais (Claude Code, Codex) podem ser usados contra essa sandbox.
5. **Propriedade de AgentRun.** O item 4 implica: (a) `agent` derivado da conta autenticada; (b) selo apenas na sessão encerrada; (c) registros de supervisão como registros próprios, nunca edição da sessão alheia.
6. **Bloqueadores do G1 (DA-03):** R-01, R-03 e R-13, fechados com teste. R-02 bloqueia o piloto com escrita no vault. R-10 bloqueia o uso de dados reais por agentes e é tratado antes dele (DA-10).
