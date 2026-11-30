---
id: CLA-AUDIT-V030
title: Auditoria cruzada da v0.3.0 — Atlas Memory e Branch Intelligence (Claude)
type: audit
status: recorded
authors: [claude]
created: 2026-11-30
base_commit: ab647ebfd939f529785102eae58eacf20ea2ed5f
branch: audit/v0.3-claude-memory-branch-intelligence
related_documents: [CLA-AUDIT-TESTS-V030, CP-CLA-AUDIT, HANDOFF-CLA-AUDIT-V030, AUDIT-V03, SECURITY-V03, TEST-V03]
---

# Auditoria cruzada da v0.3.0 (Frente B)

**Parecer: apto para integração com ressalvas.** Os defeitos de severidade alta encontrados foram corrigidos na branch de auditoria, com testes de regressão que falham na base e passam após o patch, em Git 2.34 e 2.43. As ressalvas são limitações residuais e itens de severidade média/baixa registrados abaixo para a v0.4. Este parecer não declara prontidão para produção pública: acesso remoto, autenticação de usuários e persistência central continuam fora do escopo.

## Metodologia

- Base: `ab647eb` (merge do PR #3, versão 0.3.0), obtida por clone independente do GitHub. Nenhum worktree do Codex foi tocado; o repositório local do usuário não foi modificado (somente leitura).
- Revisão por inspeção de `server/git/local.mjs`, `server/memory/{api,local,document,paths}.mjs`, `server/app.mjs`, `dist/domain/branch-memory.mjs` e `dist/features/v03/*`.
- Reprodução com repositórios Git sintéticos e temporários; `git` usado como oráculo independente para diffs, contagens ahead/behind e conteúdo (`git show`).
- Testes negativos na fronteira HTTP contra instância local de teste; segredos apenas sintéticos.
- Detalhes de comandos e resultados em [[CLA-AUDIT-TESTS-V030]].

## Matriz de achados

| ID | Gravidade | Confiança | Tipo | Módulo | Estado |
|---|---|---|---|---|---|
| CLA-AUD-001 | Alta | Alta | Defeito comprovado | `server/git/local.mjs` | Corrigido |
| CLA-AUD-002 | Média | Alta | Defeito comprovado | `server/git/local.mjs` | Corrigido (risco residual) |
| CLA-AUD-003 | Alta | Alta | Defeito comprovado | `server/memory/paths.mjs`, `api.mjs` | Corrigido |
| CLA-AUD-004 | Média | Alta | Defeito comprovado | `paths.mjs`, `local.mjs`, `api.mjs` | Corrigido |
| CLA-AUD-005 | Média | Alta | Defeito comprovado | `server/git/local.mjs` | Corrigido |
| CLA-AUD-006 | Média | Alta | Defeito comprovado | `server/memory/local.mjs` | Corrigido |
| CLA-AUD-007 | Baixa | Alta | Defeito de teste | `scripts/v03-browser-smoke.mjs` | Corrigido |
| CLA-AUD-008 | Média | Alta | Risco de desempenho medido | `local.mjs`, `git/local.mjs` | Aberto (v0.4) |
| CLA-AUD-009 | Baixa | Média | Risco por inspeção | `dist/domain/branch-memory.mjs` | Aberto |
| CLA-AUD-010 | Baixa | Alta | Defeito comprovado | `server/memory/api.mjs` (init) | Aberto |
| CLA-AUD-011 | Baixa | Alta | Risco por inspeção | `server/app.mjs` (sessões) | Aberto — reportar ao Codex |
| CLA-AUD-012 | Baixa | Alta | Risco por inspeção | `server/memory/local.mjs` | Aberto |
| CLA-AUD-013 | Baixa | Alta | Proveniência | `server/memory/local.mjs` | Aberto |
| CLA-AUD-014 | Baixa | Média | UI | `dist/features/v03/branch-view.mjs` | Aberto |
| CLA-AUD-015 | Baixa | Alta | Documental | `.env.example`, `ROADMAP.md` | Proposta no handoff |

## Achados

### CLA-AUD-001 — Consulta de histórico executa o verificador de assinatura configurado no repositório

- **Evidência/reprodução:** em repositório com commit assinado, `git config log.showSignature true` e `gpg.program` (ou `gpg.ssh.program`) apontando para um script que cria um arquivo-marcador. `createGitProvider(root).history('HEAD')` (também chamado por `overview()` e pela rota `/api/memory/commits` e `compare`) executa o script. Sem assinatura, a mesma configuração quebra o parser do histórico (`Cannot read properties of undefined`), derrubando a visão Git.
- **Esperado:** consultas de leitura não executam programas definidos pela configuração do repositório. **Observado:** execução do programa configurado.
- **Impacto:** quem consegue escrever no `.git/config` do repositório autorizado (outro agente ou ferramenta trabalhando em worktree que compartilha o mesmo `.git`) obtém execução de comando no processo do servidor Atlas ao abrir Branch Intelligence. Contraria a premissa documentada de que consultas não executam auxiliares externos.
- **Correção:** `-c log.showSignature=false` em todas as invocações e `--no-show-signature` no `git log`.
- **Teste:** `CLA-AUD-001` em `tests/claude-audit-v030.test.mjs`.

### CLA-AUD-002 — Filtros declarados depois da criação do provedor são executados pelo `git status`

- **Reprodução:** criar o provedor; depois adicionar `filter.audit.clean` e `.gitattributes` com `*.md filter=audit`; alterar uma nota com mtime antigo; chamar `status()`/`overview()`. O script do filtro é executado.
- **Causa:** a neutralização (`-c filter.X.clean=`) era calculada uma única vez na criação do provedor, que fica em cache durante toda a vida do servidor.
- **Correção:** a lista de filtros é relida antes de cada `git status` (único comando que lê conteúdo do worktree). Os diffs são entre commits e não acionam filtros.
- **Risco residual:** permanece uma janela de milissegundos entre a releitura e o `status`. Para repositórios não confiáveis, considerar na v0.4 um modo sem leitura do worktree (somente objetos Git) ou as opções recentes do Git que fixam a fonte dos atributos, após validação da versão mínima.
- **Teste:** `CLA-AUD-002`.

### CLA-AUD-003 — Diff de chave privada ou arquivo de ambiente fora do vault é exposto e exportável

- **Reprodução:** branch `feature` adiciona `deploy/server.key`, `deploy/prod.env` e `deploy/cert.p12`. `GET /api/memory/change?base=main&target=feature&path=deploy/server.key` devolve o patch com o conteúdo da chave. O mesmo patch entra no Context Builder (`branchPackage` inclui `selectedDiff.patch` nas exportações Markdown/JSON/ZIP).
- **Causa:** a política `safePath` bloqueava nomes iniciados por ponto, `secret*`, `token*`, `id_rsa` etc., mas não extensões de material de chave nem variantes `*.env`. Branch Intelligence compara o repositório inteiro por design (aba Código), então qualquer arquivo commitado ficava acessível.
- **Correção:** `safePath` passa a recusar `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.jks`, `*.keystore`, `*.kdbx`, `*.ppk`, `*.gpg`, `*.asc`, `*.ovpn`, `*[._-]env` e sufixos `_rsa`, `_dsa`, `_ecdsa`, `_ed25519`. Isso vale para status, árvores, comparação, patch e histórico. A comparação informa `restricted` (quantidade ocultada); a visão geral e o manifesto de exportação exibem essa contagem para que a lista não aparente completude.
- **Limite:** continua sendo política por nome. Um arquivo de código ou Markdown autorizado pode conter segredos; o Atlas não faz redaction e isso não deve ser presumido.
- **Teste:** `CLA-AUD-003`.

### CLA-AUD-004 — Exclusões dependem da caixa do caminho

- **Reprodução:** `exclude: ['vault/private']` e a pasta real `vault/Private/`. Catálogo atual, revisão histórica, documento, comparação e `change` retornam `# PRIVADO`. Em Windows e macOS, onde o operador digita o caminho sem diferenciar caixa, a exclusão não protegia nada.
- **Correção:** função `excluded()` em `paths.mjs`, com comparação sem distinção de caixa, usada no vault local, nas revisões e nas rotas Git. Em Linux, a regra pode excluir a mais (comportamento conservador).
- **Teste:** `CLA-AUD-004` (modos commitado e worktree).

### CLA-AUD-005 — Visão Git falha por completo com Git anterior a 2.36

- **Evidência:** na máquina do usuário (VM Linux, Git 2.34.1) o teste existente `Git resolve referências e compara contribuições sem checkout` falha com `Consulta Git indisponível.`: `git worktree list --porcelain -z` exige Git 2.36. Ubuntu 22.04 distribui 2.34. `overview()` usa `Promise.all`, então toda a tela de Branch Intelligence fica indisponível.
- **Correção:** tenta `-z` e, em falha, usa o formato por linhas.
- **Teste:** `CLA-AUD-005` (reproduz somente com Git < 2.36; confirmado em 2.34.1) e o teste original da v0.3.

### CLA-AUD-006 — Snapshot commitado omite notas removidas apenas do worktree

- **Reprodução:** com `includeUncommitted: false` (padrão), apagar `vault/gone.md` sem commit. O catálogo de HEAD não contém a nota e a lista como `removed` em indisponíveis, embora o conteúdo exista no commit.
- **Causa:** a varredura partia do sistema de arquivos e só depois consultava o objeto Git.
- **Correção:** após a varredura, entradas de HEAD sob as raízes autorizadas cujo status é `D` são lidas do objeto Git, com `source: git`, `commit: HEAD`, `state: removed` e `modified: null`. Notas não rastreadas continuam fora do snapshot.
- **Teste:** `CLA-AUD-006`, que também confirma índice (bytes), HEAD e status intactos.

### CLA-AUD-007 — Smoke da v0.3 não passa após o merge

`scripts/v03-browser-smoke.mjs` comparava `refs/heads/main` com `HEAD` esperando `A · vault/INDEX.md`. Após a integração, `main == HEAD` e a lista fica vazia. A base passa a ser o pai do commit que criou `vault/INDEX.md` (ou `ATLAS_SMOKE_BASE`). Sem mudança na exigência das verificações.

### CLA-AUD-008 — Leitura de blobs com um processo por arquivo

Medição em Linux (VM de nuvem): 1.000 notas indexam em ~0,4 s no modo worktree, mas ~3,7 s no modo commitado e ~3,2–3,5 s na consulta histórica, porque cada blob gera um `git cat-file`. Em Windows, a criação de processos é mais lenta e o tempo tende a crescer; não há limite de tempo total por varredura (só 8 s por comando). Recomendação para a v0.4: `git cat-file --batch` com limite total de tempo e cancelamento. Não corrigido nesta auditoria por não ser defeito funcional e exigir mudança estrutural no leitor.

### CLA-AUD-009 — "Commits candidatos" dependem da janela de 50 commits

`branchPackage` considera candidato todo commit do histórico do destino ausente do histórico da base, ambos truncados em 50. Em históricos longos, commits da base além da janela aparecem como candidatos. O rótulo já diz "na janela consultada", mas a semântica correta é `git rev-list base..destino`. Recomendação: expor os commits exclusivos pela API.

### CLA-AUD-010 — Inicialização com pasta-pai inexistente vira erro 500

Com `initialize: 'docs/vault'` e sem `docs/`, `realpath` lança `ENOENT` sem `status`, e o servidor responde `500 Erro interno`. Não há vazamento nem escrita. Recomendação: responder 409 com mensagem explícita.

### CLA-AUD-011 — Sessões locais não são removidas

O `Map` de sessões só cresce (sem limpeza de expiradas nem logout). Impacto baixo em uso local. Pertence ao núcleo do servidor compartilhado; registrado para o Codex.

### CLA-AUD-012 — Reindexação forçada ignorada durante varredura em andamento

`refresh({force: true})` reutiliza a promessa pendente de uma varredura não forçada. Baixo impacto.

### CLA-AUD-013 — Proveniência mista no modo commitado

Notas lidas de HEAD carregam `state` do worktree (por exemplo, "Modificado") e `modified` com o mtime do arquivo local. O conteúdo está correto e o Context Builder exige `source: git` + commit, mas a data exibida não é a do commit. Recomendação: separar `worktreeState` e usar a data do commit.

### CLA-AUD-014 — Abas temáticas sem aviso quando a contribuição está indisponível

Com múltiplos ancestrais comuns ou históricos sem relação, a API devolve `from: null` e a visão geral explica a indisponibilidade; as abas Código, Memory Diff etc. mostram apenas "Sem alterações para este filtro".

### CLA-AUD-015 — Divergências documentais confirmadas no HEAD

`.env.example` não menciona `ATLAS_MEMORY_BINDINGS`/`ATLAS_ACCESS_KEY` para memória; `ROADMAP.md` lista "Notion real" como próximo passo, em conflito com a política Local First e com a decisão de restringir o Notion a referências estratégicas. Proposta única em [[HANDOFF-CLA-AUDIT-V030]].

## Verificações sem defeito

- Fronteira HTTP: memória exige sessão inclusive em demo; Host externo, origem divergente, ausência do cabeçalho `x-atlas-request`, cookie forjado, método incorreto, projeto ou fonte alheios, corpo acima de 8 KiB e excesso de tentativas são recusados. Configuração com host não loopback falha na inicialização.
- Caminhos: traversal simples e com `\`, absolutos, letra de drive, UNC, `.`/`..`, `//`, espaço ou ponto final, nomes reservados do Windows, `.obsidian` e raízes não autorizadas são recusados; percent-encoding é tratado como literal. Symlinks de arquivo e de diretório no vault não são seguidos.
- Git: referências com `-`, `..`, `^`, `~`, `@{}`, `:` e `.lock` são recusadas; `--end-of-options` e `--` presentes; `--no-ext-diff`, `--no-textconv`, `--no-pager`, `core.fsmonitor=false`, `GIT_OPTIONAL_LOCKS=0`. Nenhuma consulta altera HEAD, índice, configuração ou status (comparação de bytes do índice).
- Comparações: snapshot e contribuição, nos dois sentidos, idênticas ao oráculo `git diff A B` / `A...B`, com renome, Unicode, espaço e binário; ahead/behind iguais a `rev-list --left-right --count`; ancestrais múltiplos e históricos sem relação retornam contribuição indisponível; conteúdo histórico idêntico a `git show`.
- YAML: aliases, `__proto__` e chaves duplicadas recusados com aviso; tags desconhecidas não executam código.
- Volume: 100/500/1.000/1.200 notas; corte em 1.000 sinalizado como `truncated`; cache incremental reprocessa 0 notas na segunda chamada.
- Inicialização: recusa pasta não vazia, symlink e pai com symlink; cria apenas `INDEX.md` e categorias, sem sobrescrita.

## Limitações desta auditoria

- Testes de navegador e smoke executados em Chromium (Linux, ambiente de nuvem) porque a máquina do usuário bloqueia o download do navegador pela allowlist. Edge/Windows não foram executados.
- Junctions e caminhos Windows reais não foram testados em sistema de arquivos Windows; a cobertura é por inspeção e por rejeição sintática.
- Não houve teste físico de acessibilidade nem declaração de conformidade WCAG.
- Corridas de resolução de symlink (TOCTOU) foram avaliadas por inspeção; o código verifica dispositivo, inode e realpath do arquivo aberto.
