---
id: DOSSIE-T1-GOV-T2
title: "Dossiê de Governança de Transição T1-GOV — Preparação para a T2"
type: audit
status: final-reviewed
gate_status: T1_HOMOLOGADA_T2_BLOQUEADA
created: 2026-12-25
updated: 2026-12-25
baseline_sha: 40c2f88e9d3b7fdb0d60d64d1825a09b99f99009
t1_candidate_sha: b7bcf3bfe49a65ffe81bc584407fe367c1a036b2
t1_dossier_sha: 38a5eff5b07f7bcb814a58d28287013e4eb61a2c
audited_sha: 6cfb9ca60f46adf7bf78eec02fa158468381bd81
audit_verdict: APTO_COM_RESSALVAS_0_BLOCKERS
related_documents: [DOSSIE-HOMOLOGACAO-T1, ADRS-HC, AUDIT-ARCH-HERMES-T3]
authors: [antigravity-orchestrator-neon, claude-opus-5-6, claude-sonnet-5-6]
---

# Dossiê de Governança de Transição T1-GOV

## 1. Estado final da T1-GOV

**T1 HOMOLOGADA · T2 BLOQUEADA.**

A T1 foi aceita por Pedro em 2026-12-25 sobre o código `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2`, com ressalvas e riscos residuais mantidos ([[DOSSIE-HOMOLOGACAO-T1]]). A T1-GOV preparou a transição: importou os ADRs, reconciliou o inventário, planejou a T2 e os ensaios de persistência e sanitizou a evidência da T1.

A T1-GOV **não** aceitou ADR, não ratificou o `ADR-HC-003`, não rodou `HC3-E1..E10`, não criou código da T2 e não fez push, merge, release nem alteração remota. A auditoria independente da Onda 5 (Grok 4.7) deu `APTO COM RESSALVAS`, com `0` bloqueantes (§8).

## 2. Inventário reconciliado

Detalhe em [inventário de governança](../../docs/evidence/t1-gov/governance-inventory-and-reconciliation.md) e [mapa BY](../../docs/evidence/t1-gov/by-bypass-map.md). O estado do GitHub é o conferido na Onda 1.

| Item | Situação | Antes da T2? |
| --- | --- | --- |
| PR #19 | `OPEN`, `MERGEABLE`, head `96e80ecb86`, base `2c7aa63a7f`. Parecer `APTO COM RESSALVAS`; remediação RS1–RS5 só local, preservada como patch | Avaliação atendida. Merge é a decisão paralela `D4` |
| Issue #15 | `OPEN` | Não |
| [[ADR-HC-001]] | `proposed`, direção aprovada (D-HC01) | Aceite em `D1` |
| [[ADR-HC-002]] | `proposed`; `DA-01` sem confirmação nominal | Aceite e confirmação em `D1` |
| [[ADR-HC-003]] | `proposed`, `ratification: blocked-until-trials` | Ensaios (`D2a`, push em `D2b`) e ratificação |
| [[ADR-HC-004]] | `proposed`; pontos abertos e três regras sem aprovação | Aceite em `D1` |
| [[ADR-HC-005]] | `proposed`, direção aprovada (D-HC05) | Aceite em `D1` |
| Plano de Transição v0.2 (Notion) | Direção aprovada em 2026-12-24; o texto ainda diz "T1 aberta" | Não; adendo depende de autorização |
| Riscos | `RR-01..RR-21`, `T14-R1..R3`, `RB2-R01..R15` inventariados, não encerrados | Não |
| Instalador | `msiexec.exe` PID [PID oculto], pai [PID oculto], criado em [data local oculta], linha de comando vazia; `msiserver` `Running`/`Manual`. Preservado | Não |

### 2.1 Checkouts e remotes

| Checkout | Ref | Estado |
| --- | --- | --- |
| `<HOME>/hermes-t1/repo` | `hermes/t1-baseline` = `40c2f88e9d` | limpo |
| `<HERMES_T13_ROOT>/repo` | `t1/remediation/t1-candidate` = `b7bcf3bfe4` | limpo |
| `<HERMES_T13_ROOT>/t2-worktree` | `t2/hermes-core` = `b7bcf3bfe4` | limpo, sem `pnpm install`, sem código da T2 |
| `Projeto-Hermes` (branch da T1) | `t1/remediation/t1-homologation-dossier` = `38a5eff5b0` | congelada |
| `Projeto-Hermes` (checkout principal) | `main` = `2c7aa63a7f` | arquivos de governança não rastreados, preservados |
| `Projeto-Hermes-pr19` | HEAD destacado em `96e80ecb86` | seis arquivos modificados sem commit, preservados |

Nos dois checkouts de `<HERMES_T13_ROOT>`: `github` aponta para o fork `hermes-code`, `upstream` para o T3 Code com push `DISABLED`, e `origin` para o clone local da baseline. **`origin` aceita push nos dois checkouts (`<HERMES_T13_ROOT>/repo` e `t2-worktree`) e esse push está proibido:** ele escreveria na baseline local (`NB-04`).

## 3. Matriz de prontidão

Fonte: [matriz de prontidão](../../docs/evidence/t1-gov/t2-readiness-matrix.md).

| Classe | Total |
| --- | --- |
| `READY` | 11 |
| `PREPARED` | 10 |
| `DECISION_REQUIRED` | 6 (4 obrigatórias, 2 paralelas) |
| `BLOCKED` | 0 |

`0 BLOCKED` não significa T2 liberada: ela segue retida por `D1`, `D2a`, `D2b`, a ratificação do `ADR-HC-003` e `D3`.

Resultados por item em results.csv (não publicado): 17 `PASS`, 10 `NOT_RUN` (`HC3-E1..E10`).

## 4. Decisões humanas

### 4.1 Indispensáveis

| ID | Decisão | O que Pedro confirma |
| --- | --- | --- |
| `D1` | Aceite dos ADRs | `HC-001`, `HC-002` com a substituição nominal de `DA-01` (integridade por projeto, só no Hermes Code), `HC-004` com forma canônica e regras de grupo, `HC-005`; e as confirmações técnicas da Onda 2 (`DigestPort`, CRUD humano por RPC sem tela, alerta de p95 em `HC3-E9`, donos nominais `BY-01..BY-12`) |
| `D2a` | Ensaios da Etapa 0 | Execução de `HC3-E1..E10` em sandbox ou CI isolado e o critério de ratificação do `ADR-HC-003` (padrão: **(a) Pausar**) |
| `D2b` | Push dos ensaios | Push apenas da branch descartável `t2-stage0/hc3-trials` para `github` |
| `D3` | Início da T2 | Desbloqueio de `t2/hermes-core`, instalação de dependências e push dessa branch |

### 4.2 Governança paralela, sem reter código da T2

| ID | Decisão | Recomendação |
| --- | --- | --- |
| `D4` | PR #19 e Issue #15 | Integrar com o patch RS1–RS5 por merge commit ou fast-forward, manter a Issue #15 aberta e só depois aplicar o adendo no checkpoint |
| `D5` | Publicação da evidência da T1 | Opção A: branch limpa `docs/t1-homologation-sanitized`; decidir também sobre os documentos v0.5 já expostos |

O texto pronto para o envio está em [PROMPT_INICIO_T2.md](../../docs/evidence/t1-gov/PROMPT_INICIO_T2.md). Enviá-lo sem marcar as escolhas não decide nada. Onde o plano da T2 e o plano dos ensaios dizem `D2`, leia `D2a` (ensaios) e `D2b` (push).

## 5. Plano executável da T2

Fonte: [plano da T2](../../docs/evidence/t1-gov/t2-executable-plan.md).

| Etapa | Conteúdo | Porta de saída |
| --- | --- | --- |
| 0 | Ensaios `HC3-E1..E10`, partes A (simulação) e B (integração real) | decisão sobre C ou B |
| 1 | `packages/hermes-core`, 64 referências, `100/25` e `100/100`, achados `D1..D3`, portas e fronteira | 64/64 e fronteira ativa |
| 2 | Contratos, tabela Default Deny, executor de mutações novo | 100% classificado |
| 3 | `hermes.sqlite`, migrador, trava, RPC, negativos, restauração | suítes verdes em Ubuntu e Windows |
| 4 | CRUD humano, primeira leitura sintética, CI, auditoria adversarial | aceite de Pedro |

Os achados `D1..D3` da auditoria de arquitetura não são as decisões `D1..D3` deste dossiê.

### 5.1 Etapa 0

Fonte: plano dos ensaios (`hc3-persistence-trials-plan.md`, não publicado). Os dez ensaios estão `NOT_RUN`. Um ensaio só passa quando as partes A e B passam. O harness `hc3-trials-harness.mjs` (não publicado) só rodou com `--check` e `--dry-run` (SQLite 3.54.1); `--run` nunca foi invocado e a parte B ainda não existe.

O Plano v0.2 §12 exige o `ADR-HC-003` ratificado antes da T2. Começar a Onda 1 antes disso só por exceção expressa de Pedro.

## 6. Privacidade e publicação

Fonte: [proposta de privacidade](../../docs/evidence/t1-gov/privacy-and-publication-proposal.md). Medições da Onda 3:

- Faixa de histórico afetada: `a81010c..38a5eff`, e não `b52df4b..38a5eff`.
- `21` arquivos de texto com `141` ocorrências do usuário local; `0` do nome da máquina nos textos.
- `52` identificadores de ambiente em links `t3-thread://`, substituídos por `<ENV_ID>`.
- `28` capturas sanitizadas (1280×800; caixas: `t1-3` 23, `t1-terminal` 18, `t1-exec` 18, `t1-closeout` 18). Um resíduo em `CategoryInfo` na captura `07` foi corrigido e reverificado com zoom.
- Pacote fora do Git, com `28` PNGs e `33` arquivos de texto (31 textos, manifesto e somas). Os SHA-256 dos 28 originais não mudaram.

> **Aviso.** `t1-gov/transition-readiness` descende de `38a5eff`: é **estritamente local** e não deve receber push.

> **Exposição anterior.** `origin/main` já contém o nome de usuário local em `6` documentos v0.5 do vault, sem nome de máquina. Nenhuma opção de publicação da T1 resolve isso; o tratamento é parte de `D5`.

Nada foi publicado.

## 7. Checkpoints e preservação

| Marco | SHA |
| --- | --- |
| Baseline da T1 | `40c2f88e9d3b7fdb0d60d64d1825a09b99f99009` |
| Código homologado | `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2` |
| Dossiê da T1 | `38a5eff5b07f7bcb814a58d28287013e4eb61a2c` |
| T1-GOV Onda 1 | `484902cbeea0c97a215bd8a8a072b2a5a0ce195f` |
| T1-GOV Onda 2 | `c9cb9a0112af4984069797258d06ae20c03ccd05` |
| T1-GOV Onda 3 | `c7a528fe8692050a4991e79881eb08288ef0cefe` |
| T1-GOV Onda 4 (SHA auditado) | `6cfb9ca60f46adf7bf78eec02fa158468381bd81` |
| T1-GOV Onda 6 | o commit que registra o parecer (§8) |

**Zero código da T2:** `t2/hermes-core` continua em `b7bcf3bfe4`, limpa. A evidência da T1, os pareceres, `dist/`, `server/` e os documentos da raiz não mudaram desde `38a5eff5b0`.

Proveniência por onda, com os links das execuções: execution-provenance.md (não publicado).

## 8. Parecer independente final

**`APTO COM RESSALVAS` · `0` bloqueantes · `12` não bloqueantes.** Estado recomendado: **`T1 HOMOLOGADA · T2 BLOQUEADA`**.

- Auditor: Grok 4.7 (outro fornecedor), somente leitura, sobre `6cfb9ca60f46adf7bf78eec02fa158468381bd81`.
- Execução: T1-GOV Onda 5 Auditoria adversarial independente (Grok 4.7) (thread local, não pública)

As correções da Onda 6 são posteriores ao SHA auditado e **não foram reauditadas**. Este parecer não concede liberação da T2.

### 8.1 Critérios do §9

| # | Critério | Resultado |
| --- | --- | --- |
| 1 | Integridade da homologação T1 | `ATENDE` |
| 2 | Preservação de branches, worktrees, originais e evidências | `ATENDE` |
| 3 | Coerência entre ADRs, PR #19, Issue #15, Plano v0.2, BY e plano da T2 | `ATENDE COM RESSALVAS` (`NB-01..NB-07`) |
| 4 | Ausência de dependências ocultas ou circulares | `ATENDE` |
| 5 | Segurança da preparação | `ATENDE COM RESSALVAS` |
| 6 | Rastreabilidade documental | `ATENDE COM RESSALVAS` (`NB-08`) |
| 7 | Viabilidade de início imediato pelo `PROMPT_INICIO_T2.md` | `ATENDE COM RESSALVAS` (`NB-01`, `NB-02`, `NB-09`) |
| 8 | Ausência absoluta de implementação prematura da T2 | `ATENDE` |

Reconferido diretamente pelo auditor: 64/64 casos de referência; `vault-links` com 128 notas, 104 ids e 0 quebrados; `ui.test.mjs` 11/11; harness HC3 em `--check` e `--dry-run` com `EXIT=0` (blob `ff94c284…7202`), sem `--run`; pacote sanitizado com 28 PNGs, 33 textos, 60/60 somas SHA-256 e 0 dados pessoais ou tokens, com inspeção visual das capturas `02`, `05`, `06` e `07` (`t1-terminal`, `t1-3`, `t1-closeout`) e `07` (`t1-exec`); `msiexec` PID [PID oculto] vivo, `msiserver` `Running`/`Manual`; `t2/hermes-core` = `b7bcf3bfe4`, limpa e sem `node_modules`.

### 8.2 Disposição dos não bloqueantes

| ID | Achado | Disposição |
| --- | --- | --- |
| `NB-01` | `pnpm install` local contradizia o plano §6 | Corrigido na Onda 6: só no CI |
| `NB-02` | Ratificação condicional do `ADR-HC-003` sem padrão claro | Corrigido na Onda 6: **(a) Pausar** é o padrão; (b) só após 10/10 `PASS` e revisão com 0 bloqueantes |
| `NB-03` | `D2` juntava ensaios e push | Corrigido na Onda 6: `D2a` e `D2b` |
| `NB-04` | Remote `origin` local aceita push | Corrigido na Onda 6: proibição reforçada no prompt e em §2.1. Remotes não alterados |
| `NB-05` | Donos BY e escopo sem tela partidos entre `D1` e `D3` | Corrigido na Onda 6: ambos em `D1` |
| `NB-06` | Patch `RS1–RS5` ainda diz "T1 aberta" | **Preservado** como retrato de 24/12. Se `D4` for aprovada: aplicar o patch e depois o adendo do inventário §7 |
| `NB-07` | Plano v0.2 no Notion desatualizado | **Pós-aprovação:** adendo só com autorização de Pedro |
| `NB-08` | `commit_tested` da Onda 4 apontava para a Onda 3 | Corrigido na Onda 6 em `results.csv` |
| `NB-09` | Comando de hash frágil no PowerShell | Corrigido na Onda 6: `git cat-file blob` e hash em Node |
| `NB-10` | Passo 4 do prompt sem a condição da Etapa 0 | Corrigido na Onda 6: "somente se `D2a` estiver marcada" |
| `NB-11` | Forma canônica UTF-16 fora do corpo do `ADR-HC-004` | **Pós-aprovação:** registrar no aceite `D1`, sem apagar o texto atual |
| `NB-12` | `P-05` não nomeava a onda dos 64/64 | Corrigido na Onda 6: Ondas 0, 2 e 5 citadas |

Total: 9 corrigidos e 3 preservados ou pós-aprovação (`NB-06`, `NB-07`, `NB-11`).

---

> **Cópia publicada e sanitizada.** 5 identificador(es) mascarado(s) e 4 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
