# Onda T3-1 — Painel de Gestão (Web/Desktop) e fechamento de `NB-A03`

- **Data de fechamento:** `2026-12-26`
- **Branch de código:** `t3/hermes-ui-context` (push exclusivo para `github`: `PedroPereira123/hermes-code`)
- **Faixa de commits:** `db59e1f154389ce99a510181e6d55dec7ed359ad..ded171fcdb8ac3a06986dfcd722dca4e04520465` (`4` commits)
- **HEAD final da Onda T3-1:** `ded171fcdb8ac3a06986dfcd722dca4e04520465`
- **CI remoto final:** Run [`51941186241`](https://github.com/PedroPereira123/hermes-code/actions/runs/51941186241) (`14/14` jobs ativos `success`, `Refresh lockfile` `skipped`, `"status": "PASS"`, `"problems": []`)
- **Auditoria independente cross-provider final:** `codex` / `gpt-6.3-astra` (`reasoningEffort: "high"`, somente leitura) — **`APTO COM RESSALVAS`** (`0` bloqueantes, `3` não bloqueantes rastreados para a Onda `T3-3`: `NB-02`, `NB-07`, `NB-08`)

## 1. Escopo e integridade do diff

- **Arquivos tocados:** `29` arquivos (`+9512/-9`). Detalhes dos arquivos upstream em [upstream-touchpoints-t3.md](upstream-touchpoints-t3.md).
- **Caminhos proibidos tocados:** `0` (`auth/**`, `mcp/**`, `orchestration-v2/**`, `Migrations.ts`, `apps/mobile/**`, `apps/desktop/**`, `t1-validation.yml`, `t2-validation.yml`, `t2-mutations.json`, standalone `dist/`/`server/`, dossiês T1/T2 congelados).
- **Suítes golden tocadas:** `0` (`domain.test.ts`, `operations-v021.test.ts`, `sync-v021.test.ts`, `v03-context.test.ts`).
- **`pnpm-lock.yaml` (`NB-04`):** intocado.
- **Trilha de commits em `t3/hermes-ui-context`:**
  1. `53788663a4` — implementação inicial do Painel de Gestão (`apps/web/src/hermes/`), 28 bindings RPC, i18n em 11 catálogos (`pt-BR` traduzido), `HermesUiBy11.integration.test.ts`, `t3-mutations.json` (`14 -> 18`) e job `hermes-web` em `t3-validation.yml`.
  2. `919a390561` — seed da configuração `language: "pt-BR"` no `HermesUiBy11.integration.test.ts` (o cliente T3 usa `"en"` por padrão).
  3. `c8d9531ed2` — passagem do init script como string no `HermesUiBy11.integration.test.ts` para compatibilidade com a tsconfig de `apps/server` (sem lib DOM).
  4. `ded171fcdb` — remediação da Rodada 1 da auditoria (`B-01`, `B-02`, `NB-01..NB-06`; `24` arquivos, `+409/-81`).

## 2. Evidência de CI remoto (Run `51941186241`)

- **Artifact local verificado:** `t3-wave1-run-51941186241`
- **`SHA256SUMS.txt`:** `22/22` entradas íntegras, SHA-256 = `73944c9ae4509ca5b57f57ee8b8ff76f6a64c93dbfd8a6d078db91ea08a1743e`
- **Varredura de integridade e privacidade:** `19` arquivos de texto varridos por regex (`0` ocorrências de PII, tokens ou caminhos locais) e `4` capturas PNG verificadas quanto ao magic header (`89 50 4e 47 0d 0a 1a 0a`, sem OCR na etapa automatizada de CI) e inspecionadas visualmente.

| Suíte / Job | Sistema | Estado | Resultado |
| --- | --- | --- | --- |
| `checks` | Ubuntu | `PASS` | `knip:check: PASS`, `i18n:check: PASS`, `vpr check: PASS` |
| `hermes-web` | Ubuntu | `PASS` | `64/64` (`3` arquivos: `hermes-web-unit` `26/26`, `hermes-web-browser` `38/38`; inclui `vp build`, `verify-eager-chunks` e `verify-built-boot`) |
| `hermes-core` | Ubuntu | `PASS` | `255/255` (`10` arquivos, `0` falhas, `0` skipped) |
| `hermes-core` | Windows 2025 | `PASS` | `255/255` (`10` arquivos, `0` falhas, `0` skipped) |
| `contracts-auth` | Ubuntu | `PASS` | `612/612` (`31` arquivos, `0` falhas, `0` skipped) |
| `t2-mutations` | Ubuntu | `PASS` | `22/22` `killed`, `targetsUnchanged: true` |
| `t3-mutations` | Ubuntu | `PASS` | `18/18` `killed`, `targetsUnchanged: true` |
| `hermes-server` | Ubuntu | `PASS` | `165/165` (`6` arquivos, inclui `HermesUiBy11.integration.test.ts` com servidor e UI compilados + Chromium real) |
| `hermes-server` | Windows 2025 | `PASS` | `165/165` (`6` arquivos, inclui `HermesUiBy11.integration.test.ts` com servidor e UI compilados + Chromium real) |
| `t1-ubuntu-regression` (`4/4` shards) | Ubuntu | `PASS` | `7.866` aprovados, `0` falhas, `72` skipped (`593` arquivos, `7.938` total) |
| `t1-windows-regression` | Windows 2025 | `PASS` | `489` aprovados, `0` falhas, `312` skipped (`41` arquivos, `801` total) |

## 3. Evidência visual inspecionada (`screenshots/`)

| Arquivo | O que foi confirmado visualmente |
| --- | --- |
| `01-hermes-da01-roadmap-100-25.png` | Banner `DA-01` / `DA-05` fixo fora da rolagem; cenário `100/25` explícito com aviso de que `100%` não é conclusão formal; texto XSS exibido literalmente. |
| `02-hermes-group-100-100-awaiting.png` | Banner `DA-01` permanece visível; grupo `100/100` permanece claramente em `Aguardando aprovação`. |
| `03-hermes-approvals-before.png` | Estado anterior à decisão humana na aba de aprovações, banner fixo e ação de decisão acessível. |
| `04-hermes-approvals-after.png` | Transição concluída `Aguardando aprovação -> Aprovada`, com registro em `Histórico de decisões` e banner fixo preservado. |

## 4. Fechamento de `NB-A03` e limites honestos de `BY-11`

- **Prova executada (`HermesUiBy11.integration.test.ts`, Ubuntu e Windows 2025, Run `51941186241`):**
  - Usuário autenticado real na UI web compilada aciona o botão real de aprovação e altera o estado formal da entrega.
  - Navegador de preview protegido com o mesmo cookie `t3_session` é bloqueado contra chamadas operacionais/WebSocket na origem de controle (navegação direta, `302`, `meta-refresh`, `window.location.href`, `iframe`, popup via `adoptPopup`, Web Worker e acesso HTTP/WS direto).
  - Sonda direta de handshake WebSocket com cookie válido retorna HTTP `401` para origem estrangeira e `101` para a própria origem do servidor.
- **Limites declarados e aceitos:**
  - `GET /hermes` pode servir HTML estático antes do fechamento do popup sem efeitos colaterais de negócio (classificado na auditoria como defesa em profundidade aceitável; `adoptPopup` e recusa de origem no servidor impedem mutações).
  - Electron, requisições `keepalive` e ServiceWorker não integraram esta execução automatizada.

## 5. Trilha de auditoria cross-provider (`codex` / `gpt-6.3-astra`)

| Rodada | Commit | Veredito | Contagem | Resultado |
| --- | --- | --- | --- | --- |
| 1 | `c8d9531ed2` | `BLOQUEADO` | `2B / 6NB` | `B-01` (confirmação antiga de exclusão de projeto), `B-02` (`backupId` editável durante confirmação de restauração), `NB-01..NB-06` (banner fixo, `shownPercent`, chave de idempotência, status `401` no probe WS, etc.). |
| **2 (Final)** | **`ded171fcdb`** | **`APTO COM RESSALVAS`** | **`0B / 3NB`** | `B-01`, `B-02`, `NB-01`, `NB-03`, `NB-04`, `NB-05` e `NB-06` marcados **`RESOLVIDO`**. `3` ressalvas não bloqueantes rastreadas para a Onda `T3-3`. |

Referências de thread sanitizadas (sem identificador real de ambiente):

- Rodada 1: `thread local`
- Rodada 2: `thread local`

### Ressalvas não bloqueantes diferidas para a Onda `T3-3`

| ID | Severidade | Descrição |
| --- | --- | --- |
| `NB-02` (residual) | baixa | `shownPercent` ainda pode exibir `100%` em razões extremas (`200_000_000_000` vs `0.001` ou 5 níveis `999`/`1`); o domínio mantém `complete: false` e `formalState: "open"`. |
| `NB-07` | média | Rejeição tardia de `backupVerify(A)` chama `setFailure` antes da checagem de `verifySeqRef`, podendo exibir erro de A junto a resultado válido de B. |
| `NB-08` | média | Quando o servidor devolve `valid: false` com `problems: ["other_backup"]`, a comparação `result.manifest.backupId === verifiedTarget` descarta a mensagem diagnóstica (o servidor continua bloqueando a restauração). |

## 6. Histórico de latência de escrita sintética (`200` escritas)

| Marco / Run | Ubuntu `p50 / p95 / max / rss` | Windows 2025 `p50 / p95 / max / rss` | Alerta `p95 > 50 ms` |
| --- | --- | --- | --- |
| Baseline T2 (`51900932205`) | `9.26 / 13.98 / 17.22 ms / 362 MB` | `6.32 / 11.49 / 138.36 ms / 362 MB` | `false` / `false` |
| T3-0 final (`51924135174`, `db59e1f154`) | `7.03 / 9.69 / 21.59 ms / 362 MB` | `8.15 / 13.22 / 143.24 ms / 361 MB` | `false` / `false` |
| T3-1 (`51935487089`, `c8d9531ed2`) | `6.93 / 10.26 / 29.03 ms / 368 MB` | `6.14 / 12.13 / 516.89 ms / 364 MB` | `false` / `false` |
| **T3-1 final (`51941186241`, `ded171fcdb`)** | **`7.14 / 12.32 / 59.72 ms / 358 MB`** | **`7.93 / 12.82 / 123.05 ms / 365 MB`** | **`false` / `false`** |

> O pico isolado de `516.89 ms` no Windows 2025 (`51935487089`) caiu para `123.05 ms` na execução final (`51941186241`); o `p95` permaneceu abaixo de `13 ms` em ambos os sistemas.

---

> **Cópia publicada e sanitizada.** 2 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
