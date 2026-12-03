---
id: CLOSE-V05-B2
title: "Encerramento do B2 (Agent Core e modo portátil) no escopo de sandbox"
type: audit
status: active
related_documents: [PLAN-V05-B2, CP-V05-B2, CLOSE-V05-B1, HOMOLOG-V05, HANDOFF-PLAN-V05-B3]
authors: [claude]
created: 2026-12-03
---

# Encerramento do B2 no escopo de sandbox

**Resumo executivo.** Com autorização expressa do proprietário (2026-12-03), a `main` avançou por fast-forward até o candidato combinado auditado. A árvore integrada é **exatamente** a árvore aprovada na quarta reauditoria independente (`163e75a`). A homologação pós-integração e o CI confirmam. O B2 está **encerrado no escopo de sandbox**, com as ressalvas abaixo. **G1 integral e G3 continuam pendentes. Nenhuma credencial ou dado real foi habilitado. O B3 não foi iniciado.**

## 1. Identidade do código integrado

| Item | Valor |
|---|---|
| `main` antes | `5bfad906473f84ca1fe28c73211b64c2706d6c58` (B1) |
| `main` depois | `2c7aa63a7fa3697c60e9c9ad4c654300f21ac982`, por fast-forward (`5bfad90..2c7aa63`) e sem commit de merge, squash, rebase ou force push |
| Árvore da `main` | `85eebb14c41cebcb2bc33b4b18d258b83eb95219` |
| Árvore do combinado auditado (#18) | `85eebb14c41cebcb2bc33b4b18d258b83eb95219` (**idêntica**: o SHA é o mesmo) |
| PR-A #16 | `813dac71a261dad7ae844f8d8974c0e6b6d17925`, ancestral da `main`; o GitHub registrou como mesclado |
| PR-B #17 | `810a2dd4463190cc22ea39acdd212030e0e07ab4`, ancestral da `main`; registrado como mesclado |
| Combinado #18 | head `2c7aa63` = `main`; registrado como mesclado (era rascunho "NÃO INTEGRAR"; restrição revogada pelo proprietário só para esta operação) |
| PR documental #14 | head já ancestral; registrado como mesclado pelo mesmo avanço |
| Proteção da `main` | sem regra de proteção nem ruleset; permissão de push do integrador confirmada antes do avanço |

**Por que não foi "merge do #16, depois do #17".** A simulação local (sem publicação) mostrou que o merge do #17 depois do #16 conflita em `server/hermes/api.mjs`, `server/cli.mjs` e `vault/04 - Development/V05_B2_REMEDIATION_CONTRACTS.md`. Isso acontece porque a resolução auditada só existe no combinado. Mesmo copiando essa resolução, a árvore divergiria em `tests/v05-b2-integrador-combinado-agent.test.mjs` (contrato do comando `agent` sob a trava R1), numa frase do README e em evidências. O procedimento foi interrompido e o proprietário escolheu o fast-forward para o SHA auditado.

## 2. Homologação pós-integração (SHA `2c7aa63`, worktree isolada, Linux)

| Verificação | 22.13.0 | 24.23.0 | 26.14.0 |
|---|---|---|---|
| `npm test` (unitários, integração, regressão v0.4/B1, contratos B1 independentes) | 762/762 | 762/762 | 762/762 |
| Contrato independente da reauditoria 4 (`contrato-abertura.test.mjs`, sem edição) | 2/2 | 2/2 | 2/2 |
| Contratos históricos + compatibilidade (50 casos) | 48/50 ⓢ | 49/50 ⓢ | 49/50 ⓢ |
| Mutações do ciclo de vida (B2R-01a) | 12/12 mortas | 12/12 | 12/12 |

Também: navegador 37/37 e smoke aprovado (Node do sistema, Chromium pré-instalado). Evidências: `docs/evidence/v05-b2/encerramento/`.

**Mutações da autorização (Default Deny) no SHA da `main`, Node 24.23.0:** 3.202 mutações, **3.006 mortas, 196 equivalentes, 0 sobreviventes, 0 tempo esgotado, 0 inválidas**. A execução foi feita em duas partes. A primeira foi interrompida pelo limite de tempo do ambiente após 3.116 mutações, sem nenhuma sobrevivente. A tabela mutada foi restaurada e a worktree verificada limpa. As 86 restantes rodaram pelo filtro de identificadores do roteiro. O consolidado cobre cada identificador da lista exatamente uma vez (detalhes em `docs/evidence/v05-b2/encerramento/README.md`).

ⓢ As falhas são exatamente as **premissas superadas** registradas pela reauditoria 4. No 22.13.0, `independent-reaudit2-v05-b2/fechamento-falhas.test.mjs` › "falha sem conexão SQLite aberta …" agora tem `sqlite-fechado` antes da liberação. Nas três versões, `independent-reaudit3-v05-b2/contrato-complementar.test.mjs` › "caracterização: estado do handle nativo …" vê o estado `closed` em vez de `not-opened`. Os dois testes ficam **preservados sem edição**, como registro histórico, com a justificativa independente em [[INDEPENDENT_REAUDIT4_V05_B2]].

## 3. CI

| Workflow | SHA | Evento | Resultado |
|---|---|---|---|
| [47112307532](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/47112307532) | `2c7aa63` (`main`) | push | **6/6 executados verdes** (Linux 22.13.0/24/26, Windows 22.13.0/24, navegador e smoke); 4 jobs de mutação **pulados por desenho** (só rodam em `pull_request`) |
| [46987393902](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46987393902) | `2c7aa63` (mesmo SHA) | pull_request #18 | **10/10** (inclui mutações do ciclo de vida nas três versões e 3.202 mutações da autorização, nenhuma sobrevivente) |
| [46987365704](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46987365704) | `810a2dd` (PR-B) | pull_request #17 | 10/10 |
| [46962254300](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46962254300) | `813dac7` (PR-A) | pull_request #16 | 7/7 |

**Lacuna registrada e coberta.** O push na `main` não dispara os jobs de mutação. A evidência equivalente tem duas partes. Primeiro, o workflow 46987393902 rodou **no mesmo SHA** com todos os jobs. Segundo, a homologação local reexecutou no SHA da `main` as mutações do ciclo de vida nas três versões (36/36 mortas) e a campanha da autorização (3.202 mutações, nenhuma sobrevivente; seção 2). Nenhuma validação foi enfraquecida. A matriz do CI tem Windows só em 22.13.0 e 24 (decisão anterior do `ci.yml`), então não há execução de Node 26 no Windows.

## 4. Critérios de saída do B2 ([[PLAN-V05-B2]])

| Critério | Situação |
|---|---|
| **Gate de saída:** D04 e D05 com evidência em sandbox | Atendido no núcleo (credenciais, supervisão e AgentRun por serviço, CLI e rotas do proprietário; sem HTTP de agente). Evidências em `docs/evidence/v05-b2/RELATORIO_B2.md` e `REMEDIACAO_B2.md`, aprovadas pelos pareceres independentes |
| Migrações testadas sobre banco v0.4 | Atendido (fixture real `tests/fixtures/db-v0.4.0.db`, AC-16) |
| AC-01 a AC-33 | Atendidos no escopo de sandbox conforme os relatórios e os pareceres `9e5bb33` → `11bb7ac` → `fa68c01` → `3de36a5` → `163e75a`; esta homologação não reabre nenhum |
| AC-34 | Atendido: `npm test`, navegador e smoke verdes; CI Linux/Windows verde no SHA final; regressão v0.4/B1 intacta (dentro do `npm test`) |
| AC-35 | Atendido por este documento, pelo checkpoint, pelo registro de riscos, pelo handoff e pela atualização do HOMOLOG-V05 |
| AC-36 | Atendido: revisão independente concluída (cinco rodadas, a última `163e75a`, APTO COM RESSALVAS para os três candidatos) |

## 5. Registro de ressalvas e dívidas técnicas

| # | Item | Classe | Condição de saída |
|---|---|---|---|
| RB2-R01 | **CLI: `withInstanceLock` libera a trava ao fim do callback mesmo com `close-failed`**; chamadores ignoram o estado devolvido por `repo.close()` | Dívida técnica de R1 na CLI (fora do contrato do servidor) | Corrigir antes do G3 ou de uso não descartável da CLI |
| RB2-R02 | **Abertura automática do SQLite em cópias** (`verifyFile` em `repository.mjs`, `inspect.mjs`): no Node 22.13.0 pode reter um handle sobre a cópia; a inspeção pode silenciar erro de remoção | Dívida técnica | Mesma abertura explícita com confirmação; antes do G3 |
| RB2-R03 | **Possíveis resíduos em claro:** backup em claro intermediário da CLI cifrada se a verificação falhar antes de o caminho ser atribuído; temporários retidos no Windows | Condição do **G3** (junto de B2-INF-05) | Proteção de resíduos antes de dados reais |
| RB2-R04 | **Fechamento sintético:** o caminho `close-failed` só é exercitado por falha injetada; a frequência de falhas nativas de `close()` não foi medida | Ressalva de evidência | — |
| RB2-R05 | **Mutações sem Windows:** as campanhas rodam só em Linux; o comportamento de compartilhamento e remoção no Windows tem só os testes regulares | Ressalva de evidência | Opcional: campanha no Windows antes do G3 |
| RB2-R06 | **Diagnóstico da ponte** perdido quando o fechamento do SQLite é confirmado (`server/app.mjs`) | Ressalva não bloqueante | — |
| RB2-R07 | **`EPERM` transitório no Windows:** recusa conservadora (indisponibilidade pontual; falha equivalente na remoção pode exigir recuperação explícita da trava) | Ressalva não bloqueante | — |
| RB2-R08 | **Credenciais restauradas:** `restore` reverte revogações e desativações posteriores à cópia (`docs/evidence/v05-b2/rem-b/CONDICAO_G1_CREDENCIAIS_RESTAURADAS.md`) | Condição do **G1 integral** | Antes de credenciais reais |
| RB2-R09 | Operações administrativas de agentes exigem servidor parado (garantido pela trava R1) | Precondição operacional | — |
| RB2-R10 | Testes históricos com premissa superada (seção 2) | Registro histórico preservado | Nenhuma: não rodam no `npm test` nem no CI |

## 6. Gates

| Gate | Situação |
|---|---|
| B2 (sandbox) | **Encerrado com ressalvas** (este documento) |
| B2R-01a, 01b, 01c, B2R-02 | Encerrados (reauditorias 3 e 4) |
| G1 parcial: núcleo | Aprovado em 2026-12-02 ([[CLOSE-V05-B1]]), mantido |
| **G1 integral** | **Pendente**: depende do B3 (Bearer, `agents/v1`, MCP, revalidação E4) e de RB2-R08 |
| **G3** | **Pendente**: duas máquinas, DPAPI na segunda máquina, cifragem de volume, B2-INF-05, RB2-R01 a R03 |

## 7. O que não foi feito, de propósito

Não houve merge com resolução nova, tag, release, exclusão de branch ou evidência, nem início do B3. A issue #15 não foi fechada. Não foram usadas credenciais nem dados reais.
