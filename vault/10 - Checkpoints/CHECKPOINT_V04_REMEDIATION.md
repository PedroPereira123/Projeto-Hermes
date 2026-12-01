---
id: CP-V04-REMEDIATION
title: Checkpoint da operação V04-REMEDIATION
type: checkpoint
status: in-progress
authors: [claude]
created: 2026-11-30
base_commit: 9e12b6c1f6457e5ec421bd9621f477561fa2370a
related_documents: [CP-HERMES-V04, REPORT-V04, TEST-V04, SEC-REVIEW-V04]
---

# Checkpoint da operação V04-REMEDIATION

Reauditoria e estabilização da v0.4 (PR #10). Este arquivo é atualizado **a cada bloco**, antes do commit do bloco. Cada bloco registra estado inicial, objetivo, achados, correções, testes, pendências e próximo passo.

Restrições permanentes da operação: não fazer merge, não publicar tags, não alterar a `main`, não iniciar a v0.5, não ativar o Auto-fix, não usar credenciais reais do GitHub sem autorização, não tocar no `~/.hermes` real.

## Bloco 0 · Reconstrução do contexto (2026-11-30)

**Estado inicial (verificado com `git` e `gh`):**

- `main` local e remota em `9e12b6c`; tags locais `v0.3.1`, `v0.3.2`.
- PR #10 aberto, `feature/v0.4-infrastructure`, HEAD `4424c6d` (11 commits sobre `9e12b6c`). Worktree `E:/Projetos/Projeto-Hermes-v04`, limpo.
- Worktrees de outros agentes preservados: `~/.codex/worktrees/hermes-audit-codex` (`audit/v0.3-codex-github-operations`), `F:/Projetos/Projeto-Hermes-memory` (`prunable`, não removido). Branch `recovery/codex-audit-v030` preservada.
- CI do commit `4424c6d` (run 46559650542):

| Job | Resultado |
|---|---|
| Ubuntu · Node 22.13.0 / 24 / 26 | aprovado |
| Windows · Node 22.13.0 | **cancelado** pelo `timeout-minutes: 10`; antes disso, `not ok` em CLA-AUD-004 (`[]` em vez de `['vault/a.md']`) |
| Windows · Node 24 | **cancelado** pelo timeout; CLA-AUD-004 passou |
| Chrome e smoke | **pulado** (depende de `unit`) |

Nos dois jobs Windows o último teste concluído é `COD-AUD-002` em `tests/claude-audit-v030.test.mjs`; depois disso a saída para por ~9,5 min até o cancelamento.

**Objetivo do bloco:** inventário consolidado antes de qualquer correção.

**Inventário inicial de falhas e pendências:**

| ID | Origem | Descrição | Situação inicial |
|---|---|---|---|
| REM-001 | CI | travamento no Windows depois de COD-AUD-002 (Node 22.13.0 e 24) | aberto, bloqueante |
| REM-002 | CI | CLA-AUD-004 falha no Windows · Node 22.13.0 (passa no Node 24) | aberto, bloqueante |
| REM-003 | CI | job do Chrome nunca executou na v0.4 | dependente de REM-001/002 |
| REM-004 | relatório | falha intermitente do "primeiro acesso" do modo central, sem causa | aberto |
| REM-005 | relatório | consultas de continuação, check-runs, PR e transferência sem API real | dependente de autorização |
| REM-006 | relatório | revisão de segurança feita pelo próprio autor | dependente de revisão independente |
| REM-007 | relatório | CLA-AUD-002, 003, 006, 009, 013, 014, COD-AUD-006, transferência: reabrir | a reclassificar |
| REM-008 | protocolo | checkpoints da v0.4 escritos só ao final | corrigido nesta operação pelo registro por bloco |

**Próximo passo:** bloco 1, reproduzir REM-001 e REM-002 no Windows local com Node 22.13.0 e 24.

## Bloco 1 · CI no Windows: reprodução, REM-002 e instrumentação de REM-001 (2026-11-30)

**Estado inicial:** `c4c61c6`. Node 22.13.0 e 24.23.0 instalados localmente com `fnm` (padrão do `fnm` mantido em `system`, Node 26.13.1).

**Objetivo:** reproduzir as falhas dos jobs Windows sem alterar critérios de aceite.

**Achados:**

- **REM-002 (defeito de implementação, alta):** no Node 22.13.0 do Windows, `stat`/`lstat` por caminho devolvem `dev: 0`, enquanto o `fstat` do descritor aberto traz o volume real (sonda reproduzível em Node 22.13.0: `lstat 0`, `fstat 279188720`; Node 24.23.0: ambos `279188720`). A verificação anti-troca de `scanWorktree` (`server/memory/local.mjs`) compara `opened.dev !== info.dev` e marca **todo** documento do worktree como indisponível. Efeito no produto: no Node mínimo declarado, no Windows, o vault em modo worktree não lê nenhuma nota. O código vem da v0.3; o defeito só aparece porque a v0.4 elevou o mínimo para 22.13 (ADR-V04-009) sem executar esse Node no Windows. Reproduzido localmente: 3 falhas (CLA-AUD-004, "vault incremental…", CLA-AUD-013); no CI só a primeira apareceu porque o job foi cancelado antes dos outros arquivos.
- **REM-001 (não reproduzido localmente):** a suíte completa não trava no Windows local com Node 22.13.0, 24 e 26, com concorrência 3 (como um runner de 4 vCPUs) e com `TEMP` em caminho curto 8.3 (como `RUNNER~1`). Pelos logs, o último arquivo concluído é `tests/claude-github-audit-ui.test.mjs` (COD-AUD-008/002); o runner segura a saída dos arquivos seguintes enquanto um arquivo anterior não termina, então o log do CI não identifica o arquivo preso.

**Correções:**

- `server/memory/paths.mjs`: `sameFile()` aceita `dev 0` do stat por caminho **somente no Windows**; inode e tamanho continuam obrigatórios e o caminho é verificado de novo depois da abertura. `server/memory/local.mjs` usa `sameFile()`.
- `scripts/progress-reporter.mjs` + `scripts/test.mjs`: com `CI` definido, um segundo reporter grava em stderr, em tempo real, os arquivos e testes em execução há mais de 60 s. Não muda tempo limite, não repete testes, não altera o resultado.

**Testes:** `tests/v04-remediation.test.mjs` (2 testes de REM-002, vermelhos antes da correção). Suíte completa local (Windows 11): Node 22.13.0, 24.23.0 e 26.13.1, 261 aprovados e 2 pulados cada. Reporter validado com um teste propositalmente lento fora do repositório.

**Pendências:** REM-001 depende da evidência do CI com o reporter novo.

**Próximo passo:** publicar na branch e ler o log do job Windows.

## Bloco 2 · Segurança: reaplicação de conflito com a autoridade de outra conta (2026-11-30)

**Estado inicial:** `abbc5b0` publicado; CI do commit em andamento (Ubuntu ×3 e Windows · Node 24 aprovados; Windows · Node 22.13.0 em execução). Publicação seguinte retida até o job terminar, porque o workflow usa `cancel-in-progress`.

**Objetivo:** tentar reproduzir as brechas da revisão anterior por caminhos alternativos, começando pela resolução de conflitos.

**Achado REM-009 (vulnerabilidade, alta, confirmada):** em `applyChanges`, a autorização de um `update` avalia o registro **mesclado**, no qual os campos em conflito ainda têm o valor do servidor. Um colaborador envia, com versão antiga, `status: 'Aprovada'` para uma solicitação cujo `status` mudou em paralelo: a autorização não vê a aprovação e o envio vira conflito. `POST /api/hermes/conflicts/:id {choice: 'reapply'}` aceitava qualquer conta que escreve no projeto e reaplicava o envio **com a autoridade de quem resolve**. Prova (teste temporário, removido): um administrador que reaplica deixa a solicitação `Aprovada`, registrada em `changes` com o `userId` do administrador e `origin: conflict-resolution`, sem entrada no histórico da solicitação. A interface chamava o conflito de outra pessoa de "Sua alteração" e oferecia "Aplicar a minha alteração inteira". Caminho alternativo da brecha "alteração de informações aprovadas / escalonamento de privilégio".

**Correções:**

- `server/hermes/api.mjs`: `reapply` só pelo autor do envio (`conflict.userId === user.id`), sob o próprio papel; `discard` continua permitido a quem escreve em todos os projetos do envio.
- `dist/features/hermes/view.mjs`: conflitos de outra conta aparecem como "enviado por outra conta", com "Alteração enviada" e sem o botão de reaplicar.

**Testes:** `tests/v04-remediation.test.mjs`: ataque pela API (administrador recebe 403; o autor reaplica e continua barrado pela própria autorização; descarte permitido) e renderização da interface. Ambos vermelhos antes da correção (a interface conferida revertendo só `view.mjs`). Suítes afetadas (`v04-auth`, `v04-concurrency`, `v04-remote`, `v04-security`, remediação): 42 aprovados.

**Pendências:** continuar a reauditoria de segurança (ponte, sessões, coleções) e a meta-auditoria.

**Próximo passo:** ler o log do job Windows · Node 22.13.0 com o reporter de progresso.

## Bloco 3 · Segurança: reescrita de registros históricos (2026-11-30)

**Estado inicial:** `3628394` (local, não publicado).

**Objetivo:** reescrita de históricos e exclusões por caminhos que a revisão anterior não testou.

**Sondagens sem achado:** eventos são `APPEND_ONLY` na persistência (`dist/domain/changes.mjs`): edição e exclusão de evento, inclusive `human_decision`, recebem 422 para qualquer papel. Pareamento e revogação da ponte são exclusivos do proprietário; a memória do modo central exige papel no projeto (`hermes.role` responde 404 sem vínculo).

**Achado REM-010 (vulnerabilidade, média, confirmada):** excluir checkpoint (`snapshots`) ou sessão de agente (`agentRuns`) exigia papel de aprovação, mas **alterar** não. Um colaborador trocava rótulo, métricas e nós de um checkpoint e reescrevia objetivo, handoff e estado de uma sessão de agente já encerrada (sondagem: 200 nas duas). A identidade de agente também alterava qualquer sessão, de qualquer agente, encerrada ou não. A interface nunca altera esses registros depois de criados.

**Correção:** `server/auth/permissions.mjs`: `SEALED` passa a incluir `snapshots` (sempre) e `agentRuns` (quando `state !== 'started'` ou com `end`), com todos os campos selados (`fields: null`). Quem aprova ainda corrige; criar checkpoint e encerrar a própria sessão em andamento continuam livres.

**Testes:** dois testes REM-010 (vermelhos antes). Suíte completa local (Node 26): 267 testes, 265 aprovados, 2 pulados.

**Não corrigido, registrado:** um colaborador ainda exclui evidência `declared` de outra pessoa (só a verificada é protegida); a identidade de agente altera a sessão **em andamento** de outro agente. Ambos dependem de decisão de produto sobre posse de registro; classificados como abertos e não bloqueantes.

**Próximo passo:** evidência do CI do Windows · Node 22.13.0; depois, meta-auditoria por mutação.

## Bloco 4 · Meta-auditoria por mutação e diagnóstico do travamento (2026-12-01)

**Estado inicial:** `73f9ec7` (local). CI de `abbc5b0` (run 46563931373): Ubuntu ×3 e Windows · Node 24 aprovados; **Windows · Node 22.13.0 cancelado de novo** pelo limite de 10 min. CLA-AUD-004 passou ali, o que confirma REM-002 no CI.

**REM-001, evidência nova:** o reporter de progresso apontou `tests/claude-github-audit-v030.test.mjs` em execução de 65 s a 545 s, **sem nenhum teste individual** acima de 60 s. Os testes do arquivo terminam; é o processo do arquivo que não encerra (algum recurso mantém o event loop). O arquivo não mudou desde a v0.3.2, mas o servidor que ele sobe mudou. Não reproduzido no Windows local (22.13.0, 24, 26). Diagnóstico acrescentado: `scripts/hang-diagnostics.mjs`, carregado com `--import` só no CI, imprime processos filhos, sockets, servidores e timers ainda ativos se um arquivo continuar vivo após 90 s (validado com um processo filho deixado vivo de propósito). Não altera tempo limite nem resultado.

**Meta-auditoria:** 30 mutações controladas e temporárias nas defesas críticas (`scripts/meta-audit/`; resultados em `docs/evidence/v04-remediation/`). Cada mutação é aplicada, a suíte correspondente roda e o arquivo é restaurado do conteúdo lido antes.

- **Antes:** 21 mortas, **9 sobreviventes** (REM-011): M02 `Q_ITEMS` sem `endCursor`; M03 `$cursor` declarado e não usado (a API real recusaria); M05 dispositivo revogado autenticado; M07 método trocado na ponte; M20 troca de arquivo aceita (coberta pelo teste de REM-002, que não estava na lista); M22 conflito de envio multiprojeto visível; M23 chave AWS não ocultada; M26 documento ilegível sumindo em silêncio (CLA-AUD-014 no worktree); M29 `opId` de outra conta tratado como duplicado.
- **Causa comum:** testes sem cenário negativo para a defesa (M05, M07, M22, M23, M26, M29) e fixtures permissivas do GitHub (M02, M03), a mesma classe do incidente `Q_ITEMS`: a fixture devolvia `endCursor` mesmo quando a consulta não o pedia.
- **Correções nos testes:** `tests/helpers/graphql-contract.mjs` (contrato entre consulta e fixture: toda chave da resposta precisa estar selecionada; variáveis declaradas e usadas coincidem), aplicado em `tests/fixtures/github.mjs` (violação também marca o arquivo como falho, porque o cliente transforma exceção em "indisponível" e a sincronização tolera falhas parciais) e em `tests/v04-github-queries.test.mjs`; testes novos em `v04-remediation` e `v04-bridge`.
- **Depois:** as 9 sobreviventes morrem; **30/30**. Nenhum critério de aceite existente foi alterado.

**Testes:** suíte completa local, modo CI (Node 26): 272 testes, 270 aprovados, 2 pulados; sem aviso de processo vivo.

**Limite da meta-auditoria:** as mutações cobrem as defesas escolhidas, não o código inteiro. CLA-AUD-001 e 002 (filtros e assinatura no Git) só rodam fora do Windows e não foram mutadas localmente.

**Próximo passo:** publicar e ler, no job Windows · Node 22.13.0, os recursos ativos impressos pelo diagnóstico.

## Bloco 5 · Falha intermitente do primeiro acesso, CI e roteiro do GitHub (2026-12-01)

**Estado inicial:** `26ccd02` publicado. CI do commit (run 46566130879): **todos os jobs aprovados**, inclusive Windows · Node 22.13.0 e, pela primeira vez na v0.4, "Navegador e smoke · Chrome". Reexecução do mesmo run disparada para amostrar REM-001 sem mudar código.

**REM-001, situação:** 3 execuções do CI no Windows desde o início da operação: `4424c6d` (22.13.0 e 24 travaram), `abbc5b0` (22.13.0 travou, 24 passou), `26ccd02` (ambos passaram). O arquivo preso é `tests/claude-github-audit-v030.test.mjs`, que termina os testes e não encerra o processo. **Causa ainda não identificada.** O diagnóstico de recursos ativos está no CI para a próxima ocorrência. Não foi acrescentado tempo limite, repetição nem `--test-force-exit`.

**REM-004, divergência do relatório:** consultados `TEST_REPORT_V04.md`, `RELEASE_REPORT_V04.md` e a transcrição da sessão que produziu a v0.4. Todos dizem o mesmo: **uma** falha na primeira execução completa da verificação final e **nenhuma** recorrência nas 9 execuções seguintes nem na final ("1 em 10"). Não foi encontrada nos registros disponíveis a passagem segundo a qual a falha teria sido "reproduzida em nove execuções"; se ela existe, está fora dos registros consultados. O rastro da falha original foi sobrescrito (registrado no próprio relatório) e não pode ser recuperado.

**REM-004, investigação:**

- Código: `dist/features/hermes/index.mjs` não tem redesenho periódico na tela de entrada (o `setInterval` de `REVISION_MS` só é criado depois da entrada; `hashchange` e `storage` respeitam `app.gate`). Duas hipóteses de condição de corrida (redesenho que esvazia campos; listener duplicado) foram descartadas pela leitura do código.
- Servidor: `createOwner` responde 401 antes de qualquer gravação no primeiro envio; o limite de tentativas (30/min global, 5 por usuário em 5 min) não é atingido pelo teste.
- Repetição sem alterar tempo limite, preservando `test-results/` de cada execução: 15 execuções do spec central e 5 da suíte completa (37 testes, Edge, Windows 11): **0 falhas**. O CI (Chrome, Ubuntu) passou em `26ccd02`.
- **Instrumentação permanente** no teste: se o passo voltar a falhar, a mensagem inclui as requisições `/api/hermes/*` com tempos, navegações e a validade de cada campo. Validada com uma falha forçada e revertida (mostrou "nenhuma requisição; código vazio e inválido").
- **Estado:** não reproduzido; causa **não identificada**; **não** considerado resolvido. Risco classificado como aberto e não bloqueante, com coleta de evidência garantida na próxima ocorrência.

**GitHub real:** roteiro em `vault/05 - Tests/GITHUB_HOMOLOGATION_V04.md` e script somente leitura `scripts/github-homologation.mjs` (recusa método diferente de GET e qualquer `mutation` antes do envio; saída sem token nem conteúdo). **Não executado**: depende de autorização. A transferência de Issue exige mutação externa e ficou separada.

**Arquitetura:** o `~/.hermes` real desta máquina não existe e continuou inexistente depois de todas as execuções de teste desta operação (Node e navegador); nenhum teste ou servidor de teste usa o diretório padrão (`ATLAS_PERSISTENCE=off` no servidor antigo, `ATLAS_DATA_DIR` temporário nos demais). Vault: `scripts/meta-audit/vault-links.mjs` confere links e `related_documents` (52 notas, 0 quebrados).

**Próximo passo:** revalidação integral (instalação limpa, Node 22.13.0/24/26, navegador, smoke), relatório consolidado e pacote de revisão.

## Bloco 6 · Revalidação integral e documentação (2026-12-01)

**Estado inicial:** `d67bdda` (local; publicação retida até o fim da reexecução do CI). Reexecução do run 46566130879 (tentativa 2, mesmo commit `26ccd02`): **todos os jobs aprovados**.

**Revalidação local (Windows 11, este computador):**

| Verificação | Resultado |
|---|---|
| `npm ci --ignore-scripts` limpo | ok |
| `npm test` · Node 22.13.0 (modo CI) | 272 testes, 270 aprovados, 0 falhas, 2 pulados; nenhum aviso de travamento |
| `npm test` · Node 24.23.0 (modo CI) | 272, 270, 0, 2; nenhum aviso |
| `npm test` · Node 26.13.1 | 272, 270, 0, 2 |
| `npm run test:browser` (Edge) | 37 aprovados |
| Smoke da v0.3 (Edge) | aprovado |
| Mutações | 30/30 detectadas |
| Links do vault e `related_documents` | 0 quebrados |
| Cópias em `dist/manual/` dos `.md` da raiz | idênticas (`CHANGELOG.md` atualizado e copiado) |
| Segredos e dados pessoais no diff da operação | nenhum padrão de credencial, e-mail ou caminho pessoal; só o caminho do worktree, já citado nos checkpoints anteriores |
| `~/.hermes` real | continua inexistente |

**Documentação:** relatório consolidado [[REAUDIT-V04]]; pacote [[REVIEW-PACKAGE-V04]]; roteiro [[GH-HOMOLOG-V04]]; atualizados `SECURITY_REVIEW_V04`, `TEST_REPORT_V04`, `RELEASE_REPORT_V04` (aviso de que o parecer vigente é o da reauditoria), `CHECKPOINT_V04`, `HANDOFF_V05`, `docs/EXECUTION_CHECKPOINT.md` e `CHANGELOG.md`.

**Reconstrução retrospectiva:** o histórico anterior a `4424c6d` foi reconstruído **apenas** a partir dos documentos versionados, dos logs do CI e da transcrição da sessão da v0.4. Os checkpoints daquela fase continuam como estavam, sem reescrita.

**Pendências:** REM-001 (causa), REM-004 (causa), REM-005 (autorização), REM-006 (auditoria independente), GATE 6.

**Próximo passo:** publicar e confirmar o CI no commit final.

## Bloco 7 · Homologação somente leitura com a API real do GitHub (2026-12-01)

**Autorização:** dada pelo responsável em 2026-12-01, exclusivamente para leitura, conforme [[GH-HOMOLOG-V04]]; criar, alterar ou transferir Issues, Projects ou PRs fica pendente de autorização específica.

**Estado inicial:** `0e7148e` publicado, CI aprovado (run 46567180638). Credencial: a do `.env` local já autorizada na homologação da v0.3.1 (PAT clássico com escopo declarado `read:project`); o valor não foi lido nem impresso; só os nomes das variáveis foram listados.

**Objetivo:** exercitar na API real as consultas da v0.4 (Q_ITEMS, cinco continuações, campos, Projects), check-runs e leitura de PR; registrar erros brutos do GitHub e comparar a forma das respostas reais com as fixtures.

**Preparação:** `scripts/github-homologation.mjs` passa a ter descoberta de Projects, captura das mensagens de erro do GraphQL (o cliente do produto as reduz a `bad_response`), validação das continuações com cursor nulo sobre nós reais e comparação de forma real × fixture. `server/github/provider.mjs` exporta `CONTINUATIONS` (somente as consultas, para conferência).

**Achados:**

- **Esquema real:** Q_PROJECTS, Q_PROJECT, Q_FIELDS, Q_ITEMS e as cinco continuações aceitas **sem nenhum erro**. As continuações foram executadas com cursor nulo sobre nós reais, porque os dados de teste não têm listas longas.
- **REST:** check-runs do commit `0e7148e` (6, todos `success`, iguais ao CI) e cabeça do PR #10 lidos. O repositório é público; com repositório privado, o escopo `read:project` não bastaria.
- **Servidor:** importação, ressincronização idempotente, estado persistido, autoridade do GitHub (403 para colaborador e proprietário), CI recusado para commit não vinculado, token ausente do banco, dos arquivos e das respostas.
- **Filtro de repositórios com dados reais:** 5/5 itens ocultados, sem vazamento de campos.
- **REM-012 (fidelidade das fixtures, média):** a forma real difere das fixtures (`totalCount`/`pageInfo` sempre presentes, `endCursor` nulo em lista vazia, nós de `fieldValues` só com `__typename`). O produto trata a forma real corretamente: **nenhum defeito de produto confirmado**. Teste novo com a forma real; mutação M31 (truncamento pela presença de `pageInfo`) morta; M32 descartada como **mutação equivalente**, porque o laço interno também exige `hasNextPage`.
- **Comparação com a v0.3.1:** "8 dependências" naquela homologação contra 1 hoje. O mesmo snapshot real importado pelo domínio da `main` e da v0.4 dá resultado idêntico; não é regressão.

**Commits:** `772c632` (scripts e evidências), `79398a9` (REM-012).

**Testes:** suíte completa local (Node 26): 273 testes, 271 aprovados, 2 pulados.

**Pendências de autorização específica:** paginação de Q_ITEMS (> 50 itens), continuações com várias páginas, CI importado pelo servidor, PR mesclado e fechado, sub-issues e pai externo, arquivados, transferência de Issue. **Pendências de credencial ou dados:** repositório privado com token fine-grained, Project de organização.

**Riscos mantidos abertos:** REM-001 e REM-004, sem causa identificada.

**Próximo passo:** publicar, conferir o CI e entregar o parecer.

## Bloco 8 · Homologação avançada com dados reais na sandbox (2026-12-01)

**Autorização:** dada pelo responsável em 2026-12-01 para criar dados sintéticos reais em dois repositórios exclusivos (`hermes-sandbox-a`, `hermes-sandbox-b`) e no Project "Hermes Sandbox — Integration Testing". Repositórios públicos, permissões novas, credenciais adicionais e custos exigem autorização específica.

**Estado inicial:** `114a61c` publicado, CI aprovado (run 46577507040). Os repositórios de sandbox não existem. Credencial de preparação (GitHub CLI, separada da do Hermes): escopos `repo`, `workflow`, `read:org`, `gist`, **sem `project`**. Credencial de homologação do Hermes (`.env`): só `read:project`, que não lê o conteúdo de repositórios privados.

**Bloqueio:** criar o Project v2 e adicionar itens exige o escopo `project` na credencial de preparação; o Hermes ler Issues de repositórios privados exige uma credencial nova ou repositórios públicos. Ambos dependem de autorização específica, solicitada antes de qualquer criação.

**Preparação feita (credencial de preparação, GitHub CLI; nenhuma chamada do Hermes):** repositórios **públicos** `hermes-sandbox-a` e `hermes-sandbox-b` (autorizados como públicos); 35 rótulos; 2 marcos (um fechado); 58 Issues (52 em A, 6+2 em B) com estados aberta, concluída, não planejada, duplicada e reaberta; hierarquia de 3 níveis e pai no repositório B; 22 bloqueios (1 interno, 1 externo em B, 20 de preenchimento); workflow de CI sintético e 32 commits referenciando uma Issue (32 eventos `referenced` conferidos na API, processados de forma assíncrona: 14 logo após o push); 24 PRs (1 mesclado, 1 fechado sem merge, 22 abertos, 21 deles fechando a mesma Issue); 26 execuções de CI aprovadas. Ferramenta: `scripts/sandbox/prepare.mjs`; manifesto sem login em `docs/evidence/v04-remediation/sandbox-manifest.json`.

**Aguardando:** o escopo `project` na credencial de preparação (o responsável roda `gh auth refresh -s project`) para criar o Project, os campos, os rascunhos e os itens arquivados.

**Preparação concluída (2026-12-01):** escopo `project` concedido pelo responsável à credencial de preparação. Project "Hermes Sandbox — Integration Testing" (privado, número 3) com 63 itens, 5 campos personalizados, 4 rascunhos e 1 item arquivado antes da importação. Alterações posteriores: transferência `a#19 → b#9`, renomeação, fechamento, Status, Pontos, rótulo, arquivamento e percentual.

**Homologação do Hermes (somente leitura, credencial própria):** 20 cenários, tabela completa em [[GH-HOMOLOG-V04]]. Resultado: 18 aprovados sem ressalva; 3 com limitação ou divergência registrada (continuações sem responsáveis > 20; arquivado como `removed`; idempotência de dados sem idempotência de gravação). Comparação API × interface do GitHub × interface do Hermes conferida no item bloqueado (22) e no transferido (B #9).

**Achados novos:** REM-013 (baixa, divergência: arquivado não vem da API) e **REM-014 (média, defeito confirmado)**: cada ressincronização sem mudança regrava `sync.lastSeen` em todos os nós, com uma linha de `changes` e uma versão nova por item. Não corrigido: exige decidir a semântica de "Última consulta". Teste `todo` acrescentado, que falha hoje pelo motivo esperado e não derruba a suíte.

**Nenhum defeito corrigido nesta etapa**; nenhum critério de teste afrouxado. REM-001 e REM-004 continuam abertos.

**Preservação:** repositórios e Project da sandbox mantidos. Nenhum recurso do Hermes principal foi alterado. O `~/.hermes` real continua inexistente.

**Commits:** `1f62516` (preparação), `bfcdd35` (homologação e REM-014), seguido do commit de documentação.

**Próximo passo:** CI completo no commit final; decisão do responsável sobre REM-014.

## Bloco 9 · Correção de REM-014: observação separada do versionamento (2026-12-01)

**Autorização:** dada pelo responsável em 2026-12-01, com uma terceira alternativa às duas propostas: separar os metadados de observação e sincronização do versionamento operacional, com a hora da conexão como indicador principal. Sem merge, sem tag, sem v0.5.

**Estado inicial:** `5bff398` publicado, CI aprovado. O worktree mudou de letra de unidade (`E:` → `F:`, disco vindo de outra máquina): o vínculo do worktree foi refeito com `git worktree repair`; como o dono dos arquivos é de outra conta do Windows, os comandos usam `-c safe.directory=*` no próprio comando, sem alterar a configuração global do Git.

**Três conceitos, onde vivem:**

| Conceito | Onde | Gravado quando |
|---|---|---|
| Última tentativa | `sync_state.last_attempt`; `connection.lastAttempt` | toda consulta (só `sync_state` no modo central) |
| Última sincronização completa bem-sucedida | `sync_state.last_success`; `connection.lastSuccess` | consulta completa |
| Última leitura recebida (completa ou parcial) | `sync_state.last_observed` (migração 4); `connection.lastObservedAt` | toda consulta que devolve dados |
| Última observação individual | derivada (`lastObservation`): item recebido → hora da conexão; item que deixou de vir → `node.sync.lastSeen` | `lastSeen` só na transição para desatualizado ou removido, com a leitura **anterior** |
| Última alteração semântica | `changes` e eventos | só com mudança real |

**Achado adicional durante a correção:** além de `lastSeen`, dependências externas e marcos regravavam `checkedAt` a cada consulta. Agora `checkedAt` só avança quando o registro muda; o texto do contexto passou de "consultada em" para "situação registrada em".

**Correções:**

- `dist/domain/sync.mjs`: item recebido fica `{state}` e só é regravado se o estado muda; ausente em consulta parcial vira `stale/partial` com a última leitura real; ausente em consulta completa vira `removed` com a última leitura real; falha não regrava item já desatualizado pelo mesmo motivo; evento "Sincronização" só quando algo mudou; `isSyncBookkeeping` e `lastObservation` exportados. Dados antigos com `lastSeen` em item atualizado não são regravados (sem migração de estado).
- `server/hermes/sync.mjs`: sem mudança além dos metadados de execução, nenhuma gravação (nem versão, nem `changes`, nem revisão); as horas reais de `sync_state` entram na conexão versionada só junto com uma mudança real; a resposta traz as horas para a sessão que pediu. `server/hermes/api.mjs`: a leitura do estado completa as horas da conexão a partir de `sync_state`.
- Interface: "Última consulta" do item virou "Última observação" (derivada); a central de integrações e a área Infraestrutura mostram tentativa, última sincronização completa e última leitura recebida.

**Testes (escritos antes, vermelhos pelo motivo esperado):** `tests/v04-rem014.test.mjs`, 13 testes: sincronização idêntica (domínio, servidor e HTTP), alteração efetiva, aprovação preservada, resposta parcial, item ausente, falha repetida, dados antigos, observação congelada com a leitura não gravada, concorrência entre sessões (sem recarga integral, edição lida antes continua válida). Com só o servidor revertido, 4 testes de servidor falham. O teste `todo` de REM-014 virou teste normal.

**Validação local (Windows 10, Node 26.13.1, Edge):** `npm test` 287 testes, 285 aprovados, 0 falhas, 2 pulados; `npm run test:browser` 37 aprovados; links do vault 0 quebrados; cópias em `dist/manual/` idênticas; `~/.hermes` real inexistente.

**Sandbox real (somente leitura, banco temporário, mesma credencial de leitura):** `scripts/sandbox/write-amplification.mjs`, importação + 3 consultas idênticas, na árvore de `5bff398` e na corrigida:

| Por consulta sem mudança | Antes (`5bff398`) | Depois |
|---|---|---|
| Linhas em `changes` | 67 | **0** |
| Nós regravados | 61 | **0** |
| Eventos | 1 | **0** |
| Revisão (recarga nas outras sessões) | +1 | **+0** |

A importação inicial grava o mesmo nos dois casos (145 linhas, 61 nós). Evidência: `docs/evidence/v04-remediation/rem014-writes-before.json` e `rem014-writes-after.json`. Os cenários de alteração efetiva e resposta parcial ficaram nos testes; reproduzi-los na sandbox exigiria escrita externa, não autorizada nesta etapa.

**Riscos residuais de REM-014:** no modo central, execuções sem mudança não aparecem em "Execuções de sincronização" (ficam em `sync_state`); outras sessões abertas veem a hora da conexão da última gravação até recarregar; a detecção de mudança serializa o estado inteiro duas vezes por consulta.

**Riscos mantidos abertos:** REM-001 e REM-004, sem causa identificada. REM-013 aberto, não bloqueante.

**CI de `17df9a3` (run 46655231942): falhou** em Node 22.13.0 (Ubuntu e Windows) e Node 24 (Ubuntu e Windows); Node 26 aprovado. Reproduzido localmente com Node 24.23.0 e 22.13.0 portáteis (zips oficiais de nodejs.org, SHA-256 conferido, autorizados pelo responsável): os testes de servidor de REM-014 chamam o serviço sem `userId`, e `note()` passava `undefined` ao SQLite; o Node 26 grava NULL, o 22 e o 24 recusam ("cannot be bound to SQLite parameter"). Na API real o usuário sempre existe, mas `note()` passou a converter `undefined` em NULL. Com isso, Node 22.13.0, 24.23.0 e 26.13.1 em modo CI: 287 testes, 285 aprovados, 0 falhas, 2 pulados. Lição registrada: a validação local deste bloco rodou só no Node 26; o mínimo declarado precisa ser exercitado antes de publicar.

**CI de `78f47a3` (run 46657705002):** Ubuntu ×3 aprovados (REM-014 confirmado nos três Nodes); **os dois jobs Windows travaram de novo (REM-001) e foram cancelados pelo limite de 10 min**. O GitHub CLI foi instalado e autenticado pelo responsável nesta etapa, o que permitiu ler os logs.

**REM-001, evidência nova (primeira vez com a falha visível):** nos dois jobs Windows, `tests/claude-github-audit-v030.test.mjs` imprimiu `✖ coexistência: GitHub readonly e Atlas Memory…` com `EBUSY: resource busy or locked, rmdir …tlas-coexist-…` no hook `after`, e o diagnóstico de processo vivo mostrou `TCPServerWrap` (servidor escutando em 127.0.0.1) e dois `PipeWrap` (stdout e stderr do próprio arquivo).

**Causa identificada:** no teste de coexistência, o hook que remove a pasta temporária era registrado **antes** do hook que fecha o servidor. Os hooks `after` rodam na ordem de registro; no Windows, a remoção falha com EBUSY enquanto a pasta do repositório ainda está em uso, o hook lança, o hook seguinte (fechar o servidor) **não roda**, e o servidor mantém o processo do arquivo vivo até o cancelamento. A intermitência vem da corrida: se a pasta já estiver liberada, a remoção passa e nada trava. Mecanismo reproduzido localmente com um teste mínimo (pasta em uso por um processo filho + servidor): o hook 2 não roda e o processo só termina quando é morto; com a ordem corrigida, termina em 4 s.

**Correção (só no teste, nenhum critério alterado):** um único hook fecha o servidor e depois remove a pasta com novas tentativas (`maxRetries`). Localmente o teste passou a levar 2 a 4 s (antes ~1 s): a pasta continua em uso por alguns segundos depois do fechamento do servidor; **o processo que a segura não foi identificado** (hipóteses: o `git cat-file --batch` terminando depois de entregar a resposta ou manutenção automática do Git disparada pelos commits do próprio teste). Os demais testes com remoção em `after` foram conferidos: nenhum registra servidor depois da remoção.

**Estado de REM-001:** causa provável identificada e corrigida; **mantido como risco aberto** até o CI do Windows passar em execuções repetidas.

**Observação:** com Node 22.13.0 local, a suíte completa em modo CI imprimiu `[processo-vivo]` para `tests/v04-memory-git.test.mjs` após 95 s, mas o arquivo terminou. Sozinho ele leva 76 s, todos dentro de testes (um de 32 s e outro de 18 s, de orçamento de tempo): é lentidão sob carga, não recurso preso.

**Validação local depois das correções:** Node 22.13.0 em modo CI, 287 testes, 285 aprovados, 0 falhas, 2 pulados; teste de coexistência aprovado em 22.13.0, 24.23.0 e 26.13.1.

**CI de `5432f79` (run 46661136797):** tentativa 1 e tentativa 2 (reexecução sem mudança de código), **6/6 jobs aprovados em cada**, inclusive Windows · Node 22.13.0 e 24 e "Navegador e smoke · Chrome". Nos quatro logs Windows: coexistência aprovada (0,8 a 1,4 s), 287 testes, 285 aprovados, 0 falhas; nenhum `EBUSY`, nenhum `[processo-vivo]`, nenhum arquivo acima de 60 s. Histórico do Windows desde o início da operação: travou em `4424c6d`, `abbc5b0`, `78f47a3`; passou em `26ccd02` (×2) e `5432f79` (×2). Duas execuções limpas não provam a correção: REM-001 continua aberto.

**Pacote definitivo para a auditoria independente:** [[REVIEW-PACKAGE-V04]] atualizado (commits, runs, reprodução em Node 22/24, medição de gravações); [[REAUDIT-V04]] com REM-001 e REM-014 atualizados e GATE 1 aprovado em `5432f79`; `TEST_REPORT_V04` com as contagens atuais.

**Limpeza:** árvore de `5bff398` e Node portáteis apagados da pasta temporária da sessão (o `node_modules` do worktree, ligado à árvore antiga por junção, foi desligado antes e conferido); bancos temporários da medição removidos.

**Pendências:** GATE 4 (auditoria independente) e GATE 6 (aprovação do merge), do responsável. Riscos abertos: REM-001 (aguarda mais execuções), REM-004 (sem causa), REM-013 (não bloqueante). Sem merge, sem tag, sem v0.5.

**Próximo passo:** auditoria independente a partir de [[REVIEW-PACKAGE-V04]].
