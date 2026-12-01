---
id: IND-AUDIT-V04
title: Auditoria independente final da v0.4
type: audit
status: recorded
authors: [claude-independent-review]
created: 2026-12-01
base_commit: 9e12b6c1f6457e5ec421bd9621f477561fa2370a
audited_commit: 5a43d5a
branch: audit/v0.4-independent-review
related_documents: [REVIEW-PACKAGE-V04, REAUDIT-V04, SEC-REVIEW-V04, CP-V04-REMEDIATION, GH-HOMOLOG-V04, TEST-V04, REPORT-V04, IND-AUDIT-TESTS-V04, CP-IND-AUDIT-V04, HANDOFF-IND-AUDIT-V04]
---

# Auditoria independente final da v0.4

**Natureza e limites da independência.** Esta auditoria foi feita por uma sessão do Claude (Opus 5.5) que **não** participou da implementação, da reauditoria nem da homologação, partindo só do repositório, do PR #10 e dos documentos listados no pedido. É o mesmo fornecedor de modelo do autor: a independência é de sessão e de método (pareceres anteriores tratados como hipóteses, testes de ataque e mutações próprios), **não** de organização. Um revisor humano ou de outro fornecedor continua recomendável antes de qualquer implantação fora da máquina local.

**Objeto.** PR #10, `feature/v0.4-infrastructure`, commit `5a43d5a` (topo da branch em 2026-12-01), sobre a base homologada `9e12b6c`. Worktree isolado `audit/v0.4-independent-review`. Nenhum merge, tag, alteração da `main` ou início da v0.5. Nenhum uso do banco real do usuário (`~/.hermes`): todos os servidores rodaram em pastas temporárias.

## Parecer

**Apto para integração local com ressalvas** (parecer definitivo sobre o PR #10, commit `631874e`, 2026-12-01).

- CI da matriz completa (Ubuntu 22.13/24/26, Windows 22.13/24, Chrome) **aprovado 6/6 em três execuções** do mesmo commit: [46684534610, tentativas 1, 2 e 3](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46684534610). A execução anterior, [46678414268](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46678414268) sobre `411aa21`, falhou no Windows · Node 22.13.0 (REM-001), o que levou à investigação e à correção IND-V04-012.
- Os 16 testes novos da auditoria passaram em todos os jobs, inclusive Linux e Node 22.13.0 e 24.

- Encontrado e corrigido **um defeito alto** de autorização (IND-V04-001: colaborador apagava a rejeição de um item e o concluía sem aceite) e **um médio** (IND-V04-002: colaborador forjava entradas no histórico de decisões e de aceite). Ambos são da mesma classe de REM-009/REM-010: transições e campos não classificados na lista de regras por coleção.
- As mutações independentes mostraram defesas essenciais sem teste (IND-V04-006, média); 11 testes acrescentados, sem mudança de comportamento.
- Não foi encontrada escalada de privilégio entre papéis de gestão (criar usuários, definir papéis, parear ponte, importar, restaurar), acesso entre projetos, corrupção ou perda de dados, nem regressão funcional nas suítes.
- Ressalvas: REM-004 continua aberto; riscos residuais em [[RISKS-V04]]; Default Deny exigido antes de credenciais de agente ([[ADR-V05-001]]); aprovação humana do merge pendente.
- **Não** há prontidão para implantação pública: sem TLS, segundo fator, cifragem em repouso, limites de tentativa persistentes nem proteção contra repetição após reinício na ponte.

## Achados

Gravidade: **Alta** impede uso local seguro do controle afetado; **Média** compromete integridade ou rastreabilidade sem ganho de papel; **Baixa** defesa em profundidade, eficácia de testes ou risco que exige acesso local; **Informativo** sem defeito.

| ID | Gravidade | Tema | Estado |
|---|---|---|---|
| IND-V04-001 | **Alta** | aprovação: rejeição apagada por quem não aprova | **corrigido e verificado** |
| IND-V04-002 | **Média** | histórico de decisão e de aceite forjável | **corrigido e verificado** |
| IND-V04-003 | Baixa | `syncRuns` sem classificação (apagar/reescrever execuções) | **corrigido e verificado** |
| IND-V04-004 | Baixa (evidência) | migração 3 → 4 sem teste sobre banco existente | **teste acrescentado; aprovado sem mudança de código** |
| IND-V04-005 | Informativo | identidade de agente não autentica por HTTP | registrado |
| IND-V04-006 | **Média** (evidência) | 16 de 38 defesas, inclusive criação de usuários, pareamento e isolamento de memória/ponte, desligáveis sem falha de teste | **resolvido com testes** (35/38 detectadas; 3 sobreviventes justificadas) |
| IND-V04-007 | Baixa (eficácia) | harness contava tempo esgotado como mutação morta | **corrigido no harness** |
| IND-V04-008 | Baixa | link físico (hardlink) dentro da raiz expõe arquivo de fora | risco aceito para uso local; impede uso público |
| IND-V04-009 | Baixa | `reset-password` reativa conta desativada sem aviso | registrado |
| IND-V04-010 | Informativo | eventos com natureza de servidor (`sync`, `external_change`) criáveis pela interface | risco residual já declarado (autoria dentro do registro) |
| IND-V04-011 | Baixa | alterar item excluído em paralelo devolve 403 ao colaborador em vez de conflito | registrado |
| IND-V04-012 | **Média** | vazamento de processo: `readBlobs` terminava com o `git cat-file --batch` ainda vivo, prendendo a raiz do repositório no Windows (causa do REM-001) | **corrigido e verificado** |

### IND-V04-001 · Colaborador apaga a rejeição de um item e o conclui sem aceite

- **Gravidade:** Alta. É escalada funcional: um ato reservado a quem aprova (desfazer uma rejeição) feito por quem só escreve.
- **Local:** `server/auth/permissions.mjs`, `requiresApproval`, regra de `nodes` (linha 46 em `5a43d5a`).
- **Pré-condições:** conta com papel `collaborator`; item local executado, sem `requiresReview`, com `approval: 'rejected'` (estado produzido por `decideApproval` → "Rejeitada").
- **Reprodução:** com a versão lida, enviar `update` em `nodes` com `approval: {before: 'rejected', after: 'not_required'}`.
- **Esperado:** 403, como já acontecia a partir de `awaiting` ("Retirar uma exigência de aceite conclui o trabalho sem aceite").
- **Observado em `5a43d5a`:** 200; o item passa a `isComplete() === true` e conta no progresso, enquanto a solicitação selada continua "Rejeitada". A regra só cobria `awaiting → not_required`; `rejected → not_required` e `approved → not_required` passavam.
- **Impacto:** o portão de aprovação humana é contornado; o progresso derivado mente; o único rastro é o registro de alterações.
- **Evidência:** sonda HTTP com servidor temporário e dados fictícios (`rejectedToNotRequired: 200`, `nodeAfter: not_required`); teste de regressão vermelho antes da correção.
- **Correção:** passar a `not_required` a partir de qualquer estado diferente de `not_required` exige quem aprova. `rejected → awaiting` (reenvio) continua com o colaborador.
- **Regressão:** `tests/v04-independent-audit.test.mjs` › IND-V04-001; mutação I37 (desfaz a correção) deve morrer.
- **Risco residual:** a lista de regras continua aberta por padrão para quem escreve; outros campos novos precisam de classificação explícita.

### IND-V04-002 · Histórico de decisões e de aceite forjável por quem escreve

- **Gravidade:** Média (integridade do histórico; sem mudança de estado de aprovação).
- **Local:** `server/auth/permissions.mjs`, `guardHistory` e `requiresApproval`.
- **Pré-condições:** `collaborator` no projeto; solicitação aberta (`Aguardando aprovação`), ou qualquer item local.
- **Reprodução:** (a) acrescentar a `approvals[].history` uma entrada `{by: 'Diretor', from: 'Aguardando aprovação', to: 'Aprovada'}`; (b) criar uma solicitação nova já com essa entrada em `history`; (c) acrescentar entrada a `nodes[].acceptanceHistory`.
- **Esperado:** só `decideApproval` (quem aprova) acrescenta a `history`; só a sincronização do servidor acrescenta a `acceptanceHistory`.
- **Observado:** 200 nos três casos. `guardHistory` impedia apenas **reescrever** o prefixo; acréscimos e criação com histórico pronto eram livres, e o selo de `approvals` só vale depois da decisão.
- **Impacto:** a tela de histórico mostra uma aprovação "do Diretor" que não ocorreu; auditorias que confiem nesse campo erram. O registro `changes` continua com a conta e a origem reais.
- **Correção:** qualquer mudança em `approvals.history` e `nodes.acceptanceHistory`, ou criação com eles não vazios, exige quem aprova.
- **Regressão:** IND-V04-002 (inclui o fluxo normal: solicitação com histórico vazio e decisão do administrador); mutação I36.
- **Risco residual:** o conteúdo das entradas (por exemplo `by: 'Diretor'`) continua sendo texto do cliente, não a conta autenticada (risco 5 de [[SEC-REVIEW-V04]]).

### IND-V04-003 · `syncRuns` sem classificação

- **Gravidade:** Baixa. **Local:** `SEALED` e exclusões em `requiresApproval`.
- **Reprodução:** colaborador altera `added` de uma execução ou a exclui: 200.
- **Correção:** a interface acrescenta (a verificação simulada de `dist/app.mjs` continua funcionando); alterar ou excluir exige quem aprova. A sincronização do servidor (que poda as 100 mais recentes) não passa pelo verificador.
- **Regressão:** IND-V04-003; mutação I38. **Residual:** quem escreve ainda cria registros de execução fictícios (sem efeito sobre dados).

### IND-V04-004 · Migração 3 → 4 sem teste sobre banco existente

- **Gravidade:** Baixa (evidência insuficiente numa defesa de integridade). Nenhum teste abria um banco do esquema 3 **com dados**: os testes de persistência criam bancos novos.
- **Verificação:** banco montado com as migrações 1–3, `user_version = 3`, `workspace` com epoch e revisão, projeto e `sync_state`; aberto pela v0.4: esquema 4, `last_observed` nulo (não inventa leitura), epoch e revisão preservadas, cópia `antes-da-migracao-3` com `user_version = 3`.
- **Resultado:** aprovado **sem** mudança de código. A migração 4 é um `ALTER TABLE ... ADD COLUMN`, sem reescrita de dados nem de origem.

### IND-V04-005 · Identidades de agente não autenticam por HTTP (informativo)

`login` exige `kind === 'human'` e não há emissão de token para `kind: 'agent'`. Logo, `guardAgent` e o resíduo de REM-010 (agente altera sessão em andamento de outro agente) só são alcançáveis por chamada direta a `authorizeChange` nos testes. Não é defeito; é capacidade ainda inexistente. Quando houver credencial de agente, a regra `agentRuns && next → permitido` precisa amarrar a sessão à identidade que a criou.

### IND-V04-012 · Processo Git vivo depois da leitura em lote (causa do REM-001)

- **Gravidade:** Média (estabilidade; sem impacto de segurança). **Local:** `server/git/local.mjs`, `readBlobs`.
- **Pré-condições:** Windows; leitura do vault com objetos Git (`/api/memory/catalog`); carga concorrente na máquina.
- **Reprodução:** sonda que repete o fluxo do teste de coexistência, fecha o servidor e tenta remover a pasta, com a suíte completa rodando em paralelo no Node 22.13.0.
- **Observado:** a promessa resolvia ao terminar de **ler** a saída do `git cat-file --batch`, antes de o processo **sair**. O processo roda com `-C <raiz>`, isto é, com o diretório de trabalho dentro do repositório; enquanto vivo, o Windows recusa remover a pasta (`EBUSY`). Sob carga, a saída demorava 1 a 4 s.
- **Evidência:** com o servidor, **13/25** rodadas encontraram a pasta ocupada (liberada em 1,3 a 3,9 s); controle sem servidor, mesmas operações de repositório e arquivo: **0/25**; com a correção, mesma carga: **0/25**. Teste de regressão vermelho antes (`stats().live` = 1 ao resolver), verde depois.
- **Correção:** `finish` só resolve ou rejeita depois do `close` do processo, com espera limitada a 5 s (o processo é encerrado se não sair). Contador `live` em `stats()` para o teste.
- **Regressão:** `tests/v04-independent-audit.test.mjs` › IND-V04-012.
- **Risco residual:** leituras de um único objeto e demais comandos usam `execFile`, que já só devolve depois do fechamento; nenhum outro processo de longa duração foi encontrado.

### IND-V04-007 · Harness de mutação contava tempo esgotado como morte

`scripts/meta-audit/mutate.mjs` tratava `status !== 0` como "MORTA"; um processo encerrado pelo limite de 240 s tem `status null`. Uma mutação que só deixasse a suíte lenta seria contada como detectada. **Corrigido:** tempo esgotado é registrado como `TEMPO ESGOTADO`. O harness também aceita `MUTATIONS` e `MUTATION_TESTS` para conjuntos alternativos.

### IND-V04-008 · Link físico dentro da raiz autorizada

`server/memory/local.mjs` confere `realpath` dentro da raiz, recusa link simbólico, abre com `O_NOFOLLOW` (fora do Windows) e compara identidade antes e depois. Um **link físico** criado no disco dentro da raiz aponta para o mesmo inode de um arquivo fora dela, com nome inofensivo (`notas.md`), e passa por todas as verificações. Exige escrever na máquina com o usuário do Hermes (já coberto pelo risco 3 de [[SEC-REVIEW-V04]]), mas expõe o conteúdo a contas remotas e observadores do projeto. **Mitigação sugerida para a próxima versão:** recusar `nlink > 1` no modo `local`. Não corrigido aqui por poder recusar arquivos legítimos em alguns sistemas de arquivos; impede implantação pública.

### IND-V04-009 · `reset-password` reativa conta desativada

`resetPassword` grava `disabled_at = NULL`. Quem tem o terminal reativa sem aviso uma conta desativada pelo proprietário. Exige acesso local; registrar no `SECURITY.md` ou exigir confirmação explícita na v0.5.

### IND-V04-010 · Eventos com natureza do servidor criáveis pela interface (informativo)

`events` só exige aprovação para `nature: 'human_decision'`. A interface pode criar eventos `sync`, `external_change` ou `evidence_import` com `by: 'Atlas Connect'`. A verificação simulada (`dist/app.mjs`) cria legitimamente eventos `sync`, por isso não foi restringido. O registro `changes` guarda origem `ui` e a conta real.

### IND-V04-011 · Alteração de item excluído em paralelo devolve 403

Em `applyChanges`, `update` sobre registro inexistente chama `authorize(op, null, null)`, que o verificador trata como exclusão; para `nodes` isso exige quem aprova. O colaborador recebe "exige papel de administrador" em vez do conflito "excluído". Sem ganho de privilégio; mensagem enganosa. Correção sugerida: tratar `update` sem registro como conflito antes da autorização de exclusão.

## Autorização (prioridade máxima)

| Verificação | Método | Resultado |
|---|---|---|
| Escalada por rotas de gestão | leitura de `api.mjs`; mutações I13, I14, I15 | `members` exige administração do projeto; `users`, pareamento, migração, restauração, backup exigem o proprietário |
| Acesso entre projetos | dependência A → item de B (422 pela chave estrangeira composta); `history`, `export`, conflitos multiprojeto; mutações I09, I25, I26 | isolado |
| Autoridade por coleção, registro e campo | inventário das 16 coleções de `COLLECTIONS` contra as regras | **IND-V04-001/002/003**; demais coleções sem regra (`docs`, `links`, `integrations`, `presets`) são conteúdo do colaborador por desenho |
| Registros aprovados | sondas HTTP | selo de `approvals`, `decisions`, `evidence` verificada e `snapshots` confere; itens (`nodes`) aprovados não têm conteúdo selado (título e critérios mudam; o aceite permanece) — consistente com `COUPLED` só para concorrência; anotado como limite de desenho |
| Reaplicação e descarte de conflitos | leitura; REM-009 refeito | só o autor reaplica, sob o próprio papel atual (rebaixamento posterior vale); descarte por qualquer escritor de todos os projetos do envio (resíduo declarado) |
| Visão da autorização × gravação | `applyChanges` | o verificador vê `merged.record`, que é exatamente o gravado; campos em conflito não são gravados (o envio inteiro vira conflito) |
| Histórico | append-only de `events`; prefixo de `history`/`acceptanceHistory` | correto para reescrita; acréscimo era livre (IND-V04-002) |
| Autor efetivo | `changes.user_id` e `origin` definidos pelo servidor | correto; campos de autoria dentro do registro são texto do cliente |
| Checkpoints e sessões de agente | REM-010 refeito | selados; resíduo só alcançável sem login de agente (IND-V04-005) |
| Dados importados do GitHub | `guardExternal`; mutações I01, I05 | conexões, dependências `github`, campos de nó importado, marcos externos, evidências importadas protegidos |
| Caminhos que contornam a verificação | `sync.commit`, `importCi`, `replaceState`, `importProjects` | só o servidor, com entrada controlada: mapeamento só do proprietário, CI só de commit/PR já vinculado, restauração e importação só do proprietário |

**Padrão "permitir para quem escreve".** Continua sendo a principal fonte de risco: as três brechas desta auditoria e as duas da reauditoria são todas de campos ou transições não classificados. Recomendação para a v0.5 (não implementada aqui, por ser mudança arquitetural): inverter para lista de permissões por campo nas coleções `nodes`, `approvals`, `decisions`, `evidence`, `milestones`, com teste que falhe quando um campo novo aparecer na semente sem classificação.

## Persistência e concorrência

| Item | Resultado |
|---|---|
| Atomicidade | `BEGIN IMMEDIATE` por envio; conflito registrado em transação separada, depois do `ROLLBACK`; mutações I16–I18, I35 |
| Concorrência otimista | versão por registro, campos concorrentes pela tabela `changes`, grupos acoplados; M28 |
| Idempotência por `opId` | `operations` por conta; `opId` alheio → 422 (M29) |
| Epoch | envio, sincronização e reaplicação recusados após restauração ou troca de projeto (I16, I19) |
| Migrações | backup antes de migrar; IND-V04-004 |
| Recuperação | `sync_state` "running" → "interrupted" ao abrir; WAL com `synchronous = FULL` |
| Backups e restauração | `VACUUM INTO` + `integrity_check` + versão; restauração guarda o banco anterior (I32) |
| REM-014 | **reproduzido de forma independente na sandbox real, somente leitura**: 3 consultas sem mudança → 0 linhas, 0 nós, 0 eventos, revisão +0 (`docs/evidence/v04-independent-audit/rem014-writes-independent.json`); I20 |
| Respostas parciais | item ausente em resposta não conclusiva vira `stale` com a **última leitura anterior**, nunca a hora desta consulta (`dist/domain/sync.mjs` 141, 257–258) |
| Sincronização × edição/importação/restauração | carga, diferença e gravação síncronas após a consulta; troca de epoch descarta a resposta; importação sem `replace` não muda epoch e não interfere |

## Hermes Local Bridge

Assinatura Ed25519 sobre dispositivo, método, rota, tempo, nonce e hash do corpo; janela de 60 s; nonce único por 2 min; dispositivo revogado recusado e pedidos pendentes liberados; job assinado pelo núcleo com destinatário e validade, conferidos pelo executor, que também confere fonte e projeto **na configuração local** (`binding.projects`), parâmetros e corpo em lista fechada, limites de 16 KiB de pedido e 4 MiB de resposta. Lista de operações sem escrita (inicialização do vault não existe pela ponte).

Riscos confirmados e **não** tratados como prontos para exposição pública:

1. **Repetição após reinício:** nonces (núcleo) e jobs vistos (executor) ficam só em memória. Um `poll` assinado capturado pode ser reenviado dentro de 60 s após reiniciar o núcleo e desviar o próximo job; exige captura do tráfego local.
2. **Chaves em claro:** chave privada do núcleo na tabela `keys` (e, portanto, nos backups) e do dispositivo em `identity.json`.
3. **Taxa:** limite por dispositivo só na fila de jobs (8 pendentes, 120/min); `poll`/`result` autenticados não têm limite próprio; o bloqueio de pareamento é global (10 falhas/min), permitindo negação local.
4. Fontes anunciadas pelo dispositivo valem para todos os dispositivos do proprietário; dois dispositivos com o mesmo nome de fonte competem (prefere o conectado).

## Autenticação e segurança documental

Sessões com hash do token, expiração absoluta (12 h) e ociosa (2 h), revogação individual e em massa, troca de senha revoga as demais; limites de tentativa em memória (5 por usuário em 5 min, 30 globais por minuto); código de configuração com comparação em tempo constante e trava contra configuração concorrente. Ver IND-V04-009.

Arquivos: `safePath` recusa nomes sensíveis e reservados; leitura confere `realpath`, link simbólico, `O_NOFOLLOW`, identidade antes/depois (REM-002 aceita `dev 0` só no Windows); modo estrito lê só objetos Git; filtros Git neutralizados por `-c` com janela residual no modo `local` (CLA-AUD-002 parcial); ocultação por padrões só nas exportações (CLA-AUD-003 parcial). Ver IND-V04-008.

| Risco | Uso local autorizado | Implantação pública |
|---|---|---|
| sem TLS, cookie `Secure`, 2º fator | aceito (loopback, Host/Origin conferidos) | impeditivo |
| cifragem em repouso (banco, backups, chaves) | aceito | impeditivo |
| limites de tentativa em memória | aceito | impeditivo |
| repetição na ponte após reinício | aceito | impeditivo |
| hardlink, filtros Git, padrões de segredo desconhecidos | aceito (exige escrita local) | impeditivo |
| autoria dentro dos registros | aceito (`changes` tem a conta real) | revisar |

## Eficácia dos testes

- Conjunto de mutações do autor (M01–M31) reexecutado: **31/31 detectadas**.
- Conjunto independente (I01–I38): **16 sobreviventes** no início, entre eles I14 (qualquer conta cria usuários), I15 (pareamento), I25 e I26 (memória e ponte de outro projeto). As defesas funcionavam; faltava prova. Com `tests/v04-independent-defenses.test.mjs`: **35/38 detectadas**; I10 (inalcançável), I17 e I27 (equivalentes) justificadas.
- Detalhes, execuções e evidências: [[IND-AUDIT-TESTS-V04]].

## REM-001 e REM-004

- **REM-001 (CI do Windows: travamento e depois `EBUSY`).** Depois da integração, o CI [46678414268](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46678414268) falhou em Windows · Node 22.13.0 com `EBUSY` no teste de coexistência (o Node 24 passou). Investigação direcionada:
  - **Causa confirmada (por intervenção e controle):** processo `git cat-file --batch` ainda vivo depois da leitura, com o diretório de trabalho na pasta (IND-V04-012). Não foi observado diretamente por uma ferramenta de handles: a listagem de processos leva cerca de 1 s e o processo já tinha saído; a atribuição vem do controle sem servidor (0/25) e do efeito da correção (13/25 → 0/25).
  - **Causa confirmada do sintoma rápido:** no Node 22.13.0 do Windows, `rmSync` **ignora `maxRetries`** em `EBUSY` e falha em 3 ms; `fs/promises.rm` com as mesmas opções repete e remove em cerca de 2,9 s; no Node 26 os dois repetem (sonda com processo filho cujo diretório de trabalho está na pasta). Por isso o teste falhava em 1,1 s só no 22.13.
  - **Mitigação no teste:** a limpeza da coexistência passou a `await rm(..., {maxRetries: 50, retryDelay: 100})`, instrumentada (registra quando passa de 1 s) e sem suprimir erro.
  - **Hipótese não confirmada:** os travamentos antigos (antes de `5432f79`) eram o mesmo `EBUSY` com o hook lançando antes de fechar o servidor, como já sugeria a reauditoria; não há log para confirmar todos.
  - **Estado: corrigido, com causa confirmada.** Local (Node 22.13.0): coexistência 20/20 isolada e 20/20 sob carga, nenhuma limpeza acima de 1 s. CI sobre `631874e`: três execuções 6/6; nos seis jobs Windows, coexistência entre 0,76 e 1,30 s, nenhum `EBUSY`, nenhuma limpeza acima de 1 s. A classificação se apoia na causa confirmada por intervenção, não só na ausência de recorrência; o acompanhamento continua (a limpeza instrumentada registra qualquer demora).
- **REM-004 (falha intermitente do primeiro acesso): aberto.** Sem causa identificada; não reproduzido em 1 execução local e 3 do CI (37/37 cada). A ausência de recorrência não o resolve; a instrumentação existente captura a próxima ocorrência.

## GitHub

Os 20 cenários da sandbox têm evidência real versionada, sem token nem login. A preparação usou credencial administrativa do GitHub CLI; o Hermes, a credencial própria de leitura (`read:project`, PAT clássico). Os scripts de homologação recusam qualquer escrita antes do envio. Reproduzido aqui apenas o cenário 20 (REM-014), somente leitura, banco temporário. Limites mantidos: responsáveis > 20, campos > 50, iteração, Project de organização, token fine-grained em repositório privado (REM-005), arquivados indistinguíveis de removidos (REM-013).

## Riscos aceitos

Os da tabela de segurança documental para uso local, consolidados em [[RISKS-V04]]; REM-004 aberto; REM-013; IND-V04-005, 008 a 011; padrão "permitir para quem escreve" com lista de regras por coleção.

## Condições para o merge

1. Levar as correções ao PR #10 e obter o CI completo: **cumprido** (`631874e`, três execuções 6/6).
2. Aprovação explícita do responsável (GATE 6). Sem merge automático e sem tag.
3. Aceitar REM-004 como risco aberto, não bloqueante.
4. Manter a orientação de não expor o servidor nem a ponte fora do loopback ([[RISKS-V04]]).
5. Na v0.5, cumprir [[ADR-V05-001]] antes de habilitar credenciais reais de agentes.
