# Checkpoint de execução · v0.5 (B2 encerrado em sandbox; B3 não iniciado)

## Estado atual (2026-12-03): revisão 2 do plano do B3 (R1-01 a R1-04)

- Reauditoria dirigida do Codex (`bec5639`): a sequência M0–M4 preserva os gates e o recorte do M1 é adequado; continua NÃO APTO para congelar os contratos do G1 e do M2 por quatro P0.
- Delta: `vault/04 - Development/V05_B3_REVISAO_2.md` (PLAN-V05-B3-R2):
  - sem poda de revogações;
  - lista fechada de restrições versionadas na âncora (aprovação vinculada, associação, papel, senha);
  - restore com fases e digests verificáveis, cancelamento explícito e recuperação conservadora;
  - concessões com bloqueio pendente;
  - `op_id` único na instância, vinculado à credencial, com transação `BEGIN IMMEDIATE`;
  - critérios AC-B3-99 a 111.
- Próximo: revisão dirigida só da R2; OD-01, OD-02 e OD-08. Nada implementado; `main` em `2c7aa63`; PR #19 aberto.

## Estado atual (2026-12-03): revisão 1 do plano do B3 depois da auditoria do Codex

- A auditoria revisada do Codex (`audit/v0.5-b3-plan`, `aa5d61b`) concluiu **NÃO APTO** para escrita operacional ou piloto real e recomendou uma entrega incremental em sandbox.
- Delta documental: `vault/04 - Development/V05_B3_REVISAO_1.md` (PLAN-V05-B3-R1). Contém:
  - os marcos M0 a M4, com leitura nos dias 4–7, primeiro ciclo com escrita em sandbox nos dias 8–13 e candidato a G2 nos dias 10–17;
  - os contratos P0 revistos (C-B3-02R âncora de autoridade, C-B3-14R escrita verificável, saída, idempotência, prova do SHA);
  - os critérios negativos AC-B3-65 a 98;
  - as decisões OD-01 a OD-09.
- Pendências consolidadas: `vault/04 - Development/V05_REGISTRO_PENDENCIAS.md` (PEND-V05).
- PG-01, PG-04 e PG-05 da EOM-1 foram retiradas: **valem os gates vigentes**.
- Próximo: revisão dirigida do Codex só dos pontos alterados (§9 da revisão), integração do #19 e autorização do proprietário. Nada implementado; `main` em `2c7aa63`.

## Estado atual (2026-12-03): diretriz de prioridade de entrega · proposta EOM-1

- Diretriz do proprietário: uso operacional no menor prazo viável, com classificação P0/P1/P2 e gates de segurança preservados.
- Proposta: `vault/04 - Development/V05_ENTREGA_OPERACIONAL_MINIMA.md` (PLAN-V05-EOM). Ela traz o recorte da EOM-1 (uma máquina, Capital SP ERP, leitura e escrita controlada pelos dois clientes), o caminho crítico, as frentes paralelas, a estimativa (≈ 7 a 11 dias úteis) e as propostas PG-01 a PG-05, que alteram gate e **dependem de decisão do proprietário**.
- Itens postergados registrados em `V05_BACKLOG.md` ("Postergado pela EOM-1"). D01–D17 e o G4 sem alteração.
- Nada implementado; `main` em `2c7aa63`; PR #19 aberto e não modificado; nenhum gate aprovado.

## Estado atual (2026-12-03): planejamento executivo do B3 elaborado (candidato documental)

- O proprietário autorizou **somente** o planejamento do B3. A entrevista de 38 decisões está em `vault/01 - Requirements/INTERVIEW_V05_B3.md`.
- O plano e os documentos associados estão em `vault/04 - Development/V05_B3_*.md`. Checkpoint em `vault/10 - Checkpoints/CHECKPOINT_V05_B3_PLANEJAMENTO.md`; revisão do Codex em `vault/09 - Handoffs/HANDOFF_REVISAO_PLANO_B3_V05.md`.
- Ramo documental a partir de `96e80ec` (PR #19, **não integrado**): candidato que depende do #19 e deve ser reconciliado com a `main` depois da integração.
- **B3 não iniciado:** nenhum código funcional, Issue, merge ou tag. A `main` continua em `2c7aa63`. G1 integral, G2 e G3 continuam pendentes.

## Estado atual (2026-12-03): B2 integrado e encerrado em sandbox

- **`main` = `2c7aa63`**, por fast-forward a partir de `5bfad90` autorizado pelo proprietário. A árvore `85eebb1` é idêntica à do combinado auditado (quarta reauditoria `163e75a`, APTO COM RESSALVAS).
- **Encerramento:** `vault/06 - Audits/ENCERRAMENTO_B2_V05.md`, com a homologação pós-integração, o CI, os critérios de saída, as ressalvas RB2-R01 a R10 e os gates. Evidências em `docs/evidence/v05-b2/encerramento/`.
- **Homologação no SHA da `main`:** `npm test` 762/762 (22.13.0, 24.23.0, 26.14.0); navegador 37/37; smoke; mutações do ciclo de vida 12/12 nas três versões; mutações da autorização 3.202 (3.006 mortas, 196 equivalentes, **0 sobreviventes**).
- **Gates:** B2 encerrado em sandbox; G1 parcial: núcleo mantido; **G1 integral e G3 pendentes**. Credenciais e dados reais continuam proibidos.
- **Próximo passo:** autorização para o planejamento executivo do B3 (`vault/09 - Handoffs/HANDOFF_B3_PLANEJAMENTO_V05.md`). B3 **não iniciado**. A issue #15 segue aberta.

## Histórico (2026-12-02): remediação do B2 concluída, sem merge

- Auditoria do Codex `9e5bb33`: NÃO APTO (13 achados). Remediação: `docs/evidence/v05-b2/REMEDIACAO_B2.md`; contratos R0–R7; reauditoria: `vault/09 - Handoffs/HANDOFF_REAUDIT_V05_B2.md`.
- Código final: PR-A `966e9e7`, PR-B `6de39ed`, combinado em `b2/integracao-ab`. G1 integral não aprovado; sem credenciais ou dados reais; B3 não iniciado.


## Histórico (2026-12-02): B2 implementado em dois PRs, sem merge

- **PR-A** `feature/v0.5-b2-agent-core` (código `08f579f`) e **PR-B** `feature/v0.5-b2-portability` (código `93c8a8d`); Issue #15; PR documental #14.
- Retomada: `vault/10 - Checkpoints/CHECKPOINT_V05_B2.md`. Relatório: `docs/evidence/v05-b2/RELATORIO_B2.md`. Auditoria: `vault/09 - Handoffs/HANDOFF_AUDIT_V05_B2.md`.
- **G1 integral não aprovado; credenciais reais não habilitadas.** Próximo: CI dos PRs, auditoria do Codex, decisão de merge do proprietário, B3.


## Histórico · B2R-01a (terceira reauditoria, 2026-12-02): remediado; encerrado pela reauditoria 4 (`163e75a`)

- **Origem:** `audit/v0.5-b2-reaudit3` (`3de36a5`): PR #17 (`b0907c5`) e combinado (`630aa95`) NÃO APTOS só por B2R-01a — no Node 22.13.0 a abertura SQLite que falha retém o handle nativo e o servidor liberava a trava como `not-opened`.
- **Correção (PR-B):** `openRepository` constrói com `{open: false}` e abre explicitamente dentro do bloco que confirma o fechamento. Código: `2d41a07`; mutações e job de CI: `543e544`. Relatório: `docs/evidence/v05-b2/rem4/RELATORIO_B2R01A.md`. Handoff: `vault/09 - Handoffs/HANDOFF_REAUDIT4_V05_B2.md`.
- **Local (Linux):** PR-B `npm test` 662/662 e combinado 762/762 em 22.13.0, 24.23.0 e 26.14.0; 12/12 mutações mortas nas três versões e nos dois candidatos; navegador 37/37 e smoke nos dois. Dois testes independentes antigos falham por desenho (premissa superada); decisão pedida ao auditor.
- **SHAs finais e CI:** um commit não registra o próprio SHA; ficam no comentário de evidências do PR #17 e no handoff da reauditoria.
- **Gates:** B2R-01a pendente de reauditoria; B2R-02 resolvido (preservar); **G1 integral e G3 pendentes**. Nada integrado à `main`; PR-A intocado em `813dac7`.

## Histórico (2026-12-02): B1 encerrado · G1 parcial: núcleo aprovado

- **`main` = `5bfad90`** (merge do PR #13 pelo proprietário; árvore idêntica ao candidato auditado `e8ace83`). CI pós-merge [46861503252](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46861503252) verde; CI do PR 7/7 ([46798201309](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46798201309)). Homologação local: `npm test` 560/560, navegador 37/37, smoke aprovado.
- **Parecer independente final** (Codex): APTO COM RESSALVAS para G1 parcial: núcleo, na branch `audit/v0.5-g1-core-b1-closure` (`9db0d01`). Ressalva da pasta vazia aceita pelo proprietário em 2026-12-02.
- **Registro formal:** `vault/06 - Audits/ENCERRAMENTO_B1_G1_PARCIAL_V05.md`.
- **G1 integral: NÃO aprovado.** Depende de B2/B3 (E4 do plano do B1). **Credenciais reais de agentes: NÃO habilitadas.**
- **Próximo passo:** decisões D-B2-1 a D-B2-8 e autorização do proprietário para o B2. Plano executivo: `vault/04 - Development/V05_B2_EXECUTION_PLAN.md`. **B2 não iniciado.**
- **Abertos:** REM-004; R-02, R-10, R-11, R-12 (blocos B2/B3); ressalvas não bloqueantes do parecer (pasta vazia, uniformização da CLI, exclusão servidor × CLI → B2).

## Histórico: estado do B1 antes do merge (2026-12-01)

- **Branch/PR:** `feature/v0.5-agent-integration`, PR #13 (aberto, sem merge). Auditoria independente do Codex em `audit/v0.5-g1-core` (`78c3238`), parecer **NÃO APTO para G1 parcial: núcleo** (lacunas de evidência A-02, A-03, A-04; nenhuma vulnerabilidade confirmada).
- **Remediação dirigida concluída:** versão final candidata do código `2f329bf`; relatório com rastreabilidade A-01 a A-04 em `docs/evidence/remediation-v05-b1/RELATORIO_REMEDIACAO.md`. Resultados: `npm test` 518/518; navegador 37/37; smoke aprovado; testes do Codex 12/12; campanha de 2.787 mutações sem sobreviventes (169 equivalentes, 2 equivalências da auditoria refutadas).
- **Segunda remediação (CI Windows, verificação de bancos):** código `9d92271`; `docs/evidence/remediation-v05-b1-ci/RELATORIO_CI_E_INTEGRIDADE.md`. `npm test` 523/523; Windows do CI verde. Decisão pendente: `imported → declared` (`IMPACTO_imported-declared.md`).
- **Terceira rodada:** código final `9e8bc18`; `docs/evidence/remediation-v05-b1-policy/RELATORIO.md`. `npm test` 531/531; campanha 2.788 sem sobreviventes. Política `imported → declared` (DA-V05-B1-01) aplicada e **condicionada à revisão do Codex**; golden corrigida (seis casos estruturais da reauditoria).
- **Remediação final F-01/F-02:** código `a6206a2`; `verify` agora inspeciona cópia isolada (o original nunca é aberto), esquema incompleto vira relatório, `restore` recusa cópia inutilizável. `npm test` 547/547. Handoff: `vault/09 - Handoffs/HANDOFF_REAUDIT_F01_F02_V05_B1.md`.
- **Próximo passo:** reauditoria dirigida do Codex (`vault/09 - Handoffs/HANDOFF_REAUDIT_V05_B1.md`). Checkpoint detalhado: `vault/10 - Checkpoints/CHECKPOINT_V05_B1.md`.
- **Não feito, de propósito:** merge, B2, credenciais reais, declaração de G1 integral. REM-004 segue aberto.
- **Atenção ao retomar:** mutações só em cópia isolada (`docs/evidence/remediation-v05-b1/executar-lote.sh`); o executor reescreve a tabela de permissões.
- Os trechos abaixo sobre "B1 não iniciado" são do B0 (branch de especificação) e ficam como histórico.

## Situação da v0.5

- **Branch:** `docs/v0.5-especificacao` (a partir de `9d497f2`). B0 executado em 2026-12-01: especificação auditada, ADRs, parecer, testes de viabilidade e notas de substituição.
  - Checkpoint: `vault/10 - Checkpoints/CHECKPOINT_V05_B0.md`.
  - Aguarda revisão e merge do proprietário (G0).
- **Ponto de partida:** `vault/09 - Handoffs/HANDOFF_IMPLEMENTATION_V05.md`.
  - Plano: `vault/04 - Development/V05_IMPLEMENTATION_PLAN.md`.
  - Plano do B1: `vault/04 - Development/V05_B1_EXECUTION_PLAN.md`.
  - Situação de homologação: `vault/05 - Tests/V05_HOMOLOGATION_STATUS.md`.
- **Não iniciados:** B1 a B7. O B1 depende de autorização separada.
  - Nenhuma credencial real de agente antes do G1 (`vault/03 - Decisions/ADR-V05-001-DEFAULT-DENY.md`).
  - Nenhum dado real antes do G3.
- **Backlog:** uma Issue por bloco, só redigida (`vault/04 - Development/V05_BACKLOG.md`); nenhuma Issue real criada.

## Base publicada (v0.4.0)

- **`main`:** `9d497f2` (PR #11, documentação da publicação), sobre `cdbff56` (merge do PR #10), com a tag **`v0.4.0`** (anotada, publicada).
- **CI pós-merge:** 6/6 em `cdbff56` ([46689071472](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46689071472)) e em `9d497f2` (46692195732).
- **Homologação local:** Windows, Node 26.13.1: `npm test` 303 (301 aprovados, 2 pulados, 0 falhas); navegador 37/37; smoke aprovado. Reexecutada na auditoria documental em `9d497f2` com o mesmo resultado.
- **Parecer:** apta para uso local com ressalvas; **não** pronta para produção pública. Servidor e ponte só no ambiente local.
- **Riscos:** `vault/06 - Audits/RESIDUAL_RISKS_V04.md`, com a classificação para agentes da v0.5. REM-001 corrigido; REM-004 aberto.

## Outras informações

- **Pendência de autorização:** publicar a tag `v0.3.2` (só local, em `9e12b6c`).
- **Branches preservadas:** `feature/v0.4-infrastructure`, `audit/v0.4-independent-review`, `recovery/codex-audit-v030` (não mesclar nem remover).
- **Worktrees:** `Projeto-Hermes-v04` (de outro usuário do Windows, não alterado), `Projeto-Hermes-v04-audit`, `Projeto-Hermes-v04-audit-mut`, `Projeto-Hermes-memory`.
- **Ferramentas:** GitHub CLI autenticado; CI em `.github/workflows/ci.yml`.
- **Dados locais:** o `npm start` grava em `~/.hermes`; os testes usam pastas temporárias.

O histórico da v0.2.1 está em V021_RELEASE_REPORT.md e V021_BACKLOG.md. O da v0.3 está no vault: relatório, testes, plano de integração e checkpoint.

Credenciais ficam só no `.env` (ignorado). Nunca ler, imprimir ou versionar. Para testes reais: `node --env-file=.env <script>`, somente com autorização.

- **Encerramento SQLite (F-01a/F-01b/F-02a):** política DA-V05-B1-02 (só banco parado/backup autocontido); `verify`/`restore` recusam fonte com WAL/journal; restauração instala a cópia validada (SHA-256); `npm test` 558/558, navegador 37/37, smoke. 3 testes do Codex substituídos por decisão (variantes no teste novo). Handoff: `vault/09 - Handoffs/HANDOFF_FINAL_F01A_F01B_F02A_V05_B1.md`. Relatório: `docs/evidence/remediation-v05-b1-sqlite-escopo/RELATORIO_ESCOPO_SQLITE.md`.
- **Correção do CI 46796138330 (Windows):** `restoreDatabase` não manipula mais auxiliares do destino; destino dependente de WAL/journal é recusado; falha de instalação preserva o destino. `npm test` 560/560.
