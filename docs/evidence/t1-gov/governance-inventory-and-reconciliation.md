# T1-GOV — Inventário de governança e reconciliação (Onda 1)

- **Data:** 2026-12-25
- **Branch:** `t1-gov/transition-readiness`, base `38a5eff5b07f7bcb814a58d28287013e4eb61a2c`
- **Estado:** T1 = `HOMOLOGADA`; T2 = `BLOQUEADA`.
- **Natureza:** inventário e propostas. **Não aceita ADR, não autoriza T2, merge, push, release nem mudança remota.**
- **Placeholders:** `<HOME>`, `<WORKSPACE_ROOT>`, `<HERMES_T13_ROOT>`, `<LOCAL_HOST>`.

## 1. Fatos verificados na Onda 0

Coletados na Onda 0 e repassados a esta onda. Não foram medidos de novo aqui, salvo onde a seção 2 indica.

| Item | Fato |
|---|---|
| Disco | C: com `90.99 GiB` livres |
| Memória | RAM livre `~385.8 MiB / 3974.2 MiB` (notebook de 4 GiB: operar em série) |
| Instalador | `msiexec.exe` PID=[PID oculto], ParentPID=[PID oculto], Created=`[data local oculta]`, Cmd=`''` (serviço elevado SYSTEM); `msiserver` `Status=Running StartType=Manual`. Preservado, sem encerramento |
| `hermes-t1\repo` | `hermes/t1-baseline` = `40c2f88e9d3b7fdb0d60d64d1825a09b99f99009`, limpo. Remotes: `origin = PedroPereira123/hermes-code.git`, `upstream = pingdotgg/t3code.git` |
| `<HERMES_T13_ROOT>/repo` | `t1/remediation/t1-candidate` = `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2`, limpo. Remotes: `origin` (clone local `<HOME>/hermes-t1/repo`), `github` (`PedroPereira123/hermes-code.git`), `upstream` (`pingdotgg/t3code.git`, push `DISABLED`) |
| `<HERMES_T13_ROOT>/t2-worktree` | `t2/hermes-core` = `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2`, limpo, sem `pnpm install`, sem arquivos de T2 |
| `Projeto-Hermes`, worktree desta missão | `t1-gov/transition-readiness`, criada em `38a5eff5b0`; `t1/remediation/t1-homologation-dossier` congelada em `38a5eff5b07f7bcb814a58d28287013e4eb61a2c` |
| `Projeto-Hermes`, checkout principal | `main` = `2c7aa63a7fa3697c60e9c9ad4c654300f21ac982`; 8 arquivos de governança não rastreados e `.cursor/`, preservados |
| `Projeto-Hermes-pr19` | HEAD destacado em `96e80ecb86815a5e7e5d1e8bc90f1905b6b24f76`; 6 arquivos modificados sem commit (`+94/-4`), preservados |
| T3, leitura estática em `b7bcf3bfe4` | `BUILD_MIGRATION_HEAD = 181` (`181_RefreshEscapeSearchText`) em `Migrations.ts`; `Sqlite.ts`, `DatabaseMaintenance.ts`, `initializeV2Database.ts` e `databaseMigrationHead.ts` operam só sobre `statev2.sqlite` e `state.sqlite` e ignoram um `hermes.sqlite` irmão |
| `server/auth/permission-table.mjs` (standalone) | 18 coleções, 36 CRUD, 268 campos, 244 transições, 23 travas, 8 coleções de autoria, 5 papéis (`owner`, `admin`, `collaborator`, `observer`, `agent`) |
| Golden tests do standalone | 64/64 PASS em Node `v26.15.1`: `domain.test.mjs` (23), `operations-v021.test.mjs` (12), `sync-v021.test.mjs` (26), `v03-context.test.mjs` (3) |

A leitura estática de `hermes.sqlite` é indício a favor do ensaio `HC3-E4`, **não** o substitui: `HC3-E4` segue `NOT_RUN`.

## 2. Conferências feitas nesta onda (somente leitura)

| Conferência | Resultado em 2026-12-25 |
|---|---|
| PR #19 (GitHub) | `OPEN`, não é rascunho, `MERGEABLE`, head `96e80ecb86815a5e7e5d1e8bc90f1905b6b24f76`, base `2c7aa63a7fa3697c60e9c9ad4c654300f21ac982` |
| Issue #15 (GitHub) | `OPEN` ("B2 · Agent Core e modo portátil (v0.5)") |
| Patch RS1–RS5 contra `96e80ec` | aplica sem conflito (`git apply --cached --check` em índice descartável) |
| Golden tests (os quatro arquivos acima) | 64 pass, 0 fail |

## 3. Reconciliação do frontmatter de `AUDIT-ARCH-HERMES-T3`

Em `vault/06 - Audits/AUDITORIA_ARQUITETURA_HERMES_T3.md`, só o frontmatter mudou:

```yaml
related_documents: [ADR-V05-001, ADR-V05-002, ADR-V05-003]
external_branch_references: ["INDEPENDENT_REAUDIT4_V05_B2 (PR #19 / 96e80ec e audit/v0.5-b2-reaudit4 / 163e75a, arquivo sem frontmatter id)"]
```

Motivo: `INDEPENDENT_REAUDIT4_V05_B2.md` existe apenas em `96e80ec` e `163e75a` e não tem `id:` no frontmatter. `scripts/meta-audit/vault-links.mjs` acusava a referência como quebrada, e continuaria acusando mesmo após o merge do PR #19. O script não foi alterado e o arquivo não foi importado.

## 4. Riscos residuais

### 4.1 T1

Descrições de `docs/evidence/t1-3/residual-risks.md` (`RR-01..RR-21`, 2026-12-24). Situação posterior só quando registrada em `docs/evidence/t1-terminal/s1-traceability-matrix.md`, `vault/06 - Audits/DOSSIE_HOMOLOGACAO_T1.md` ou `vault/06 - Audits/PARECER_T1_4.md`. A matriz terminal §6 classifica apenas um subconjunto; "sem registro posterior" não significa encerrado nem aberto.

| ID | Risco (resumo da origem) | Situação posterior registrada |
|---|---|---|
| `RR-01` | Rename de worktree com índice igual ao `HEAD` pode ser desregistrado | `A1=c`: exige confirmação; confirmada, a ação continua destrutiva |
| `RR-02` | `SIGKILL` com escritas concorrentes em voo não provava corte de escrita no servidor | Demonstrado (3/3 CI e local), com limite: não é corte exato de syscall |
| `RR-03` | Stop do `t3.exe` (`S-A`) escalava para `SIGKILL` | `PASS` na T1.4; sobram `T14-R1..R3` |
| `RR-04` | Build nativo Rust bloqueado; sem assinatura | Build nativo feito no CI (B2); assinatura segue pendente (T6) |
| `RR-05` | PowerShell 7 ausente, testes `NOT_RUN` | §11 item 5 atendido (`pwsh` 7.6.11) |
| `RR-06` | `schtasks /Create` real não executado | Ciclo completo em runner descartável, sem reboot |
| `RR-07` | NSIS, auto-update e LLM autenticado `NOT_RUN` | NSIS e 1 turno real feitos (B4 sem Electron); auto-update sem registro posterior |
| `RR-08` | `checkMissingIndex` depende de `--cached` junto a `--work-tree=cwd` | Sem registro posterior |
| `RR-09` | Share SMB morto pode atrasar até 10 s (mitigado) | Sem registro posterior |
| `RR-10` | `exists` em `TaskFolders.ts` converte erro em `false` | Sem registro posterior |
| `RR-11` | Casos reais de Windows não exercitados (unidade desmontada, ACL, GPO) | Sem registro posterior |
| `RR-12` | Suítes e typecheck/lint no Windows incompletos | Limite mantido: A/B de 17 arquivos, não a suíte inteira |
| `RR-13` | `npm test` do Atlas falhava sem a dependência `yaml` na worktree documental | Sem registro posterior |
| `RR-14` | `.ps1` temporário órfão e detalhes de higiene no setup runner (S3) | Sem registro posterior |
| `RR-15` | `/tmp/nul` vazio criado por auditoria (S3) | Sem registro posterior |
| `RR-16` | Junction/symlink deixou de ser removida automaticamente | `A2=a`: aceito e documentado; limpeza manual |
| `RR-17` | `removeWorktree` recusa caminho quando a pasta-pai foi apagada | Sem registro posterior |
| `RR-18` | Setup isolado (`-NoProfile -NonInteractive`) sem `$PROFILE`, prompts ou persistência de `cd`/`$env:` | `A3=a`: risco aceito |
| `RR-19` | Visibilidade da conta Codex do host em home novo | Fechado em `b7bcf3bfe4`, modo opt-in |
| `RR-20` | UNC inacessível pode recusar operações (fail-closed) | Residual, não retestado |
| `RR-21` | Metadado parcial sem `gitdir` reaparece como falha (fail-closed) | Residual |
| `T14-R1` | Meta experimental de stop abaixo de 2 s não atingida (2554–3570 ms) | Contrato de 5 s atendido |
| `T14-R2` | Prazo de 5 s sem teste próprio | Residual |
| `T14-R3` | `CreateProcess` acima de 500 ms pode escapar | Residual |

Outros limites registrados: `A3=a` (prompts nativos externos; entrypoints PR/MCP sem isolamento); 85 `FAIL_BOTH` preexistentes no Windows; A/B de 17 arquivos, não a suíte inteira; 1 timeout de 120 s em `ProviderRegistry` sem causa; 17 JSON de `windows-tests` sem checksum; binários sem Authenticode (S2/T6); B3 sem reboot, B4 sem Electron nem ferramenta, visual não empacotado; falso verde em runs anteriores a `648da904d6`; `--no-verify` em `109c90aac1`, compensado pelo `vpr check` do CI; incidente de evidência em `probe-r04-launcher-t14.txt`.

### 4.2 B2 do standalone (`RB2-R01..R15`)

`R01..R10`: `vault/06 - Audits/ENCERRAMENTO_B2_V05.md` §5 no head do PR #19 (`96e80ec`; o arquivo não existe nesta branch). `R11..R15`: §8.2 acrescentada pelo patch local ainda sem commit (`pr19-reconciliation/pr19-local-uncommitted-rs1-rs5.patch`).

| ID | Resumo | Condição |
|---|---|---|
| `RB2-R01` | CLI: `withInstanceLock` libera a trava mesmo com `close-failed` | antes do G3 ou de uso não descartável da CLI |
| `RB2-R02` | Abertura automática do SQLite em cópias pode reter handle no Node 22.13.0 | antes do G3 |
| `RB2-R03` | Possíveis resíduos em claro (backup intermediário, temporários no Windows) | G3 |
| `RB2-R04` | `close-failed` só exercitado por falha injetada | ressalva de evidência |
| `RB2-R05` | Mutações só em Linux | ressalva de evidência |
| `RB2-R06` | Diagnóstico da ponte perdido quando o fechamento do SQLite é confirmado | não bloqueante |
| `RB2-R07` | `EPERM` transitório no Windows: recusa conservadora | não bloqueante |
| `RB2-R08` | `restore` reverte revogações e desativações posteriores à cópia | **G1 integral** |
| `RB2-R09` | Operações administrativas de agentes exigem servidor parado | precondição operacional |
| `RB2-R10` | Testes históricos com premissa superada | registro histórico |
| `RB2-R11` | `b2r01a-mutations.mjs` pode contar saída não zero/timeout como detecção, ocultar timeout e não falhar com filtro vazio | corrigir antes de nova campanha usada como evidência de gate |
| `RB2-R12` | `table-mutations.mjs` tem os mesmos padrões e reescreve arquivos no lugar | idem; só em cópia descartável |
| `RB2-R13` | `163e75a` não é ancestral da `main` | preservar `audit/v0.5-b2-reaudit4` |
| `RB2-R14` | `main` sem proteção de branch nem ruleset | decisão de Pedro |
| `RB2-R15` | Encerramento e remediação redigidos por modelos Claude | reauditoria por agente distinto, de preferência o Codex |

O parecer (`PARECER_PR19_ENCERRAMENTO_B2.md`) usa outra numeração, `RS-1..RS-5`, para as ressalvas do próprio PR: checkpoint sem marca de histórico; fragilidade do executor ausente do registro RB2; "próximo passo" ainda no B3; `main` sem proteção; REM-004 não citado. O patch local trata as cinco; **não está no PR**.

## 5. Inventário

### 5.1 PR #19 e Issue #15

| Estado real | Objetivo original | Comparação com T1/T2 | Dependências | Decisão recomendada | Passos exatos de execução | Obrigatória antes da T2? |
|---|---|---|---|---|---|---|
| **PR #19:** aberto, `MERGEABLE`, head `96e80ec`, base `2c7aa63`. Parecer `APTO COM RESSALVAS`. Remediação RS1–RS5 só local (`+94/-4`) | Registrar o encerramento documental do B2 em sandbox | Independente do código da T1. A T2 pede a avaliação do PR #19 concluída (Plano §12 e D-HC06) | Autorização de Pedro; branch `audit/v0.5-b3-plan` descende do head; preferência por revisor de outro fornecedor (`RB2-R15`) | Aplicar o patch como commit novo no PR, revalidar e integrar por merge commit ou fast-forward | 1. Autorização de Pedro. 2. Confirmar head `96e80ec` e base `2c7aa63`. 3. Em worktree nova da branch do PR: `git apply pr19-local-uncommitted-rs1-rs5.patch`, commit, push. 4. CI verde e revisão do delta por agente distinto. 5. Merge sem squash nem rebase. 6. Não fechar a Issue #15 por efeito do merge | **NÃO** o merge. A avaliação que o plano pede está **atendida**; o merge (`D4`) é governança paralela e não retém código da T2 |
| **Issue #15:** aberta | Rastrear o B2 (Agent Core e modo portátil) | Sem efeito técnico na T1 nem na T2 | Decisão sobre o PR #19 | Manter aberta até decisão própria; depois, fechar com comentário que cite `RB2-R01..R15` e o B3 suspenso | 1. Integrar (ou recusar) o PR #19. 2. Pedro decide o fechamento. 3. Só então comentar e fechar | **NÃO** |

### 5.2 ADRs HC

| Estado real | Objetivo original | Comparação com T1/T2 | Dependências | Decisão recomendada | Passos exatos de execução | Obrigatória antes da T2? |
|---|---|---|---|---|---|---|
| **HC-001:** `proposed`; direção aprovada (D-HC01) | Pivot, modularidade e destino do standalone | T1 validou o fork; a T2 cria o núcleo cujas fronteiras este ADR fixa | Matriz de paridade; disposição das APIs/CLI/ponte | Aceitar | 1. Pedro aceita. 2. `status: accepted` com histórico datado. 3. Notas de substituição parcial (§6). 4. Teste de arquitetura na T2 | **SIM** |
| **HC-002:** `proposed`; direção aprovada (D-HC02); DA-01 não confirmada nominalmente | Identidade, autorização, Default Deny | A T2 precisa de negativos de integridade por projeto e da tabela adaptada | Confirmação de DA-01 (§8.1); modelo de ameaça | Aceitar com confirmação expressa de DA-01 | 1. Pedro responde a §8.1. 2. Registrar a resposta no ADR. 3. Aceitar. 4. Escrever a tabela de operações e os negativos antes do código | **SIM** |
| **HC-003:** `proposed`, **ratificação bloqueada** até `HC3-E1..E10` (todos `NOT_RUN`) | Banco Hermes separado (estratégia C), com B como retorno | T1 não ensaiou persistência Hermes; o plano exige ratificação após ensaios antes da T2 | Autorização específica dos ensaios; banco sintético; SHA fixo; CI remoto | Autorizar os ensaios; **não ratificar agora** | 1. Autorizar ensaios. 2. Protótipo descartável fora da baseline e do produto. 3. Rodar `HC3-E1..E10`. 4. Entregar comandos, SHA, logs e PASS/FAIL. 5. Revisão independente. 6. Pedro ratifica C ou reabre B | **SIM** |
| **HC-004:** `proposed`; direção aprovada (D-HC04); pontos abertos e 3 regras sem aprovação | Sessões, contexto, evidência, revisão e aprovação | A T2 porta revisão e estados; sem a forma canônica não há fixtures estáveis | §8.2; fixtures 100/25 e 100/100; mapa BY | Aprovar as propostas de §8.2 e aceitar | 1. Pedro decide §8.2. 2. Atualizar o ADR com data. 3. Aceitar. 4. Escrever fixtures que falham antes do código | **SIM** |
| **HC-005:** `proposed`; direção aprovada (D-HC05); nota T1-GOV datada | Upstream, paridade, manutenção, continuidade | Critério 1 (T1 aceita) atendido em 2026-12-25; atualização controlada do upstream ainda não feita | Política de remotes e branch `integration/upstream/AAAA-MM-DD` | Aceitar a política; a primeira integração continua sendo decisão própria | 1. Pedro aceita. 2. `status: accepted`. 3. Registrar lista de pontos tocados no upstream a cada vertical | **SIM** |

### 5.3 Plano de Transição v0.2 e privacidade

| Estado real | Objetivo original | Comparação com T1/T2 | Dependências | Decisão recomendada | Passos exatos de execução | Obrigatória antes da T2? |
|---|---|---|---|---|---|---|
| **Plano v0.2 (Notion):** direção aprovada em 2026-12-24; ainda diz `"T1 aberta"` e descreve o CI em `hermes-code-ci` | Direção, gates e roadmap | A homologação usou `hermes-code/.github/workflows/t1-validation.yml`, Run `51794547435`; o `hermes-code-ci` (`validate.yml`, `windows.yml`) foi o CI auxiliar da investigação anterior. Estado correto: `T1 HOMOLOGADA` | Autorização para editar o Notion | Adendo datado, sem apagar texto | 1. Pedro autoriza. 2. Acrescentar: T1 = `HOMOLOGADA` (2026-12-25, `b7bcf3bfe4`); CI de referência = `t1-validation.yml`; `hermes-code-ci` = histórico auxiliar. 3. Manter T2 bloqueada | **NÃO** |
| **Privacidade do dossiê T1:** capturas `05` e `07` mostram o caminho do perfil (`<HOME>`); `02–07` mostram o nome da máquina (`<LOCAL_HOST>`). Medido na Onda 3: faixa afetada `a81010c..38a5eff`; `21` arquivos de texto com `141` ocorrências do usuário; `52` identificadores de ambiente em links `t3-thread://` (`<ENV_ID>`); `origin/main` já expõe o usuário em `6` documentos v0.5 do vault, sem nome de máquina | Evidência visual e textual da T1 | Não muda o aceite; condiciona qualquer push deste repositório. `t1-gov/transition-readiness` descende de `38a5eff` e é **estritamente local** | Pacote sanitizado local produzido e verificado na Onda 3 ([proposta](privacy-and-publication-proposal.md)); falta a decisão `D5` | Não publicar sem `D5`; preferir a Opção A | 1. Pacote: concluído. 2. Pedro escolhe o tratamento, inclusive dos `6` documentos v0.5. 3. Só então considerar push da branch limpa | **NÃO** (bloqueia push, não a T2) |

## 6. Substituições parciais propostas

**Aplicar somente após aceite formal de Pedro**, como nota datada, sem apagar texto. O alcance é sempre o Hermes Code; **no standalone, tudo continua vigente**.

| Documento | Trecho | Situação proposta | Por |
|---|---|---|---|
| ADR-V05-002 | item 1 | substituído | HC-001 |
| ADR-V05-002 | itens 2 a 6 | não implementados no MVP | HC-001 (item 4 tratado em HC-002) |
| ADR-V05-003 | item 1 e parte de autorização do item 2 | substituídos ou adiados | HC-002 |
| ADR-V05-003 | item 3 (DA-01) | confidencialidade por projeto substituída por integridade | HC-002 |
| ADR-V05-004 | item 4 (sessões) | refinado | HC-004 |
| ADR-V05-005 | item 1 | substituído | HC-003, **só após ratificação** |
| ADR-V05-005 | itens 2 e 4 | sem objeto no MVP | HC-003, **só após ratificação** |
| ADR-V04-002 | autenticação local | substituída | HC-002 |
| ADR-V04-007 | filtro por associação | não se aplica | HC-002 |

ADR-V05-001 (Default Deny) não é substituído.

## 7. Rascunho de adendo para `docs/EXECUTION_CHECKPOINT.md`

**Proposto; o checkpoint não foi editado.** Aplicar somente depois de resolvido o PR #19, que altera o mesmo arquivo.

> ## Adendo de transição (2026-12-25): T1 homologada; T2 bloqueada
>
> - **T1 = HOMOLOGADA** por Pedro: código `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2` (`hermes-code`, run `51794547435`, 11/11), com ressalvas e riscos residuais mantidos (`vault/06 - Audits/DOSSIE_HOMOLOGACAO_T1.md`).
> - **T2 = BLOQUEADA.** Faltam: ADRs HC formalizados, ensaios `HC3-E1..E10` e ratificação do HC-003, confirmação dos donos do mapa BY e autorização explícita. O PR #19 já foi avaliado; o merge é decisão paralela.
> - **Retomada:** `vault/03 - Decisions/HC_ADRS.md` e `docs/evidence/t1-gov/`. Não retomar o B3 standalone.
> - **Standalone:** preservado como referência; sem funcionalidades novas.

## 8. Propostas técnicas para aprovação de Pedro

Nada abaixo está aprovado.

### 8.1 DA-01 (ADR-HC-002)

> **Proposta:** substituir nominalmente, **apenas no Hermes Code**, a DA-01 (projeto como fronteira de confidencialidade) por **integridade por projeto**. No standalone, a DA-01 permanece.

Consequência: qualquer sessão com permissão de operação alcança todos os projetos do ambiente. Não colocar no mesmo ambiente dados que precisem ficar confidenciais entre projetos.

### 8.2 Pontos abertos do ADR-HC-004

**Forma canônica e hash**

- JSON com chaves ordenadas lexicograficamente por unidade de código UTF-16 (ordem padrão de `Array.prototype.sort`).
- Strings com `trim` e fim de linha normalizado para LF.
- Sem campos voláteis (horários, autor da gravação, contadores, estado de execução, revisão e aprovação, `criterion.met`).
- Listas em ordem definida: critérios na ordem do domínio; evidências submetidas e filhas ordenadas por ID.
- `deliveryContentHash` = SHA-256 (UTF-8) da forma canônica do conteúdo material.
- `deliveryRevision` = SHA-256 da forma canônica de `{projectId, nodeId, sequence, deliveryContentHash}`; voltar a um conteúdo antigo não revive o aceite antigo.

**Alteração de escopo**

- **Folha:** mudança em título, descrição, texto ou conjunto de critérios (incluir, alterar, remover) ou no conjunto de evidências submetidas.
- **Grupo:** mudança no próprio conteúdo material; incluir, remover ou mover filha; ou mudança material em qualquer descendente. A revisão do grupo inclui os pares `(ID, deliveryContentHash)` das filhas.

**Casos não cobertos pelas listas**

| Campo | Nova revisão de conteúdo? | Efeito |
|---|---|---|
| `weight` | não | recalcula o progresso derivado |
| `dependencies` | não | reavalia bloqueio e valida ciclo (inclusive atividade × grupo ancestral, D2) |
| `criterion.met` `false → true` | não | não invalida |
| `criterion.met` `true → false` | invalida | invalida a aprovação e reinicia o aceite |

**Regras hoje "propostas, sem aprovação" — recomendação: aprovar as três**

1. Grupo não concluído não satisfaz dependências e mantém os ancestrais não concluídos.
2. Mudança material em uma filha após a aprovação do grupo invalida a aprovação do grupo.
3. Nova revisão reinicia revisão técnica e aprovação, como faz `resetAcceptance`.

---

> **Cópia publicada e sanitizada.** 3 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
