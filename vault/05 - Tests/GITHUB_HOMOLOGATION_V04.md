---
id: GH-HOMOLOG-V04
title: Roteiro de homologação controlada com a API real do GitHub (v0.4)
type: test-plan
status: awaiting-authorization
authors: [claude]
created: 2026-12-01
related_documents: [TEST-V04, CP-V04-REMEDIATION, REAUDIT-V04]
---

# Roteiro de homologação com a API real do GitHub

**Estado: não executado. Exige autorização explícita do responsável para usar uma credencial real (GATE 3).** Nenhuma credencial real foi usada na v0.4 nem na operação V04-REMEDIATION.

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

## Registro

Anexar a saída JSON do script (não contém segredos) e a data ao relatório de reauditoria, marcando cada linha como **verificada na API real**.
