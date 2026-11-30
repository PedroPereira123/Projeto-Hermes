# Relatório de testes · v0.2.1 · 30/11/2026

Ambiente: Windows 10, Node 26.13.1, Microsoft Edge instalado, Intel i3-6006U, 4 GB. O mínimo declarado (Node 20.6) **não** foi testado.

## Baseline
Commit `62598fd`: `npm test` 74/74. (Baseline da v0.1: 6/6.)

## Dados sintéticos

### `npm test`: 114/114

| Arquivo | Testes | Cobertura |
|---|---|---|
| test.mjs | 6 | invariantes da v0.1 |
| domain.test.mjs | 23 | progresso, estados, ações, aprovações, migração, backup |
| memory.test.mjs | 9 | documentos, linhagem, contexto, Markdown, ZIP |
| operations-v021.test.mjs | 12 | registros locais, vínculos, progresso desconhecido, contexto e remoção de segredos |
| github.test.mjs | 16 | REST e GraphQL, paginação, erros, limites, idempotência |
| sync-v021.test.mjs | 26 | importação completa, campos, marcos, dependências, hierarquia, PRs, aceite obsoleto, falhas, repositórios, agendador |
| server.test.mjs | 8 | modos, sessão, host, origem, rotas, arquivos |
| notion.test.mjs | 3 | contrato e simulação |
| ui.test.mjs | 11 | renderização em Node, minimapa, escape, cópias dos manuais |

**Testes antigos alterados, e por quê:** `memory.test.mjs` passou a esperar 20 seções de contexto (entrou "Descrições das Issues"); em `github.test.mjs` e na fixture, pais e bloqueios passaram a vir da consulta GraphQL, e a asserção de bloqueio ganhou o estado; o caso de falha parcial agora simula o REST de bloqueios excedentes.

### `npm run test:browser`: 21/21
Edge sem interface gráfica: navegação e minimapa, Focus, mapa, dependências, leitura, quatro exportações com conteúdo conferido, importação demo e repetição, registros criados pela interface, recarga, migração da v0.1, recuperação, backup e restauração, atualização automática, modo `readonly` **com GitHub simulado**, ausência de rolagem horizontal da página em 320, 390, 768, 1366 e 1920 px nos dois temas, drawer e área de toque em viewport móvel emulado, painel no desktop, teclado e contraste. Qualquer erro de console reprova (no teste `readonly`, o 401 da chave errada é esperado).

## API real do GitHub (somente leitura)
PAT clássico só com `read:project`, Project de usuário, um repositório público, 6 itens.

| Verificação | Script no domínio | Servidor HTTP | Interface (Edge invisível) |
|---|---|---|---|
| Autenticação, escopos, escrita desabilitada | sim | sim | indireta |
| Listagem e consulta do Project | sim | sim | sim |
| Importação completa, prévia e segunda sincronização sem duplicar, mesmos IDs | sim | sim | sim |
| Status, sub-issues, dependência, marco, rascunho | sim | sim | parcial: dependência e rascunho conferidos na tela |
| Recarga do estado real | — | — | sim |
| Token e chave ausentes de respostas, armazenamento e contexto | — | sim | sim |

Foram 16 verificações aprovadas no roteiro por servidor e interface. Esse roteiro usa as credenciais locais e **não é versionado**.

Na v0.2, a pessoa usuária também conferiu a interface e confirmou a liberação de uma dependência após aprovar a revisão.

## Não testado com dados reais
O Project de teste não tem: descrição em Issue, PR, commit vinculado, campo numérico ou de iteração, mais de um repositório, mais de 50 itens, item arquivado ou oculto, dependência externa, pai fora do Project. Também não foram testados: organização, token fine-grained, acesso revogado e limite de requisição reais, Issue transferida e Project encerrado.

## Outros não testados
Aparelhos físicos e toque real; Firefox e Safari; leitor de tela; auditoria WCAG; área de transferência; auditoria de segurança independente; carga na API real.
