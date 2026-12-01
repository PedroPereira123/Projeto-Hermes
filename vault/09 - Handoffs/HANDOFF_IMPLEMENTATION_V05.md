---
id: HANDOFF-IMPL-V05
title: "Handoff de implementação da v0.5 (após a auditoria documental)"
type: handoff
status: active
related_documents: [HANDOFF-V05, DOC-AUDIT-V05, PLAN-V05, PLAN-V05-B1, CP-V05-B0]
authors: [claude]
created: 2026-12-01
---

# Handoff — implementação da v0.5 (após a auditoria documental)

**Data:** 2026-12-01. **Destinatário:** o agente que executar o B0 e os blocos seguintes, **somente depois** da autorização explícita do proprietário para cada bloco.

Este pacote não autoriza programação funcional, merge, tag, escrita externa nem exposição remota. Ninguém deve pedir credenciais em conversa. Nenhum dado empresarial pode ser usado sem as autorizações de categoria (DA-02).

## Estado verificado

**Repositório**
- `main` = `9d497f2` (PR #11, só documentação).
- Tag `v0.4.0`: anotada e publicada no remoto, apontando para `cdbff56` (merge do PR #10).
- CI 6/6 em `cdbff56` (run 46689071472) e em `9d497f2` (run 46692195732).

**Homologação local da v0.4: encerrada.** Registrada em `a9b8b59` e no RELEASE_REPORT_V04, e reexecutada na auditoria em `9d497f2` (Windows 10, Node 26.13.1):
- `npm test`: 303 testes, 301 aprovados, 2 pulados, 0 falhas;
- navegador: 37/37.

**Pendências herdadas**
- REM-004 continua aberto.
- A tag `v0.3.2` continua só local, à espera de autorização (fora da v0.5).

**Documentação**
- O `HANDOFF_V03` existe em `docs/HANDOFF_V03.md`. A estratégia Notion por API descrita nele está superada pelo ADR-V05-004.
- A especificação foi auditada (parecer: **apta com ressalvas**, ver [[DOC-AUDIT-V05|PARECER_AUDITORIA_V05.md]]).
- O proprietário decidiu DA-01 a DA-10 ([[INTERVIEW_V05|entrevista, adendos]]).
- Os testes de viabilidade S1 (MCP stdio), S2 (segredo e cifragem) e S3 (inventário Default Deny) foram executados em sandbox. Situação de cada homologação em [[HOMOLOG-V05]].
- **B0 executado** na branch `docs/v0.5-especificacao` ([[CP-V05-B0]]). Aguarda revisão e merge do proprietário (G0). O B1 depende de autorização separada; o plano de execução está em [[PLAN-V05-B1]].

## Leitura obrigatória, nesta ordem

1. [[DOC-AUDIT-V05|PARECER_AUDITORIA_V05.md]]: achados, decisões, evidências dos testes de viabilidade e limites.
2. [[PRD-V05|PRD_V05.md]], incluindo o Anexo A (rastreabilidade).
3. [[ADRS-V05|V05_ADRS.md]]: ADR-V05-002 a 005 e a nota de aplicação ao ADR-V05-001.
4. [[AGENT-INT-ARCH|AGENT_INTEGRATION_ARCHITECTURE.md]], especialmente a tabela "Pontos do código atual que mudam".
5. [[ACCEPT-V05|V05_ACCEPTANCE_CRITERIA.md]]: gates G1 e do piloto, definição de credencial real, classificação de riscos.
6. [[PLAN-V05|V05_IMPLEMENTATION_PLAN.md]]: blocos B0–B7 e gates G0–G4.
7. [[INTERVIEW_V05|INTERVIEW_V05.md]]: Q01–Q66, texto original preservado, e o adendo DA.
8. No repositório: `AGENTS.md`, `PROJECT_MANAGEMENT.md`, `docs/EXECUTION_CHECKPOINT.md`, `vault/09 - Handoffs/HANDOFF_V05.md`, `vault/03 - Decisions/ADR-V05-001-DEFAULT-DENY.md`, `vault/06 - Audits/RESIDUAL_RISKS_V04.md`, `vault/06 - Audits/INDEPENDENT_AUDIT_V04.md`, `server/auth/permissions.mjs`.

## Regras que não mudam

- Decisões humanas (Q01–Q66, DA-01–DA-09) são requisitos, não sugestões.
- O ADR-V05-001 prevalece. O gate G1 não é negociável nem dispensável por agente.
- Não há desvio de autorização por origem.
- O Hermes não escreve no GitHub, no Notion nem no conteúdo do vault, e não tem cliente Notion.
- Somente loopback. Sem VPS, túnel ou proxy.
- Teste antes da correção. Migrações novas, sem editar as publicadas. IDs e rotas estáveis.
- A independência da revisão é declarada com os seus limites; prefere-se outro fornecedor para a revisão do G1 e a auditoria do B6.

## Prompt pronto — executor do B1 (usar só após autorização do B1)

> Você executa o bloco B1 da v0.5 do Projeto Hermes: Default Deny e remediação local, conforme [[PLAN-V05-B1]], na branch `feature/v0.5-agent-integration` criada a partir da `main` já com o B0 mesclado.
>
> Escreva os testes antes da correção. Use o esquema declarado de todas as coleções, a tabela única e declarativa, a lista fechada de origens do servidor, a autoria do servidor nos históricos e a propriedade do AgentRun. Inclua as mutações de cada regra. Não habilite credenciais reais, não crie rotas de agentes e não altere a forma do estado sem migração.
>
> Rode `npm test`, `npm run test:browser` e o conjunto de mutações. Prepare o pacote para a revisão independente do G1. Entregue um PR para revisão humana, sem merge.

O prompt do B0 foi executado e substituído; ver [[CP-V05-B0]].

## Prompt pronto — revisor independente do G1 (outro fornecedor, quando possível)

> Você revisa a tabela Default Deny da v0.5 do Projeto Hermes contra o ADR-V05-001, a nota de aplicação, a classificação DA-03 e o esquema declarado das coleções. Trate os pareceres anteriores como hipóteses.
>
> Procure:
> - campo, coleção ou transição sem linha;
> - origem que dispense a tabela;
> - histórico escrito pelo cliente;
> - sessão alheia alterável;
> - supervisor editando o alvo;
> - agente com acesso a `changes` ou ao estado integral.
>
> Escreva testes próprios e mutações próprias; tempo esgotado não conta. Entregue um parecer (apto, apto com ressalvas, não apto) com achados reproduzíveis. Não faça merge nem habilite credenciais reais.

## Próximo passo

O proprietário revisa a branch `docs/v0.5-especificacao` e decide sobre o merge (G0). Depois, decide se autoriza o B1. Nenhum bloco começa sem autorização própria e sem o gate anterior aprovado.
