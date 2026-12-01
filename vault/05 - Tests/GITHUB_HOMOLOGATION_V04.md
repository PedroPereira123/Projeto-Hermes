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

## Limitações e pendências

**Exigem mutação externa (autorização específica, não executados):**

| Cenário | O que seria preciso |
|---|---|
| paginação de Q_ITEMS (> 50 itens) | criar mais de 50 itens em um Project de teste |
| continuações com `hasNextPage: true` | Issue com > 30 rótulos, > 20 responsáveis, > 100 eventos ou PRs que a fecham |
| importar CI real pelo servidor (`/api/hermes/ci`) | vincular um PR ou commit a uma Issue do Project |
| PR mesclado e fechado sem merge, sub-issues, pai fora do Project, item arquivado, vários repositórios | criar ou alterar Issues e PRs de teste |
| transferência de Issue | transferir uma Issue real entre repositórios de teste |

**Exigem outra credencial ou outros dados (sem escrita):**

- **Repositório privado:** com o token atual (`read:project`), check-runs e PRs só foram lidos porque o repositório é público. Para repositórios privados seria preciso o escopo clássico `repo` (amplo demais) ou um **token fine-grained** com, nos repositórios de teste: *Metadata: read*, *Checks: read*, *Pull requests: read*, *Issues: read*, *Contents: read*; na conta: *Projects: read*. O comportamento com fine-grained (que não informa escopos) **não foi verificado**.
- **Project de organização:** não há organização na conta de teste.
- **Limites de taxa:** não exercitados (volume pequeno).
