---
id: HANDOFF-PLAN-V05-B3
title: "Handoff para o planejamento executivo do B3 (agents/v1 e adaptador MCP)"
type: handoff
status: active
authors: [claude]
created: 2026-12-03
related_documents: [CLOSE-V05-B2, PLAN-V05, PLAN-V05-B2, HOMOLOG-V05, CP-V05-B2]
---

# Handoff: planejamento executivo do B3

**Este documento prepara o planejamento. Ele não autoriza nem inicia o B3.** O plano executivo (equivalente a [[PLAN-V05-B2]]) e as decisões abaixo dependem do proprietário.

## Ponto de partida

- `main` = `2c7aa63` (B2 integrado; árvore `85eebb1`, igual à do combinado auditado). Encerramento: [[CLOSE-V05-B2]]. Parecer independente: [[INDEPENDENT_REAUDIT4_V05_B2]].
- Escopo do B3 em [[PLAN-V05]] (seção "B3 — API `agents/v1` e adaptador MCP stdio"): Bearer, comandos semânticos (leitura primeiro, escrita depois do G1), adaptador stdio (DPAPI, fila, heartbeat, `readOnlyHint`), manifesto com categorias (DA-02), R-10 (DA-10), registro de capacidades, configuração copiável sem segredo, homologação real em sandbox. Saída: D03 e D10, depois G2.
- O B2 entrega o núcleo que o B3 só conecta. O serviço de credenciais (emitir, verificar, renovar, revogar, último uso) já existe sem HTTP (RB2-02). AgentRun com seis estados, supervisão, presença (AC-13: o sinal de heartbeat vem no B3) e identidades demonstrativas sem credencial também já existem.

## Entradas que o plano do B3 precisa resolver

1. **G1 integral:** o B3 fecha as comprovações E4 que dependem de HTTP (propriedade por credencial no Bearer, completude e mutações com as rotas novas). Também precisa tratar **RB2-R08** (credenciais restauradas revertem revogações) antes de qualquer credencial real.
2. **Escrita só depois do G1:** definir a fronteira entre a onda de leitura e a de escrita.
3. **Dívidas do B2 que tocam o B3:**
   - RB2-R01 (liberação da trava na CLI com `close-failed`), se o adaptador ou a CLI passarem a abrir o banco;
   - RB2-R02 (aberturas automáticas em cópias);
   - RB2-R06 (diagnóstico da ponte).

   Decidir se entram no B3 ou ficam para antes do G3.
4. **Condições do G3, sem mudança:** RB2-R03 (resíduos em claro), B2-INF-05, cifragem de volume, duas máquinas, DPAPI na segunda máquina. O adaptador com DPAPI do B3 só é homologável de fato em duas máquinas.
5. **CI:** os jobs de mutação só rodam em `pull_request` (até 150 min). O B3 deve manter as campanhas no PR e prever como produzir evidência equivalente no SHA integrado, já que o push na `main` não as dispara.
6. **Mutações no Windows (RB2-R05):** decidir se o B3 acrescenta campanha Windows para o adaptador stdio, que é sensível a processo e arquivo.
7. **Lições de integração do B2:** PRs paralelos com conflito só resolvido num ramo combinado obrigaram a integrar por fast-forward do combinado. No B3, planejar a ordem dos PRs para que o candidato auditado seja diretamente integrável: um único PR, ou PRs empilhados sobre a base que já contém o anterior.

## Decisões pendentes do proprietário

- Autorizar a elaboração do plano executivo do B3 (sem implementar). **Situação em 2026-12-03:** o proprietário vai encaminhar o planejamento executivo em separado, junto com a entrevista consolidada de 38 decisões. Até lá, nenhuma implementação funcional do B3.
- **Revisor independente do B3, decidido em 2026-12-03:** o Codex continua como revisor independente do B3, como foi no B1 e no B2.
- Destino da issue #15 do B2 (continua aberta).
- Configuração dos clientes para a homologação real (autenticação do Claude Code CLI e política de aprovação do Codex), exigida pelo G2.

## Restrições que continuam valendo

Credenciais e dados reais seguem proibidos. Sem exposição remota e sem escrita em GitHub ou Notion. G1 integral e G3 continuam pendentes.

## Nota de 2026-12-03 (posterior, sem alterar o texto acima)

O proprietário encaminhou a entrevista de 38 decisões e autorizou somente o planejamento executivo. O plano está em [[PLAN-V05-B3]], com contratos, critérios, matriz, riscos, checkpoint ([[CP-V05-B3-PLAN]]) e handoff para o Codex ([[HANDOFF-REVIEW-PLAN-V05-B3]]). As entradas 1 a 7 acima estão tratadas no plano (§3, §11, §13 e §15). O B3 continua não iniciado.
