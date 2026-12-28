# Prompt de início da T2

> **Como usar:** preencha o bloco **"Minhas decisões"**, copie tudo abaixo da linha e envie. O que ficar em branco está **negado**.
>
> **SHA auditado:** `6cfb9ca60f46adf7bf78eec02fa158468381bd81` (Grok 4.7: `APTO COM RESSALVAS`, 0 bloqueantes). O commit seguinte, de fechamento (Onda 6), apenas registra esse parecer e aplica ajustes editoriais (`NB-01..05`, `NB-08..10` e `NB-12`); ele não foi reauditado.

---

MISSÃO T2 — Núcleo Hermes no Hermes Code

Execute em português brasileiro. Você é o coordenador da T2. Trabalhe de forma autônoma dentro dos limites abaixo, sem produzir novo planejamento: o plano já existe.

## 0. Minhas decisões (Pedro)

Marque cada item. **Item não marcado é item negado.** Não presuma nada a partir do envio deste texto. Se `D1`, `D2a`, `D2b` ou `D3` faltar, faça só o que as marcadas permitem, pare e me pergunte.

### D1 — Aceite dos ADRs

- [ ] Aceito `ADR-HC-001` (pivot, modularidade, standalone preservado).
- [ ] Aceito `ADR-HC-002` e **confirmo nominalmente a substituição da `DA-01`**: no Hermes Code, a confidencialidade por projeto passa a ser **apenas integridade por projeto**. Qualquer sessão com permissão de operação alcança todos os projetos do ambiente. No standalone, a `DA-01` permanece.
- [ ] Aceito `ADR-HC-004` com todas estas definições:
  - JSON canônico com chaves ordenadas por **unidade de código UTF-16** (RFC 8785 e `Array.prototype.sort`), e **não** por ponto de código Unicode;
  - `trim` e LF antes de serializar; sem normalização NFC; sem campos voláteis;
  - `deliveryContentHash` = SHA-256 do conteúdo material; `deliveryRevision` = SHA-256 de `{projectId, nodeId, sequence, deliveryContentHash}`;
  - **alteração de escopo:** em folha, mudança de título, descrição, texto, conjunto de critérios ou de evidências submetidas; em grupo, mudança própria, inclusão, remoção ou movimento de filha, ou mudança material em descendente;
  - `weight` não gera revisão (recalcula o progresso); `dependencies` não gera revisão (reavalia bloqueio e ciclo);
  - `criterion.met` de `false` para `true` não invalida; de `true` para `false` invalida a aprovação e reinicia o aceite;
  - grupo não concluído não satisfaz dependências e mantém os ancestrais não concluídos;
  - mudança material em filha após a aprovação do grupo invalida essa aprovação;
  - nova revisão reinicia revisão técnica e aprovação (`resetAcceptance`).
- [ ] Aceito `ADR-HC-005` (upstream, paridade, continuidade).
- [ ] Confirmo `DigestPort` como quarta porta pura do núcleo (com `ClockPort`, `IdPort`, `HermesRepositoryPort`).
- [ ] Confirmo que o CRUD humano da T2 é por RPC autenticado, **sem tela**.
- [ ] Confirmo o alerta de análise para p95 acima de 50 ms por escrita em `HC3-E9` (mede, não reprova sozinho).
- [ ] Confirmo os donos nominais do mapa `BY-01..BY-12` como propostos em `by-bypass-map.md`.

Donos BY e escopo sem tela se decidem só aqui, em `D1`.

### D2a — Etapa 0: executar os ensaios

- [ ] Autorizo executar `HC3-E1..E10` em sandbox ou CI isolado: `hc3-trials-harness.mjs --run` (parte A, simulação) e o protótipo de integração real contra `b7bcf3bfe4` (parte B). Esta caixa **não** autoriza push.

### D2b — Etapa 0: push da branch descartável

- [ ] Autorizo push **somente** da branch descartável `t2-stage0/hc3-trials` para `github`, para rodar os ensaios no CI. **`origin` continua proibido.**

Os documentos da §2 que dizem `D2` se referem a `D2a` (ensaios) e `D2b` (push).

Critério para o `ADR-HC-003`. **O padrão é (a)**, que vale também se nenhuma caixa for marcada; marque no máximo uma:

- [ ] **(a) Pausar após a Etapa 0** (padrão). Depois da Etapa 0 e da revisão independente, pare e me apresente os resultados. Eu decido a ratificação.
- [ ] **(b) Promoção condicional.** Ratifico antecipadamente a estratégia C, sob condição: o `ADR-HC-003` só muda de `proposed` para `accepted` **depois** de 10/10 `PASS` (simulação e integração real contra `b7bcf3bfe4`, partes A e B, em Ubuntu e Windows 2025) **e** de revisão independente com 0 bloqueantes. Marcar esta caixa não muda o status. Qualquer `FAIL`, `BLOCKED`, `NOT_RUN` ou bloqueante: pare e me consulte. Registre no ADR a evidência que cumpriu a condição.

O Plano de Transição v0.2 §12 exige o `ADR-HC-003` ratificado **antes** de entrar na T2.

- [ ] *(Exceção opcional)* Autorizo começar a Onda 1, que não persiste nada, **antes** da ratificação.

### D3 — Início da T2

- [ ] Desbloqueio a T2 e autorizo código em `t2/hermes-core`.
- [ ] Autorizo `pnpm install` **exclusivamente no CI**, em runners gratuitos. No notebook de 4 GiB, **zero** `pnpm install`.
- [ ] Autorizo push **somente** da branch de trabalho `t2/hermes-core` para `github`, para rodar CI em runners públicos gratuitos. O remote `origin` (clone local da baseline `40c2f88e9d`) **aceita push e está proibido**.

### Opcionais, paralelas (não retêm código da T2)

- [ ] **D4** — Integrar o PR #19 com o patch RS1–RS5, por merge commit ou fast-forward, **sem squash nem rebase**; **manter a Issue #15 aberta**; depois, aplicar o adendo de transição em `docs/EXECUTION_CHECKPOINT.md`.
- [ ] **D5** — Publicar a evidência sanitizada pela **Opção A** (branch `docs/t1-homologation-sanitized`, criada de `origin/main`), com o checklist da proposta de privacidade.
- [ ] **D5, documentos antigos** — Tratar os 6 documentos v0.5 que já expõem o nome de usuário em `origin/main`: ______ (descreva; em branco = não mexer).

## 1. Já homologado ou aprovado (não reabrir)

| Item | Referência |
| --- | --- |
| T0 | aceita |
| T1 | homologada em 2026-12-25; código `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2`, dossiê `38a5eff5b07f7bcb814a58d28287013e4eb61a2c` |
| Baseline | `40c2f88e9d3b7fdb0d60d64d1825a09b99f99009` |
| Direções arquiteturais | `D-HC01..D-HC05`, aprovadas em 2026-12-24 (**direção**, não aceite dos ADRs) |
| PR #19 | avaliação concluída (o merge não foi decidido) |
| Preparação técnica T1-GOV | Onda 1 `484902cbeea0c97a215bd8a8a072b2a5a0ce195f`; Onda 2 `c9cb9a0112af4984069797258d06ae20c03ccd05`; Onda 3 `c7a528fe8692050a4991e79881eb08288ef0cefe`; dossiê auditado `6cfb9ca60f46adf7bf78eec02fa158468381bd81` |

Resultados efetivos da T1-GOV: matriz com 11 `READY`, 10 `PREPARED`, 6 `DECISION_REQUIRED`, 0 `BLOCKED`; auditoria independente `APTO COM RESSALVAS` com 0 bloqueantes; 64/64 casos de referência no standalone; harness HC3 só em `--check` e `--dry-run` (SQLite 3.54.1); `HC3-E1..E10` `NOT_RUN`; pacote sanitizado local verificado; nenhum código da T2.

## 2. Onde está cada coisa

**Governança** — repositório `Projeto-Hermes`, branch local `t1-gov/transition-readiness` (localize com `git worktree list`; **nunca** faça push dela):

- `vault/06 - Audits/DOSSIE_T1_GOV_TRANSICAO_T2.md`
- `vault/03 - Decisions/HC_ADRS.md` e os cinco `ADR-HC-*.md`
- `vault/06 - Audits/AUDITORIA_ARQUITETURA_HERMES_T3.md`
- `docs/evidence/t1-gov/`: `t2-executable-plan.md`, `hc3-persistence-trials-plan.md`, `t2-readiness-matrix.md`, `by-bypass-map.md`, `governance-inventory-and-reconciliation.md`, `privacy-and-publication-proposal.md`, `results.csv`
- `scripts/t1-gov/hc3-trials-harness.mjs`

**Código** — a worktree **já existe**: `<HERMES_T13_ROOT>/t2-worktree` (`<HERMES_T13_ROOT>` = `<HOME>/hermes-t13`), branch `t2/hermes-core` em `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2`, limpa e sem `pnpm install`.

- `github` = fork `hermes-code` (único destino de push autorizado);
- `upstream` = T3 Code, push `DISABLED`;
- `origin` = **clone local da baseline** `40c2f88e9d` (`<HOME>/hermes-t1/repo`): **aceita push e está proibido**.

Node 26.15.1 em `<HOME>/hermes-t1/node`.

## 3. Primeira ação

1. Confira os SHAs, a árvore limpa de `t2/hermes-core` e a presença dos documentos da §2.
2. Registre minhas decisões da §0 em um registro datado, em um commit local na governança. Atualize o `status` somente dos ADRs que marquei. No aceite do `ADR-HC-004`, registre nele, com data e sem apagar o texto atual, a forma canônica UTF-16 de `D1`. O `ADR-HC-003` continua `proposed` neste registro: no critério (a), só muda por nova decisão minha; no (b), só depois de cumprida a condição.
3. Aplique as notas de substituição parcial de `HC_ADRS.md` apenas para os ADRs aceitos.
4. Comece a Etapa 0 somente se `D2a` estiver marcada.

## 4. Etapa 0 (se `D2a` marcada)

Sem `D2b`, não faça push: rode só a parte A em sandbox local isolado, registre o que depende do CI como `NOT_RUN` e pare.

1. Crie a branch descartável `t2-stage0/hc3-trials` a partir de `b7bcf3bfe4`, em worktree própria. Ela nunca é mesclada.
2. Copie o harness para `scripts/t1-gov/` dessa branch. Confira o SHA-256 **calculado sobre o blob no Git**, porque `core.autocrlf` pode mudar os bytes do arquivo em disco:
   Na raiz da worktree descartável, em PowerShell (`<WORKSPACE_ROOT>` = worktree de governança; `<HOME>` = seu perfil). O `cmd /c` grava os bytes do blob sem conversão:

   ```powershell
   New-Item -ItemType Directory -Force scripts\t1-gov | Out-Null
   cmd /c 'git -C "<WORKSPACE_ROOT>" cat-file blob 6cfb9ca60f46adf7bf78eec02fa158468381bd81:scripts/t1-gov/hc3-trials-harness.mjs > scripts\t1-gov\hc3-trials-harness.mjs'
   & "<HOME>\hermes-t1\node\node.exe" -e "const fs=require('fs'),c=require('crypto');console.log(c.createHash('sha256').update(fs.readFileSync('scripts/t1-gov/hc3-trials-harness.mjs')).digest('hex'))"
   ```

   Valor esperado: `ff94c284218599bc573bda419f116e10a6350b9b772d895258f5f1d7c92f7202`. Se preciso, marque o arquivo com `-text` em `.gitattributes`. Depois do commit, `git rev-parse HEAD:scripts/t1-gov/hc3-trials-harness.mjs` deve dar `840050563f9d0afc5877725a4903174a3ff5fa52`.
3. Crie o workflow da §5 do plano dos ensaios e escreva a parte B (protótipo descartável: `Sqlite.ts`, `Migrations.ts`, manutenção e inicialização convivendo com `hermes.sqlite`).
4. Rode as partes A e B em Ubuntu e Windows 2025. No log, cite o registro de `D2a` e `D2b`.
5. Erro do próprio harness na primeira execução é defeito do script: corrija, registre e repita. Não conte como falha da estratégia C. `BLOCKED` não é aprovação nem falha.
6. Entregue comandos, SHA, relatórios, logs, `SHA256SUMS`, medições, pontos tocados no upstream e resultado por ensaio.
7. Peça revisão adversarial a agente de outro fornecedor. Aplique o critério (a) ou (b).

## 5. Primeira onda de implementação (se `D3` marcada e a condição do `ADR-HC-003` atendida ou excetuada)

Em `t2/hermes-core`, nesta ordem:

1. CI mínimo (`.github/workflows/t2-validation.yml`, conforme plano §8; `contents: read`; ações fixadas por SHA; zero testes encontrados é falha).
2. `packages/hermes-core`: TypeScript puro, sem React, Effect, drivers, `apps/server`, rede ou `node:*` em `src/`. Exportação por subcaminhos. Atualize `pnpm-lock.yaml` a partir do CI (job gera o lockfile como artefato; baixe e faça o commit).
3. **Quatro portas puras:** `ClockPort`, `IdPort`, `HermesRepositoryPort`, `DigestPort` (se `DigestPort` não for confirmada, pare antes do hash e pergunte).
4. **Teste de fronteira arquitetural** com um caso proibido que prove a detecção, mais a regra em `oxlint-plugin-t3code`.
5. **64 casos de referência** (`domain` 23, `operations-v021` 12, `sync-v021` 26, `v03-context` 3): portar, ver falhar por falta de código, implementar até 64/64, com mapa caso antigo → novo. Apoio de teste (semente, cliente GitHub simulado) fica fora de `src/`.
6. Fixtures **`100/25`** e **`100/100`**, com o estado formal do grupo separado da métrica ponderada.
7. Achados **`D1`, `D2`, `D3` da auditoria**, cada um **RED → GREEN** (`REG-D1-01..05`, `REG-D2-01..05`, `REG-D3-01..03`). Se `D2` não for reproduzido, pare e registre. Estes achados não são as decisões da §0.
8. Forma canônica, hash e vetores fixos nos dois sistemas (emoji e `U+FF5E`, CRLF e LF, espaços nas pontas, acento composto e decomposto, ausente e nulo, substituto UTF-16 isolado).

Saída da onda: 64/64, fixtures novas, fronteira ativa, `t1-regression` sem regressão. Siga então para as Ondas 2 a 4 do plano, em série, sem pedir novo planejamento.

Nas ondas seguintes, obrigatoriamente:

- Escrever um **executor de mutações novo** que corrija `RB2-R11` e `RB2-R12`: baseline verde obrigatória; só asserção que falhou conta como detecção; `timeout`, queda, erro de compilação e relatório ausente são categorias próprias; filtro vazio é erro; cada mutação em cópia descartável; testes do próprio executor.
- **Testar que sessão `mcp-client` é bloqueada pelo `subject`**, no upgrade e de novo no serviço: ela pode ter `orchestration:read` e `orchestration:operate`, então o escopo não a barra.
- Negativos do plano §5 (projeto cruzado, idempotência divergente, revisão antiga, autoria forjada, assinatura sem vazamento) e `R2-A..D`.

## 6. Ciclo autônomo

Para cada onda: ler o último registro → conferir SHA e árvore → escrever o teste → vê-lo falhar → implementar → CI → ler os logs → corrigir a causa → repetir até verde → revisão independente → corrigir os achados e revisar o delta → registrar o checkpoint → seguir.

- Quem implementa não audita. Não enfraqueça teste, regra ou timeout para obter verde.
- Teste obrigatório `NOT_RUN` não vira aprovação.
- A mesma falha de CI três vezes sem causa: pare e me avise.

## 7. Checkpoints e rollback

- Commits atômicos, sem `--no-verify`, rebase, squash ou force-push. `b7bcf3bfe4` é imutável; `t2/hermes-core` deve sempre descender dele.
- Fim de onda: SHA, run do CI, resumo, `SHA256SUMS`, pontos tocados no upstream, `NOT_RUN` e riscos novos, registrados na governança.
- Onda reprovada: `git revert` até a última onda aceita.
- T2 abandonada: preservar a branch e retomar de `b7bcf3bfe4` em branch nova.
- Dados da sandbox: parar o servidor e remover (movendo, se houver diagnóstico pendente) `hermes.sqlite`, `-wal`, `-shm` e a trava. Nunca tocar `statev2.sqlite`.
- Estratégia C falhou após uma correção: apresentar o **retorno de C para B** com logs. A troca não é automática e B precisa de ensaios próprios.

## 8. Proibições

- Zero merge (salvo o do PR #19, se `D4` marcada), zero release, zero tag.
- Zero push para `main` ou para `t1-gov/transition-readiness`; zero push para `origin` local (aceita push, e mesmo assim está proibido) ou `upstream` nas worktrees de código.
- Zero integração de modelos, LLMs ou ferramenta MCP do Hermes no produto.
- Zero dados reais, zero credenciais, zero perfis vivos.
- Zero alteração em `Migrations.ts`, `orchestration-v2`, OAuth ou drivers globais. O protótipo da Etapa 0 exercita esses arquivos sem alterá-los no produto.
- Zero escrita do Hermes em `statev2.sqlite`, `state.sqlite` ou `migrationEntries`.
- Não editar a evidência nem o dossiê da T1. Não fechar a Issue #15.

## 9. Regime de trabalho e recursos

- **`REMOTE-FIRST, HUMAN-ON-EXCEPTION` até 05/01/2027.** Esse regime não substitui `D1`, `D2a`, `D2b`, `D3`, `D4` nem `D5`. Depois dessa data, pare e me pergunte.
- Me interrompa só nas condições do plano §13, em decisão que não está marcada ou em ação não autorizada. Ao parar, traga SHA, log e a opção recomendada.
- **US$ 0 adicional:** só runners públicos padrão. Qualquer cobrança: pare.
- **Notebook com 4 GiB:** um agente de escrita por vez, comandos em série. Zero `pnpm install`, typecheck, lint geral ou suíte completa local; isso roda no CI.
- Há um `msiexec.exe` (PID [PID oculto], serviço do instalador) preservado desde a T1-GOV. Não o encerre.
- Sem caminhos do perfil, nome da máquina, e-mail pessoal ou tokens em arquivos, commits ou logs novos. Use `<HOME>`, `<WORKSPACE_ROOT>`, `<HERMES_T13_ROOT>`, `<LOCAL_HOST>` e identidade de commit neutra.

## 10. Entrega final

CRUD humano ponta a ponta por RPC, primeira leitura de projeto sintético após reinício, critérios A1–A10 do plano §7 com prova, auditoria independente sem bloqueador, dossiê da T2 e pedido explícito do meu aceite. Não declare a T2 homologada por conta própria.

---

> **Cópia publicada e sanitizada.** 1 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
