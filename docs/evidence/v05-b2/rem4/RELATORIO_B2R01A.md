# B2R-01a · Abertura SQLite que falha no Node 22.13.0 — remediação

Origem: terceira reauditoria independente (`audit/v0.5-b2-reaudit3`, `3de36a5`): PR #17 (`b0907c5`) e combinado (`630aa95`) **NÃO APTOS**, só por B2R-01a. B2R-01b, B2R-01c e B2R-02 resolvidos. Esta rodada não é versão funcional nova, não refatora, não integra e não altera G1/G3. PR-A intocado em `813dac7`.

## 1. Diagnóstico da causa raiz

**Fato comprovado no código-fonte do runtime.** `src/node_sqlite.cc`:

| Node | `DatabaseSync::Open()` quando `sqlite3_open_v2` falha | Consequência |
|---|---|---|
| [v22.13.0](https://github.com/nodejs/node/blob/v22.13.0/src/node_sqlite.cc#L274-L337) | `sqlite3_open_v2(..., &connection_, ...)` e `CHECK_ERROR_OR_THROW`: lança, **sem** fechar nem zerar `connection_` | `IsOpen()` (= `connection_ != nullptr`) continua verdadeiro; o handle só é liberado por `close()` ou pelo destrutor (coleta do objeto) |
| [v24.23.0](https://github.com/nodejs/node/blob/v24.23.0/src/node_sqlite.cc#L1020-L1048) | `OnScopeLeave` chama `sqlite3_close_v2` e zera `connection_` em qualquer falha | nenhum handle sobra |
| [v26.14.0](https://github.com/nodejs/node/blob/v26.14.0/src/node_sqlite.cc) (`Database::Open`, mesmo guarda) | idem | idem |

A documentação do SQLite (`sqlite3_open_v2`) estabelece que um handle é devolvido mesmo quando a abertura falha (salvo falta de memória) e precisa ser liberado com `sqlite3_close`. O construtor com abertura automática (`new DatabaseSync(file)`) chama a mesma rotina `Open()`; com `{open: false}` o construtor **não** chama `Open()` (as três versões: `if (open) { Open(); }`).

**Defeito nos candidatos auditados.** `openRepository` fazia `db = new DatabaseSync(file)` dentro do bloco que anota `not-opened`. No 22.13.0, quando a abertura falha, o objeto JavaScript nunca chega ao chamador: o handle nativo fica **inalcançável** (só o coletor pode liberá-lo, sem prazo) e o estado devolvido era `not-opened`, que autoriza liberar a trava. A falha de abertura era lida como ausência de recurso — sem prova.

**Distinções de estado (como ficam agora):**

| Situação | Prova disponível | Estado | Libera? |
|---|---|---|---|
| Falha antes de `DatabaseSync#open` (pasta, construtor com `{open: false}`) | nenhuma chamada nativa de abertura (fonte) | `not-opened` | sim |
| Abertura bem-sucedida | — | `open` | não |
| Abertura que falha + `close()` concluiu (22.13.0: havia handle) | `sqlite3_close_v2 == SQLITE_OK` e `connection_ = nullptr` | `closed` | sim |
| Abertura que falha + `close()` lançou exatamente `database is not open` (24/26) | `connection_ == nullptr` | `closed` | sim |
| Abertura que falha + `close()` falha por outro motivo | nenhuma | `close-failed` (indeterminado) | **não** |

O contrato de `server/persistence/closing.mjs` (`closeDatabase`, `releasable`) **não mudou**; só a definição de `not-opened` foi precisada no comentário.

## 2. Reprodução antes da correção

- Teste complementar da reauditoria, sem edição, contra o código de `b0907c5`: [00-reproducao-antes-node22.13.0.txt](00-reproducao-antes-node22.13.0.txt) registra `repositoryState: "not-opened", connectionRemained: true`; 24.23.0 e 26.14.0, `connectionRemained: false`.
- Sonda isolada do runtime (`new DatabaseSync(pasta, {open: false}).open()` falha; depois `close()`): 22.13.0 → `close()` **conclui** (handle retido); 24/26 → `database is not open`.
- Testes novos contra o código antigo: **8 de 10 falham** nas três versões ([01-vermelho-node22.13.0.txt](01-vermelho-node22.13.0.txt), [24.23.0](01-vermelho-node24.23.0.txt), [26.14.0](01-vermelho-node26.14.0.txt)). Destaques: o repositório devolve `not-opened`; com `close()` impossível de confirmar o servidor **libera a trava** sem sequer tentar fechar (stderr sem falha secundária).

## 3. Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| **A. `{open: false}` + `db.open()` explícito dentro do bloco já sujeito à confirmação de fechamento** (escolhida) | 2 linhas; objeto sempre alcançável; usa a confirmação já homologada; mesmo caminho nas três versões; recomendada pela reauditoria |
| B. Tratar toda exceção do construtor automático como indeterminada (trava mantida) | Conservador, mas o handle continua inalcançável (nunca confirmável nem liberado) e toda falha de abertura (caminho inválido, permissão) exigiria `--recuperar-trava`; piora a operação sem liberar recurso |
| C. Forçar coleta (`--expose-gc`, `FinalizationRegistry`) | Não determinístico, exige flag de runtime, não é confirmação |
| D. Elevar o Node mínimo | Proibido |
| E. Caminho especial por versão (detectar 22.13.0) | Exceção artificial e frágil; A é uniforme |
| F. Sondar por escrita ou `isOpen` | `isOpen` não existe no 22.13.0; incapacidade de escrita não prova fechamento (proibido e coberto pelas mutações M10/M11) |
| G. Validar a abertura num subprocesso | Complexidade, janela entre validação e uso, não resolve o handle do processo principal |

## 4. Solução e arquivos afetados

- `server/persistence/repository.mjs` (`openRepository`): construtor `new DatabaseSync(file, {open: false})` no bloco `not-opened`; `db.open()` como primeira instrução do bloco de inicialização, cujo `catch` já faz `error.storage = closeNow()` e anexa `closeError`. Estado inicial `open` até a confirmação.
- `server/persistence/closing.mjs`: só o comentário de `not-opened`.
- Inalterados e reaproveitados: `server/index.mjs` (`abort`: diagnóstico primário, secundário, decisão pelo estado, saída 1, instrução de `--recuperar-trava`), `server/hermes/api.mjs`, `server/app.mjs`, `server/lifecycle.mjs`, `server/instance-lock.mjs`.
- Contrato operacional da contenção (já existente, agora exercitado na abertura): fechamento não confirmado → trava mantida, stderr com `Não foi possível abrir o Hermes: <erro>`, `Falha secundária ao fechar o SQLite: <erro>` e `Fechamento do SQLite não confirmado (estado: close-failed); a trava da instância foi mantida. Depois de encerrado este processo, use --recuperar-trava.`, saída 1. O fim do processo libera qualquer handle no SO; a recuperação exige confirmação explícita, mesmo host e PID inexistente, e é serializada (R1).
- Testes: `tests/v05-b2-rem4-abertura-sqlite.test.mjs` (novo, 10 casos), `tests/helpers/v05-b2-rem4-abertura.mjs` (observador do processo real), `tests/v05-b2-rem2-ciclo-vida.test.mjs` (o caso "antes da abertura: sem conexão SQLite" afirmava a premissa defeituosa; passou a exigir fechamento confirmado antes da liberação).
- Mutações: `scripts/meta-audit/mutations-b2r01a.json`, `scripts/meta-audit/b2r01a-mutations.mjs`; CI: job `lifecycle-mutations` (Node 22.13.0, 24, 26) em `.github/workflows/ci.yml`.
- Nenhuma dependência nova. Nenhuma funcionalidade fora do bloqueio alterada.

## 5. Testes de regressão (node:sqlite real; a única falha sintética é a de `close()`)

| Requisito | Teste |
|---|---|
| Abertura bem-sucedida | `abertura bem-sucedida: open() explícito, estado open, fechamento confirmado` |
| Falha sem alocação | `falha sem alocação: nenhuma tentativa nativa de abertura → not-opened` |
| Falha após alocação parcial | `falha após alocação parcial: ... (estado closed, sem handle)` — sonda pelo `close()` original e nova abertura sem `already open` |
| Encerramento confirmado | o anterior; `servidor: abertura que falha confirma o fechamento antes de liberar a trava (sem handle na liberação)` |
| Encerramento não confirmado | `encerramento não confirmado após abertura que falha: close-failed, ...`; `servidor: fechamento não confirmado mantém a trava ...` |
| Liberação prematura | observador do servidor: sonda nativa **no instante** da remoção de `hermes.lock` (`handles-abertos-na-liberacao=0`) e ordem `open-falhou → fechamento confirmado → liberação` |
| Aquisição concorrente | `contenção: ... aquisição concorrente e recuperação com o dono vivo` (`LOCK_HELD`); no servidor, nova execução sem confirmação é recusada (`trava obsoleta`) e a trava fica |
| Recuperação após contenção | `servidor: ... recuperação segura depois` (`--recuperar-trava`, abertura OK, fechamento confirmado antes de liberar) |
| Preservação do diagnóstico | erro primário é o objeto original do SQLite; `closeError` anexado; stderr com os dois |
| Falhas consecutivas | 25 aberturas falhas em processo (nenhum handle acumula; depois abre normalmente) e 3 execuções do servidor seguidas |
| Cenário nativo da auditoria no 22.13.0 | `runtime: caracterização nativa do handle após abertura que falha` (exige a retenção no 22.13.0) |

## 6. Evidências posteriores à correção (Linux, local)

PR-B, código final em `2d41a07` (documentação posterior não altera código):

| Verificação | 22.13.0 | 24.23.0 | 26.14.0 |
|---|---|---|---|
| Testes novos + matriz do ciclo de vida ([02-verde-*](02-verde-node22.13.0.txt)) | 18/18 | 18/18 | 18/18 |
| `npm test` (unitários, integração, contratos B1 independentes) ([05-npm-test-*](05-npm-test-node22.13.0.txt)) | 662/662 | 662/662 | 662/662 |
| Contratos dirigidos (README da reauditoria 3 + testes novos) ([03-contratos-dirigidos-*](03-contratos-dirigidos-node22.13.0.txt)) | 44/45 ⚠ | 45/45 | 45/45 |
| Teste complementar da reauditoria 3 ([04-*](04-contrato-complementar-reaudit3-node22.13.0.txt)) | 3/4 ⚠ | 3/4 ⚠ | 3/4 ⚠ |
| Mutações B2R-01a ([06-mutacoes-*](06-mutacoes-node22.13.0.tsv)) | 12/12 mortas | 12/12 | 12/12 |

Navegador ([07-navegador.txt](07-navegador.txt)) 37/37 e smoke ([08-smoke.txt](08-smoke.txt)) aprovados (Node do sistema v22.23.5, Chromium pré-instalado por `launchOptions.executablePath` numa configuração temporária fora do repositório, porque o Playwright 1.65.1 do projeto espera outro build).

**⚠ Dois testes independentes antigos falham por desenho — conflito para decisão do auditor (não editados, não desabilitados; nenhum deles roda no `npm test` nem no CI):**

1. `docs/evidence/independent-reaudit2-v05-b2/fechamento-falhas.test.mjs`, caso `falha sem conexão SQLite aberta conserva o diagnóstico e libera a trava`, **só no 22.13.0**: exige a trilha exata `['trava-liberada']`; agora é `['sqlite-fechado', 'trava-liberada']`. O `close()` bem-sucedido é exatamente a confirmação que a reauditoria 3 exige para o handle retido; no 22.13.0 não existe forma de liberar esse handle sem um `close()` que conclua. Status 1, diagnóstico e liberação da trava continuam como o teste exige.
2. `docs/evidence/independent-reaudit3-v05-b2/contrato-complementar.test.mjs`, caso `caracterização: estado do handle nativo ...`, nas três versões: afirma `storage: 'not-opened'` para a abertura de um diretório — a observação do defeito ("a saída verde desses dois casos documenta a observação"). Agora o estado é `closed`. A parte nativa (retenção no 22.13.0) é reproduzida pelo teste novo.

## 7. Mutações (cada uma morta pelos testes novos sozinhos, nas três versões)

| ID | Classe | Mutação | Mata (grupo novo) | Matriz anterior (rem2) |
|---|---|---|---|---|
| M01 | liberação prematura | `abort` libera qualquer que seja o estado | servidor: fechamento não confirmado | mata |
| M02 | liberação prematura | `releasable` aceita tudo exceto `open` | encerramento não confirmado; contenção; servidor | mata |
| M03 | indeterminado → not-opened | volta ao construtor com abertura automática | 8 testes (todos os que observam `open()`) | **não mata** |
| M04 | indeterminado → not-opened | `open()` dentro do bloco `not-opened` | 7 testes: alocação parcial; não confirmado; contenção; consecutivas; três do servidor | **não mata** |
| M05 | supressão da verificação | falha de abertura marcada `closed` sem `close()` | 7 testes no 22.13.0 (inclui alocação parcial e consecutivas, pela sonda nativa do handle retido); 5 no 24/26 (não confirmado; contenção; três do servidor, pela falta do evento de confirmação) | **não mata** |
| M06 | supressão da verificação | qualquer exceção de `close()` confirma | não confirmado; contenção; servidor | mata |
| M07 | supressão da verificação | repositório declara `closed` sem fechar | 8 testes no 22.13.0, 6 no 24/26 | mata |
| M08 | contenção desativada | `close-failed` rebaixado a `closed` | não confirmado; contenção; servidor | mata |
| M09 | contenção desativada | ramo de contenção segue para a liberação | servidor: fechamento não confirmado | mata |
| M10 | escrita impossível = prova | após abertura falha, escrita falha → `closed` | idem M05: 7 testes no 22.13.0 (sonda nativa), 5 no 24/26 | **não mata** |
| M11 | escrita impossível = prova | `close()` falha + escrita falha → `closed` | não confirmado; contenção; servidor | mata |
| M12 | diagnóstico | descarta `closeError` | não confirmado; servidor | mata |

Lista completa dos testes que matam cada mutação, por versão: [06-mutacoes-node22.13.0.tsv](06-mutacoes-node22.13.0.tsv), [24.23.0](06-mutacoes-node24.23.0.tsv), [26.14.0](06-mutacoes-node26.14.0.tsv) (JSON com o mesmo conteúdo ao lado). O executor roda um controle sem mutação antes, restaura cada arquivo conferindo o hash e sai com 1 se algo sobreviver. Nenhuma mutação sobrevivente.

## 8. Candidato combinado

Montado por merge do PR-B remediado sobre `630aa95` (sem conflito; o único ponto de abertura do banco do servidor continua sendo `openRepository`). Resultados locais, Linux: `npm test` **762/762** em 22.13.0, 24.23.0 e 26.14.0; contratos dirigidos 45/45 (44/45 no 22.13.0, mesmo teste da seção 6); mutações 12/12 nas três versões; navegador 37/37; smoke aprovado. Evidências na branch do combinado, em `docs/evidence/v05-b2/rem4/combinado/`.

## 9. SHAs e workflows

| Item | SHA / ID |
|---|---|
| Reauditoria de origem | `3de36a5` (`audit/v0.5-b2-reaudit3`) |
| PR-B auditado | `b0907c5` (CI 46950463560, 7/7) |
| Combinado auditado | `630aa95` (sem CI publicado) |
| PR-A | `813dac7` (congelado, inalterado) |
| Código final da remediação (PR-B) | `2d41a07` (correção) e `543e544` (mutações e CI) |
| Head final do PR-B e do combinado, e seus workflows | registrados fora da árvore (um commit não contém o próprio SHA): ver o [handoff da reauditoria](../../../../vault/09%20-%20Handoffs/HANDOFF_REAUDIT4_V05_B2.md) e o comentário de evidências no PR |

Nenhum resultado de SHA anterior é usado como evidência deste candidato.

## 10. Riscos residuais e limitações

1. **Falha nativa de `close()`:** `sqlite3_close_v2` num handle sem instruções preparadas devolve `SQLITE_OK`; o caminho `close-failed` só é exercitado por falha sintética. Limitação de evidência, não de contrato.
2. **Windows:** sem máquina Windows nesta sessão. A evidência Windows (Node 22.13.0 e 24) depende dos jobs do CI no SHA final; as mutações rodam só em Linux.
3. **Contenção exige o operador:** após `close-failed`, a pasta fica travada até `--recuperar-trava` com o processo encerrado. Comportamento deliberado (R1).
4. **Outras aberturas automáticas fora do contrato da trava:** `verifyFile` (cópia `VACUUM INTO` recém-gravada, só leitura) e `inspect.mjs` (cópia temporária para `verify`/`restore`) ainda usam o construtor com abertura automática. No 22.13.0, uma falha ali pode reter um handle inalcançável sobre a **cópia**, não sobre o banco da instância; no Windows isso pode atrasar a remoção do temporário. Fora do escopo B2R-01a; registrado para decisão.
5. **CLI:** `openRepository` corrigido vale também para a CLI; a política de liberação de `withInstanceLock` não foi tocada (fora da homologação desta rodada, como na reauditoria 3).
6. **Ressalva não bloqueante preservada:** perda do diagnóstico da ponte quando o fechamento do SQLite é confirmado (`server/app.mjs`), não corrigida (fora do escopo).
7. **EPERM transitório no Windows:** comportamento conservador mantido.
8. **Correção a montante:** não verifiquei em qual versão da linha 22.x o Node passou a fechar o handle; a solução não depende disso.

## 11. Gates

B2R-01a: **remediado, pendente de reauditoria independente.** B2R-01b, B2R-01c, B2R-02, AC-20, INF-07, A-08: preservados (matriz do ciclo de vida, contratos dirigidos e testes de compatibilidade passam). **G1 integral: pendente. G3: pendente** (condições inalteradas: portabilidade em duas máquinas, DPAPI na segunda máquina, cifragem de volume, B2-INF-05). Nada foi integrado à `main`.
