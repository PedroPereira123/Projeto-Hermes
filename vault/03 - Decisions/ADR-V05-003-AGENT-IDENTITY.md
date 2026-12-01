---
id: ADR-V05-003
title: "Identidade, credenciais e supervisão por projeto"
type: architectural-decision
status: accepted
previous_status: proposed
accepted_at: 2026-12-01
accepted_by: proprietário (merge do PR #12, gate G0, commit 7d3bc86)
related_documents: [ADR-V05-001, ADR-V04-002, ADR-V04-007, PRD-V05]
authors: [claude]
created: 2026-12-01
---

# ADR-V05-003 · Identidade, credenciais e supervisão por projeto

- **Estado:** proposto.
- **Origem:** Q09–Q15, Q23, Q27, Q45, DA-01, DA-04. Auditoria A-04, A-05, A-07.

**Problema.** Hoje a conta `agent` não autentica por HTTP. Os agentes da interface vêm de um catálogo estático (`dist/model.mjs`), e `nodes.agent`/`agentRuns.agent` são índices desse catálogo. A associação tem um único papel `agent`, e o modelo de sessão mistura estados do agente com estados da execução.

**Decisão.**
1. **Uma identidade persistente por agente** (conta `kind = agent`) e várias credenciais independentes: uma por máquina ou instalação do cliente, cada uma com expiração (30 dias por padrão, configurável) e revogação individual. Hash no servidor; sem senha de agente. Só o proprietário emite, renova e revoga.
2. **Associação por projeto** com perfil funcional e, opcionalmente, um supervisor (agente associado ao mesmo projeto, sem ciclos). Perfil e supervisão não são papéis de autorização: a autorização continua sendo o papel `agent` mais as linhas da tabela Default Deny que dependem da relação.
3. **Fronteira de confidencialidade = projeto (DA-01).** O escopo do executor é direcionamento operacional (pacote padrão, consulta e ampliação registradas). Fontes restritas e raízes sensíveis exigem autorização explícita por associação.
4. **Supervisão por registros próprios.** Intervenção, orientação, curadoria e validação técnica são registros do supervisor que referenciam o alvo; a sessão alheia nunca é editada. O supervisor que implementou não conta como revisor independente.
5. **Migração:**
   - o catálogo estático vira semente demonstrativa, isolada dos dados reais;
   - `nodes.agent` e `agentRuns.agent` passam a referenciar a identidade, com migração de estado (v2 → v3) e de banco (nova migração, sem editar as publicadas);
   - estados `started`/`interrupted`/`finished` → em execução/interrompida/encerrada, sem inventar histórico.

**Alternativas.** Identidade por fornecedor ou por sessão; uma credencial por agente; supervisor como papel administrativo; confidencialidade por documento dentro do projeto.

**Razão.**
- Autoria e revogação precisas por máquina, sem multiplicar identidades.
- Isolamento já testado na v0.4 (ADR-V04-007).
- Confidencialidade intra-projeto dobraria o G1 sem demanda de produto (DA-01).

**Consequências.**
- A tabela Default Deny ganha linhas condicionadas à relação de supervisão.
- O Agent Center lista as credenciais por máquina, sem segredo.
- A revogação de uma credencial não afeta as demais (provado no S1).

**Substitui:** nenhum ADR. Complementa o ADR-V04-002 (autenticação).

## Histórico de estado

| Data | Estado | Registro |
|---|---|---|
| 2026-12-01 | proposed | Registrado pelo B0 (PR #12) |
| 2026-12-01 | accepted | Aceito pelo proprietário com o merge do PR #12 (G0, `7d3bc86`); CI pós-merge 6/6. Texto da decisão inalterado. |
