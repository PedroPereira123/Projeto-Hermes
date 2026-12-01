---
id: REPORT-V032
title: Relatório da v0.3.2 — encerramento da estabilização da série 0.3
type: release-report
status: recorded
authors: [claude]
created: 2026-11-30
base_commit: b40472a25a02516c698c380b188c2e8b65cc4ae1
branch: release/v0.3.2-stabilization-ci
related_documents: [CP-HERMES-V032, REVIEW-CODEX-V032, REPORT-V031]
---

# Relatório da v0.3.2

**Estado: integrada e homologada.** Merge pelo PR #9 (`9e12b6c`). A tag `v0.3.2` foi criada localmente e aguarda autorização para ser publicada. O restante deste relatório descreve a preparação; o resultado pós-merge está em "Homologação pós-merge".

## Parecer

**Apta para integração com ressalvas**, para o uso atual: local, um operador, GitHub somente leitura. Os defeitos HOM-031-001 a 010 têm correção com teste de regressão. As ressalvas são as consequências de comportamento e as limitações abaixo. Correções, revisão e verificação foram feitas pelo Claude: **não houve revisão independente**; os testes do Codex serviram de oráculo parcial.

## O que muda em relação à 0.3.1

| Item | Correção |
|---|---|
| HOM-031-003 | lista truncada torna a consulta parcial; Status ausente por corte não rebaixa o estado |
| HOM-031-004 | resposta incompleta não remove o item do marco |
| HOM-031-005 | Status sem correspondência é desconhecido; grupo "Aguardando dados da origem", fora das recomendações |
| HOM-031-006 e 010 | já na `main` depois da 0.3.1 (PR #6) |
| HOM-031-007 | percentual removido, inválido ou desmapeado deixa de valer em leitura completa |
| HOM-031-008 | dependências de origens diferentes coexistem |
| HOM-031-009 | sem espaço para a cópia, a gravação é suspensa e o original pode ser baixado |
| Node 20.6 | `npm test` funciona no Windows e o processo de teste termina |
| CI | GitHub Actions |

A revisão proposta por proposta está em [[REVIEW-CODEX-V032]].

## Consequências de comportamento

- **Listas acima dos limites** (30 labels, 20 responsáveis, 20 PRs, 30 eventos, 50 valores de campo): enquanto existirem, a sincronização fica parcial, o último sucesso não avança e itens excluídos na origem aparecem como desatualizados, sem serem dados como removidos. É conservador e pode ser incômodo em Projects grandes. Paginar essas listas fica no backlog.
- **Depois de uma falha de sincronização**, inclusive temporária, nada daquele Project é recomendado até uma leitura bem-sucedida.
- **Gravação suspensa:** o que for feito antes de restaurar ou importar se perde na recarga.
- **Dependências local e do GitHub** entre os mesmos itens aparecem como dois registros; só o motivo das próximas ações é unificado. A interface não cria dependências locais.
- Um **bloqueio sem origem no GitHub** em item importado não pode ser removido pela interface.

## CI

| Job | Ambiente |
|---|---|
| Unitários | Linux: Node 20.6.0, 22, 24, 26. Windows: 20.6.0, 24 |
| Navegador e smoke | Linux, Node 24, Chrome do runner; só roda se os unitários passarem |

Economia: dispara em PR para a `main` e em push na `main`, cancela execuções superadas, não baixa navegador, não publica artefatos e tem limite de tempo por job. Segurança: sem segredos, `contents: read`, `persist-credentials: false`, `npm ci --ignore-scripts`, ações fixadas por SHA (`actions/checkout` v7.0.1 e `actions/setup-node` v7.1.0), sem `pull_request_target`; `tests/ci.test.mjs` verifica essas regras.

Atualizar as ações fixadas é manual. O repositório não exige a CI para o merge: tornar os jobs obrigatórios é uma configuração de proteção de branch, que **não** foi alterada.

## Compatibilidade com Node

A validação encontrou dois problemas no mínimo declarado, `>=20.6`:

1. **Windows:** `npm test` falhava com `Could not find '...\tests\*.test.mjs'`, observado na execução 46546844012 do GitHub Actions. O `cmd` não expande curingas e o Node só passou a fazê-lo na versão 21. Corrigido com `scripts/test.mjs`.
2. **Linux:** na mesma execução, o job do 20.6.0 não terminou e foi cancelado pelo limite de tempo. Um diagnóstico por arquivo (execuções 46548399177 a 46548747332, em branch temporária já removida) mostrou que `tests/server.test.mjs` passava os 8 testes e não encerrava; com os ganchos dentro de `describe`, encerrou. A explicação adotada, de que um `after()` na raiz só roda quando o laço de eventos esvazia, é uma inferência compatível com esse resultado. Era defeito do teste, não do aplicativo.

Primeira CI completa (`eb97029`, execução 46548873043), todos os 7 jobs aprovados:

| Ambiente | Resultado |
|---|---|
| Linux, Node 20.6.0, 22, 24 e 26 | 169 aprovados, 0 pulados em cada |
| Windows, Node 20.6.0 e 24 | 167 aprovados, 2 pulados em cada |
| Navegador (Chrome, Linux) e smoke | 28 aprovados; smoke aprovado |

No Linux, CLA-AUD-001 e CLA-AUD-002, pulados no Windows, passam a rodar automaticamente. A soma das durações dos jobs foi de cerca de 3 minutos.

A linha 20 do Node não recebe mais suporte do projeto Node.js. O mínimo declarado foi **mantido**; elevá-lo é uma decisão separada. Só a versão 20.6.0 e as linhas 22, 24 e 26 foram testadas, não cada versão intermediária.

## Verificação local

Windows 11, Node 26.13.1, Microsoft Edge. Os resultados do commit final estão na descrição do Pull Request e nas execuções do CI.

Roteiro somente leitura com o Project real de teste, sobre `eb97029`, com o `.env` local (token com escopo `read:project`; fora do CI): importação, ressincronização sem duplicar, vault, comparação Git, exportações, recarga, duas abas com atualização automática, encerramento de sessão, ausência de credenciais e nenhuma mutação (10 chamadas). Um item do Project tem Status sem correspondência e apareceu em "Aguardando dados da origem"; os demais ficaram em: 1 pronto, 1 aguardando dependências, 1 aguardando revisão. Como na 0.3.1, uma consulta terminou sem status HTTP registrado, sem causa isolada.

## Limitações de homologação

- O Project real tem 6 itens. Listas truncadas, resposta parcial, marco, percentual, dependência local e cota cheia foram verificados **só com fixtures e simulação**.
- A cota cheia foi simulada interceptando a gravação; o limite real do navegador não foi atingido.
- O CI usa Chrome no Linux; o Edge foi usado apenas na verificação local.
- Aparelhos físicos, leitor de tela e WCAG integral não foram avaliados.
- O roteiro do Project real é temporário e não está versionado.

## Backlog (não iniciado; v0.4)

Paginação das listas truncadas; persistência central com versão por registro; botão de encerrar sessão; códigos HTTP para `cancelled` e `bad_response`; remoção de bloqueio legado pela interface; CLA-AUD-008, 009, 010, 012, 013 e 014; modo estrito para repositórios não confiáveis; autorização na origem com PAT fine-grained e casos reais pendentes; decisão sobre o mínimo de Node.

## Critérios de aceitação

| Critério | Situação |
|---|---|
| Trabalho do Codex preservado em branch independente, original intacto | atendido |
| Revisão do trabalho recuperado | atendido ([[REVIEW-CODEX-V032]]) |
| Seis HOM-031 restantes corrigidos, com testes que falhavam antes | atendido |
| CI com unitários, navegador e smoke, sem credenciais | atendido |
| Versões de Node declaradas validadas | atendido para 20.6.0, 22, 24 e 26 |
| Relatórios e checkpoints anteriores preservados | atendido |
| Versão 0.3.2 preparada, sem tag | atendido |
| Merge autorizado por uma pessoa | atendido (PR #9) |
| Verificação pós-merge | atendido |
| Publicação da tag `v0.3.2` | **pendente** de autorização |

## Depois do merge

1. Conferir a CI da `main`.
2. `git switch main`, `git pull`, `npm ci`, `npm test`, `npm run test:browser` e o smoke.
3. Só então criar a tag `v0.3.2`, marcar a versão como publicada no README, CHANGELOG e ROADMAP (com as cópias em `dist/manual/`) e atualizar o checkpoint. Isso encerra a série 0.3.

## Homologação pós-merge

Sobre `9e12b6c` (merge do PR #9), sem diferenças de conteúdo em relação a `2714240`.

| Verificação | Resultado |
|---|---|
| CI na `main` (execução 46550323309) | aprovada |
| `npm ci` | aprovado, 0 vulnerabilidades |
| `npm test` (Windows 11, Node 26.13.1) | 167 aprovados, 2 pulados (symlink indisponível) |
| `npm run test:browser` (Edge) | 28 aprovados |
| Smoke da v0.3 (Edge) | aprovado |
| Versão em `package.json` | 0.3.2 |

Nenhuma regressão impeditiva. O roteiro com o Project real **não** foi repetido nesta etapa: nenhuma credencial foi usada.
