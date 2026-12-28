# Autorização Executiva Humana — Hermes Code T3

- **Data da ratificação:** `2026-12-26`
- **Autoridade:** Pedro — proprietário do Projeto Hermes
- **Referência executiva ratificada:** `vault/06 - Audits/DOSSIE_TRANSICAO_T3.md` (`id: DOSSIE-TRANSICAO-T3`, §6), registrado no commit local de governança `d5c7117d67cea694b57c92c19421c3549c763164` (`t1-gov/transition-readiness`, estritamente local, sem push).
- **Base técnica de entrada:** T2 homologada em `a53bbfca77f2790d2afc75dfaa71a4a1087cc5a9` (CI Run `51900932205`, `13/13` jobs ativos `success`, `DOSSIE_HOMOLOGACAO_T2.md`).
- **Regime operacional:** **`REMOTE-FIRST / HUMAN-ON-EXCEPTION / US$ 0 INCREMENTAL`**

## 1. Decisões formalmente ratificadas

| ID | Decisão ratificada | Efeito vinculante |
| --- | --- | --- |
| **`T3-D1`** | Autorização de abertura e execução integral da T3 | Abre a branch `t3/hermes-ui-context` a partir de `a53bbfca77f2790d2afc75dfaa71a4a1087cc5a9`; autoriza a execução sequencial das Ondas `T3-0..T3-3` com autonomia operacional integral (implementação, testes RED→GREEN, CI remoto gratuito, delegações, auditorias independentes cross-provider, remediações e reauditorias), sem aprovações intermediárias técnicas. Push autorizado **exclusivamente** em `github` (`PedroPereira123/hermes-code`), na branch `t3/hermes-ui-context`. |
| **`T3-D2`** | Escopo de interface e briefing | Confirma interface **web/desktop** (sem mobile) e **demonstração real de briefing em dois provedores: Codex e Claude Code** (`ADR-HC-004` crit. 6, com dados exclusivamente sintéticos; sem simulação nem substituição de provedor). |
| **`T3-D3`** | Proibições e limites mantidos | Mantém expressamente **não autorizados**: `D4` (PR #19, RS-1..RS-5, Issue #15), `D5` (publicação sanitizada T1, 6 docs v0.5 no remoto), merge, abertura de PR, tag, release, deploy, publicação de branch local de governança, alterações no standalone Hermes (`dist/`, `server/`), caminhos upstream proibidos e uso de dados ou credenciais reais até `DA-05`. |

## 2. Escopo autorizado por onda

1. **Onda T3-0 — Pré-requisitos e dívida técnica T2:** fechamento integral e sem dispensa de `NB-09` (P0), `NB-10` (P0), `NB-07` (P1), `NB-08` (P1), verificação empírica e barreira técnica verificável de `BY-11`, acompanhamento de `NB-04` e latência máxima de escrita no Windows 2025.
2. **Onda T3-1 — Painel de Gestão (Web/Desktop):** consumo exclusivo dos `28` RPCs autenticados da T2, separação visual rigorosa entre `execution`, `completion` e `formalState` (`100/25` vs `100/100`), aviso visual obrigatório de `DA-01`, degradação explícita sem destruição quando Hermes estiver indisponível, `i18n:check`, `knip:check` e `vpr check`.
3. **Onda T3-2 — Context Builder e Briefing Governado:** 4 perfis, prévia obrigatória, consentimento explícito, manifesto SHA-256 do conteúdo efetivamente enviado, omissões declaradas, redação profunda (`BY-10`), categorias (`DA-02`, `RF-17`), tratamento verificável de `R11` (`120.000` caracteres), controles ativos e negativos de `BY-06` e `BY-08`, demonstração real em Codex e Claude Code.
4. **Onda T3-3 — Vínculos Observacionais, Handoff Governado e Fechamento E2E:** referências `(ambiente, id, proveniência)` para threads, runs, subagentes (`BY-03`) e worktrees (`BY-04`), reconciliação idempotente sem inferir aceite (`BY-12`, `ADR-HC-004` crit. 5), handoff governado com detecção de handoff nativo não governado (`BY-07`), instrumentação de fadiga de reaprovação, E2E reais em Ubuntu e Windows 2025, `0` regressões T1/T2, mutações sem sobreviventes, auditoria adversarial independente final (`0` bloqueantes) e dossiê de homologação T3.

## 3. Estado de parada obrigatório

A execução deve encerrar em **`T3 = TECNICAMENTE CONCLUÍDA — AGUARDANDO HOMOLOGAÇÃO HUMANA`**, sem homologar em nome de Pedro e sem praticar nenhum ato vedado por `T3-D3`.

## 4. Critérios de escalonamento humano (exceção)

- Decisão estratégica, abertura de nova fase ou alteração de escopo.
- Conflito material entre ADRs vigentes.
- Mesma falha de CI `3` vezes sem causa raiz identificável.
- Impedimento efetivamente incontornável (ex.: impossibilidade técnica de provar `BY-11` ou indisponibilidade sem contorno de provedor obrigatório/runner).
- Custo incremental > US$ 0.
- Necessidade de editar caminho proibido ou qualquer risco não bloqueado de transmissão sensível.
- Homologação final da T3.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
