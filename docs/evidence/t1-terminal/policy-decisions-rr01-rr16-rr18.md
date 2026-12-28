# T1 Terminal — Dossiês de decisão de política (RR-01, RR-16, RR-18)

## Decisões aprovadas por Pedro em 24/12/2026 (Ordem Executiva v0.0.6, §3)

Esta seção é posterior aos dossiês. Tudo abaixo do marcador "Registro original" é o texto anterior, preservado sem alteração, inclusive a frase de que nenhuma decisão tinha sido tomada.

| Decisão | Conteúdo aprovado | Implementação ou confirmação | Evidência em `20706d6826` |
|---|---|---|---|
| **`A1=c`** (`RR-01`) | Confirmação obrigatória para desregistro potencialmente destrutivo; `index === HEAD` não basta; operações comprovadamente seguras continuam automáticas | `275e555688`, `66540a9f01`, `09eb7ef6c2`, `109c90aac1`, `20706d6826` | Relatório §1, §2 e §5.2 (`exec-validation-report.md`, não publicado) |
| **`A2=a`** (`RR-16`) | Junction/symlink fail-closed; sem remoção nativa de alias; documentar o procedimento manual | Comportamento já existente, preservado | Procedimento manual, §6 (`exec-validation-report.md`, não publicado) |
| **`A3=a`** (`RR-18`) | Setup em filho PowerShell `-NoProfile -NonInteractive`; validar 5.1 e 7; prompts nativos externos são risco distinto | Código já existente, validado no CI com PS 5.1.26100 e `pwsh` 7.6.11 (`setup-conpty` 32/32, `setup-runner` 41/41) | Relatório §2.3 e §7 (`exec-validation-report.md`, não publicado) |

---

## Registro original

- **Data:** 2026-12-24
- **Autor dos dossiês:** `MT-POL` (`claudeAgent` / `claude-opus-5-6`, `effort: medium`), somente leitura: T1 Terminal Dossies formais de decisao de politica RR-01, RR-16 e RR-... (thread local, não pública)
- **Estado:** **nenhuma decisão foi tomada.** `RR-01`, `RR-16` e `RR-18` aguardam Pedro. As recomendações abaixo são técnicas e não valem como aceite.

## Nota de validade sobre o candidato atual

Os dossiês foram escritos sobre `t1/remediation/t1-candidate` em `90d218f8a7`. O candidato atual é `06b98575c9efbb753aa2fe0ca84beb68ad43b687`. Conferido por `git diff --stat 90d218f8a7..06b98575c9`: o delta altera **somente** `apps/server/src/process/SpawnWorker.ts`, `apps/server/src/process/spawn.raw.cjs` e `apps/server/src/process/SpawnWorker.test.ts`. Nenhum arquivo citado em `RR-01`, `RR-16` ou `RR-18` foi tocado. Onde o texto diz "sem alterar `90d218f8a7`", leia "sem alterar, para estas três políticas, o código que hoje está em `06b98575c9`".

As referências a arquivo e linha são do autor e não foram reconferidas uma a uma na consolidação.

---

## Reprodução integral

## Dossiês de Decisão de Política: T1 §7 (`RR-01`, `RR-16`, `RR-18`)

**Base:** `t1/remediation/t1-candidate` @ `90d218f8a7`, somente leitura. Nenhum arquivo foi criado ou alterado, e não rodei as suítes.

## Quadro de decisão

| ID | Recomendação para T1 | Muda código em T1? | Depois de T1 |
|---|---|---|---|
| **RR-01** | **Aceitar**, com o risco reescrito: ele é maior do que o registrado | Não | Preservar submódulos, HEAD destacado e operações Git em curso (prioridade 1) |
| **RR-16** | **Aceitar** a recusa fail-closed | Não | Orientar o uso de `worktreeLayout.remove`; remoção nativa do alias só se houver demanda |
| **RR-18** | **Aceitar**, condicionado a rodar `pwsh` 7 no CI e a documentar | Não | Unificar os pontos de entrada; avaliar opt-in de `$PROFILE` |

**Quatro fatos que o registro atual não traz e que afetam a decisão:**
1. **RR-01:** `index === HEAD` não protege commits guardados só no diretório administrativo do worktree (submódulos, HEAD destacado, rebase em curso). O registro cita apenas alterações unstaged/untracked.
2. **RR-16:** a limpeza automática de armazenamento já recusava symlinks em `40c2f88`. A perda real é na remoção pedida pelo usuário ou pela API.
3. **RR-18:** o isolamento só vale quando há observação de conclusão. Worktrees criados por PR ou via MCP ainda executam o comando cru no terminal.
4. **RR-18:** `-NonInteractive` bloqueia `Read-Host`, mas não prompts de programas nativos. Um setup ainda pode travar.

---

## Dossiê 1: `RR-01`, desregistro de worktree ausente com `index === HEAD`

### 1. Contrato proposto

**Comportamento**
- **Classificação** (`worktreeGuard.ts:52-69`):
  - `present`: o caminho é um diretório.
  - `inaccessible`: é link ou outro tipo, o pai falha ou não é diretório, ou a sondagem passa de 5 s.
  - `absent-confirmed`: o caminho não existe **e** o pai é listável sem essa entrada.
- **Liberação** (`release`, `:154-239`): só desregistra o alvo nomeado, nunca faz prune global. Recusa se houver:
  - o cwd ativo dentro do alvo (`:159`);
  - `locked` ou `index.lock` (`:181-183`);
  - `index` que não seja arquivo comum (`:184`);
  - `index` diferente de `HEAD`, via `diff-index --cached --quiet HEAD`, operação `checkMissingIndex` (`:187-200`).
- **Revalidação** antes do `git worktree remove`: estado, registro e locks (`:214-220`).
- **Limpeza de sobras** (`storageCleanup.ts`):
  - `noteLeftover` só registra ausência confirmada, sem locks e com índice limpo (`:1463-1521`).
  - `removeLeftover` delega ao guard quando há metadados Git vivos (`:1535-1542`). Só apaga diretamente o que `hasLiveGitMetadata` (`:1431-1452`) não reconhece como vivo; em erro, assume que está vivo.

**Invariantes garantidos**
- Worktrees irmãos não são afetados.
- Conteúdo staged diferente do `HEAD` é preservado.
- Ausência duvidosa não autoriza remoção.
- Os arquivos do checkout ausente não são tocados.

**Fronteira aceita**
- "Ausente" significa "não está neste caminho", não "foi excluído". Pasta renomeada, movida ou em volume desmontado pode ser desregistrada.
- O fluxo pode ser automático, sem confirmação humana:
  - preparação de PR (`GitManager.ts:4720-4765`);
  - restauração de worktree (`restoreMissingWorktree.ts:225`);
  - rollback de checkpoint (`CheckpointRollbackService.ts:331`, `:361`);
  - remoção de task folder (`TaskFolders.ts:1128-1142`).

### 2. Alternativas e consequências

| Opção | Custo | UX e compatibilidade |
|---|---|---|
| **A. Manter o contrato atual** | Zero | Recuperação automática fluida. Mantém os riscos da seção 3. |
| **B. Ampliar a prova de segurança:** recusar também se houver `modules/`, rebase/merge/cherry-pick/bisect em curso, ou `HEAD` destacado com commit inalcançável por refs | Baixo: checagens em `release` e `noteLeftover`, mais testes | Quase invisível no uso comum. Mais recusas em projetos com submódulos. |
| **C. Exigir confirmação explícita em todo desregistro de ausente** | Médio/alto: contrato, UI, API/MCP e fluxos sem usuário presente | Mais seguro, mas interrompe retomada de threads e PRs quando a pasta foi apagada de propósito. |

Gravar a identidade do volume na criação ajudaria no caso de volumes, mas não detecta rename no mesmo volume. É complemento de T2, não substituto de B.

### 3. Riscos de segurança e perda de dados

| Cenário | Efeito | Gravidade |
|---|---|---|
| `C:\wt\feat` renomeado no Explorer, com edições unstaged/untracked | Os arquivos ficam no disco, mas o `.git` da pasta aponta para metadados removidos. O Git deixa de funcionar ali, e `git worktree repair` não resolve porque o registro sumiu. | Média, recuperável manualmente |
| **Submódulo com commits não publicados** | O repositório do submódulo fica em `.git/worktrees/<id>/modules` e é apagado junto. | **Alta, possível perda definitiva** |
| **HEAD destacado com commits próprios** | `index === HEAD` passa. O `HEAD` e o reflog do worktree somem, e os commits ficam sujeitos a `gc`. | **Alta, recuperável só até o `gc`** |
| **Rebase parado com índice limpo** | Perdem-se a lista de passos e um eventual autostash. | Média/alta |
| Disco montado em `C:\wt`, desmontado com a pasta-base ainda listável | `C:\wt\feat` vira `absent-confirmed`. Uma recriação pode gravar no volume de baixo, e a remontagem depois a encobre. | Média/alta |
| Volume montado **no próprio** `C:\wt\feat` e desmontado, restando a pasta vazia | O estado é `present`, então a remoção normal recusa. Com `forRecreation`, a pasta vazia conta como sobra (`:14-28`, `:176-179`) e pode ser removida e recriada. | Média |
| Letra `Z:` ausente ou pai com `EACCES` | `inaccessible`, recusado. | Coberto pelo contrato |

**Origem dos riscos altos**
- No [fonte do Git](https://github.com/git/git/blob/master/builtin/worktree.c), `remove_worktree` só chama `check_clean_worktree`, que valida submódulos, quando a pasta existe. Com ela ausente, apaga direto o diretório administrativo.
- O T3 checa `modules` no caminho presente sem `force` (`worktreeRemoval.ts:260-273`), mas não no ausente.
- São conclusões de leitura de código; não as reproduzi.

**Não são regressão de T1.** O baseline chamava um prune global, sem checagem de índice, e portanto era mais permissivo.

### 4. Testes necessários

**Para A**
- Caracterizar rename com índice limpo e arquivos unstaged/untracked: registro removido e bytes intactos.
- Manter verdes os testes de índice staged, pai inacessível, `EACCES` (hoje simulado), locks e irmãos offline (`GitVcsDriverCore.r01.test.ts`).
- Desmontagem real com VHD, nos casos "pai montado" e "folha montada", com e sem `forRecreation`.

**Para B**
- Recusa com submódulo contendo commit local, HEAD destacado inalcançável e rebase parado com autostash.
- Aceite com HEAD destacado já contido em um branch.
- Mesma matriz passando por `noteLeftover` e `removeLeftover`.
- Worktree comum realmente apagado continua sendo liberado e recriado.

### 5. Recomendação fundamentada

**T1: aceitar A.** O candidato melhora estritamente o baseline e protege o conteúdo staged. Exigir confirmação sempre (C) prejudicaria o caso mais comum, a pasta apagada de propósito.

**Condição documental:** ampliar o texto de `RR-01` com submódulos, HEAD destacado e operações em curso. Aceitar o texto atual seria aceitar um risco subdescrito.

**Pós-T1, prioridade 1: opção B**, antes de ampliar automação em projetos com submódulos. **T2:** identidade de volume.

**Quando antecipar B para T1:** se Pedro usa hoje submódulos com commits locais ou worktrees em HEAD destacado. O custo é reabrir a revisão do candidato.

> **Texto para deliberação:** "Aceito que T1 desregistre worktree com ausência confirmada e índice igual ao HEAD, ciente de que metadados exclusivos do worktree podem ser perdidos. A opção B é a primeira correção pós-T1."

---

## Dossiê 2: `RR-16`, junction/symlink como `inaccessible`

### 1. Contrato proposto

**Comportamento**
- `lstat` não segue o link. Se a folha não for diretório comum, o estado é `inaccessible` (`worktreeGuard.ts:47-55`).
- `removeWorktree` recusa antes de qualquer exclusão, inclusive com `force` (`GitVcsDriverCore.ts:11681-11683`).
- `TaskFolders.remove` devolve o item em `kept` com o motivo (`TaskFolders.ts:1149-1165`). `removeWorktree` do serviço transforma isso em erro visível (`:1940-1945`).
- O teste `TaskFolders.test.ts:501-509` passou de `kept = []` para `kept = [projectPath]` e confirma branch e metadados intactos. O teste então remove alias e checkout separadamente.

**Fronteiras**
- A regra vale para a **folha**. Pai acessado por junction continua aceito (`worktreeGuard.ts:116-125`).
- Links **dentro** de um worktree comum, como os de `node_modules`, não são afetados por essa classificação.
- Volume montado em pasta não é tratado como junction: o [libuv](https://github.com/libuv/libuv/blob/v1.x/src/win/fs.c) só considera link o alvo no formato `<letra>:\`.
- A limpeza automática já recusava esse caso no baseline, com "worktree is a symbolic link" (`storageCleanup.ts:1652-1656`).

**Invariante garantido:** o driver nunca exclui um checkout através de um alias.

### 2. Alternativas e consequências

| Opção | Custo | UX e compatibilidade |
|---|---|---|
| **A. Manter a recusa** | Zero | Regressão funcional para layouts com alias sem comando `remove`: exige limpeza manual. |
| **A+. Recusa com teardown do projeto** via `worktreeLayout.remove`, que já roda antes do Git (`TaskFolders.ts:1086-1124`) | Baixo: documentação, exemplo Windows e teste | Restaura a automação para quem criou o layout. O comando exige aprovação. |
| **B. Remoção nativa segura:** resolver o alvo, validar registro e estado, remover o checkout real e desvincular só o alias | Médio/alto: identidade NTFS, concorrência e falha parcial | Melhor UX. Abre nova superfície destrutiva. |

Voltar ao comportamento anterior não é recomendável: reabriria a exclusão através do alias.

### 3. Riscos de segurança e perda de dados

**Se a recusa for removida**
- **Alvo trocado:** `C:\tasks\feat` é redirecionado para outro worktree entre a inspeção e a exclusão. O T3 apagaria o checkout errado.
- **Alvo compartilhado:** dois aliases apontam para `D:\wt\feat`. Remover uma tarefa destrói o checkout da outra.
- **Fora da área gerenciada:** criar junction normalmente não exige privilégio de administrador, então um script comum pode apontar para qualquer pasta local acessível.

**Se a recusa for mantida**
- Não há perda direta de dados, mas sobram disco ocupado e branch presa ao checkout.
- **Órfão silencioso:** se o usuário apagar só o alias, a próxima remoção vê um caminho ausente e normalmente sem registro próprio, e retorna sucesso (`worktreeGuard.ts:213`). O checkout real continua registrado, mas o T3 pode esquecer a task folder.
- **Limpeza manual incorreta:** exclusão recursiva por ferramenta que siga a junction pode apagar o alvo.

**Procedimento manual seguro**
1. Anotar o destino da junction.
2. Remover só o link com `cmd /c rmdir "<alias>"`, **sem `/s`**.
3. Executar `git worktree remove -- "<checkout real>"`, sem `--force`.

### 4. Testes necessários

**Para A/A+**
- Manter `TaskFolders.test.ts:501-509` e o teste do driver "never deletes the checkout through a junction".
- Cobrir junction e symlink de diretório, com alvo limpo, sujo, inexistente e em outro volume.
- `worktreeLayout.remove` que desfaz alias e checkout: `kept = []` e nenhum registro restante.
- Comando `remove` recusado ou com falha: checkout preservado e motivo visível.
- Caracterizar o órfão quando só o alias é apagado.

**Para B, adicionalmente**
- Troca do alvo entre inspeção e remoção.
- Dois aliases para o mesmo checkout.
- Alvo em outro repositório ou no checkout principal.
- Falha entre remover o checkout e o alias, seguida de nova tentativa.

### 5. Recomendação fundamentada

**T1: aceitar A.** O custo é inconveniência recuperável; o erro oposto é apagar o checkout errado. O impacto se limita a layouts personalizados com alias na folha.

**Condição documental:** registrar como **mudança incompatível conhecida**, com o procedimento manual acima.

**Pós-T1:** entregar A+, com mensagem que diga "o caminho é um link". A atual fala em volume, lock e staged changes (`worktreeGuard.ts:40-43`) e não ajuda aqui. **T2:** considerar B apenas com demanda real.

> **Texto para deliberação:** "Aceito que T1 não remova worktrees cujo caminho final seja junction ou symlink. A limpeza cabe ao dono do layout, por `worktreeLayout.remove` ou manualmente."

---

## Dossiê 3: `RR-18`, setup PowerShell em processo filho isolado

### 1. Contrato proposto

**Comportamento** (`ProjectSetupScriptRunner.ts:301-331`)
- O script vai em base64 para um `.ps1` temporário UTF-8 com BOM (`:308-317`).
- Roda no **mesmo executável** PowerShell do terminal, com `-NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File` (`:314-319`).
- O pai captura o código de saída, apaga o temporário em `finally` e emite o sentinela (`:320-327`).

**Invariantes, na execução observada**
- `exit N` encerra o filho, não o terminal pai.
- Término anormal antes do sentinela resulta em `null`, nunca em falso zero.
- Funções, aliases, `cd` e `$env:` do script não vazam para o pai.

**Fronteiras**

| Tema | Comportamento real |
|---|---|
| `$PROFILE` | O filho não o carrega. O **pai carrega** (`terminal/Manager.ts:803-804`), então variáveis de ambiente definidas nele, como `PATH`, são herdadas. Funções e aliases não. |
| Diretório | O filho herda o diretório do pai. Um `Set-Location` no perfil pode desviar o setup. |
| Prompts | `Read-Host` falha: confirmei erro e código 1 no PS 5.1. Programas nativos ainda leem stdin, também confirmado, e podem esperar indefinidamente. |
| Persistência | Impacto pequeno: após sucesso, o T3 tenta fechar o terminal ocioso (`:797-801`). A diferença aparece sobretudo após falha. |
| Outros shells | POSIX também isola em subshell (`:268`). O Nushell usa filho, mas com `--login` (`:342`). |

**Inconsistência de cobertura:** o wrapper só é aplicado com `observeCompletion` (`:696-705`).

| Ponto de entrada | Isolado? |
|---|---|
| Retomada de turno (`ProviderTurnStartService.ts:1473`) | Sim |
| Settlement (`ThreadSettlementService.ts:947`) | Sim |
| Lançamento com worktree novo ou reutilizado (`ThreadLaunchService.ts:716`, `:1246`) | Sim |
| Preparação de PR (`GitManager.ts:4410-4414`) | **Não** |
| Criação via MCP (`WorktreeMcpService.ts:451-464`) | **Não** |

O mesmo script pode, portanto, funcionar por um caminho e falhar por outro.

### 2. Alternativas e consequências

| Opção | Custo | UX e compatibilidade |
|---|---|---|
| **A. Manter o filho isolado** | Zero em código; documentação | Determinístico. Quebra scripts que dependem de função ou alias do perfil, ou de `Read-Host`. |
| **B. Isolado por padrão, com opt-in por script para carregar `$PROFILE`** | Médio: schema, UI, runner e testes | Preserva compatibilidade com escolha explícita. Reintroduz variação entre máquinas. |
| **C. Voltar à execução no terminal pai** | Médio: exigiria outra solução para `exit N` | Recupera perfil e prompts. Reabre o defeito S1, em que `exit 0` e `exit 5` eliminavam o sentinela. |

### 3. Riscos de segurança e perda de dados

- **Não é sandbox.** O filho tem as mesmas permissões e o mesmo ambiente do usuário. Um script malicioso ou errado pode apagar dados.
- **`ExecutionPolicy Bypass`** ignora preferências locais como `RemoteSigned`. Uma GPO tem precedência, e `AllSigned` deve bloquear o arquivo; não foi testado.
- **Temporário residual:** se o terminal for morto, o `finally` pode não rodar e o `.ps1` fica em `%TEMP%`. Base64 não protege segredos embutidos no script.
- **Falso positivo de antivírus/EDR:** base64, `.ps1` temporário e `Bypass` formam um padrão suspeito em máquinas corporativas.
- **Setup parcial:** um `Read-Host` no meio falha depois de etapas já executadas. Scripts devem ser idempotentes.
- **Travamento:** `git`, `ssh` ou `npm` podem pedir credenciais e deixar o setup pendente.
- **Diretório errado:** um perfil com `Set-Location D:\outro` combinado a comando destrutivo relativo atinge a pasta errada. O risco existe também no caminho sem isolamento.

### 4. Testes necessários

**Para A**
- Manter a matriz ConPTY do PS 5.1. O registro de T1.3 mostra 16/16 verdes.
- **Executar os 16 cenários de `pwsh` 7, hoje `NOT_RUN`.** O T3 prefere `pwsh.exe` quando disponível (`Manager.ts:738-741`, `:912`), logo é o caminho principal em muitas máquinas.
- Perfil com função, alias, `$env:` e `Set-Location`, afirmando o que é ou não herdado.
- `Read-Host` retorna código diferente de zero sem travar.
- Programa nativo aguardando entrada: definir timeout ou cancelamento e provar que não há falso sucesso.
- Após falha, `cd` e `$env:` do script não aparecem no pai.
- Morte do terminal: verificar resíduo `t3-setup-*.ps1`.
- GPO `AllSigned`: falha clara, nunca código zero.

**Para a unificação e B**
- Mesmo script com mesmo resultado pelos cinco pontos de entrada.
- Opt-in desligado por padrão; perfil com erro ou `exit` não elimina o sentinela.

### 5. Recomendação fundamentada

**T1: aceitar A.** Corrige um defeito S1 e aproxima o Windows do isolamento já usado em POSIX. A perda de `cd` e `$env:` tem pouco efeito prático.

**Condições para homologar**
1. Executar `pwsh` 7 no CI Windows. Sem isso, declarar o suporte homologado apenas para PS 5.1.
2. Documentar que o setup deve ser autossuficiente, não interativo e idempotente. Funções do perfil devem virar módulo ou script do repositório.
3. Registrar que PR e MCP ainda não usam o isolamento.

**Pós-T1, nesta ordem**
1. Unificar os pontos de entrada.
2. Fixar o diretório do filho no worktree.
3. Tratar prompts nativos e temporários órfãos.

**T2:** opção B, se houver demanda.

> **Texto para deliberação:** "Aceito que o setup PowerShell observado rode em processo filho sem perfil e sem prompts do PowerShell, sujeito à validação em `pwsh` 7. O isolamento não é sandbox e ainda não cobre PR e MCP."

---

## Deliberação solicitada a Pedro

1. **RR-01:** aceitar A com o risco ampliado, ou antecipar B para T1?
2. **RR-16:** aceitar a recusa como mudança incompatível conhecida?
3. **RR-18:** aceitar o isolamento e exigir `pwsh` 7 no CI, ou homologar só PS 5.1?

**Minha recomendação é aceitar as três sem alterar `90d218f8a7`.** A única que pode justificar reabrir o candidato é a RR-01, e só se submódulos com commits locais ou HEAD destacado fizerem parte do uso atual.

---

> **Cópia publicada e sanitizada.** 1 identificador(es) mascarado(s) e 3 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
