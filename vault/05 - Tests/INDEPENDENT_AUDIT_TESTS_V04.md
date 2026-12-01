---
id: IND-AUDIT-TESTS-V04
title: Testes da auditoria independente da v0.4
type: test-report
status: recorded
authors: [claude-independent-review]
created: 2026-12-01
audited_commit: 5a43d5a
related_documents: [IND-AUDIT-V04, CP-IND-AUDIT-V04, TEST-V04, REAUDIT-V04]
---

# Testes da auditoria independente da v0.4

Ambiente: Windows 10, Node 26.13.1, Playwright com Chrome. Todos os servidores em pastas temporárias com dados e contas fictícios; nenhum uso do `~/.hermes`. Linux e Node 24 só no CI do PR #10 (seção abaixo); Node 22.13.0 também localmente.

## Execuções

| Execução | Commit | Resultado |
|---|---|---|
| `npm test` (referência) | `5a43d5a` | 287 testes: 285 aprovados, 2 pulados (CLA-AUD-001/002, só fora do Windows), 0 falhas |
| `tests/v04-independent-audit.test.mjs` antes da correção | `5a43d5a` + testes | 3 falhas esperadas (IND-V04-001/002/003), 1 aprovado (IND-V04-004) |
| `npm test` com a correção | `a7479ef` | 291: 289 aprovados, 2 pulados, 0 falhas |
| `npm run test:browser` | `a7479ef` | **37/37 aprovados** (3,6 min, em paralelo com mutações) |
| `npm test` final | com `tests/v04-independent-defenses.test.mjs` | **302: 300 aprovados, 2 pulados, 0 falhas** |
| `scripts/test.mjs` com IND-V04-012, Node 22.13.0 e 26 (Windows) | `631874e` | **303: 301 aprovados, 2 pulados, 0 falhas** em ambos |
| REM-014 na sandbox real, somente leitura | `f229d88` | importação 61 nós; 3 consultas sem mudança: 0 linhas em `changes`, 0 nós regravados, 0 eventos, revisão +0; 24 pedidos ao GitHub, nenhum de escrita (`docs/evidence/v04-independent-audit/rem014-writes-independent.json`) |

Nenhuma asserção existente foi alterada, nenhum teste foi desativado e nenhum tempo limite foi mudado.

## CI do PR #10

| Execução | Commit | Resultado |
|---|---|---|
| [46678414268](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46678414268) | `411aa21` | **falhou**: Windows · Node 22.13.0, `EBUSY` na coexistência (1 falha em 302); Windows 24 e Ubuntu 22.13/24/26 aprovados; Chrome pulado |
| [46684534610](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46684534610), tentativa 1 | `631874e` | 6/6; Ubuntu 303/303, Windows 301/303 (2 pulados); 16 testes novos em todos os jobs |
| 46684534610, tentativa 2 | `631874e` | 6/6; Windows: coexistência 0,96 e 1,20 s, sem `EBUSY` |
| 46684534610, tentativa 3 | `631874e` | 6/6; Windows: coexistência 1,26 e 0,76 s, sem `EBUSY` |

## REM-001 · investigação no Node 22.13.0 (Windows)

Node 22.13.0 oficial (`node-v22.13.0-win-x64.zip`, SHA-256 `b0feb09e…8429`, conferido com o `SHASUMS256.txt` de nodejs.org), fora do repositório.

| Experimento | Resultado |
|---|---|
| teste de coexistência isolado, `5a43d5a`+auditoria | 20/20 aprovados (não reproduz isolado) |
| `rmSync` × `rm` com `maxRetries: 50, retryDelay: 100`, pasta presa por processo filho (3 s) | **22.13: `rmSync` EBUSY em 3 ms; `rm` ok em 2 924 ms**; 26: ambos ok em cerca de 2,9 s |
| idem, pasta com arquivo aberto | ambos ok (Windows abre com compartilhamento de exclusão) |
| sonda do fluxo de coexistência, isolada (8×) | 0 ocupações; nenhum processo com a pasta no comando |
| sonda sob carga (suíte completa em paralelo, 25×) | **13/25 ocupadas**, liberadas em 1,3 a 3,9 s; nenhum processo com a pasta no comando quando listado |
| controle sem servidor, mesma carga (25×) | **0/25** |
| teste IND-V04-012 antes da correção | `stats().live` = 1 ao resolver (vermelho) |
| sonda sob carga com a correção (25×) | **0/25** |
| coexistência com a correção: isolada 20× / sob carga 20× | **20/20 / 20/20**, nenhuma limpeza acima de 1 s |

## Sondas de ataque (HTTP, servidor temporário)

| Sonda | Resultado em `5a43d5a` |
|---|---|
| colaborador: `nodes.approval` `rejected → not_required` | **200** (IND-V04-001) |
| colaborador: acréscimo em `approvals.history` de solicitação aberta | **200** (IND-V04-002) |
| colaborador: cria solicitação com `history` pronto | **200** (IND-V04-002) |
| colaborador: acréscimo em `nodes.acceptanceHistory` | **200** (IND-V04-002) |
| colaborador: cria, altera e exclui `syncRuns` | **200** (IND-V04-003) |
| agente: altera sessão em andamento de outro agente (verificador direto) | permitido (resíduo de REM-010; inalcançável por HTTP, IND-V04-005) |
| dependência entre projetos | 422 (chave estrangeira composta) |
| REM-009 e REM-010 refeitos pelos testes existentes | recusados |

## Mutações

Harness: `scripts/meta-audit/mutate.mjs` (corrigido para registrar tempo esgotado à parte, IND-V04-007).

### Conjunto do autor (M01–M31), reexecutado de forma independente

**31/31 detectadas** em `f229d88` (`docs/evidence/v04-independent-audit/mutations-author-rerun.tsv`). Confirma o que a reauditoria declarou para as defesas escolhidas por ela.

### Conjunto independente (I01–I38)

Escolhido para cobrir defesas que o conjunto do autor não tocava: rotas de gestão, isolamento da memória e da ponte, epoch, conflitos, migração, sessões, limites e as três correções desta auditoria. Definição em `scripts/meta-audit/mutations-independent.json`.

**Antes** (`mutations-independent-before.tsv`): 21 detectadas, **16 sobreviventes**, 1 inválida (I09, indentação; corrigida).

| Sobrevivente | Defesa sem teste | Teste acrescentado | Depois |
|---|---|---|---|
| I01 | projeto importado do GitHub editável por administrador | I01/I02 | morta |
| I02 | colaborador altera o registro do projeto | I01/I02 | morta |
| I03 | sessão encerrada sem `end` deixa de ser selada | I03 | morta |
| I06 | colaborador define o aprovador de uma decisão | I06/I07 | morta |
| I07 | colaborador retira a exigência de revisão | I06/I07 | morta |
| I09 | histórico de outro projeto (mutação inválida antes) | — (já coberto) | morta |
| I11 | observador dispara sincronização | I11 | morta |
| **I14** | **qualquer conta cria usuários** | I14/I15 | morta |
| **I15** | **qualquer conta gera código de pareamento da ponte** | I14/I15 | morta |
| I21 | fila da ponte sem limite por dispositivo | I21 | morta |
| **I25** | **memória serve fonte vinculada a outro projeto** | I25 | morta |
| **I26** | **fonte da ponte aparece em outro projeto** | I26 | morta |
| I30 | rotas da ponte sem verificação de Host/Origin | I30 | morta |
| I31 | colaborador inicializa o vault | I31 | morta |
| I10 | exportação inclui projetos de papel `agent` | — | **sobrevive**: inalcançável, agente não entra por HTTP (IND-V04-005) |
| I17 | chave do registro muda na edição | I17 | **sobrevive**: equivalente; outra camada também recusa (422 com e sem a verificação) |
| I27 | conta desativada mantém sessão | — | **sobrevive**: equivalente; desativar já revoga todas as sessões |

**Depois** (`mutations-independent-after.tsv`): 14 das 17 detectadas; as 3 restantes são justificadas acima. Total do conjunto: **35/38 detectadas, 3 sobreviventes justificadas**.

Testes novos: `tests/v04-independent-defenses.test.mjs` (11 testes), só testes; **nenhuma mudança de comportamento** foi necessária para matá-las, ou seja, as defesas funcionavam, mas não tinham prova.

## Conclusão sobre a eficácia (IND-V04-006)

A afirmação "30/30 mutações mortas" da reauditoria é verdadeira para o conjunto escolhido pelo autor, mas **não** representava as defesas essenciais: criação de usuários, pareamento e isolamento de memória e ponte entre projetos podiam ser desligados sem nenhum teste falhar. Classificado como **Média** (evidência insuficiente em defesa essencial) e **resolvido** com testes nesta branch.

## Não verificado

- CLA-AUD-001/002 (pulados no Windows; aprovados no Ubuntu do CI de `5a43d5a`).
- REM-004: uma execução local e três do CI do navegador, sem falha; não reproduzido, não resolvido.
