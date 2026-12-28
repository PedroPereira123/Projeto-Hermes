# Decisão Formal de Homologação Humana — Hermes Code T3

- **Data da decisão:** `2026-12-26`
- **Autoridade:** Pedro — proprietário do Projeto Hermes
- **Estado registrado:** **`T3 = HOMOLOGADA`**
- **SHA candidato vinculante (`github/t3/hermes-ui-context`):** `29b1bd6f544958485f1417a8aad0f1638c9c7054`
- **CI Run vinculante:** [`51993550575`](https://github.com/PedroPereira123/hermes-code/actions/runs/51993550575) (`14/14` jobs ativos `success`, `Refresh lockfile` `skipped`, `"status": "PASS"`, `"problems": []`, `SHA256SUMS.txt` `22/22` OK = `5b3e71493d6d71a1af13d68842a1136133f86a1babd09e4881c44aa8ac03daa7`)
- **Parecer independente final (`codex` / `gpt-6.3-astra`, `reasoningEffort: "high"`):** **`APTO`** (`0` bloqueantes, `0` não bloqueantes — `thread:<ENV_ID>:t3-wave3-astra-reaudit-02`)
- **Dossiê terminal associado:** [DOSSIE_HOMOLOGACAO_T3.md](../../../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T3.md)
- **Transição documental autorizada:** [DOSSIE_TRANSICAO_T4.md](../../../vault/06%20-%20Audits/DOSSIE_TRANSICAO_T4.md) e [t4-readiness-and-acceptance-matrix.md](../t4/t4-readiness-and-acceptance-matrix.md)

## 1. Teor vinculante da decisão

1. **Homologação formal da T3:** a T3 do Hermes Code fica formalmente **`HOMOLOGADA`** no candidato `29b1bd6f544958485f1417a8aad0f1638c9c7054`, associado ao CI Run [`51993550575`](https://github.com/PedroPereira123/hermes-code/actions/runs/51993550575) e ao parecer independente final **`APTO`** (`0` bloqueantes, `0` não bloqueantes).
2. **Reconhecimento de limites arquiteturais residuais (sem dispensa):** permanecem reconhecidos e **não dispensados**, para resolução nas fases correspondentes:
   - **`DA-01`:** modelo local de confiança com integridade por projeto (não autoriza uso multiusuário, compartilhado ou exposto em rede sem nova decisão arquitetural).
   - **`DA-05`:** cifragem em repouso e de backups obrigatória antes de qualquer dado ou credencial real (a T3 usou apenas dados `100%` sintéticos).
   - **Canais externos ao Context Builder:** colagem manual, anexos do compositor, terminal, MCP e outros canais fora do briefing permanecem risco residual explicitado no aviso obrigatório.
   - **Limites `BY-11`:** prova web executada com servidor real, UI autenticada e Chromium real em Ubuntu e Windows 2025. Na proposta de transição ([DOSSIE_TRANSICAO_T4.md](../../../vault/06%20-%20Audits/DOSSIE_TRANSICAO_T4.md)), os três vetores web residuais (`fetch(..., { keepalive: true })`, `navigator.sendBeacon` e ServiceWorker) ficam propostos para endurecimento/verificação na `T4`, enquanto comportamentos específicos de Electron empacotado ficam propostos para verificação na `T6` (empacotamento e homologação desktop).
   - **Escopo físico de backup:** isolamento lógico `p1` vs `p2` na restauração está provado; o arquivo físico continua gerado via `VACUUM INTO` do banco inteiro (`DA-01`/`DA-05`).
   - **Heurística de redação (`NB-04` da T3-2):** atribuições com espaço como `PASSWORD = config.password` são preservadas como acesso comum de propriedade; `PASSWORD=config.password` e `PASSWORD = "config.password"` são redigidas.
   - **Escopo da demonstração de dois provedores:** compilação e emissão ocorreram via `HermesService` real (`governed_export`, manifesto `brf-901d4c18f45f0f2ce7ff060b`, SHA-256 `ccc6bf2d9b2d8b0e9cd394db7cdaa72329b7e6313c753a461b9fe9b343c18410`) com envio explícito aos provedores reais Codex e Claude Code; o despacho `t3_thread` foi verificado em integração com `makeThreadDispatch` + `ws.ts` reais (não contra turno LLM vivo) e `receivedStatus: "unverified"` permanece declarado.
   - **Controles de fases futuras:** `BY-01` (terminal), `BY-02` (Git nativo) e `BY-09` (vault externo) seguem `PLANEJADO` para `T4`/`T5`.
   - **Dívidas e acompanhamento herdados:** `NB-04` (peers transitivos em `pnpm-lock.yaml`), `RR-01..RR-21`, `T14-R1..T14-R3`, `RB2-R01..RB2-R15` e `R2-A..R2-D` mantêm rastreamento explícito em [t4-readiness-and-acceptance-matrix.md](../t4/t4-readiness-and-acceptance-matrix.md).
3. **Autorização exclusiva de preparação da transição T4:** fica autorizada a preparação integral da transição documental e técnica para a T4 (consolidação da homologação T3, definição de escopo, dependências, ondas, critérios de aceite, obrigações residuais, reconciliação de inconsistências documentais e plano executivo consolidado para autorização humana), preservando o regime `REMOTE-FIRST / HUMAN-ON-EXCEPTION` e auditorias independentes cross-provider quando pertinentes.
4. **Proibições expressamente mantidas:**
   - **NÃO iniciar a implementação da T4** antes da autorização formal correspondente (`T4-D1`).
   - **`D4`** (PR #19, RS-1..RS-5, Issue #15) e **`D5`** (publicação sanitizada T1, `6` docs v0.5 remotos) permanecem **não autorizadas**.
   - **Merge, abertura de PR, tag, release, deploy, push de `t1-gov/transition-readiness`, alterações no standalone Hermes (`dist/`, `server/`) e uso de dados ou credenciais reais (`DA-05`)** permanecem **não autorizados**.

## 2. Verificação de preservação

- Branch de código T3 (`github/t3/hermes-ui-context`) permanece fixada em `29b1bd6f544958485f1417a8aad0f1638c9c7054` (somente leitura na transição).
- Dossiês congelados (`DOSSIE_HOMOLOGACAO_T1.md`, `DOSSIE_HOMOLOGACAO_T2.md`, `DOSSIE_TRANSICAO_T3.md`) permanecem inalterados.
- `t1-gov/transition-readiness` permanece estritamente local (sem upstream, sem push).

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
