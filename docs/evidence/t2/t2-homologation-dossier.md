# Dossiê de Homologação Técnica — Hermes Code T2

- **Data:** 2026-12-26
- **Estado:** **`T2 = HOMOLOGADA (2026-12-26)`** · **`T3 = PREPARADA — BLOQUEADA ATÉ AUTORIZAÇÃO DE INÍCIO`**
- **Dossiês formais no vault:** [DOSSIE_HOMOLOGACAO_T2.md](../../../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T2.md) · [DOSSIE_TRANSICAO_T3.md](../../../vault/06%20-%20Audits/DOSSIE_TRANSICAO_T3.md)
- **Autoridade de ratificação/aceite:** Pedro — proprietário do Projeto Hermes
- **Regime operacional:** `REMOTE-FIRST / HUMAN-ON-EXCEPTION` (custo incremental: **US$ 0**)
- **Placeholders:** `<HOME>`, `<WORKSPACE_ROOT>`, `<HERMES_T13_ROOT>`, `<LOCAL_HOST>`

> **Registro formal de homologação (2026-12-26):** Pedro homologou formalmente a T2 no commit `a53bbfca77f2790d2afc75dfaa71a4a1087cc5a9` (Run `51900932205`, parecer `APTO COM RESSALVAS`, `0` bloqueantes). As ressalvas `NB-07..NB-10` foram aceitas exclusivamente para **diferimento controlado à T3, sem dispensa** (correção obrigatória antes da consolidação da interface correspondente, prioridade `NB-09` e `NB-10`). `D4`, `D5`, merge, PR, tag, release, deploy, standalone e início da implementação da T3 permanecem **não autorizados**.

## 1. Linhagem e integridade de SHAs

| Referência | Branch / Local | SHA | Estado |
| --- | --- | --- | --- |
| Baseline original T1 | `hermes/t1-baseline` (`origin` local proibido) | `40c2f88e9d3b7fdb0d60d64d1825a09b99f99009` | preservada |
| Candidato T1 homologado | `t1/remediation/t1-candidate` | `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2` | preservado (Run `51794547435`, 11/11) |
| Aceite / dossiê T1 | `t1/remediation/t1-homologation-dossier` | `38a5eff5b07f7bcb814a58d28287013e4eb61a2c` | congelado (`0` diff nos arquivos T1) |
| Etapa 0 (`HC3-E1..E10`) | `t2-stage0/hc3-trials` | `4beb017808acefe7fe704ac5ffdec88ae961198f` | Run `51824856308` (5/5 `success`) |
| **Entrega T2 (Ondas 1–4 + remediação final)** | **`github/t2/hermes-core`** | **`a53bbfca77f2790d2afc75dfaa71a4a1087cc5a9`** | **Run `51900932205` (13/13 `success`)** |
| Governança local T2 | `t1-gov/transition-readiness` (local-only, **sem push**) | atualizada neste commit | estritamente local |

## 2. Histórico de ondas e auditorias independentes (cross-provider)

| Etapa | SHA marco | CI Run | Implementação | Auditoria independente | Veredito |
| --- | --- | --- | --- | --- | --- |
| Etapa 0 (`HC3-E1..E10`) | `4beb017808` | `51824856308` (5/5) | Harness + protótipo | Grok 4.7 | `APTO COM RESSALVAS` (`0B/8NB`) |
| Onda 1 (núcleo puro) | `40a9724f12` | `51864114505` (12/12) | Claude Opus 5.6 | Grok 4.7 (revisão + reauditoria) | `0` bloqueantes após fix |
| Onda 2 (contratos/Default Deny/mutações) | `e88549cb1a` | `51872558623` (12/12) | Claude Opus 5.6 | GPT-6.3 Astra (3 rodadas) | `APTO COM RESSALVAS` (`0B/1NB` baixo `NB-06` fechado na Onda 3) |
| Onda 3 (persistência/RPC/servidor real) | `a511dc9f3b` | `51885866889` (13/13) | Claude Opus 5.6 | Grok 4.7 (2 rodadas) | `APTO COM RESSALVAS` (`0B/1NB` `NB-W3-01` fechado na Onda 4) |
| Onda 4 (fechamento E2E + docs) | `e3416260e8` | `51889505184` (13/13) | Claude Opus 5.6 | GPT-6.3 Astra (final, rodada 1) | `BLOQUEADO` (`5B/5NB`: `B-01..B-05`, `NB-01..NB-05`) |
| Onda 4 (remediação final, rodada 1) | `e09b2076f8` | `51897780011` (13/13) | Claude Opus 5.6 + `vp fmt` | GPT-6.3 Astra (reauditoria dirigida) | `BLOQUEADO` (`2B/1NB`: `B-01` parcial, `B-06`, `NB-06`) |
| **Onda 4 (remediação final, rodada 2)** | **`a53bbfca77`** | **`51900932205` (13/13)** | Coordenador (`previousParent` + alinhamento `ops.ts`) | GPT-6.3 Astra (confirmação final) | **`APTO COM RESSALVAS`** (`0B/4NB`: `NB-07..NB-10`; `12/12` achados anteriores `RESOLVIDOS`; `ADR-HC-004: ATENDE COM RESSALVAS`) |

## 3. Resultados do CI final — Run `51900932205` (`a53bbfca77`)

| Job / Resultado | Status | Arquivos | Total | Passaram | Falhas | Pulados | Observação |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `checks` | `PASS` | — | — | — | `0` | — | `knip:check`, `i18n:check`, `vpr check` |
| `hermes-core-ubuntu-latest` | `PASS` | `10` | `171` | `171` | `0` | `0` | `hermes-core` `149/149` + `boundary-rule` `22/22` |
| `hermes-core-windows-2025` | `PASS` | `10` | `171` | `171` | `0` | `0` | Idêntico ao Ubuntu |
| `contracts-auth` | `PASS` | `29` | `593` | `593` | `0` | `0` | `contracts` 161, `rpc-authorization` 30, `permission-table` 162, `hermes-rpc-auth` 189, `mutation-runner` 51 |
| `mutations` | `PASS` | — | `22` | `22` | `0` | `0` | `22/22` `killed`, `targetsUnchanged: true` |
| `hermes-server-ubuntu-latest` | `PASS` | `4` | `151` | `151` | `0` | `0` | `53 + 91 + 6 + 1` (`dist/bin.mjs` real, `A8`/`A9`) |
| `hermes-server-windows-2025` | `PASS` | `4` | `151` | `151` | `0` | `0` | `53 + 91 + 6 + 1` (`dist/bin.mjs` real, `A8`/`A9`) |
| `t1-ubuntu-shard-1..4` | `PASS` | `589` | `7.905` | `7.835` | `0` | `70` | `0` regressões |
| `t1-windows` | `PASS` | `41` | `801` | `489` | `0` | `312` | `0` regressões |
| `evidence` | `PASS` | `16` | — | — | `0` | — | `"problems": []`, `16/16 SHA256SUMS.txt` OK, `0` PII hits |

Artefato local: `<HERMES_T13_ROOT>/artifacts/t2-final-run-51900932205` · GitHub artifact ID `17894675003` (`9.052` bytes, ZIP SHA-256 `2d92b46163f10f40ee81c08380246320be0eb7b44443d3255d73c91dd9e2ce8c`, `17/17` arquivos idênticos byte a byte) · SHA-256 de `SHA256SUMS.txt`: `96fa36bddf5661a15372c53b6cf0ccc8bb5e45e11fb1e2a670f2701ecc7e83f8`.

## 4. Documentos de evidência obrigatórios da T2

- [threat-model-t2.md](threat-model-t2.md) (`ADR-HC-002` crit. 1)
- [delivery-revision-contract.md](delivery-revision-contract.md) (`ADR-HC-004` crit. 1)
- upstream-touchpoints.md (não publicado) (`ADR-HC-005` crit. 4 — `10` arquivos upstream tocados, `0` arquivos proibidos)
- [parity-and-acceptance-matrix.md](parity-and-acceptance-matrix.md) (`A1–A10`, `64/64` golden, `BY-05/08/10/12`, `R2-A..D`, `NB-01..NB-07` + `NB-W3-01`, telemetria)

## 5. Decisões e atos que permanecem NÃO AUTORIZADOS

- `D4` — Merge do PR #19, patch remoto RS-1..RS-5, edição/fechamento da Issue #15.
- `D5` — Publicação sanitizada da evidência T1, push de branch documental, alteração dos 6 docs v0.5 remotos, reescrita de histórico Git.
- Merge em `main`, criação de PR/tag/release, deploy em produção ou uso de dados/credenciais reais antes da cifragem `DA-05`.
- Modificação do standalone Hermes ou da baseline T1.

## 6. Riscos residuais e pré-requisitos da T3

- `DA-05` (`ADR-V05-005` item 3): cifragem em repouso e backups obrigatória antes de dados reais.
- `BY-11` (browser/preview acionando aprovação na UI): verificação obrigatória antes do painel de Gestão na T3.
- `NB-04` (Onda 1): atualização de peers transitivos em `pnpm-lock.yaml` (sem regressão T1 observada).
- Aviso visual da limitação `DA-01` na interface gráfica e briefing com dois provedores (`ADR-HC-004` crit. 6): pertencem à T3.
- Parecer final de confirmação `codex`/`gpt-6.3-astra` sobre `a53bbfca77`: **`APTO COM RESSALVAS` (`0` bloqueantes, `4` não bloqueantes)**; `12/12` achados anteriores (`B-01..B-06`, `NB-01..NB-06`) `RESOLVIDOS`; `ADR-HC-004: ATENDE COM RESSALVAS`. Ressalvas aceitas por Pedro exclusivamente para **diferimento controlado à T3, sem dispensa** (obrigatórias antes da consolidação da UI correspondente, prioridade **`NB-09`** e **`NB-10`**):
  - `NB-07` (média): grupo com apenas revisão técnica (`approval: "not_required"`) pode não registrar sequência intermediária após invalidação enquanto não houver nova submissão.
  - `NB-08` (baixa): `ops.ts` compara texto bruto em vez de `normalizeText`, podendo invalidar aceite de forma conservadora em edições canonicamente equivalentes (espaços/CRLF) sem avançar sequência.
  - `NB-09` (média): `invalidateAcceptance` retorna cedo quando não há aceite aprovado, mantendo `rejected`/`in_review`/`changes_requested` em nova revisão material (sem conceder aprovação indevida; julgamentos antigos seguem bloqueados).
  - `NB-10` (média): reabertura prévia de execução (`in_progress`) seguida de regressão de `criterion.met` em patches separados não zera solicitação paralela aberta na mesma revisão (conteúdo/revisão idênticos e elegibilidade reavaliada no julgamento).

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 3 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
