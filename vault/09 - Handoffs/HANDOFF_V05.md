---
id: HANDOFF-V05
title: Handoff para a v0.5 · integração de agentes
type: handoff
status: active
authors: [claude]
created: 2026-11-30
related_documents: [REPORT-V04, SEC-REVIEW-V04, AUTH-ARCH, CONCURRENCY-ARCH, REAUDIT-V04, ADR-V05-001, RISKS-V04]
---

# Handoff para a v0.5

## Requisitos obrigatórios (auditoria independente, 2026-12-01)

1. **Default Deny** ([[ADR-V05-001]]): autorização por tabela explícita de (coleção, campo, transição) e papel, com teste de completude e mutações. **Credenciais reais de agentes não são habilitadas antes disso.**
2. **Riscos residuais** ([[RISKS-V04]]): hardlinks, autoria de eventos e históricos, replay da ponte após reinício, chaves em claro, limites de taxa e os demais itens marcados "bloqueia" são tratados, com teste, antes de qualquer exposição remota.

## Antes de começar

A v0.4 está **concluída e publicada** (tag `v0.4.0`, `cdbff56`, 2026-12-01): revisão independente, homologação no GitHub real, merge humano, CI na `main` e tag. REM-001 corrigido (IND-V04-012); REM-004 continua aberto, sem causa identificada.

**Não inicie a v0.5** sem a especificação do responsável.

## O que a v0.4 deixa pronto

- Conta do tipo `agent` e papel `agent`, que só declara evidência, evento e sessão de agente.
- Autorização no servidor, versão por registro, conflitos, `opId` e registro de alterações com autor.
- Evidência com três níveis distintos (declarada, importada, verificada), separada da aprovação humana.
- Ponte com identidade de dispositivo e protocolo assinado, reaproveitável como modelo.

## O que falta para agentes

1. **Credencial de agente** (token por agente, com escopo, expiração e revogação). Hoje não há como um agente entrar.
2. Rotas de comando em vez de envio de diferença: `registrar AgentRun`, `declarar evidência`, `pedir aprovação`. Um agente não deve montar `changes` à mão.
3. Autoria nos registros a partir da conta (`by`, `author`), não de texto da interface.
4. Servidor MCP somente leitura primeiro (ver PROJECT_MANAGEMENT.md).

## Dívidas conhecidas, em ordem sugerida

1. Revisar a autorização como lista de campos **permitidos** por papel (hoje o padrão de quem escreve é permitir). A reauditoria encontrou duas brechas desse modelo (REM-009 e REM-010).
2. Homologar no GitHub real o que exige dados criados para isso: paginação longa, CI importado e transferência (a leitura foi verificada em 2026-12-01, [[GH-HOMOLOG-V04]]).
3. Guardar pendências da interface em armazenamento durável.
4. Entregar o estado por projeto ou em partes quando o volume crescer.
5. Implantação com TLS, cookie `Secure`, segundo fator e cópia externa, antes de qualquer acesso remoto; então o adaptador PostgreSQL.
6. Expurgo de `changes`, `operations` e `security_log`.
7. Revisar o mínimo de Node antes de abril de 2027.

Há uma conversa de desenho pausada sobre acesso de agentes por MCP (HANDOFF_V03.md).

## Atualização (2026-12-01): especificação recebida e auditada

- A especificação da v0.5 foi entregue pelo responsável, auditada e revisada: [[PRD-V05]], [[ACCEPT-V05]], [[AGENT-INT-ARCH]], [[ADRS-V05]], [[PLAN-V05]], [[DOC-AUDIT-V05]].
- O ponto de partida da implementação passa a ser [[HANDOFF-IMPL-V05]]. Este handoff permanece como registro do estado da v0.4.
- "Servidor MCP somente leitura primeiro" virou a fase de leitura do B3. "Credencial de agente" virou o ADR-V05-003 (uma identidade, várias credenciais por máquina). A conversa de desenho pausada do HANDOFF_V03 foi resolvida pelo [[ADR-V05-002]].
- A dívida 1 (autorização por lista de campos permitidos) é o B1 ([[PLAN-V05-B1]]).
