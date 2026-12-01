---
id: REAUDIT-V04
title: Reauditoria integral e estabilização da v0.4 (V04-REMEDIATION)
type: audit
status: recorded
authors: [claude]
created: 2026-12-01
base_commit: 9e12b6c1f6457e5ec421bd9621f477561fa2370a
branch: feature/v0.4-infrastructure
related_documents: [CP-V04-REMEDIATION, REVIEW-PACKAGE-V04, SEC-REVIEW-V04, TEST-V04, REPORT-V04, GH-HOMOLOG-V04, CLA-AUDIT-V030, COD-AUDIT-V030]
---

# Reauditoria integral da v0.4

**Natureza:** reauditoria feita pelo Claude, o mesmo modelo que implementou a v0.4. **Não é auditoria independente.** O pacote para a auditoria independente está em [[REVIEW-PACKAGE-V04]]. O registro passo a passo, com estado inicial, achados, correções e testes de cada bloco, está em [[CP-V04-REMEDIATION]].

**Escopo:** PR #10, de `4424c6d` (início) ao commit final indicado no checkpoint. Sem merge, sem tag, sem alteração da `main`, sem v0.5, sem Auto-fix, sem credencial real.

## Resumo

| Tema | Resultado |
|---|---|
| CI | travamento intermitente no Windows (REM-001): **causa provável identificada e corrigida no teste** em 2026-12-01 (ordem dos hooks de limpeza), mantido aberto até confirmação em execuções repetidas; falha real no Node 22.13 do Windows (REM-002) **corrigida**; job do Chrome passou a executar e foi aprovado |
| Segurança | **duas brechas novas confirmadas e corrigidas**: reaplicação de conflito com a autoridade de outra conta (REM-009, alta) e reescrita de checkpoint e sessão de agente encerrada (REM-010, média) |
| Meta-auditoria | 9 de 30 mutações nas defesas críticas passavam sem teste falhar, inclusive a classe do incidente `Q_ITEMS`; **30/30 detectadas** depois de contrato GraphQL e testes negativos (REM-011) |
| Falha intermitente do navegador | não reproduzida em 20 execuções locais nem no CI; **não considerada resolvida**; instrumentada (REM-004) |
| GitHub real | **verificado com dados reais (2026-12-01)**: todas as consultas aceitas pelo esquema real; na sandbox autorizada, 20 cenários exercitados (paginação, continuações, PRs, hierarquia, dependências, filtro, CI, transferência, ressincronização, idempotência). O defeito de gravação na ressincronização (REM-014) foi **corrigido e verificado na sandbox** (67 → 0 linhas por consulta sem mudança); duas divergências de fidelidade (REM-012, REM-013) |

## Inventário de achados

| ID | Gravidade | Evidência | Causa raiz | Correção | Arquivos | Testes | Estado | Risco residual |
|---|---|---|---|---|---|---|---|---|
| REM-001 | Alta (bloqueia o GATE 1 quando ocorre) | CI: 3 de 6 jobs Windows nas 3 primeiras execuções cancelados pelo limite de 10 min; reporter aponta `tests/claude-github-audit-v030.test.mjs` vivo sem teste individual preso | **causa provável identificada (2026-12-01, CI de `78f47a3`)**: no teste de coexistência, a remoção da pasta temporária rodava antes do fechamento do servidor; no Windows falhava com EBUSY, o hook lançava e o servidor ficava escutando, mantendo o processo vivo | diagnóstico: `scripts/progress-reporter.mjs`, `scripts/hang-diagnostics.mjs`; teste corrigido: fecha o servidor e só depois remove a pasta, com novas tentativas | `scripts/test.mjs` | validados com casos forçados fora do repositório | **aberto** até o CI do Windows passar em execuções repetidas | CI pode voltar a travar; a próxima ocorrência imprime os recursos ativos |
| REM-002 | Alta | Node 22.13.0 Windows: `lstat` → `dev 0`, `fstat` → volume real | comparação de `dev` na verificação anti-troca | `sameFile()` aceita `dev 0` só no Windows; inode, tamanho e nova verificação do caminho continuam | `server/memory/paths.mjs`, `local.mjs` | REM-002 ×2; CLA-AUD-004, CLA-AUD-013, "vault incremental" no Node 22.13 | **resolvido e verificado** (local e CI) | identidade por inode/tamanho no Node 22.13 do Windows |
| REM-003 | Média | job do Chrome pulado | dependência de `unit` | consequência de REM-001/002 | — | CI de `26ccd02` | **resolvido e verificado** (remoto) | — |
| REM-004 | Média | 1 falha em 10 execuções na v0.4; rastro perdido | não identificada | instrumentação no teste | `e2e/hermes.spec.mjs` | falha forçada e revertida | **aberto, não bloqueante** | flakiness possível; evidência garantida na próxima |
| REM-005 | Alta para o GATE 3 | leitura (2026-12-01) e sandbox real ([[GH-HOMOLOG-V04]]) | — | scripts de homologação e de preparação da sandbox | `scripts/github-homologation*.mjs`, `scripts/sandbox/`, `docs/evidence/v04-remediation/` | 20 cenários com dados reais | **resolvido e verificado**, exceto responsáveis > 20 (exigiria outras contas), campos > 50, iteração, Project de organização e token fine-grained em repositório privado | esses casos só por fixtures ou não cobertos |
| REM-006 | Alta para o GATE 4 | revisões só do autor | — | pacote de revisão | [[REVIEW-PACKAGE-V04]] | — | **dependente de revisão externa** | — |
| REM-008 | Processo | checkpoints da v0.4 escritos ao final | — | checkpoint por bloco nesta operação | [[CP-V04-REMEDIATION]] | — | **resolvido nesta operação** | histórico anterior a `4424c6d` reconstruído só pelos documentos |
| REM-009 | **Alta** | administrador reaplica conflito de colaborador: solicitação "Aprovada" em nome do administrador, sem histórico | autorização avalia o registro mesclado sem os campos em conflito; reaplicar usava a autoridade de quem resolve | só o autor reaplica; interface não oferece reaplicar conflito alheio | `server/hermes/api.mjs`, `dist/features/hermes/view.mjs` | REM-009 (API e interface) | **resolvido e verificado** | quem escreve ainda descarta conflito alheio (mantém o servidor; sem ganho de privilégio) |
| REM-010 | Média | colaborador altera rótulo e métricas de checkpoint e handoff de sessão encerrada (200) | `SEALED` não cobria `snapshots` e `agentRuns` | ambos selados para quem não aprova | `server/auth/permissions.mjs` | REM-010 ×2 | **resolvido e verificado** | identidade de agente altera sessão **em andamento** de outro agente |
| REM-012 | Média (fidelidade das fixtures) | forma real × fixture: a API sempre envia `totalCount` e `pageInfo`, `endCursor` nulo em lista vazia, nós de `fieldValues` só com `__typename`; as fixtures omitiam | fixtures escritas à mão | teste com a forma real; mutação M31 | `tests/v04-github-queries.test.mjs`, `scripts/meta-audit/mutations.json` | REM-012; M31 morta (M32 é equivalente) | **resolvido e verificado**; nenhum defeito de produto | — |
| REM-013 | Baixa (fidelidade) | sandbox: item arquivado some da lista `items` do Project; o código e as fixtures supunham `isArchived: true` | premissa sobre a API | nenhuma no produto: o item vira `removed`, rotulado "Não encontrado na última consulta completa" (verdadeiro) e fora do progresso ativo | — | `sandbox-resync` | **aberto, não bloqueante**: o estado `archived` não ocorre na prática | arquivado e removido indistinguíveis |
| REM-014 | **Média** | sandbox: cada ressincronização sem mudança regravava `sync.lastSeen` em todos os nós, além de `checkedAt` de dependências e marcos: **67 linhas em `changes`, 61 nós regravados, 1 evento e revisão +1 por execução** (medido de novo em 2026-12-01 em `5bff398`). Com a sincronização automática no mínimo (1 min), ~96 mil linhas por dia e recarga integral em todas as sessões | metadados de observação gravados como dados operacionais versionados | **separação entre observação e versionamento** (decisão do responsável, 2026-12-01): o item recebido não guarda hora própria (vale a hora da conexão); o item que deixa de vir guarda uma vez a última leitura real; `checkedAt` só avança com mudança; horas da conexão (`lastAttempt`, `lastSuccess` completa, `lastObservedAt` qualquer leitura) em `sync_state`, fora do versionamento; o servidor não grava quando só esses metadados mudam | `dist/domain/sync.mjs`, `server/hermes/sync.mjs`, `server/hermes/api.mjs`, `server/persistence/schema.mjs` (migração 4), `dist/ui/*`, `dist/app.mjs` | `tests/v04-rem014.test.mjs` (13: idêntica, alteração efetiva, parcial, ausente, falha repetida, dados antigos, concorrência entre sessões, HTTP); o teste `todo` virou teste normal; sandbox real: **0 linhas, 0 nós, 0 eventos, revisão +0** por execução (`rem014-writes-*.json`) | **resolvido e verificado** (local e sandbox real) | no modo central, execuções sem mudança não aparecem em "Execuções de sincronização" (ficam em `sync_state`); outras sessões abertas veem a hora da conexão da última gravação até recarregar; a detecção de mudança serializa o estado inteiro duas vezes por consulta
| REM-011 | Alta (eficácia dos testes) | 9 mutações sobreviventes | fixtures permissivas e falta de cenários negativos | contrato GraphQL; 8 testes novos | `tests/helpers/graphql-contract.mjs`, `tests/fixtures/github.mjs`, testes | 30/30 mutações mortas | **resolvido e verificado** (local) | mutações cobrem só as defesas escolhidas |

## Diagnóstico das falhas do CI

| Execução | Commit | Windows · 22.13.0 | Windows · 24 | Chrome | Classificação |
|---|---|---|---|---|---|
| 46559650542 | `4424c6d` | cancelado; antes, CLA-AUD-004 falhou | cancelado | pulado | defeito de implementação (REM-002) + travamento (REM-001) + dependência entre jobs (REM-003) |
| 46563931373 | `abbc5b0` | cancelado; CLA-AUD-004 aprovado | aprovado | cancelado | REM-002 corrigido; REM-001 intermitente |
| 46566130879 | `26ccd02` | aprovado | aprovado | **aprovado** | — |

Ubuntu (22.13.0, 24, 26) aprovado em todas. Não é falha de infraestrutura do GitHub: o travamento se repete no mesmo arquivo e em versões diferentes do Node. Também não é CRLF, caminho curto 8.3 ou concorrência do runner, pois as três hipóteses foram reproduzidas localmente sem travar. Fica em aberto entre processo filho, socket ou timer que só sobrevive no runner. A matriz não foi reduzida, nenhum teste foi desativado e nenhum tempo limite foi alterado.

## Comparação dos testes

| | Antes (`4424c6d`) | Depois |
|---|---|---|
| `npm test` (Windows local) | 259 aprovados, 2 pulados, no Node 26; **3 falhas** no Node 22.13 | ver [[CP-V04-REMEDIATION]], bloco final |
| Navegador | 37 | 37 (instrumentado) |
| Mutações detectadas | 21/30 | 30/30 |
| Contrato consulta↔fixture GraphQL | inexistente | em todas as fixtures do GitHub |

Nenhuma asserção existente foi afrouxada. Alterações em testes existentes: `tests/fixtures/github.mjs` e `tests/v04-github-queries.test.mjs` ficaram **mais estritos**; `tests/v04-bridge.test.mjs` ganhou um teste.

## Meta-auditoria dos testes

Resultados por mutação em `docs/evidence/v04-remediation/`; harness reproduzível em `scripts/meta-audit/`.

- **Fixtures permissivas (confirmado):** as fixtures do GitHub devolviam campos não selecionados, então remover `endCursor` ou deixar `$cursor` sem uso passava (M02, M03). Mesma classe do incidente `Q_ITEMS`.
- **Falta de cenários negativos (confirmado):** dispositivo revogado (M05), método trocado na ponte (M07), envio multiprojeto (M22), padrão AWS (M23), documento ilegível no worktree (M26), `opId` de outra conta (M29).
- **Testes que dependem de plataforma:** CLA-AUD-001 e 002 só rodam fora do Windows; foram aprovados no Ubuntu do CI e não foram mutados localmente.
- **Ordem e vazamento de estado:** a suíte do navegador é serial e compartilha um servidor por execução (declarado no próprio spec); a suíte Node isola cada teste com pasta temporária. Não foi encontrado teste que dependa da ordem de outro arquivo.
- **Alterações de asserções na v0.4 (CLA-AUD-006, `v03-context`):** conferidas. Refletem mudança intencional de comportamento (CLA-AUD-013 e 009) e continuam detectando a regressão (mutações M17 e M25 mortas).

## Pendências das auditorias anteriores

| Item | Classificação | Evidência |
|---|---|---|
| CLA-AUD-001 | resolvido e verificado | teste roda e passa no Ubuntu do CI |
| CLA-AUD-002 filtros Git | **parcialmente resolvido, não bloqueante** | filtros relidos antes de cada leitura do worktree e neutralizados por `-c`; a janela entre a releitura e o `git status` continua no modo `local`; o modo estrito não roda `status`. Exige quem já escreve no `.git/config` da máquina |
| CLA-AUD-003 segredos | **parcialmente resolvido, não bloqueante** | ocultação por padrões nas exportações (M23, M24 mortas); leitura em tela, tráfego da ponte, banco e backups não filtrados; padrões desconhecidos passam |
| CLA-AUD-004 | resolvido e verificado | M18 morta; Node 22.13 do Windows corrigido (REM-002) |
| CLA-AUD-006 commitado × worktree | resolvido e verificado | CLA-AUD-006 no Node 22.13/24/26 e no CI; M25 morta |
| CLA-AUD-008 | resolvido e verificado (desempenho medido só no Windows) | benchmark em [[TEST-V04]] |
| CLA-AUD-009 ancestralidade | resolvido e verificado | M17 (diferença simétrica) morta. A interface não pagina além de 200 commits (limitação declarada) |
| CLA-AUD-010, 011, 012 | resolvidos e verificados | testes próprios; M15, M16 mortas |
| CLA-AUD-013 proveniência | resolvido e verificado | M25 morta |
| CLA-AUD-014 contribuição indisponível | resolvido e verificado no servidor; interface verificada só pelo navegador | M26 morta depois de REM-011 |
| CLA-AUD-015 | fora do escopo | documental, proposta no handoff da v0.3 |
| COD-AUD-001 a 003, 008 | resolvidos e verificados | testes próprios; M27 morta |
| COD-AUD-004 concorrência | resolvido no modo central; **aberto, não bloqueante** no modo do navegador | M28 morta |
| COD-AUD-005 códigos HTTP | resolvido, sem teste próprio | inspeção |
| COD-AUD-006 filtro posterior à consulta | **parcialmente resolvido; dependente de validação externa** | o filtro roda no servidor depois da resposta do GitHub; verificado com dados reais (sandbox: 6 itens de B ocultados, pai externo e bloqueio externo sem identidade); a mitigação na origem, o token fine-grained restrito, não foi homologada |
| COD-AUD-007 `localStorage` | resolvido no modo central; aberto no modo do navegador | — |
| COD-AUD-009 Node | resolvido e verificado | Node 22.13.0 no Windows local e no CI (Ubuntu e Windows) |
| Transferência de Issue | **resolvido e verificado** | premissa confirmada na API real: transferência `a#19 → b#9` mantém o item do Project com outro `nodeId`; o Hermes preserva o nó e registra a identidade anterior ([[GH-HOMOLOG-V04]]) |
| V04-SEC-001 a 004 | resolvidos e verificados | M10, M11, M13, M14 mortas; caminhos alternativos testados (exclusão, alteração de aceito, histórico, eventos append-only, campo de projeto) |

## Reauditoria de segurança: caminhos alternativos testados

| Tentativa | Resultado |
|---|---|
| Retirar ou trocar o campo de projeto, registro sem projeto | recusado (422); M14 morta |
| Excluir solicitação, decisão, evidência verificada, checkpoint | recusado (403) |
| Alterar conteúdo aprovado ou decidido | recusado (403) |
| Reescrever histórico de solicitação; editar ou excluir evento | recusado (403/422) |
| Reaplicar conflito de outra conta com papel maior | **aceito antes**, recusado agora (REM-009) |
| Reescrever checkpoint e sessão de agente encerrada | **aceito antes**, recusado agora (REM-010) |
| Acesso cruzado: conflito multiprojeto, memória, estado, exportação | recusado (404/vazio); M22 morta |
| Sessão revogada, ociosa ou expirada | recusada; M15, M16 mortas |
| Dispositivo revogado na ponte; assinatura antiga, repetida ou adulterada; método trocado | recusados (401/403); M04 a M09 mortas |
| `opId` de outra conta | recusado (422); M29 morta |
| Pareamento por não proprietário | recusado (somente o proprietário pareia) |

**Protocolo da ponte (Ed25519):** a assinatura do pedido cobre dispositivo, método, rota, tempo, nonce e o hash do corpo; janela de 60 s; nonce único por 2 min; dispositivo revogado recusado na autenticação e pedidos pendentes liberados. O executor confere a assinatura do núcleo, o destinatário, a validade e a repetição do job. **Limites:** chaves privadas sem cifragem em disco (`identity.json` e tabela `keys`); o registro de jobs vistos fica só em memória (repetição possível após reiniciar a ponte, dentro dos 30 s de validade e só para quem captura o tráfego local); não há limite de taxa por dispositivo nas rotas `poll`/`result` além da autenticação.

**HTTPS, MFA, dados e rede:** sem TLS, cookie `Secure` e segundo fator; banco, backups e identidade da ponte sem criptografia; servidor só em loopback. Continua válida a orientação de não expor o servidor em rede nem por túnel. Nenhuma expansão de infraestrutura foi feita.

## Revisão arquitetural

| Decisão | Avaliação |
|---|---|
| SQLite embutido, PostgreSQL adiado | adequado ao Local First; o defeito REM-002 não tem relação com o SQLite |
| Node mínimo 22.13 | **funciona** no Windows e Linux depois de REM-002; a v0.4 declarava o mínimo sem tê-lo executado no Windows |
| Persistência ligada por padrão; autenticação obrigatória | mudança de comportamento para quem já usava; `ATLAS_PERSISTENCE=off` coberto pela suíte de navegador antiga |
| Migração | prévia, quarentena e origem preservada cobertas por testes; nenhum teste ou servidor de teste usa o `~/.hermes` real (inexistente nesta máquina antes e depois) |
| Backup e restauração | testados; sem cifragem |
| Concorrência otimista | M28 morta; a resolução de conflitos tinha a brecha REM-009 |
| Limites e cache de objetos Git | orçamento e cancelamento testados; M20 morta |
| Ponte somente leitura | M07 morta |
| Benchmarks | ganho **observado** só no Windows de desenvolvimento, uma execução por tamanho; Linux **não medido**; nenhuma meta definida |

## Gates

| Gate | Estado |
|---|---|
| 1 · CI integralmente aprovado | **aprovado em `5432f79`** (run 46661136797, duas tentativas, 6/6 jobs em cada, Chrome incluído). REM-001: causa provável corrigida; aberto até mais execuções repetidas |
| 2 · Sem regressões bloqueantes conhecidas | atendido, **com REM-001 em aberto**: decisão de risco do responsável |
| 3 · Homologação real do GitHub | **atendido** (2026-12-01): leitura e sandbox real com 20 cenários; limites documentados (responsáveis > 20, campos > 50, iteração, organização, fine-grained) |
| 4 · Auditoria independente | **aberto**: pacote pronto |
| 5 · Documentação e checkpoints | atendido |
| 6 · Aprovação do usuário para merge | **aberto** |

## Recomendação

**Não integrar ainda.** Os GATES 4 e 6 estão abertos e o GATE 1 tem um risco intermitente sem causa conhecida (REM-001). REM-014 foi corrigido. A v0.4 está mais segura e mais bem testada que no início da operação, mas:

1. homologação com o GitHub real **feita** em 2026-12-01, em leitura e na sandbox ([[GH-HOMOLOG-V04]]); REM-014 **corrigido** com a separação entre observação e versionamento (2026-12-01);
2. obter a auditoria independente a partir de [[REVIEW-PACKAGE-V04]], com prioridade para autorização (REM-009/010 mostram que a lista de regras por coleção deixa caminhos) e para o protocolo da ponte;
3. acompanhar o diagnóstico de REM-001 nas próximas execuções do CI e corrigir a causa antes do merge;
4. só então decidir o merge, com aprovação explícita.
