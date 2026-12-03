---
id: BACKLOG-V05
title: Backlog da v0.5 (uma Issue por bloco)
type: backlog
status: active
authors: [claude]
created: 2026-12-01
related_documents: [PLAN-V05, ACCEPT-V05, HOMOLOG-V05, PLAN-V05-B1]
---

# Backlog da v0.5 — uma Issue por bloco

**Situação:** registros documentais. **Nenhuma Issue real foi criada no GitHub.** A criação depende de autorização do proprietário. Cada Issue cobre um bloco do [[PLAN-V05]]. Não há sub-issue por achado ou requisito; um bloco só é dividido se não couber em um PR revisável.

**Rótulos sugeridos:** `v0.5` e `bloco:Bn`, mais `segurança` quando aplicável. Para cada bloco, o critério de saída é o do plano e a evidência vai para [[HOMOLOG-V05]] e para o checkpoint do bloco.

## B0 · Baseline documental da v0.5
- **Situação:** executado na branch `docs/v0.5-especificacao` ([[CP-V05-B0]]); aguarda revisão e merge (G0).
- **Objetivo:** registrar a especificação auditada, os ADRs, o parecer, as evidências e as notas de substituição, sem código funcional.
- **Saída:** PR mesclado pelo proprietário. Links, segredos e rastreabilidade verificados; `npm test` e `npm run test:browser` sem mudança.
- **Gate:** G0.

## B1 · Default Deny e remediação local
- **Situação:** **encerrado em 2026-12-02** (PR #13, `5bfad90`); G1 parcial: núcleo aprovado ([[CLOSE-V05-B1]]). Plano em [[PLAN-V05-B1]].
- **Objetivo:** cumprir o ADR-V05-001 com a nota de aplicação. Inclui esquema declarado, tabela única, lista fechada de origens, autoria do servidor (R-03), propriedade de AgentRun (R-13), mutações e revisão independente.
- **Fora:** credenciais reais, rotas de agentes, identidade persistida.
- **Saída:** gate G1 itens 1 a 9; R-01, R-03 e R-13 fechados.
- **Gate:** G1.
- **Depende de:** G0.

## B2 · Agent Core e modo portátil
- **Situação:** autorizado e implementado em 2026-12-02 (Issue #15; PR-A e PR-B sem merge), aguardando auditoria independente. Plano: [[PLAN-V05-B2]].
- **Objetivo:**
  - identidade e várias credenciais por agente (DA-04);
  - associação e supervisão;
  - AgentRun com seis estados e migrações (estado v3, banco 4+);
  - modo portátil (caminhos relativos, trava);
  - R-02;
  - backup cifrado;
  - R-11 e R-12.
- **Saída:** D04 e D05 em sandbox; migrações testadas sobre um banco v0.4.
- **Depende de:** G1 (para escrita de agente).

## B3 · API `agents/v1` e adaptador MCP stdio
- **Situação:** não autorizado. Planejamento executivo elaborado em 2026-12-03 ([[PLAN-V05-B3]]). Auditado pelo Codex (`aa5d61b`, NÃO APTO para escrita operacional) e revisto na [[PLAN-V05-B3-R1|revisão 1]], que aguarda revisão dirigida e decisão do proprietário.
- **Objetivo:**
  - rotas Bearer;
  - comandos semânticos;
  - adaptador stdio com fila e credencial protegida;
  - categorias de saída (DA-02);
  - R-10 (DA-10);
  - capacidades externas e documentos por referência;
  - configuração copiável sem segredo.
- **Saída:** D03 e D10; leitura real dos dois clientes contra a sandbox.
- **Gate:** G2.
- **Pendências do proprietário:** autenticação e aprovação no Claude Code; política de aprovação do Codex.

## B4 · Aprendizagem, revisão e supervisão
- **Situação:** não autorizado.
- **Objetivo:**
  - Learning Log, curadoria e projeto institucional;
  - skills aprovadas e retenção (DA-06);
  - Context Builder por referência;
  - contrato Notion obsoleto removido;
  - Finding, validação técnica e intervenção;
  - testes de injeção.
- **Saída:** D06 e D07.
- **Depende de:** G2.

## B5 · Interface
- **Situação:** não autorizado.
- **Objetivo:** Agent Center, Central de Aprovações ampliada, comunicação estruturada, filtros na Atlas Memory, alertas e indicadores sem ranking.
- **Saída:** D08.
- **Depende de:** G2 (pode correr em paralelo com o B4).

## B6 · Auditoria e homologação
- **Situação:** não autorizado. **Entrada exige DA-08 confirmada.**
- **Objetivo:** matriz Q58 completa; auditoria independente e reauditoria; portabilidade real em duas máquinas; tecnologia de cifragem homologada (DA-05); EXT-01 real; REM-004.
- **Saída:** D09, D12, D13 e D14.
- **Gate:** G3.
- **Pendências do proprietário:** máquinas, conectores, frase de recuperação.

## B7 · Piloto Capital SP ERP e release
- **Situação:** não autorizado.
- **Objetivo:** piloto progressivo com categorias autorizadas, documentação final, merge, CI, homologação pós-merge e tag.
- **Saída:** D11 e D15–D17.
- **Gate:** G4.

## Pendências e postergações

Consolidadas no [[PEND-V05|registro de pendências da v0.5]], com prioridade, gravidade, causa, impacto, evidência, motivo do adiamento, solução, dependências, origem, estado e marco de retomada. Inclui:
- os IDs P2-01 a P2-14 da EOM-1, que antes ficavam nesta seção;
- os achados P01 a P11 do Codex;
- RB2-R01 a R10;
- REM-004 e R-10.

A sequência vigente do B3 está na [[PLAN-V05-B3-R1|revisão 1]] (marcos M0 a M4, com os gates vigentes).
