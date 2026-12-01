---
id: REPORT-V031
title: Relatório consolidado da v0.3.1
type: release-report
status: recorded
authors: [claude]
created: 2026-11-30
base_commit: e833c92052ca8039f344b82042ff3809436ba23a
branch: release/v0.3.1
related_documents: [CP-HERMES-V031, COD-AUDIT-V030, CLA-AUDIT-V030, HANDOFF-COD-AUDIT-V030, HANDOFF-CLA-AUDIT-V030, ADR-LOCAL-FIRST-001]
---

# Relatório consolidado da v0.3.1

**Estado: publicada.** Integrada pelo PR #5 (`fd1f18f`) e marcada com a tag `v0.3.1` depois da verificação pós-merge. As seções abaixo registram a preparação; o resultado final está em "Verificação pós-merge".

## Parecer

**Apto para integração com ressalvas**, para o uso atual: local, um operador, GitHub em somente leitura.

As ressalvas:

1. Há defeitos de reconciliação e de concorrência **abertos** (HOM-031-003 a 010). Nenhum é regressão desta versão e nenhum escreve em sistema externo, mas alguns perdem ou distorcem dados locais. HOM-031-010 é alcançável pela interface.
2. A homologação real cobriu só os casos que o Project de teste contém.
3. O trabalho não commitado do Codex existe só nesta máquina.

Não é declaração de prontidão para produção pública.

## Proveniência

A **Frente A foi executada pelo Claude em substituição ao Codex**, interrompido por cota. Os nomes `CODEX_*` e `COD-AUD-###` seguem a especificação da frente. A Frente B e esta homologação também são do Claude: **não houve revisão independente por outro modelo ou por uma pessoa**.

| Commit | Conteúdo | Situação |
|---|---|---|
| `cd0b529`, `3ff6c6d`, `47b3e5c`, `1381b02` | Frente B: correções CLA-AUD-001 a 007 e documentos | na `main` pelo PR #4 (`e833c92`) |
| `d2dd317`, `dbadc8a`, `c876329`, `f52b9bc` | Frente A: correções e documentos | em `release/v0.3.1`, vindos de `audit/v0.3-claude-github-operations` |
| `eea406a` | HOM-031-001 e 002, com testes | em `release/v0.3.1` |
| seguintes | Consolidação documental, versão 0.3.1 e este relatório | em `release/v0.3.1` (SHA não autorreferenciado) |

No início da homologação, `origin/main` estava em `e833c92`, sem commits posteriores ao PR #4. A branch da Frente A parte desse commit e `git merge-tree` não apontou conflito.

### Worktree do Codex (preservado)

`C:\Users\Pichau\.codex\worktrees\hermes-audit-codex\Projeto-Hermes`, branch local `audit/v0.3-codex-github-operations` em `ab647eb`. A lacuna da Frente A (acesso negado) foi fechada: o acesso funcionou e há **trabalho não commitado**.

- 7 arquivos modificados (25 inserções, 11 remoções): `dist/domain/{actions,context,progress,store,sync}.mjs`, `server/github/provider.mjs`, `tests/sync-v021.test.mjs`.
- 4 arquivos novos (260 linhas): `e2e/codex-audit.spec.mjs` e `tests/codex-{provider,reconciliation,security}.test.mjs`.

Nenhum arquivo de lá foi alterado, commitado ou removido; foram usados `git status`, `git diff`, leitura e cópia dos testes para uma pasta temporária. **Esse trabalho não está no GitHub.**

Os testes dele foram executados sobre uma exportação de `f52b9bc`: **17 de 18 unitários e 2 de 2 de navegador falharam**; o único aprovado é um caso de controle. As falhas são divergências de comportamento (asserções e uma exceção não tratada), não erros de montagem. Isso comprova a diferença de comportamento; o desenho esperado em cada caso ainda precisa de decisão. Os IDs `COD-AUD-###` desses testes **não correspondem** aos do relatório da Frente A.

O worktree `F:/Projetos/Projeto-Hermes-memory` aparece como `prunable` (caminho inexistente). Não foi removido; sua branch está no GitHub em `a9fe19f`.

## Resultados observados

**Ambiente:** Windows 11 Pro 10.0.26200, Node 26.13.1, npm 11.20.0, Git 2.56.0, Microsoft Edge 158.0.4370.45.

| Verificação | `f52b9bc` (antes das correções) | Versão 0.3.1 |
|---|---|---|
| `npm ci` | ok, 0 vulnerabilidades | ok, 0 vulnerabilidades |
| `npm test` | 132 aprovados, 0 falhas, 2 pulados (134) | 136 aprovados, 0 falhas, 2 pulados (138) |
| `npm run test:browser` (Edge) | 22/22 | 22/22 |
| `node scripts/v03-browser-smoke.mjs` (Edge) | passa | passa |

A coluna "Versão 0.3.1" e a coexistência abaixo foram repetidas sobre o commit `6764ca8`; os commits posteriores alteram só documentação. O vault desse commit indexou 28 documentos, sem indisponíveis, avisos, IDs duplicados ou links quebrados nos documentos novos.

O smoke usou `ATLAS_BROWSER_EXECUTABLE` apontando para o Edge. Antes da cópia dos documentos para `dist/manual/`, o teste das cópias falhou como esperado.

Os 2 pulados são CLA-AUD-001 e CLA-AUD-002, desativados no Windows pelo próprio teste. Uma sonda temporária, fora do repositório, repetiu os dois cenários no Windows **com controle positivo** (o Git puro acionou o verificador e o filtro; o provedor do Atlas não). Outra sonda criou uma junction NTFS dentro do vault apontando para fora: o conteúdo externo não apareceu no catálogo, nos modos commitado e worktree, e o documento respondeu 404.

### Coexistência GitHub readonly + Atlas Memory

Mesmo servidor, Edge, API real, com o `.env` local previamente autorizado (PAT com escopo apenas `read:project`; o valor não foi impresso). Todo o tráfego de saída passou por uma guarda que bloquearia mutações antes do envio.

| Cenário | Observado |
|---|---|
| Importação | Project de teste: 6 itens, 6 identidades externas únicas, 8 dependências |
| Ressincronização | "0 novos, 0 atualizados", sem mudança nas contagens |
| Vault | prévia, leitura, pesquisa e exportação em 4 formatos |
| Branches | `origin/main`..`HEAD` em `6764ca8`: 13 arquivos de código e 28 documentos, as mesmas quantidades do `git diff`, descontado o `.env.example`, ocultado pela política de nomes iniciados por ponto e contado na visão geral |
| Recarga | estado, sessão e associação do vault preservados |
| Duas abas com atualização automática (1 min) | resposta de uma sincronização retida; decisão gravada na outra aba nesse intervalo; ambas presentes após liberar e recarregar, sem duplicação |
| Encerramento de sessão (`DELETE /api/session`) | cookie removido; cookie antigo reenviado recebe 401 no GitHub e na memória; nenhuma consulta externa; dados locais preservados |
| Credenciais | token, chave local e cookie ausentes de corpos e cabeçalhos de resposta (exceto o `Set-Cookie` esperado), URLs, armazenamento do navegador, console, log do servidor e 9 exportações |
| Somente leitura | 10 chamadas, só a `api.github.com`: 1 GET REST e 9 consultas GraphQL; nenhuma mutação; nada bloqueado pela guarda |
| Repositório | HEAD e `git status` inalterados |

Observações: uma das 10 consultas terminou sem status HTTP registrado; a causa provável é o cancelamento quando a aba é recarregada ou fechada, mas **não foi isolada**. Um corpo de resposta de `/api/session` não pôde ser lido pela captura; pelo código, essa rota responde apenas `{ok:true}`. O único erro de console é o 401 esperado após o encerramento. As requisições do navegador fora da origem local eram recursos internos `edge://` da tela de downloads.

## Defeitos corrigidos

| ID | Resumo |
|---|---|
| CLA-AUD-001 a 006 | execução de programas configurados no repositório, material de chave exposto, exclusões sensíveis à caixa, Git anterior a 2.36, nota omitida do snapshot |
| CLA-AUD-007 | base do smoke após o merge |
| **CLA-AUD-011** | **resolvido** na Frente A: limpeza, limite de 20 sessões e `DELETE /api/session` (o relatório da Frente B, preservado, ainda o mostra como aberto) |
| COD-AUD-001, 002, 003, 008 | estados de PR, aviso de pai oculto, atualização automática com falha isolada, texto de PR no painel |
| HOM-031-001 | segredo em título aparecia sem remoção no manifesto, nas omissões e nos avisos do Context Builder |
| HOM-031-002 | com filtro de repositórios, os diagnósticos levavam ao navegador identificadores de repositórios excluídos |

HOM-031-002 corrige uma afirmação da Frente A (COD-AUD-006, "nenhum título ou referência sai"): ela não cobria o caminho de erro.

## Defeitos mitigados

| ID | Mitigação | O que resta |
|---|---|---|
| COD-AUD-004 | a aba adota o estado gravado por outra (sobrescrita entre abas, citada no relatório da v0.2.1) | continua valendo a última gravação; sem controle de versão |
| CLA-AUD-002 | filtros relidos antes de cada `git status` | janela de milissegundos entre a releitura e o comando |

## Defeitos abertos encontrados na homologação

Origem: testes não commitados do Codex, reproduzidos sobre `f52b9bc`. Não foram corrigidos: são comportamentos anteriores a esta versão e não impedem os cenários homologados. A coluna "Teste de origem" usa o ID do arquivo do Codex.

| ID | Prioridade sugerida | Comportamento observado | Alcance | Teste de origem |
|---|---|---|---|---|
| HOM-031-006 | Baixa | bloqueio manual é substituído quando o Status do GitHub vira "Blocked" e apagado quando deixa de ser | só estado que já traga esse bloqueio em item importado (por exemplo, um backup); a interface não o cria | reconciliação COD-AUD-008 |
| HOM-031-010 | Alta | resposta de sincronização em andamento recria o projeto depois de "Restaurar demonstração" ou de importar um backup | interface, reproduzido no Edge | e2e COD-AUD-011 |
| HOM-031-003 | Média | listas truncadas (labels, responsáveis, PRs, eventos, campos) não marcam a consulta como parcial, e o último sucesso avança | Project real acima dos limites por item | provider COD-AUD-004 |
| HOM-031-004 | Média | resposta parcial com marco nulo remove o item do marco | sincronização parcial | reconciliação COD-AUD-005 |
| HOM-031-005 | Média | Status sem mapeamento aparece como 0% confirmado, não muda ao alternar com "Todo", e itens sem dados ou desatualizados ainda são recomendados | interface; a regra esperada pede decisão | reconciliação COD-AUD-006 |
| HOM-031-007 | Média | percentual removido ou fora da escala mantém o valor antigo | campo percentual mapeado | reconciliação COD-AUD-007 |
| HOM-031-008 | Baixa | dependência local igual a uma do GitHub é sobrescrita e removida com ela | sem formulário na interface; só estado importado | reconciliação COD-AUD-008 |
| HOM-031-009 | Baixa | estado corrompido com armazenamento cheio lança exceção e impede a recuperação | cota esgotada | segurança COD-AUD-003 |

**Correção deste relatório:** a primeira versão dava HOM-031-006 como alcançável pela interface, com prioridade alta. Estava errado: desde a v0.2, `editableFields` não permite editar execução nem bloqueio em itens importados do GitHub. O formulário que grava o bloqueio sem `source` vale para itens que a sincronização não altera.

O teste de persistência do Codex (reconciliação COD-AUD-005/008) combina HOM-031-004, 006 e 008. Os relatórios das auditorias foram preservados sem edição; onde afirmam que bloqueio e dependência manuais são preservados, valem as exceções acima. O diff do Codex contém propostas de correção para parte desses itens; **elas não foram revisadas nem integradas**.

## Riscos residuais

- Sem autenticação de usuários; não expor o servidor por rede, túnel ou proxy.
- Estado em `localStorage`, sem criptografia e com espaço limitado.
- `ATLAS_GITHUB_ALLOWED_REPOS` filtra depois da consulta; rascunhos não são filtrados.
- As exportações do Atlas Memory não aplicam redaction; a proteção de arquivos é por nome. A redaction do Context Builder operacional cobre apenas padrões conhecidos.
- Repositórios não confiáveis não devem ser autorizados como fonte de memória.

## Limitações de homologação

- O Project de teste tem 6 itens e nenhuma evidência importada. Não homologados com dados reais: corpos longos, PRs, commits, campos numéricos e de iteração, vários repositórios, mais de 50 itens, arquivados, dependências externas, pai fora do Project, organizações, PAT fine-grained e transferência de Issue.
- A ressincronização real não envolveu mudança na origem, pois nenhuma mutação foi feita.
- O filtro de repositórios não estava configurado no ambiente real; HOM-031-002 foi verificado com fixtures.
- Node 20.6 (versão mínima declarada) não foi executado.
- UNC e outras letras de drive não foram testados no sistema de arquivos; apenas a junction.
- Aparelhos físicos, leitor de tela e WCAG integral não foram avaliados.
- O roteiro da homologação real e as sondas são temporários e **não estão versionados**.

## Backlog da v0.4 (não iniciada)

Antes de ampliar a integração, tratar HOM-031-003 a 010 (candidatos a uma 0.3.2).

- Persistência central com versão por registro (COD-AUD-004 e COD-AUD-007 da Frente A).
- Botão de encerrar sessão e expiração por inatividade.
- Códigos HTTP explícitos para `cancelled` e `bad_response` (COD-AUD-005 da Frente A).
- Autorização na origem com PAT fine-grained e os casos reais pendentes (COD-AUD-006 da Frente A); efeito da transferência de Issue.
- Leitura de blobs em lote com orçamento de tempo (CLA-AUD-008).
- Commits exclusivos por `rev-list` (CLA-AUD-009); 409 para pasta-pai inexistente (CLA-AUD-010).
- Reindexação forçada, proveniência no modo commitado e aviso de contribuição indisponível (CLA-AUD-012 a 014).
- Modo estrito para repositórios não confiáveis.
- Node 20.6 no CI (COD-AUD-009 da Frente A).

CLA-AUD-015 (divergências documentais) foi atendido por esta consolidação.

## Critérios de aceitação

| Critério | Situação |
|---|---|
| `npm ci`, testes unitários, de navegador e smoke aprovados no Windows com Edge | atendido (2 pulados, cobertos por sonda temporária) |
| Coexistência readonly + Memory com o Project real | atendido nos casos que o Project contém |
| Duas abas durante sincronização automática sem perda no cenário testado | atendido, com a ressalva da última gravação |
| Encerramento de sessão efetivo | atendido pela rota; sem botão na interface |
| Credenciais ausentes de respostas e exportações | atendido |
| Nenhuma mutação na API real | atendido |
| Documentação consolidada e relatórios originais preservados | atendido |
| Versão 0.3.1 preparada, sem tag | atendido |
| Merge autorizado por uma pessoa | atendido (PR #5) |
| Verificação pós-merge na `main` e tag `v0.3.1` | atendido |

## Depois do merge

1. `git switch main`, `git pull`, `npm ci`.
2. `npm test`, `npm run test:browser` e o smoke.
3. Só então criar a tag `v0.3.1`, atualizar o README e o CHANGELOG para "publicada" (com as cópias em `dist/manual/`) e registrar o checkpoint pós-merge.

## Verificação pós-merge

O PR #5 foi mesclado por uma pessoa responsável pelo repositório, gerando `fd1f18f`, com árvore idêntica à de `b2dcf52`. Na `main`, no mesmo ambiente Windows com Edge:

| Verificação | Resultado |
|---|---|
| `npm ci` | ok, 0 vulnerabilidades |
| `npm test` | 136 aprovados, 0 falhas, 2 pulados |
| `npm run test:browser` | 22/22 |
| Smoke da v0.3 | passa |
| Sondas temporárias (CLA-AUD-001, CLA-AUD-002 e junction) | 3/3 |
| Roteiro somente leitura com o Project real | passa; 10 chamadas, sem mutações; comparação `e833c92`..`fd1f18f` |

A tag anotada `v0.3.1` aponta para `fd1f18f`. Os arquivos desse commit ainda descrevem a versão como "em preparação": o registro de publicação veio em commit posterior. Continuam valendo as ressalvas, as limitações e os defeitos abertos na data da tag (HOM-031-003 a 010). O repositório não tem CI; não houve revisão independente registrada por este relatório.
