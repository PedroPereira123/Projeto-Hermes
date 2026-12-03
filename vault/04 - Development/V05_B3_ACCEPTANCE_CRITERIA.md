---
id: ACCEPT-V05-B3
title: "Critérios de aceite executáveis do B3"
type: acceptance-criteria
status: proposed
authors: [claude]
created: 2026-12-03
related_documents: [PLAN-V05-B3, CONTRACTS-V05-B3, TRACE-V05-B3, ACCEPT-V05, PLAN-V05-B2]
---

# Critérios de aceite executáveis do B3

> **Revisão 1 (2026-12-03):** foram acrescentados os critérios negativos AC-B3-65 a 98, e AC-B3-04, 06, 07, 60 e 63 foram reinterpretados sem afrouxar. Ver a [[PLAN-V05-B3-R1|revisão 1]], §4. A [[PLAN-V05-B3-R2|revisão 2]] acrescenta AC-B3-99 a 111 e ajusta 65, 66, 67, 70, 76, 79, 92, 93, 95 e 96.

**Regras de leitura:**
- cada critério nomeia o teste ou o roteiro que o prova;
- todo critério começa **pendente**;
- o teste é escrito antes da implementação, com o vermelho registrado;
- "Mutação" indica que a defesa entra no conjunto de mutações dirigidas, e o timeout não conta.

Estes critérios **complementam** os 17 critérios da Q61 (D01–D17), o gate G1 (itens 1 a 9), o G3 e os AC-01 a AC-36 do B2. Não substituem nenhum deles.

**Colunas das tabelas:** **Fatia** = fatia que entrega; **Onda** = onda de ativação em que o critério pode ser provado em sandbox real.

## Saneamento herdado (B3-A)

| ID | Critério | Prova | Fatia | Onda |
|---|---|---|---|---|
| AC-B3-01 | Restaurar (em claro) uma cópia anterior à **revogação** de uma credencial: a credencial continua inválida (`restore_barrier` ou `revoked`) no serviço, no Bearer HTTP e no adaptador MCP | `tests/v05-b3-a-barreira.test.mjs`; mutação | A | 1 |
| AC-B3-02 | Idem com o restore **cifrado** | mesmo arquivo; mutação | A | 1 |
| AC-B3-03 | Restaurar uma cópia anterior à **desativação** de uma conta (agente ou humana): a conta volta desativada; sessões por cookie anteriores ao restore são encerradas | idem | A | 1 |
| AC-B3-04 | Credencial **emitida antes** do restore, mesmo que não revogada, fica inválida e exige reemissão pelo proprietário. Uma emitida depois do restore funciona, e a revogação individual dela não afeta outra (DA-04) | idem | A | 1 |
| AC-B3-05 | Falha injetada (a) depois de avançar a barreira, (b) durante a instalação, (c) durante a invalidação no banco: o sistema termina **fechado** (nenhuma credencial antiga aceita) e o diagnóstico é preservado | idem; mutações por passo | A | — |
| AC-B3-06 | Cópia manual do `.db` sem a CLI (`security_generation` menor que a barreira): na abertura, a invalidação é aplicada antes de servir | idem | A | — |
| AC-B3-07 | Barreira ausente com banco já marcado, ou barreira ilegível: abertura recusada com diagnóstico | idem | A | — |
| AC-B3-08 | Nenhum segredo ou token em `security-barrier.json`, `security_log`, `changes` ou evidência (varredura) | idem | A | — |
| AC-B3-09 | RB2-R01: com `close-failed` numa operação da CLI, a trava **permanece**, a saída é ≠ 0 e o stderr tem a falha primária, a de fechamento e a instrução de recuperação | `tests/v05-b3-a-cli-trava.test.mjs`; mutações (liberação prematura, estado ignorado) | A | — |
| AC-B3-10 | RB2-R01: todos os comandos da CLI que abrem o banco propagam o estado de `repo.close()` (teste por comando) | idem | A | — |
| AC-B3-11 | RB2-R02: `verifyFile` e a inspeção usam abertura explícita. Abertura que falha em cópia não retém handle (Node 22.13.0, 24, 26) e o fechamento é confirmado | `tests/v05-b3-a-copias-sqlite.test.mjs`; mutações | A | — |
| AC-B3-12 | RB2-R02: falha de remoção da cópia temporária na inspeção é reportada, nunca silenciada (Linux e Windows) | idem | A | — |
| AC-B3-13 | Executor de mutações: timeout = inconclusivo; saída ≠ 0 sem falha de asserção = inválida; filtro vazio falha; árvore e hash restaurados registrados; consolidação exige cobertura exata | `tests/v05-b3-a-executor-mutacoes.test.mjs` (o executor também é testado) | A | — |

## API `agents/v1` (B3-B)

| ID | Critério | Prova | Fatia | Onda |
|---|---|---|---|---|
| AC-B3-14 | Sem Bearer → `unauthenticated`. Token malformado, desconhecido, expirado, revogado, de conta desativada ou anterior à barreira → erro tipado próprio, sem tocar dados | `tests/v05-b3-b-fronteira.test.mjs`; mutações | B | 1 |
| AC-B3-15 | Qualquer `Origin` ou `Cookie` → `403`, mesmo com Bearer válido. Host estranho → `403`. As rotas de cookie não aceitam Bearer | idem | B | 1 |
| AC-B3-16 | Isolamento: projeto não associado e projeto inexistente respondem byte a byte igual; IDs cruzados em todas as rotas de leitura e em todo comando | `tests/v05-b3-b-isolamento.test.mjs` | B | 1 |
| AC-B3-17 | Autoria forjada: `by`, `author`, `account`, `ownerAccount`, `agent`, `at`, `lastSignal` e `requestedBy` enviados pelo cliente são ignorados; o registro traz a conta e a hora do servidor; `declaredAt` é separado | `tests/v05-b3-b-autoria.test.mjs`; mutações | B | 2 |
| AC-B3-18 | Não existe rota de agente para `changes`, estado integral, exportação, migração, backup, ponte ou administração; tentativa por caminho, método ou sufixo → `404` (item 6 do G1) | `tests/v05-b3-b-superficie.test.mjs` | B | 1 |
| AC-B3-19 | Idempotência: mesmo `opId`, conteúdo e credencial → um único efeito e o mesmo resultado; `opId` com outro conteúdo → `op_reused`; com outra credencial → `authority_mismatch` | `tests/v05-b3-b-idempotencia.test.mjs`; mutações | B | 2 |
| AC-B3-20 | Concorrência: atualização com `base.version` divergente → `conflict` sem gravação; criação de registros independentes concorrentes não conflita; registro excluído em paralelo → `conflict` | `tests/v05-b3-b-concorrencia.test.mjs` | B | 2 |
| AC-B3-21 | Lote: de 1 a 20 itens; cada item com resultado próprio; falha parcial explícita; item recusado não desfaz os aceitos; 21 itens → `batch_too_large` | `tests/v05-b3-b-lote.test.mjs` | B | 2 |
| AC-B3-22 | Categorias: sem `outputCategories`, nada de fonte categorizada é servido; categoria não autorizada não é servida, e a negativa vai ao manifesto | `tests/v05-b3-b-categorias.test.mjs`; mutações | B | 1 |
| AC-B3-23 | Só o proprietário altera `outputCategories` (pares permitido/negado gerados da tabela) | testes gerados da tabela | A | — |
| AC-B3-24 | R-10: os segredos de todos os padrões de `redact.mjs` em documento, nota de memória, mensagem de commit, campo de registro e briefing são ocultados na resposta ao agente | `tests/v05-b3-b-r10.test.mjs` | B | 1 |
| AC-B3-25 | R-10: variações (quebra de linha, YAML e JSON aninhados, codificação em URL, prefixo em minúsculas) cobertas ou **declaradas** como limite residual, com teste que documenta o limite | idem | B | 1 |
| AC-B3-26 | R-10: vínculo de memória ou Git com `trust: 'local'` não é servido a agentes; com `strict`, só objetos commitados | idem | B | 1 |
| AC-B3-27 | R-10: o manifesto registra a contagem de ocultações e `redactionNotice` | idem | B | 1 |
| AC-B3-28 | Todo conteúdo servido vem no envelope `{content, provenance, category, trust: 'untrusted-data', redactions}`. Texto de injeção (aprovar, ampliar escopo, exfiltrar), inclusive nota escrita por outro agente, não produz efeito no servidor | `tests/v05-b3-b-proveniencia.test.mjs` | B | 1 |
| AC-B3-29 | Limites: corpo maior que 256 KiB → `413`; campo acima do limite → `422`; resposta cortada com corte declarado; listagem paginada | `tests/v05-b3-b-limites.test.mjs` | B | 1 |
| AC-B3-30 | Escrita desligada por padrão: todos os comandos de escrita → `write_disabled` sem efeito; heartbeat permitido; nenhuma rota ou variável de ambiente liga a escrita | `tests/v05-b3-b-escrita-desligada.test.mjs`; mutações | B | 1 |
| AC-B3-31 | Descoberta: versões, faixa da skill, capacidades efetivas e limites; versão MCP incompatível → `incompatible_version` | `tests/v05-b3-b-descoberta.test.mjs` | B | 1 |
| AC-B3-32 | Resolução por repositório: URLs SSH e HTTPS equivalentes; só projetos associados; ambiguidade → `ambiguous_project`; nome de pasta ignorado; vínculos de memória aparecem só como sugestão | `tests/v05-b3-b-resolucao.test.mjs` | B | 1 |

## Adaptador, fila e continuidade (B3-C)

| ID | Critério | Prova | Fatia | Onda |
|---|---|---|---|---|
| AC-B3-33 | Fila: só as operações da lista fechada; `start`, solicitações, supervisão, capacidades e aceites nunca são enfileirados | `tests/v05-b3-c-fila.test.mjs`; mutações | C | 7 |
| AC-B3-34 | Fila em repouso: nenhum conteúdo, token ou segredo em claro no disco (varredura). Item adulterado ou truncado é isolado e reportado | idem; Windows | C | 7 |
| AC-B3-35 | Limite de 100 itens ou 1 MiB por credencial → `queue_full`, nada aceito; registro provisório até a confirmação | idem | C | 7 |
| AC-B3-36 | A fila sobrevive ao reinício do adaptador e ao fechamento do stdin; a escrita é atômica com `EPERM`/`EBUSY` simulados no Windows; dois adaptadores com a mesma credencial não corrompem a fila | idem; campanha Windows | C | 7 |
| AC-B3-37 | Credencial revogada, expirada ou atingida pela barreira antes do reenvio: o item vai para a área retida (cifrada), nunca é declarado aceito, e o servidor registra só `opId`, credencial e motivo | `tests/v05-b3-c-retidos.test.mjs` | C | 7 |
| AC-B3-38 | Item de credencial diferente da atual fica retido; **nenhum** caminho reenvia com outra credencial (mutação que tenta o reenvio é detectada) | idem; mutação | C | 7 |
| AC-B3-39 | Recuperação supervisionada: só por comando humano local; o reenvio é uma nova operação com `recoveredFrom`, autoria da credencial atual e revalidação completa | idem | C | 7 |
| AC-B3-40 | DPAPI: o arquivo de segredo não contém o token; outro usuário ou outra entropia falham; leitura preguiçosa (`initialize` < 1 s sem ler a credencial) | `tests/v05-b3-c-dpapi.test.mjs` (Windows) | C | 1 |
| AC-B3-41 | Catálogo: cada ferramenta é só de leitura ou só de escrita; `readOnlyHint` verdadeiro somente nas de leitura; argumentos com esquema fechado; nenhuma ferramenta genérica | `tests/v05-b3-c-catalogo.test.mjs` | C | 1 |
| AC-B3-42 | `tools/list` filtrado pela autoridade; ferramenta oculta chamada diretamente recebe a negativa do servidor | idem | C | 1 |
| AC-B3-43 | Heartbeat: atualiza a presença sem gerar `changes`; só sessões próprias; ausência por mais de 5 min → `unknown` sem mudar o estado; reinício do servidor → `unknown` | `tests/v05-b3-c-heartbeat.test.mjs` | C | 1 |
| AC-B3-44 | `handoffFrom`: só no mesmo projeto, outro dono, origem pausada, interrompida ou encerrada; exclusivo com `predecessor`; não linear; não muda `isResumed`; não concede escrita na origem (`runOfAnotherAgent`); outro projeto → igual a inexistente | `tests/v05-b3-a-handoff.test.mjs` (domínio e tabela); `tests/v05-b3-c-continuidade.test.mjs` (fim a fim); mutações | A, C | 7 |
| AC-B3-45 | `predecessor` inalterado: AC-14 do B2 continua verde, sem edição | testes do B2 | — | — |
| AC-B3-46 | Reconciliação: resultado individual `accepted`, `duplicate`, `rejected`, `conflict` ou `pending`; a fila remove só os aceitos ou duplicados | `tests/v05-b3-c-reconciliacao.test.mjs` | C | 7 |
| AC-B3-47 | Hermes indisponível antes da autenticação: o adaptador não presume permissão; operações não enfileiráveis falham com `core_unavailable`; nenhuma promessa de aplicação posterior | idem | C | 7 |
| AC-B3-48 | Configurações copiáveis dos dois clientes não contêm segredo (varredura) e não são gravadas pelo Hermes | `tests/v05-b3-c-config-clientes.test.mjs` | C | 1 |

## Skill operacional (B3-C)

| ID | Critério | Prova | Fatia | Onda |
|---|---|---|---|---|
| AC-B3-49 | Fonte única: o pacote gerado coincide com a fonte (manifesto SHA-256); versão SemVer; requisitos de versão declarados; nenhum pacote versionado no Git | `tests/v05-b3-c-skill-pacote.test.mjs` | C | — |
| AC-B3-50 | A skill não é fronteira: os testes de segurança B e C passam com a skill ausente, alterada ou com instruções maliciosas | execução da suíte de segurança sem skill | C | — |
| AC-B3-51 | Conteúdo: cobre os 15 temas do pedido do proprietário (plano §9.2), conferidos por lista de verificação com referência à seção | revisão e teste de presença | C | — |
| AC-B3-52 | Versão inicial aprovada pelo proprietário antes da homologação (DA-06) | registro de aprovação | C | — |

## Aprendizagem retroativa (B3-A e B3-B)

| ID | Critério | Prova | Fatia | Onda |
|---|---|---|---|---|
| AC-B3-53 | `learningLog` aceita `kind`, `cause`, `effective`, `recommendation`, `component`, `tags` e `supersedes` (mesmo projeto); campos fixos após a criação; `curation` só `candidate`; só a sessão própria | testes gerados da tabela e de domínio | A | 2 |
| AC-B3-54 | O briefing traz os aprendizados registrados do mesmo projeto, marcados como candidatos; **nunca** de outro projeto | `tests/v05-b3-b-briefing.test.mjs` | B | 1 |
| AC-B3-55 | `closure` gravado com a transição para `finished`; o selo vale depois; encerrar não altera o nó | `tests/v05-b3-a-closure.test.mjs` | A | 2 |
| AC-B3-56 | `LESSONS_V05.md` registra as lições do B1 e do B2 e é atualizado em cada checkpoint do B3 (B3-Q36) | revisão documental | A–D | — |

## Default Deny e G1 integral (transversal)

| ID | Critério | Prova | Fatia | Onda |
|---|---|---|---|---|
| AC-B3-57 | Completude 100% contra o esquema declarado, com os campos e coleções novos do B3 | teste de completude existente, estendido | A | — |
| AC-B3-58 | Pares permitido/negado gerados para as linhas novas; fotografia do B2 idêntica caso a caso (C-B3-00) | testes gerados; comparação de fotografias | A | — |
| AC-B3-59 | Campanha de autorização completa: zero sobreviventes, zero timeout contado, equivalentes justificadas uma a uma | campanha particionada, consolidada | A, B, D | — |
| AC-B3-60 | E4 completo: origem nas rotas `agents/v1`; propriedade de AgentRun **por credencial** no Bearer; mutações das regras novas; agentes sem `changes` nem estado integral; R-13 com credencial de sandbox | dossiê do G1 integral | D | 3 |
| AC-B3-61 | Campanha Windows dirigida: todas as mutações de DPAPI, stdio, fila, reinício, concorrência de arquivos, falhas de E/S e permissões detectadas por asserção | job `mutations-windows` | C, D | — |

## Homologação, auditoria e encerramento (B3-D)

| ID | Critério | Prova | Fatia | Onda |
|---|---|---|---|---|
| AC-B3-62 | Homologação real de **leitura** nos dois clientes (H-01 a H-06, H-12, H-17, H-19 a H-21) em sandbox, com versões registradas e sessões novas sem histórico | evidência em `docs/evidence/v05-b3/homologacao/` | D | 1 |
| AC-B3-63 | Depois da onda 6: escrita controlada nos dois clientes (H-07 a H-11, H-13 a H-16, H-18). Para cada recusa, o mesmo ataque por chamada direta à API é negado | idem | D | 7 |
| AC-B3-64 | CI integral (Linux e Windows, Node 22.13, 24 e 26) verde no SHA de cada candidato; parecer independente do Codex; documentação, riscos, HOMOLOG-V05, checkpoint e handoff atualizados; identidade do candidato auditado = SHA integrado | CI, parecer, registros | D | — |

## Correspondência com os critérios da v0.5

| Critério v0.5 | ACs do B3 que contribuem | Situação esperada ao fim do B3 |
|---|---|---|
| G1 integral (itens 1 a 9) | 01–08, 13–18, 23, 30, 57–60 | Dossiê pronto para parecer e decisão do proprietário |
| D03 | 14, 31, 41 | Evidência completa em sandbox |
| D04 | 01–04, 14, 16 | Bearer e rotas cobertos |
| D05 | 43, 44, 45, 55 | Heartbeat e continuidade cobertos |
| D10 | 33–39, 46, 47 | Evidência completa em sandbox |
| D02 | 62, 63 | Homologação parcial ou real **de leitura** (G2); o HR completo depende do B6 (EXT-01 e duas máquinas) |
| D12 (parcial) | 22–28, 59, 61 | Contribui, não fecha |
| R-10 (G3) | 24–27 | Tratado com teste; o aceite formal não substitui (DA-10) |
| RB2-R01, R02 (G3) | 09–12 | Tratados no B3 (antecipação) |
| RB2-R03 (G3) | 34 (não agrava) | **Continua pendente para o G3** |
