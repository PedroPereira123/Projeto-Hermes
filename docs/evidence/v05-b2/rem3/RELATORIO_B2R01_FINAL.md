# Encerramento de B2R-01 (a, b, c) e correção das falhas de CI

Origem: segunda reauditoria do Codex (`audit/v0.5-b2-reaudit2`, `fa68c01`): **B2R-02 resolvido; B2R-01 bloqueante** (01a, 01b, 01c). Escopo autorizado: só esses casos e as falhas comprovadas do CI. **PR-A intocado em `813dac7`.** Sem merge, sem B3, sem credenciais ou dados reais; G1 integral e G3 inalterados.

## Contrato único de encerramento da persistência (`server/persistence/closing.mjs`)

| Estado | Significado | Trava pode ser liberada? |
|---|---|---|
| `not-opened` | nenhuma conexão SQLite foi aberta | sim |
| `open` | conexão aberta | não |
| `closed` | fechamento **confirmado** | sim |
| `close-failed` | fechamento falhou ou não pôde ser confirmado | não |
| (ausente/desconhecido) | exceção sem estado | **não** |

**Confirmação positiva:** `db.close()` retornou, ou lançou exatamente `ERR_INVALID_STATE` / `database is not open` (banco já fechado), e, onde o Node expõe `isOpen` (24 e 26), ele é `false`. Nenhuma sonda por consulta. A semântica foi medida no Node 22.13.0, 24.23.0 e 26.14.0 (`02-semantica-sqlite-por-versao.txt`): idêntica nas três; `isOpen` não existe no 22.13.0.

**Quem anota o estado:** `openRepository` (desde antes do construtor; falha de inicialização preserva o erro original e anota o resultado do fechamento — 01a); `createHermes` (falhas depois de abrir); `createApp` (falhas antes da persistência = `not-opened`); `shutdownStorage` (devolve o estado e lança sem confirmação). **Quem decide a trava:** só `index.mjs` (`abort`) e `lifecycle.mjs` (`closeStorageThenRelease`), pelo estado. Em falha ou incerteza: trava mantida, diagnóstico primário preservado, falha secundária registrada, saída 1.

| Caso | Correção |
|---|---|
| **B2R-01a** falha dentro de `openRepository` + falha ao fechar | erro original preservado; `storage = close-failed` e `closeError` anotados; a proteção começa antes do construtor |
| **B2R-01b** sonda genérica tratada como confirmação | sonda removida (`confirmClosed`); só a confirmação positiva vale; exceção desconhecida = `close-failed` |
| **B2R-01c** exceção síncrona de `listen` | `listen` encapsulado; a exceção vai pelo mesmo `abort`. **Pré-validar a porta não foi adotado:** o contrato independente do Codex exige, para porta inválida, a trilha `sqlite-fechado → trava-liberada` (a persistência abre e é fechada antes da liberação); validar antes produziria trilha vazia e o reprovaria |

## Testes

- **Contratos do Codex, sem edição** (`independent-reaudit2-v05-b2/fechamento-falhas.test.mjs` + `independent-reaudit-v05-b2/ordem-falha-listen.test.mjs`): **3 falhas em `e61f5d4`** nas três versões (01a, 01b, 01c; `01-vermelho-contratos-codex-node*.txt`); **7/7** depois, em 22.13.0, 24.23.0 e 26.14.0 (`03-verde-contratos-codex-node*.txt`).
- **Matriz própria** (`tests/v05-b2-rem2-ciclo-vida.test.mjs`, 8 testes; observador `tests/helpers/v05-b2-rem2-observar.mjs`): antes da abertura; durante (com e sem falha de fechamento); depois (com e sem falha); escuta assíncrona (`EADDRINUSE`) e síncrona (porta inválida), com e sem falha de fechamento; sinal normal e com falha; unidade do desligamento; confirmação inconclusiva (`isOpen` verdadeiro, código diferente, mensagem igual com código diferente). Verificada a ordem efetiva (trilha) e o código de saída. **8/8** nas três versões.

## Falhas do CI (run 46939324436, PR-B `e61f5d4`)

| Falha | Causa comprovada | Correção | Evidência |
|---|---|---|---|
| Windows Node 22.13 e 24: `ERR_UNSUPPORTED_ESM_URL_SCHEME` | caminhos absolutos Windows passados a `--import` em `tests/v05-b2-rem2-prontidao.test.mjs` e `tests/v05-b2-rem2-ciclo-vida.test.mjs` (`C:` lido como esquema de URL) | `pathToFileURL(...).href`; guarda estática `tests/v05-b2-rem3-f-import-url.test.mjs` reprova `--import` que não seja URL `file:` nem `./` | `f/01-vermelho-import-url.txt`, `f/02-verde-import-url.txt` |
| Linux Node 22.13.0: INF-06 "busy que se resolve…" (`false !== true`) | **defeito do teste:** o gancho só liberava o leitor concorrente se `reader.isOpen`, inexistente no 22.13.0; o leitor nunca era liberado. O produto (`checkpointOnShutdown`) se comporta igual no 22.13 e no 24 (`busy:1` com leitor, `busy:0` sem) | o teste controla o próprio estado do leitor; expectativas e tempos inalterados | `f/01-vermelho-checkpoint-node22.13.txt`, `f/02-verde-checkpoint-node22.13.txt` |

Os contratos independentes do Codex também passam a `--import` caminhos absolutos; não são editados e não entram no `npm test`.

## CI do PR-A (`813dac7`, congelado)

Para `813dac7` não existe check suite do GitHub Actions (só Vercel, Sentry e Claude, em fila). O push de 17:36 UTC ocorreu durante o incidente do GitHub "Incident with Webhooks and Actions" (aberto 16:26 UTC, ainda "investigating" às 18:53 UTC; "some Actions workflow runs may be delayed or fail to start"). O push posterior do PR-B (`e61f5d4`) gerou run normalmente (46939324436, 18:22 UTC). Sem alterar o candidato, o run do PR-A depende de o GitHub processar o trabalho pausado ou de uma ação do proprietário no PR (reabrir); o implementador não fecha/reabre PR para disparar CI. A branch `b2/integracao-ab` não tem PR e o workflow só roda em PR para a `main` ou push na `main`: o CI do combinado só existirá quando o PR-B for atualizado sobre a `main` com o PR-A (estratégia já registrada).
