---
id: COD-AUDIT-V030
title: Auditoria cruzada da v0.3.0 — GitHub, integridade operacional e v0.2.1 (Frente A)
type: audit
status: recorded
authors: [claude]
created: 2026-11-30
base_commit: e833c92052ca8039f344b82042ff3809436ba23a
branch: audit/v0.3-claude-github-operations
related_documents: [COD-AUDIT-TESTS-V030, CP-COD-AUDIT, HANDOFF-COD-AUDIT-V030, CLA-AUDIT-V030, HANDOFF-CLA-AUDIT-V030]
---

# Auditoria cruzada da v0.3.0 — Frente A

**Executor:** Claude, em substituição ao Codex, cuja execução foi interrompida por cota. Os nomes de arquivo e os IDs `COD-AUD-###` seguem a especificação da Frente A; a autoria é do Claude. A avaliação é independente das implementações anteriores, inclusive das feitas por outro modelo Claude na v0.2.1 e na Frente B.

**Parecer: apto para integração com ressalvas.** Não foram encontrados defeitos críticos nem altos na integração GitHub. Os quatro defeitos médios confirmados e os dois de gravidade baixa foram corrigidos, com testes que falham na base `e833c92` e passam na branch. As ressalvas são a ausência de homologação com dados reais nesta sessão, o filtro de repositórios aplicado depois da consulta e a persistência em `localStorage`, cujo limite estrutural pertence à v0.4. Não é declaração de prontidão para produção pública.

## Trabalho anterior do Codex

- A branch local `audit/v0.3-codex-github-operations` aponta para `ab647eb`, sem commits próprios, e não existe no GitHub.
- O worktree do Codex (`C:\Users\Pichau\.codex\worktrees\hermes-audit-codex\Projeto-Hermes`) fica fora da pasta autorizada nesta sessão. O pedido de acesso de leitura foi negado, então eventuais arquivos não commitados não puderam ser inspecionados. Nada nele foi alterado. Ver [[HANDOFF-COD-AUDIT-V030]].
- O repositório local do usuário não tem mudanças pendentes nem stash.

## Metodologia

- Base `e833c92` (merge do PR #4, com as correções CLA-AUD-001 a 007), por clone independente.
- Leitura de `server/github/{client,provider}.mjs`, rotas em `server/app.mjs`, `dist/domain/{sync,autosync,store,actions,progress,context}.mjs`, `dist/app.mjs`, `dist/ui/{panel,core}.mjs` e dos relatórios da v0.2.1 (`docs/V021_AUDIT.md`, `docs/V021_RELEASE_REPORT.md`) e da auditoria da Frente B no vault.
- Snapshots sintéticos e as fixtures `tests/fixtures/github*.mjs`; servidor readonly com `fetch` substituído. Nenhuma chamada à API real, nenhuma mutação externa e nenhum token real.
- A documentação oficial do GitHub foi consultada para confirmar a existência das relações `blockedBy` e de sub-issues no GraphQL. Não houve validação campo a campo contra a API real.

## Matriz de achados

| ID | Gravidade | Confiança | Tipo | Módulo | Estado |
|---|---|---|---|---|---|
| COD-AUD-001 | Média | Alta | Defeito reproduzido | `dist/domain/sync.mjs` | Corrigido |
| COD-AUD-002 | Baixa | Alta | Defeito reproduzido | `server/github/provider.mjs`, `sync.mjs`, `panel.mjs` | Corrigido |
| COD-AUD-003 | Média | Alta | Defeito reproduzido | `dist/domain/autosync.mjs`, `dist/app.mjs` | Corrigido |
| COD-AUD-004 | Média | Alta | Defeito reproduzido (limitação conhecida) | `dist/app.mjs` | Mitigado |
| CLA-AUD-011 | Baixa | Alta | Defeito reproduzido | `server/app.mjs` | Corrigido |
| COD-AUD-005 | Baixa | Alta | Risco por inspeção | `server/app.mjs` | Aberto |
| COD-AUD-006 | Média | Alta | Limitação de escopo | `server/app.mjs`, `provider.mjs` | Documentado |
| COD-AUD-007 | Média | Alta | Limitação medida | `dist/domain/store.mjs` | Aberto (v0.4) |
| COD-AUD-008 | Baixa | Alta | Defeito reproduzido | `dist/ui/panel.mjs` | Corrigido |
| COD-AUD-009 | Baixa | Média | Lacuna de verificação | ambiente | Aberto |

## Achados

### COD-AUD-001 — Estados de Pull Request mapeados como Issue

- **Reprodução:** item do tipo `PULL_REQUEST` com `state: CLOSED` (fechado sem merge) foi importado como `executed`; com `state: MERGED`, como `not_started`, porque `mapState` só conhecia `CLOSED` de Issues e o GitHub informa `MERGED` para PRs.
- **Impacto:** PRs ficam fora do progresso (`isActive`), mas o estado aparece errado no painel, em filtros e no Context Builder: trabalho descartado aparecia como entregue.
- **Correção:** PR mesclado → executada; PR fechado sem merge → cancelada; PR aberto segue o campo Status; Issue fechada mantém a regra por `stateReason`.
- **Teste:** `COD-AUD-001` em `tests/claude-github-audit-v030.test.mjs`, incluindo a reabertura.

### COD-AUD-002 — Pai em repositório não autorizado desaparece sem aviso

- **Reprodução:** com `ATLAS_GITHUB_ALLOWED_REPOS`, `restrictRepositories` remove o pai fora do escopo, e a Issue vira raiz sem qualquer indicação.
- **Correção:** o snapshot restrito leva só `parentHidden: true` (sem título, referência, URL nem ID). A reconciliação registra `parentOutside.hidden`, e o painel avisa que a hierarquia é parcial.
- **Testes:** `COD-AUD-002` (domínio e ausência de vazamento) e `tests/claude-github-audit-ui.test.mjs`.

### COD-AUD-003 — Atualização automática para no primeiro Project com falha

- **Reprodução:** `run` percorria as conexões com `await` em série. Uma falha no Project B impedia C e D. Uma falha de credencial em qualquer Project desligava a atualização, com os demais ainda não atualizados no ciclo.
- **Correção:** `syncAll` tenta todos os Projects, reúne as falhas e propaga a mais grave (credencial > sessão > permissão > não encontrado > limite > demais). A regra de parada e backoff de `createAutoSync` continua a mesma. Cada Project com falha recebe `markSyncFailure` e não avança o último sucesso.
- **Teste:** `COD-AUD-003`.

### COD-AUD-004 — Duas abas: a segunda apaga silenciosamente o que a primeira salvou

- **Reprodução (Playwright):** a aba B aberta; a aba A importa o Project demonstrativo; a aba B cria uma decisão. O estado salvo perde o Project importado. O relatório da v0.2.1 já citava a sobrescrita entre abas, mas a perda era silenciosa e acontecia a cada gravação.
- **Mitigação:** ao receber o evento `storage` da chave `atlas-v2`, a aba adota o estado gravado, avisa e redesenha quando não há diálogo ou digitação em andamento.
- **Risco residual:** continua valendo a última gravação. Duas gravações quase simultâneas ainda podem perder dados. A solução estrutural é a persistência central da v0.4.
- **Teste:** `duas abas: a segunda não apaga a importação feita na primeira (COD-AUD-004)` em `e2e/atlas.spec.mjs`.

### CLA-AUD-011 — Gerenciamento de sessões locais

- **Reprodução:** sessões expiradas nunca saíam do mapa, não havia limite de quantidade e não havia como encerrar a sessão.
- **Correção:** sessões expiradas são removidas na verificação e na criação; no máximo 20 simultâneas, com as mais antigas encerradas primeiro; `DELETE /api/session` remove a sessão e apaga o cookie (`Max-Age=0`). O relógio é injetável (`createApp(config, {now})`) só para teste. O logout encerra o acesso ao GitHub e à memória.
- **Testes:** dois testes `CLA-AUD-011` e o teste de coexistência.

### COD-AUD-005 — Erros `cancelled` e `bad_response` viram 502

A tabela `STATUS` do servidor não tem `cancelled` nem `bad_response`. As mensagens continuam genéricas, sem vazamento; só o código HTTP é impreciso. Recomendação: 499/502 explícitos.

### COD-AUD-006 — Filtro de repositórios é aplicado depois da consulta

`ATLAS_GITHUB_ALLOWED_REPOS` descarta, no servidor, itens, pais, bloqueadores, PRs e commits de repositórios não autorizados antes de responder ao navegador (verificado: nenhum título ou referência sai). O token, porém, consulta esses dados no GitHub. A autorização na origem depende do escopo do token (PAT fine-grained restrito aos repositórios). Rascunhos (Draft Issues) não têm repositório e não podem ser filtrados por essa regra. Com qualquer item ocultado, a remoção nunca é concluída (estado `stale`), comportamento conservador e correto.

### COD-AUD-007 — Limite de `localStorage`

O estado com 1.000 nós sintéticos ocupa cerca de 2,35 milhões de caracteres (`npm run bench`, coluna "estado KB" = 2.354), igual ao registro da v0.2.1. O limite real do navegador não foi medido nesta sessão. Em falha de gravação há aviso para exportar backup. Depende da persistência central da v0.4.

### COD-AUD-008 — Painel dizia que PR fechado sem merge encerra a Issue

`closedByPullRequestsReferences` inclui PRs fechados, e o painel acrescentava "· encerra a Issue" a todos. Agora: "mesclado · encerra a Issue", "fechado sem merge · não encerrou a Issue" e "aberto · encerrará a Issue se for mesclado".

### COD-AUD-009 — Node 20.6 não executado

O download de outra versão do Node foi bloqueado nesta sessão. A verificação estática não encontrou APIs posteriores à 20.6 (`AbortSignal.any` existe desde a 20.3). A versão mínima não foi alterada.

## Fonte da verdade por campo

| Campo | Fonte | Regra observada |
|---|---|---|
| Título, corpo (até 20.000 caracteres), estado e motivo, labels, responsáveis, campos do Project, URL | GitHub | Substituídos a cada importação |
| Execução | GitHub, quando o estado/Status mapeado muda | Ajuste manual no Atlas permanece até a próxima mudança na origem |
| Prioridade, prazo | GitHub, se o campo mapeado tem valor; senão Atlas | `ownedFields` registra o que veio da origem |
| Progresso | Campo numérico mapeado, só em andamento, limitado a 99% | Fora da escala vira só metadado |
| Peso, revisão, aprovação, critérios, decisões | Atlas | Aceite invalidado (com histórico) por reabertura, mudança de texto ou de execução |
| Bloqueio | GitHub (Status "Blocked") ou Atlas (manual) | O bloqueio manual não é removido pela sincronização |
| Hierarquia | GitHub | Só é limpa quando o item foi consultado por inteiro; ciclos são quebrados sem perda |
| Dependências `blockedBy` | GitHub (`source: github`) | Substituídas por item completo; as manuais são preservadas; externas com estado próprio |
| Marcos | GitHub | Sem membros não prova exclusão (`unknown`/`unlinked`) |
| Evidências de PR e commit | GitHub (`imported`) | Verificação é do Atlas; vínculo ausente vira `linked: false`, sem exclusão |
| Remoção de itens | GitHub, só em consulta completa e sem itens ocultos | Caso contrário, `stale` |

## Verificações sem defeito

- **HTTP (readonly):** sem sessão → 401; o token nunca aparece em resposta; `Cache-Control: no-store`; nenhuma rota de escrita (`createIssue` → 404); `GET` em `sync` → 404; ID inválido → 400; filtro de proprietário → 403 em projetos e sincronização; Host, Origin e cabeçalho já auditados na Frente B.
- **Cliente:** escrita GraphQL recusada; erro GraphQL com HTTP 200 marca o resultado como parcial; limite primário com status 200 e limite secundário (403 + `retry-after`) viram `rate_limit`; repetição só para indisponibilidade, timeout e esperas de até 5 s; paginação REST recusa `Link` para fora da API.
- **Reconciliação:** reimportação idêntica sem novos nós, dependências, membros de marco ou evidências; peso, bloqueio e dependência manuais preservados; snapshot parcial marca `stale` sem remover; recuperação após falha de credencial; item arquivado fora do progresso; Project encerrado sem recomendações; validação sem problemas de integridade.
- **XSS:** 480 renderizações de telas com título, label, campo, corpo, responsável, PR, commit, marco e bloqueador maliciosos, sem tag ou atributo ativo injetado.
- **Context Builder (Issues):** redaction de tokens GitHub, OpenAI, Notion e AWS e de chaves privadas no Markdown, no JSON e no ZIP; cabeçalho declara o conteúdo como dado.
- **Armazenamento:** cota excedida gera aviso; estado corrompido é preservado em `atlas-corrupt-backup`; migração v1 → v2 coberta pela suíte existente.

## Não executado

- Homologação com dados reais: não havia token nem Project de teste autorizado nesta sessão. Os casos não homologados da v0.2.1 continuam pendentes (corpos, PRs, commits, campos numéricos e de iteração, múltiplos repositórios, mais de 50 itens, arquivados, dependências externas, pai fora do Project, organizações, PAT fine-grained, transferência).
- Transferência de Issue entre repositórios (efeito no `node_id`) não foi verificada.
- Edge/Windows e Node 20.6.
