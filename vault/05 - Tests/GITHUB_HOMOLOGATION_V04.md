---
id: GH-HOMOLOG-V04
title: Roteiro de homologação controlada com a API real do GitHub (v0.4)
type: test-plan
status: executed-read-only
authors: [claude]
created: 2026-12-01
related_documents: [TEST-V04, CP-V04-REMEDIATION, REAUDIT-V04]
---

# Roteiro de homologação com a API real do GitHub

**Estado: executado em 2026-12-01, somente leitura, com autorização explícita do responsável.** Os cenários que dependem de criar, alterar ou transferir dados reais continuam pendentes de autorização específica (ver o fim desta nota). Evidências: `docs/evidence/v04-remediation/github-real-*.json` (sem token, sem login, sem títulos).

## O que já foi verificado sem a API real

| Verificação | Como | Natureza |
|---|---|---|
| Consultas equilibradas, variáveis declaradas **e usadas** | `tests/v04-github-queries.test.mjs` + `tests/helpers/graphql-contract.mjs` | simulada |
| Fixtures não devolvem campo que a consulta não pede | contrato aplicado em `tests/fixtures/github.mjs` | simulada |
| Remover `endCursor` ou deixar `$cursor` sem uso derruba a suíte | mutações M02 e M03 (`scripts/meta-audit/`) | simulada |
| Nomes de campos, argumentos e enums conferidos contra a documentação pública do esquema | inspeção manual: `closedByPullRequestsReferences(includeClosedPrs)`, `timelineItems(itemTypes: [REFERENCED_EVENT, CLOSED_EVENT])`, `ProjectV2ItemFieldIterationValue { title iterationId startDate duration }`, `ClosedEvent.closer`; fragmentos `assignees` com argumentos diferentes em tipos concretos distintos (permitido pela regra de mesclagem de campos) | inspeção, **não** validação de esquema |

Nada disso substitui a validação pelo servidor do GitHub: o contrato confere a coerência entre consulta e fixture, não a existência dos campos no esquema real.

## Credencial e permissões mínimas

- **Preferência:** token fine-grained, só leitura, expiração curta (7 dias), restrito aos repositórios do Project de teste.
  - Repositório: *Metadata: read*, *Issues: read*, *Pull requests: read*, *Checks: read*, *Contents: read* (cabeça de PR e commits).
  - Conta ou organização: *Projects: read*.
- **Alternativa:** token clássico com `read:project` e `repo` (amplo demais; o Hermes já sinaliza escopos excessivos em `getCapabilities`).
- O token fica só no `.env` (ignorado pelo Git). Nunca na linha de comando, no chat, em log ou em commit.

## Dados

Um Project v2 **de teste**, sem dados pessoais ou de clientes, com: mais de 50 itens (paginação de `Q_ITEMS`); uma Issue com mais de 30 rótulos, mais de 20 responsáveis, mais de 100 eventos de referência e PRs que a fecham (as cinco continuações); um rascunho; um PR mesclado e um fechado sem merge; um commit com check-runs; uma Issue de repositório fora da lista autorizada (filtro, COD-AUD-006).

## Execução (somente leitura)

```powershell
node --env-file=.env scripts/github-homologation.mjs --project <ID> --owner <login> --owner-type organization --repository <dono/repo> --sha <commit> --pr <número>
```

O script recusa, antes do envio, qualquer pedido REST que não seja `GET` e qualquer consulta GraphQL com `mutation`; imprime só contagens, estados e códigos; não grava nada.

## Resultados esperados

| Passo | Esperado |
|---|---|
| capacidades | `readProjects: true`, `writeEnabled: false`; `excessive` vazio com token fine-grained |
| Project e campos | encontrados; campos > 0 |
| sincronização | `complete: true`, `errors: []`; itens = total do Project; `truncated` só onde passar dos tetos (20 páginas por lista, 200 páginas extras) |
| continuações | os totais de rótulos, responsáveis, eventos e PRs batem com a interface do GitHub |
| check-runs | `complete: true`; conclusões iguais às da aba Checks do commit |
| cabeça do PR | SHA de 40 caracteres |
| pedidos | métodos só `GET` e `POST /graphql`; nenhum 4xx além dos provocados de propósito |

Repetir com um token **sem** acesso a um dos repositórios: os itens dele devem chegar como `REDACTED`/fora do escopo, sem título.

## Cenário que exige mutação externa (autorização separada)

**Transferência de Issue.** A premissa do código (`dist/domain/sync.mjs`) é que, depois de transferida, a Issue continua no mesmo item do Project com outro `nodeId`. Verificar exige **transferir uma Issue real** entre dois repositórios de teste, o que é uma escrita no GitHub. Não está incluída neste roteiro e só deve ser feita com autorização específica, em repositórios descartáveis, por uma pessoa (o Hermes continua sem escrita externa).

## Resultado da execução (2026-12-01) · verificado na API real

**Credencial:** a do `.env` local já autorizada na v0.3.1, PAT clássico com escopo `read:project` (confirmado pela API; o valor não foi lido nem impresso). Nenhum token novo foi necessário para os cenários executados. **Dados:** os dois Projects v2 da conta do token (um vazio e um com 6 itens: 5 Issues de 1 repositório e 1 rascunho, 13 campos, 1 bloqueio); o repositório público do Hermes (commit `0e7148e`, PR #10) para check-runs e cabeça de PR.

| Cenário | Resultado real | Script |
|---|---|---|
| capacidades | `read:project`; `readProjects: true`; `writeEnabled: false`; nenhum escopo excessivo | ambos |
| Q_PROJECTS (usuário) | 2 Projects; como organização: `NOT_FOUND`, esperado para conta de usuário | `--discover` |
| Q_PROJECT, Q_FIELDS | encontrados; 13 campos, `complete: true` | `github-homologation` |
| Q_ITEMS | aceita pelo esquema; 6 itens; Project vazio: 0 itens, `complete: true` | idem |
| Cinco continuações (labels, assignees em Issue e rascunho, closedByPullRequestsReferences, timelineItems, fieldValues) | **todas aceitas pelo esquema, sem erro**, executadas com cursor nulo sobre nós reais; `endCursor` presente | idem |
| check-runs | 6 execuções, todas `success`, app `github-actions`: as mesmas do CI do commit | idem |
| cabeça do PR | SHA de 40 caracteres | idem |
| filtro de repositórios (COD-AUD-006) sobre os dados reais | 5 itens com repositório → 5 `REDACTED`, nenhum campo além de `itemId`, `type`, `outOfScope` | idem |
| pedido de escrita | bloqueado antes do envio | idem |
| importação pelo servidor | 200, `complete: true`; 6 nós, 6 identidades únicas, 1 dependência do GitHub | `github-homologation-server` |
| ressincronização | 200, 0 atualizados, estado idêntico | idem |
| estado persistido | `success` com último sucesso | idem |
| autoridade do GitHub | colaborador 403, proprietário 403 ao alterar título importado | idem |
| CI de commit não vinculado | 404 | idem |
| token | ausente do banco, dos arquivos do diretório de dados e das respostas | idem |
| tráfego | só `GET` REST e `POST /graphql`; nenhuma mutação | ambos |

**Comparação com a v0.3.2:** o mesmo snapshot real, importado pelo domínio da `main` (v0.3.2) e da v0.4, dá resultado idêntico (6 nós, 1 dependência, 4 vínculos de pai). As "8 dependências" registradas na homologação da v0.3.1 não se repetem nos dados atuais; o critério de contagem daquela vez não foi registrado, e não há indício de regressão.

**Divergências entre fixtures e API real (REM-012):** a API sempre envia `totalCount` e `pageInfo { hasNextPage endCursor }` em toda lista, com `endCursor: null` quando a lista está vazia; `items` e `fieldValues` trazem `endCursor` mesmo sem próxima página; `fieldValues` inclui nós só com `__typename` (tipos de campo sem fragmento na consulta). As fixtures omitiam esses campos. A v0.4 trata a forma real corretamente; um teste com essa forma e a mutação M31 passaram a proteger o comportamento. Responsáveis e PRs vinculados não existem nos dados de teste: as fixtures continuam sendo a única cobertura desses nós.


## Homologação avançada na sandbox real (2026-12-01)

**Autorização:** dada pelo responsável para dados sintéticos reais em `hermes-sandbox-a`, `hermes-sandbox-b` (públicos, autorizados) e no Project "Hermes Sandbox — Integration Testing" (privado, número 3 da conta). Nenhum Project, Issue ou branch do Hermes principal foi usado. Os repositórios e o Project ficam preservados para futuras homologações.

**Separação de credenciais:** preparação pelo GitHub CLI (`repo`, `workflow` e `project`, este concedido pelo responsável para a operação), com `scripts/sandbox/prepare.mjs`. Homologação pelo Hermes com a credencial própria do `.env` (`read:project`), via `scripts/sandbox/homologate.mjs`, com guarda que recusa escrita antes do envio. O Hermes não ganhou nenhuma capacidade de escrita. Os dados do Hermes ficaram em pasta temporária; o `~/.hermes` real não existe e não foi criado.

**Evidências:** `docs/evidence/v04-remediation/sandbox-manifest.json` (o que foi criado, sem login) e `sandbox-import.json`, `sandbox-filter.json`, `sandbox-resync.json`, `sandbox-resync2.json`, `sandbox-idem-1.json`, `sandbox-idem-2.json` (resultado do Hermes em cada etapa).

**Natureza de cada verificação:** **R** = real (API do GitHub e servidor do Hermes); **UI-GH** = interface pública do GitHub; **UI-H** = interface do Hermes; **E** = inspeção estática do código; **H** = hipótese não verificada.

| # | Estado inicial | Alteração na sandbox | Esperado | Observado | Ressincronização | Evidência | Limitações | Parecer |
|---|---|---|---|---|---|---|---|---|
| 1 Paginação | Project vazio | 63 itens (56 Issues, 3 PRs, 4 rascunhos), 1 arquivado antes da importação | todas as páginas lidas | `Q_ITEMS` em 2 páginas; 62 nós (o arquivado não vem da API) | 62 nós em todas | `sandbox-import` (R) | — | **aprovado** |
| 2 > 30 rótulos | — | Issue com 35 rótulos | 35 rótulos | 35; uma continuação de `labels` | rótulo novo em outra Issue refletido | `sandbox-import`, `sandbox-resync` (R) | — | **aprovado** |
| 3 Continuações | — | 32 commits referenciando uma Issue; 21 PRs fechando outra; 22 bloqueios | listas completas | 32 commits, 21 PRs, 22 dependências; continuações de `labels`, `timelineItems` e `closedByPullRequestsReferences`; bloqueios via REST | iguais | `sandbox-import` (R) | **responsáveis > 20 não testados** (exigiria outras contas, vetado); `fieldValues` > 50 não testado (limite de campos do Project); eventos processados de forma assíncrona pelo GitHub (14 de 32 logo após o push) | **aprovado com limitação** |
| 4 Estados | — | concluída, não planejada, duplicada, reaberta | executada, cancelada, cancelada, não iniciada | idem | fechamento posterior de outra Issue → executada | `sandbox-import`, `sandbox-resync` (R) | — | **aprovado** |
| 5 PRs | — | PR aberto, mesclado e fechado sem merge (também como itens do Project) | Issues: em andamento, executada, aberta; PRs: Status, executado, cancelado | idem; a Issue com PR mesclado foi fechada pelo PR | iguais | `sandbox-import` (R), banco da sandbox | "em andamento" das Issues com PR veio do Status preenchido pela automação padrão do GitHub (**H**: não isolado) | **aprovado** |
| 6 Rascunhos | — | 4 rascunhos, um com campo | 4 nós sem Issue, campos lidos | 4, campos lidos; continuação de `assignees` sobre rascunho aceita pelo esquema | iguais | `sandbox-import` (R) | — | **aprovado** |
| 7 Hierarquia | — | 3 níveis de sub-issues | pai e avô corretos | nível 2 → épico, nível 3 → nível 2 | iguais | `sandbox-import` (R), UI-H | — | **aprovado** |
| 8 Pai fora do Project | — | pai no repositório B, fora do Project | aviso com referência; oculto com filtro | `parentOutside` com referência e título; com filtro: `hidden: true`, sem referência nem título | — | `sandbox-import`, `sandbox-filter` (R) | — | **aprovado** |
| 9 Dependências | — | 1 interna, 1 externa (B, fora do Project), 20 de preenchimento | 22, externa com estado | 22; externa `pending` com referência; com filtro, "1 bloqueador(es) sem acesso", sem identidade | iguais | `sandbox-import`, `sandbox-filter` (R), UI-GH "Blocked by 22" | — | **aprovado** |
| 10 Marcos | — | 1 aberto, 1 fechado | estado e prazo | `externalState` aberto/fechado, 1 membro cada | iguais | `sandbox-resync` (R) | **divergência do GitHub:** prazo enviado `2027-01-31` foi gravado pelo GitHub como `2027-01-30T00:00:00Z`; o Hermes reproduz o que a API devolve | **aprovado** |
| 11 Campos | — | número, percentual (45,5), texto, data, seleção | campos crus lidos; mapeamento só quando configurado | campos crus iguais aos do GitHub; com mapeamento por nome: prioridade 2 ("Alta"), prazo, estimativa 13 → 21 | percentual 60 num item **em andamento** → progresso 60; em item não iniciado o progresso fica 0, regra do domínio | `sandbox-import`, `sandbox-resync`, `sandbox-resync2` (R) | iteração não testada (o CLI não cria campo de iteração) | **aprovado** |
| 12 Arquivados | — | 1 arquivado antes da importação, 1 depois | estado "arquivado" | **a API não devolve itens arquivados**: o anterior nunca entra; o posterior vira `removed` ("Não encontrado na última consulta completa") e sai do progresso ativo | — | `sandbox-resync` (R), banco | o estado `archived` do código e das fixtures não ocorre na prática (REM-013) | **aprovado com divergência registrada** |
| 13 Vários repositórios | — | Issues de A e B no Project | ambos | ambos | iguais | `sandbox-import` (R) | — | **aprovado** |
| 14 Filtro | — | `ATLAS_GITHUB_ALLOWED_REPOS` só com A | B oculto sem vazamento | 6 ocultos; nenhum título, referência ou nome de B no estado | ressincronização sob filtro sem novidades | `sandbox-filter` (R) | — | **aprovado** |
| 15 CI real | — | workflow sintético; 26 execuções aprovadas | check-runs do PR e do commit vinculados | importados | reimportação não duplica (33 evidências antes e depois) | `sandbox-import`, `sandbox-resync`, `sandbox-resync2` (R) | — | **aprovado** |
| 16 CI pelo servidor | — | — | evidência importada, CI recusado para commit não vinculado | importada pelo PR aberto e pelo commit de topo de uma Issue | idem | idem (R) | o PR mesclado não traz commit vinculado (o fechamento veio do PR, não de commit) | **aprovado** |
| 17 Transferência | Issue em A no Project | `gh issue transfer` de A para B (`a#19 → b#9`) | mesmo nó, identidade nova, anterior preservada | mesmo nó; repositório B, número 9; `previousIdentities` com A#19; evento de transferência | — | `sandbox-resync` (R), UI-H "hermes-sandbox-b · Issue #9" | — | **aprovado: premissa confirmada na API real** |
| 18 Ressincronização | importado | renomear, fechar, Status → Done, Pontos 13 → 21, rótulo, arquivar, percentual | mudanças refletidas | 6 atualizações; todas refletidas | — | `sandbox-resync` (R) | — | **aprovado** |
| 19 Registros internos | decisão, evidência declarada e vínculo do Hermes sobre item importado | todas as alterações acima | preservados | preservados | — | `sandbox-resync` (R) | — | **aprovado** |
| 20 Idempotência | — | sincronizações repetidas sem mudança | nada criado nem alterado | dados idênticos (0 adicionados, 0 atualizados, nenhuma duplicação); **porém cada execução regrava `sync.lastSeen` em todos os nós: +67 linhas em `changes` e nova versão por nó** | — | `sandbox-idem-1`, `sandbox-idem-2` (R), banco | REM-014 | **aprovado nos dados; defeito de gravação corrigido em 2026-12-01**: remedição na sandbox, 3 consultas idênticas, de 67 linhas, 61 nós, 1 evento e revisão +1 por execução para 0, 0, 0 e +0 (`rem014-writes-before.json`, `rem014-writes-after.json`) |

**Divergências entre fixtures e API real nesta etapa:** itens arquivados não vêm na lista (REM-013); o GitHub normaliza o prazo do marco; eventos `referenced` chegam com atraso depois do push. As demais formas coincidiram com o contrato de REM-012.

## Limitações e pendências

**Exigem mutação externa (autorização específica, não executados):**

| Cenário | O que seria preciso |
|---|---|
| ~~paginação, continuações, CI importado, PRs, sub-issues, pai externo, arquivados, vários repositórios, transferência~~ | **executados na sandbox** (seção acima) |
| responsáveis > 20 | exigiria outras contas; vetado pelo responsável |

**Exigem outra credencial ou outros dados (sem escrita):**

- **Repositório privado:** com o token atual (`read:project`), check-runs e PRs só foram lidos porque o repositório é público. Para repositórios privados seria preciso o escopo clássico `repo` (amplo demais) ou um **token fine-grained** com, nos repositórios de teste: *Metadata: read*, *Checks: read*, *Pull requests: read*, *Issues: read*, *Contents: read*; na conta: *Projects: read*. O comportamento com fine-grained (que não informa escopos) **não foi verificado**.
- **Project de organização:** não há organização na conta de teste.
- **Token fine-grained:** a sandbox é pública; a leitura de repositório privado por token fine-grained continua não verificada.
- **Limites de taxa:** não exercitados (volume pequeno).
