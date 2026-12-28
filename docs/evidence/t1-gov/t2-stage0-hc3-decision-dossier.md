# Dossiê Técnico de Decisão — Etapa 0 da T2 (`ADR-HC-003` / `HC3-E1..E10`)

- **Data:** 2026-12-25
- **Estado da Etapa 0:** **`CONCLUÍDA — PAUSADA NO GATE DE PERSISTÊNCIA (AGUARDANDO RATIFICAÇÃO HUMANA DO ADR-HC-003)`**
- **Autoridade de decisão:** Pedro — proprietário do Projeto Hermes
- **Regime operacional:** `REMOTE-FIRST, HUMAN-ON-EXCEPTION` até `05/01/2027` · Custo adicional: **US$ 0** (somente runners públicos padrão `ubuntu-latest` e `windows-2025`)
- **Critério de ratificação aplicado:** **Alternativa (a) — PAUSAR APÓS ETAPA 0** (sem promoção condicional automática)
- **Placeholders:** `<HOME>`, `<WORKSPACE_ROOT>`, `<HERMES_T13_ROOT>`, `<LOCAL_HOST>`

> **Gate preservado:** `ADR-HC-003` permanece `status: proposed` (`ratification: blocked-until-trials`). `ADR-V05-005` permanece inalterado. A branch `t2/hermes-core` permanece limpa em `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2`, sem `node_modules`, sem código das Ondas 1–4 e sem push.

## 1. SHAs, branches e execuções

| Artefato / Branch | Repositório / Worktree | SHA / Referência | Estado |
| --- | --- | --- | --- |
| Baseline original T1 | `<HOME>/hermes-t1/repo` (`hermes/t1-baseline`) | `40c2f88e9d3b7fdb0d60d64d1825a09b99f99009` | limpo, intocado (`origin` local proibido) |
| Código homologado T1 | `<HERMES_T13_ROOT>/repo` (`t1/remediation/t1-candidate`) | `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2` | limpo, intocado (CI T1 Run `51794547435`, 11/11) |
| Branch de implementação T2 | `<HERMES_T13_ROOT>/t2-worktree` (`t2/hermes-core`) | `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2` | limpa, sem `node_modules`, sem código T2, sem push |
| Branch descartável Etapa 0 | `<HERMES_T13_ROOT>/stage0-hc3-worktree` (`t2-stage0/hc3-trials`) | `4beb017808acefe7fe704ac5ffdec88ae961198f` | descartável; push exclusivo em `github/t2-stage0/hc3-trials`; 0 arquivos de produto alterados |
| Dossiê T1 congelado | `Projeto-Hermes` (`t1/remediation/t1-homologation-dossier`) | `38a5eff5b07f7bcb814a58d28287013e4eb61a2c` | congelado, 0 diff em caminhos preservados |
| Fechamento T1-GOV | `<WORKSPACE_ROOT>` (`t1-gov/transition-readiness`) | `833ddc0268f95abe283cd91f21683e3ae83e1d70` | base anterior local-only |
| Checkpoint 1 (D1 + autorização T2) | `<WORKSPACE_ROOT>` (`t1-gov/transition-readiness`) | `8ec48b1b190753d25385081aacbcf41310dfd538` | commit local-only, sem push |
| Harness `hc3-trials-harness.mjs` | Git blob / SHA-256 binário | blob `840050563f9d0afc5877725a4903174a3ff5fa52` · SHA-256 `ff94c284218599bc573bda419f116e10a6350b9b772d895258f5f1d7c92f7202` | exato e imutável |
| CI Etapa 0 — tentativa 1 (remediada) | `PedroPereira123/hermes-code` Run `51824315765` | SHA `c20f61bc31f468d87f67102a9f4a6a006b7c6104` | Parte A 10/10 nos 2 SO; Parte B 8/10 (2 falhas de script em E1/E9 corrigidas) |
| CI Etapa 0 — execução final | `PedroPereira123/hermes-code` Run `51824856308` | SHA `4beb017808acefe7fe704ac5ffdec88ae961198f` | **5/5 jobs `success`** (`ubuntu-latest` + `windows-2025` + cross-OS E7 + consolidação) |
| Artefatos locais baixados | `<HERMES_T13_ROOT>/artifacts/t2-stage0-run-51824856308` | `5` `SHA256SUMS.txt` · `34` arquivos verificados · `0` falhas | íntegros |

## 2. Registro das decisões executivas

Fonte: [t2-executive-authorization-2026-12-25.md](t2-executive-authorization-2026-12-25.md) (Checkpoint 1, `8ec48b1b190753d25385081aacbcf41310dfd538`).

- **`D1`:** `AUTORIZADO` e aplicado (ADRs `HC-001`, `HC-002` com `DA-01` nominal e limitação multiusuário, `HC-004` com definições vinculantes completas, `HC-005`, `DigestPort`, CRUD humano por RPC sem tela, alerta p95 > 50 ms sem reprovação automática, donos `BY-01..BY-12` confirmados, decisor único + Default Deny + integridade).
- **`D2a`:** `AUTORIZADO` e concluído (`HC3-E1..E10`, Partes A e B, Ubuntu e Windows 2025, auditoria adversarial independente).
- **`D2b`:** `AUTORIZADO` e cumprido dentro dos limites (push exclusivo de `github/t2-stage0/hc3-trials`, sem force-push, sem PR/merge/release/tag).
- **`D3`:** `AUTORIZADO COM CONDIÇÃO SUSPENSIVA` — **não executado**; bloqueado até ratificação humana do `ADR-HC-003`.
- **`EARLY`, `D4`, `D5`:** `NÃO AUTORIZADO` — preservados intocados (PR #19 aberto, Issue #15 aberta, pacote D5 e 6 docs v0.5 intocados).

## 3. Estado atualizado dos ADRs

| ADR | Estado atual | Observação |
| --- | --- | --- |
| `ADR-HC-001` | `accepted` (2026-12-25, D1) | Nota parcial aplicada em `ADR-V05-002` (apenas Hermes Code; standalone preservado) |
| `ADR-HC-002` | `accepted` (2026-12-25, D1) | Confirmação nominal de `DA-01` (exclusivo instalação local de confiança; limitação multiusuário gravada); notas parciais em `ADR-V05-003`, `ADR-V04-002`, `ADR-V04-007` |
| `ADR-HC-003` | **`proposed` (`blocked-until-trials`)** | **Não convertido.** Pronto para decisão humana de ratificação |
| `ADR-HC-004` | `accepted` (2026-12-25, D1) | Definições vinculantes completas gravadas sem apagar histórico; nota parcial em `ADR-V05-004` |
| `ADR-HC-005` | `accepted` (2026-12-25, D1) | Continuidade upstream formalizada |
| `ADR-V05-005` | `accepted` (sem alteração) | Notas parciais retidas até ratificação do `ADR-HC-003` |

## 4. Matriz completa `HC3-E1..E10` (Run `51824856308`, SHA `4beb017808`)

Ambiente comum nos dois runners: `Node v26.15.1`, `SQLite 3.54.1`, target fixado em `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2`, `BUILD_MIGRATION_HEAD = 181`, 0 arquivos de produto alterados.

| Ensaio | Origem | Parte A (Ubuntu) | Parte A (Win 2025) | Parte B (Ubuntu) | Parte B (Win 2025) | Evidência principal (Parte B) |
| --- | --- | --- | --- | --- | --- | --- |
| `HC3-E1` | `E1` | `PASS` (123.0 ms) | `PASS` (18.6 ms) | `PASS` (1197.8 ms) | `PASS` (1538.1 ms) | 181 migrações T3 + 2 migrações Hermes; `server-owner.sqlite` e `hermes-owner.sqlite` coexistem; snapshot `statev2.sqlite*` idêntico antes/depois (ativo e fechado) |
| `HC3-E2` | `E2, E-P01` | `PASS` (14.5 ms) | `PASS` (26.5 ms) | `PASS` (380.8 ms) | `PASS` (761.7 ms) | Falha v3 `ERR_SQLITE_ERROR` revertida para v2 (`integrity_check=ok`); T3 real inicia e grava projeto; v3 corrigida sobe e repete idempotente |
| `HC3-E3` | `E3` | `PASS` (5.3 ms) | `PASS` (7.0 ms) | `PASS` (371.8 ms) | `PASS` (689.9 ms) | `HERMES_VERSION_NEWER` recusada pelo cabeçalho antes de abrir SQLite/lock; 2 arquivos `hermes*` byte-idênticos (0 `-wal`/`-shm`); T3 real íntegro |
| `HC3-E4` | `E4` | `PASS` (13.0 ms) | `PASS` (18.7 ms) | `PASS` (934.9 ms) | `PASS` (2543.5 ms) | T3 sem módulo Hermes executa `DatabaseMaintenance.inspect/compact` (`prune-events`, `vacuum`, `rebuild-search`, `checkpoint`), importação real V1→V2 (`initializeV2Database` + `LegacyV1ThreadImporter`) e `removeLegacyDatabase`; `hermes.sqlite` com SHA-256 100% inalterado nos dois fluxos |
| `HC3-E5` | `E5, E-P02` | `PASS` (16.3 ms) | `PASS` (21.3 ms) | `PASS` (557.7 ms) | `PASS` (1067.2 ms) | `RuntimeLayer` + `ProjectService` + `OrchestratorV2` + `ProjectionStoreV2` reais em disco; `thread.delete` gera `orphan` (1); pasta T3 ausente gera `unavailable` (2) preservando `last_known`; projeto editável (`revision=2`); 0 conclusões automáticas |
| `HC3-E6` | `E6, E-P03` | `PASS` (30.0 ms) | `PASS` (69.6 ms) | `PASS` (595.3 ms) | `PASS` (1117.8 ms) | Restauração recusada com escritor ativo (`HERMES_WRITER_BUSY`), backup corrompido (`BACKUP_HASH_MISMATCH`/estrutura) e versão nova (`HERMES_VERSION_NEWER`); `.before-restore` preservado; 1 omissão (`k2`) relatada; `STALE_LINEAGE` bloqueia pedido antigo com 0 eventos; reconciliação idempotente (`changed: 1 → 0`); `statev2.sqlite` intocado |
| `HC3-E7` | `E6, E-P05` | `PASS` (31.8 ms) | `PASS` (28.6 ms) | `PASS` (360.6 ms) | `PASS` (714.0 ms) | Exportação SQLite (`VACUUM INTO`) + JSON lógico (5 tabelas), 0 caminhos absolutos, origem preservada, T3 real sobe e grava com Hermes desativado + **transferência real cross-OS** (`win32 → linux` `PASS` 1378.6 ms; `linux → win32` `PASS` 2377.0 ms) |
| `HC3-E8` | `E-P04` | `PASS` (32.2 ms) | `PASS` (70.3 ms) | `PASS` (308.5 ms) | `PASS` (762.7 ms) | Filho com `hermes-owner.sqlite` + transação aberta morto via `SIGKILL` (Ubuntu: `SIGKILL`; Windows: término forçado `code:1`); SO libera lock; escrita parcial descartada; cursor em 4; conflito `EVENT_CONTENT_CONFLICT` rejeitado; retomada atinge 20/20 sem duplicar e sem avançar aceite; `statev2.sqlite` intocado |
| `HC3-E9` | `E-P06` | `PASS` (863.6 ms) | `PASS` (368.1 ms) | `PASS` (763.8 ms) | `PASS` (2455.7 ms) | 2.000 escritas Hermes concorrentes com filho gravando em `statev2.sqlite` (`2.973` escritas T3 Ubuntu / `2.470` Windows, `0` `t3BusyErrors`); `HERMES_WRITER_BUSY` e `SQLITE_BUSY` comprovados; leitor isolado; `integrity_check=ok` nos dois bancos; `p95` muito abaixo de `50 ms` |
| `HC3-E10` | `E7` | `PASS` (13.5 ms) | `PASS` (21.3 ms) | `PASS` (678.5 ms) | `PASS` (670.0 ms) | `E10a`: `Migrator.make` 181→182 sem alterar `hermes.sqlite`. **`E10b`**: bump real de `Migrations.ts` (`181 → 182`, `182_SyntheticUpstreamProbe.ts`) em cópia descartável CI + `SqlitePersistence.layerConfig` (`PASS` Ubuntu 803.8 ms; `PASS` Windows 4511.0 ms); `hermes.sqlite` 100% inalterado e vínculo ativo |

## 5. Comparação Ubuntu vs Windows 2025 e medições de `HC3-E9`

| Métrica (`HC3-E9`, 2.000 escritas) | Parte A Ubuntu | Parte A Win 2025 | Parte B Ubuntu | Parte B Win 2025 |
| --- | --- | --- | --- | --- |
| Tempo total (`elapsedMs`) | `832.13 ms` | `350.587 ms` | `343.448 ms` | `1502.015 ms` |
| `p50Ms` | `0.041 ms` | `0.122 ms` | `0.046 ms` | `0.128 ms` |
| **`p95Ms`** (alerta analítico D1: `> 50 ms`) | `0.070 ms` | `0.238 ms` | **`0.077 ms`** (`false`) | **`0.261 ms`** (`false`) |
| `maxMs` | `152.553 ms` | `18.956 ms` | `42.581 ms` | `129.191 ms` |
| Tamanho final `hermes.sqlite` (`bytes`) | `495.616 B` | `495.616 B` | `495.616 B` | `495.616 B` |
| Delta de memória (`rssDeltaBytes`) | `9.961.472 B` | `3.305.472 B` | `31.461.376 B` | `3.686.400 B` |
| Escritas concorrentes no T3 (`concurrentT3Writes`) | n/a | n/a | `2.973` | `2.470` |
| Erros `SQLITE_BUSY` cruzados no T3 (`t3BusyErrors`) | n/a | n/a | `0` | `0` |

- **Alerta analítico D1 (`p95 > 50 ms`):** **não disparado** em nenhum cenário (`0.077 ms` no Ubuntu e `0.261 ms` no Windows 2025 na Parte B).
- **Diferenças Ubuntu × Windows 2025:** comportamento funcional 100% equivalente; no Windows 2025 o I/O de escrita concorrente é ~4,4× mais lento no tempo total e apresentou um pico isolado `maxMs = 129.191 ms` (`NB-07`, sem impacto no `p95`), e o `SIGKILL` via Node Win32 reporta `code: 1` (`signal: null`), comportamento esperado da API `TerminateProcess` do Windows (`NB-04`).

## 6. Integridade, isolamento e checksums

- **Zero escrita do Hermes em `statev2.sqlite`, `state.sqlite` ou `migrationEntries`:** verificado por snapshot SHA-256 em `HC3-E1`, `HC3-E2`, `HC3-E6`, `HC3-E8` e diff limpo de `target` em ambos os SO.
- **Zero corrupção:** `PRAGMA integrity_check = ok` em todas as reaberturas (Hermes e T3).
- **Checksums principais dos relatórios (verificados localmente, `34/34` arquivos em `5` `SHA256SUMS.txt`, `0` falhas, `0` hits de PII/tokens):**
  - `07d78dae8155eb6924b5f5d472202c1f65c9142fd5421f75cd1e11244d2ec7f8  hc3-stage0-consolidated/consolidated-summary.json`
  - `0f4c0407b7b06fec8d0617c9c0a1b88f7f2f098eca67a6c3cbd699300e36987b  hc3-stage0-consolidated/consolidated-summary.md`
  - `783d434af555b57b1fb0f168611be5f3f1ee40b9271ef3f6a4965e41aac98b35  hc3-stage0-ubuntu-latest/hc3-report.json`
  - `8429fa96a7833160efcd784f59e1b104c99833198c3d2feb8cba12c503b15dd6  hc3-stage0-ubuntu-latest/hc3-part-b-report.json`
  - `7883fed175ddbddbae43113b071cf7fd1c93f06f338df2a347ad2ec7ff5fdd11  hc3-stage0-ubuntu-latest/hc3-part-b-e10b-report.json`
  - `e28a5e8a6e86ce4c0b5400c916ee7d29fc7bb77392ed965018958866252b10fa  hc3-stage0-windows-2025/hc3-report.json`
  - `fe9070e1e69c10bf4ea28c99c0d3435f53a3daf5124d134532d553857b1abc0e  hc3-stage0-windows-2025/hc3-part-b-report.json`
  - `a3b936a3502eb0e3bf802584de9c01817ddf28b56c0051d158a451cad6c4a54d  hc3-stage0-windows-2025/hc3-part-b-e10b-report.json`
  - `ed7214e174e1dcaa29095d4a7997044f30750f6de0e462d10dee0d5e5c8a8239  hc3-e7-cross-os-ubuntu-latest/hc3-e7-cross-os-report.json`
  - `57dc338b683cfdc72fb10e368b0efbd8e736ebbc7b7d1e0e78aedbf9eaa25d7a  hc3-e7-cross-os-windows-2025/hc3-e7-cross-os-report.json`

## 7. Correções efetuadas durante a Etapa 0

1. **`4beb017808` (após Run `51824315765`):** duas correções estritamente nos scripts de teste da Parte B (sem enfraquecer critérios nem alterar o harness `hc3-trials-harness.mjs`):
   - `HC3-E1`: passou a comparar o snapshot completo de `statev2.sqlite*` antes/depois das escritas Hermes dentro do mesmo escopo ativo (evitando falso negativo gerado pelo checkpoint de fechamento do próprio T3) **e** novamente após o fechamento do T3.
   - `HC3-E9`: substituiu `assert.throws(fn, predicate)` (incompatível com Chai no `vite-plus/test`, que gerava `TypeError: errorLike is not a constructor`) por `try/catch` explícito verificando `SQLITE_BUSY` (`errcode & 0xff === 5`).

## 8. Auditoria adversarial independente

- **Auditor:** Grok 4.7 (`cursor`, fornecedor independente), somente leitura.
- **Veredito:** **`APTO COM RESSALVAS`** · **`0` bloqueantes** · **`8` não bloqueantes** (`NB-01..NB-08`).
- **Recomendação independente do auditor:** **Estratégia C**, com ratificação humana expressa e sem promoção automática.
- **Síntese dos 8 não bloqueantes:**
  - `NB-01`: Parte B exercitou `SqlitePersistence.layerConfig`, `ServerOwnership`, `DatabaseMaintenance`, `initializeV2Database` e `RuntimeLayer`/`OrchestratorV2` reais, sem subir o processo servidor HTTP completo (`t3`). → **Endereçar na Onda 3.**
  - `NB-02`: `HC3-E8` Parte B matou processo filho escritor Hermes via `SIGKILL`, não o processo servidor T3 completo durante ingestão. → **Endereçar na Onda 3.**
  - `NB-03`: `HC3-E9` usou escritor T3 `node:sqlite` em processo separado e testou `SQLITE_BUSY` do Hermes em duas conexões no mesmo processo (lock `HERMES_WRITER_BUSY` validado). → **Endereçar na Onda 3 com servidor T3 real + segundo processo disputando lock Hermes.**
  - `NB-04`: `code:1` no Windows é esperado para `SIGKILL`, mas asserção `code !== 0 || signal === "SIGKILL"` era mais ampla que o necessário (mitigada pelo marcador `HC3_PARTB_IN_TX`). → **Aperto na Onda 3.**
  - `NB-05`: relatórios HC3 estão sanitizados, mas logs brutos Vitest/install do CI mantêm caminhos genéricos do runner (`/home/runner`, `D:/a/hermes-code`); sem dados pessoais de Pedro nem tokens. → **Sanitizar ou omitir logs brutos no workflow da T2.**
  - `NB-06`: frases históricas em `HC_ADRS.md` § Pendências e cabeçalho da coluna de `by-bypass-map.md` podiam induzir leitura apressada, embora os registros vinculantes estejam corretos. → **Nota de esclarecimento adicionada no Checkpoint 2.**
  - `NB-07`: `maxMs = 129.191 ms` no Windows em `HC3-E9` Parte B (com `p95 = 0.261 ms`, muito abaixo do limiar de `50 ms`). → **Monitorar sob carga mais longa na Onda 3.**
  - `NB-08`: `makeFullT3RuntimeLayer` em E5/E6 usa dublês para provedores/MCP/workspace (não para persistência nem orquestração). → **Recorte adequado à Etapa 0; mantido como registro.**

## 9. Riscos residuais e limitações remanescentes

1. Provas de ciclo de vida do processo HTTP completo do T3 com módulo Hermes acoplado, `SIGKILL` no processo servidor em ingestão e contenção sob o stack T3 completo ficam como requisitos obrigatórios da **Onda 3** (`NB-01..NB-04`, `NB-07`).
2. Estratégia C não oferece atomicidade transacional entre `hermes.sqlite` e `statev2.sqlite` (dependência de reconciliação idempotente, demonstrada em `HC3-E5`/`HC3-E6`).
3. Cifragem em repouso e de backups (`DA-05`) segue obrigatória antes de qualquer dado real.
4. Fora de cobertura já declarada: falta de energia real, disco cheio, bloqueio por antivírus e WAL prolongado sob carga extensa.
5. `t2-stage0/hc3-trials` permanece branch descartável apenas para rastreabilidade da Etapa 0; nenhum código do protótipo descartável será promovido diretamente para `t2/hermes-core`.

## 10. Recomendação fundamentada e proposta de ratificação para `ADR-HC-003`

- **Recomendação:** **RATIFICAR A ESTRATÉGIA C (`hermes.sqlite` separado)** no `ADR-HC-003`, mediante decisão expressa de Pedro, **mantendo as ressalvas `NB-01..NB-04` e `NB-07` como requisitos obrigatórios da Onda 3**.
- **Por que não Estratégia B nem Retenção:** nenhum gatilho de retorno à Estratégia B (`hc3-persistence-trials-plan.md` §3) ocorreu; todos os 10 ensaios passaram nas Partes A e B em Ubuntu e Windows 2025, com transferência cruzada real e bump real de `Migrations.ts` 181→182; a auditoria adversarial independente concluiu `0` bloqueantes e recomendou igualmente a Estratégia C.
- **Ações exatas se Pedro ratificar o `ADR-HC-003`:**
  1. Atualizar `vault/03 - Decisions/ADR-HC-003-PERSISTENCE-RECOVERY.md` para `status: accepted` (`ratification: ratified`, `accepted_at: <DATA>`, citando Run `51824856308`, SHA `4beb017808` e parecer Grok 4.7 com 0 bloqueantes) e preencher a coluna `Resultado` dos 10 ensaios, sem apagar histórico.
  2. Aplicar as duas notas de substituição parcial pendentes em `vault/03 - Decisions/ADR-V05-005-PORTABILITY-SECRETS.md` (escopo exclusivo Hermes Code; standalone preservado) e atualizar `HC_ADRS.md`.
  3. Desbloquear a condição suspensiva de `D3` e iniciar a **Onda 1** em `t2/hermes-core` (`packages/hermes-core`, 4 portas puras incluindo `DigestPort`, fronteira arquitetural + regra oxlint, 64/64 golden cases, fixtures `100/25` e `100/100`, `REG-D1..D3` RED→GREEN, forma canônica RFC 8785 UTF-16 e CI `.github/workflows/t2-validation.yml`).
  4. Incluir explicitamente `NB-01..NB-04` e `NB-07` nos testes da **Onda 3** e `NB-05` na higiene de artefatos do CI da T2.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
