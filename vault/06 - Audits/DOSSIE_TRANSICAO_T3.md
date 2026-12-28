---
id: DOSSIE-TRANSICAO-T3
title: "Dossiê Executivo de Transição para a T3 — Hermes Code"
type: audit
status: final-reviewed
gate_status: T2_HOMOLOGADA_T3_BLOQUEADA
created: 2026-12-26
updated: 2026-12-26
baseline_sha: 40c2f88e9d3b7fdb0d60d64d1825a09b99f99009
t1_homologated_sha: b7bcf3bfe49a65ffe81bc584407fe367c1a036b2
t2_homologated_sha: a53bbfca77f2790d2afc75dfaa71a4a1087cc5a9
t2_ci_run_id: "51900932205"
related_documents: [DOSSIE-HOMOLOGACAO-T2, DOSSIE-HOMOLOGACAO-T1, DOSSIE-T1-GOV-T2, ADRS-HC, AUDIT-ARCH-HERMES-T3]
authors: [antigravity-orchestrator-neon]
---

# Dossiê Executivo de Transição para a T3 — Hermes Code

26/12/2026 · **T1 = `HOMOLOGADA`** (`b7bcf3bfe4`) · **T2 = `HOMOLOGADA`** (`a53bbfca77`, Run `51900932205`, [[DOSSIE-HOMOLOGACAO-T2]]) · **`T3 = PREPARADA — BLOQUEADA ATÉ AUTORIZAÇÃO DE INÍCIO`**.

> Este documento é exclusivamente preparatório e executivo. **Nenhum código, branch ou implementação da T3 foi iniciada.**

## 1. Base técnica consolidada e invariantes de entrada

| Item | Valor / Estado |
| --- | --- |
| Baseline original | `40c2f88e9d3b7fdb0d60d64d1825a09b99f99009` (`origin` local proibido para push) |
| T1 homologada | `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2` (dossiê congelado `38a5eff5b0`) |
| **T2 homologada (ponto de partida da T3)** | **`a53bbfca77f2790d2afc75dfaa71a4a1087cc5a9`** (`18` commits, `77` arquivos, `10` upstream `+161/-65`, `0` caminhos proibidos) |
| CI T2 final | Run [`51900932205`](https://github.com/PedroPereira123/hermes-code/actions/runs/51900932205) (`13/13` `success`, `22/22` mutações eliminadas, `0` falhas T1) |
| Contratos prontos para consumo | `28` RPCs autenticados (`7` leitura `orchestration:read`, `21` operação `orchestration:operate`), `hermes.sqlite` (Estratégia C), `permissionTable.ts` Default Deny, `mcp-client` bloqueado |
| Worktree de governança | `t1-gov/transition-readiness` (**estritamente local, sem upstream / sem push**) |
| Remotes de código | `github` = único destino de push autorizado (`hermes-code`); `upstream` = `DISABLED`; `origin` = proibido |
| Standalone Hermes & host | `dist/`, `server/` intocados; `msiexec.exe` PID [PID oculto] preservado |

## 2. Arquitetura e plano executivo em ondas da T3 (sem código)

### Onda T3-0 — Pré-requisitos obrigatórios e dívida técnica T2 (antes da consolidação da UI)

1. **Fechamento integral de `NB-07..NB-10` (sem dispensa, RED → GREEN + CI + auditoria cross-provider):**
   - **`NB-09` (P0):** separar o reinício de estados (`review`/`approval`) do retorno antecipado de registro histórico em `invalidateAcceptance` (`packages/hermes-core/src/ops.ts:85`), garantindo que nova revisão material reinicie `rejected`, `in_review` e `changes_requested`.
   - **`NB-10` (P0):** invalidar solicitações abertas paralelas de entrega na regressão de `criterion.met`, mesmo após reabertura prévia da execução (`in_progress`) em patches separados (`packages/hermes-core/src/states.ts:84–86`, `ops.ts`).
   - **`NB-07` (P1):** considerar existência de linhagem prévia ao decidir registro de nova revisão em `recordDeliveries` (`apps/server/src/hermes/HermesService.ts:925–929`, `959`), preservando sequências intermediárias para grupos com apenas revisão técnica.
   - **`NB-08` (P1):** compartilhar `normalizeText` (`canonical.ts:40`) entre `criteriaChanged`/`materialChange` (`ops.ts:812–823`) e a canonicalização, preservando distinção entre ausente e string vazia.
2. **Verificação `BY-11` (entrada obrigatória da T3):** testar empiricamente se automação de navegador/preview consegue operar a UI autenticada e acionar "Aprovar"; desenhar e implementar barreira ou registro explícito de mitigação antes de liberar a UI de aprovação.
3. **Acompanhamento contínuo:** vigiar `NB-04` (peers transitivos em `pnpm-lock.yaml`) e o pico máximo de latência de escrita observado no Windows 2025 (`138,36 ms`, `p95 = 11,49 ms`).

### Onda T3-1 — Painel de Gestão (Web / Desktop UI)

- Consumo exclusivo dos `28` RPCs autenticados da T2 (nenhuma lógica de negócio ou autorização no cliente).
- Separação visual rigorosa entre `execution`, `completion` e `formalState` (`100/25` vs `100/100`, `ADR-HC-004` item 17 — proibido exibir conclusão ponderada como estado formal concluído).
- **Aviso visual obrigatório de `DA-01`** (instalação local de confiança; política de integridade por projeto).
- Degradação explícita quando o módulo Hermes estiver indisponível (`T3` segue funcional).
- Conformidade com `i18n:check`, `knip:check`, `vpr check`, escape de texto editável/externo e controles acessíveis por teclado.

### Onda T3-2 — Context Builder, Prévia/Consentimento e Briefing em dois provedores

- Portar/acoplar `Context Builder` determinístico com `4` perfis, prévia obrigatória, consentimento explícito, manifesto com SHA-256 do conteúdo **enviado** (não do lido), omissões declaradas, redação profunda (`BY-10`) e categorias de saída (`DA-02`, `RF-17`).
- Controles ativos e negativos obrigatórios de **`BY-06`** (composer/anexos) e **`BY-08`** (provedor direto — bloquear transmissão sensível sem controle; documentar canais fora do briefing como risco).
- **Briefing demonstrado em dois provedores** (`ADR-HC-004` crit. 6 — Codex e Claude Code, conforme acesso existente), tratando explicitamente o risco `R11` (limite de `120.000` caracteres em `chatAttachment.ts` / `ContextHandoffService.ts`).

### Onda T3-3 — Vínculos observacionais T3 ↔ Hermes, Handoff governado e Fechamento E2E

- Vínculos por referência `(ambiente, identificador, proveniência)` para threads, runs, subagentes (`BY-03`) e worktrees (`BY-04`), sem duplicar transcrições no `hermes.sqlite`.
- Reconciliação idempotente `active` / `orphan` / `unavailable` sem jamais inferir aceite (`BY-12`); encerramento de sessão não altera aprovação nem conclusão (`ADR-HC-004` crit. 5).
- Handoff governado com checkpoint e marcação explícita de handoff nativo não governado (`BY-07`).
- Instrumentação para medir **fadiga de reaprovação** (`ADR-HC-004`, riscos).
- Fechamento: suítes E2E reais em Ubuntu e Windows 2025, `0` regressões T1/T2, mutações sem sobreviventes, auditoria adversarial independente cross-provider (`0` bloqueantes) e dossiê de homologação T3.

### Exclusões explícitas da T3

- Dados reais e credenciais reais (retidos até **`DA-05`**: cifragem em repouso e backups).
- Escrita GitHub/Git ativa ou sincronização com rede (T4/T5).
- Ferramenta MCP do Hermes e escrita por agente (ADR e gate próprios).
- RBAC multiusuário, login próprio, mobile ou acesso remoto.
- Qualquer alteração no standalone Hermes (`dist/`, `server/` em `Projeto-Hermes`).

## 3. Regime operacional vinculante (`REMOTE-FIRST / HUMAN-ON-EXCEPTION`)

A execução da T3 (quando autorizada) operará sob autonomia operacional integral:

- **Ciclo interno autônomo:** implementar → rodar CI remoto gratuito (**US$ 0**) → auditoria adversarial cross-provider → remediar achados técnicos → reauditar até `0` bloqueantes → atualizar evidências locais → avançar para a onda seguinte, **sem solicitar aprovações intermediárias para problemas técnicos compreendidos no escopo autorizado**.
- **Critérios taxativos de escalonamento humano:**
  1. Decisão estratégica, abertura de nova fase ou alteração de escopo.
  2. Impedimento efetivamente incontornável (ex.: mesma falha de CI `3` vezes sem causa raiz identificável, indisponibilidade sem contorno de provedor/runner, ou conflito direto entre ADRs).
  3. Qualquer ato fora da autorização vigente (`D4`, `D5`, merge, abertura de PR, tag, release, deploy, cobrança adicional ou dados reais sem `DA-05`).
- **Limites de ambiente mantidos:** notebook 4 GiB RAM (1 agente de escrita por vez; zero `pnpm install`, build, typecheck ou lint pesado local), identidade Git neutra, zero PII/tokens/caminhos locais em código/docs/logs, `msiexec.exe` PID [PID oculto] preservado.

## 4. Matriz de prontidão e gates da T3

| ID | Item | Estado | Observação |
| --- | --- | --- | --- |
| `T3-P01` | T0, T1 e T2 homologadas | `READY` | `b7bcf3bfe4` e `a53bbfca77` (Run `51900932205`) |
| `T3-P02` | ADRs `HC-001..005` e donos `BY-01..BY-12` | `READY` | Confirmados em `D1` e `HC3-RAT` |
| `T3-P03` | Persistência `hermes.sqlite` e `28` RPCs | `READY` | `151/151` servidor real em Ubuntu e Windows 2025 |
| `T3-P04` | Dívida `NB-07..NB-10` (prioridade `NB-09`/`NB-10`) | `GATE_T3_0` | Sem dispensa; fechar antes de consolidar UI |
| `T3-P05` | Verificação `BY-11` (browser/preview vs aprovação) | `GATE_T3_0` | `ABERTO` desde a T1-GOV; verificar na Onda T3-0 |
| `T3-P06` | `BY-06`, `BY-08` (saída) e `BY-07` | `PLANNED_T3` | Obrigatórios na saída da T3 |
| `T3-P07` | Briefing em dois provedores (`ADR-HC-004` crit. 6) | `PLANNED_T3` | Codex e Claude Code na Onda T3-2 |
| `T3-P08` | Cifragem em repouso (`DA-05`) | `BLOQUEIA_DADOS_REAIS` | T3 opera somente com dados sintéticos até `DA-05` |

## 5. Decisões estratégicas mínimas para abrir a T3

| ID | Decisão | Recomendação |
| --- | --- | --- |
| `T3-D1` | Autorizar início da T3 em nova branch `t3/hermes-ui-context` criada a partir de `a53bbfca77`, com push exclusivo em `github` e CI remoto gratuito (US$ 0) | Autorizar Ondas `T3-0..T3-3` sob `REMOTE-FIRST / HUMAN-ON-EXCEPTION`, sem aprovações intermediárias técnicas |
| `T3-D2` | Confirmar Codex e Claude Code como os dois provedores do briefing (`ADR-HC-004` crit. 6) e o escopo web/desktop da UI (sem mobile) | Confirmar conforme plano v0.2 e acessos existentes |
| `T3-D3` | Manter `D4` e `D5` negadas e proibir dados reais até `DA-05` | Manter conforme decisão de 26/12/2026 |

## 6. Checklist enxuto de autorização futura (não preenchido)

- [ ] **`T3-D1`** — Autorizo abrir a branch `t3/hermes-ui-context` a partir de `a53bbfca77` e executar as Ondas `T3-0..T3-3` com autonomia operacional (`REMOTE-FIRST / HUMAN-ON-EXCEPTION`, push exclusivo `github`, US$ 0 incremental).
- [ ] **`T3-D2`** — Confirmo UI web/desktop (sem mobile) e briefing demonstrado com Codex e Claude Code.
- [ ] **`T3-D3`** — Mantenho `D4`, `D5`, merge, PR, tag, release, deploy, standalone Hermes e dados reais (`DA-05`) expressamente **não autorizados**.

Enquanto `T3-D1` não for marcada por Pedro, a T3 permanece **`PREPARADA — BLOQUEADA`**.

---

> **Cópia publicada e sanitizada.** 2 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
