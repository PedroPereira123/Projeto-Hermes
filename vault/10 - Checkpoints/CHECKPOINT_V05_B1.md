---
id: CP-V05-B1
title: "Checkpoint do B1 da v0.5: Default Deny e remediação local"
type: checkpoint
status: active
authors: [claude]
created: 2026-12-01
base_commit: 7d3bc86d39b704cfa14ae5c4a10fcc5c320dec96
branch: feature/v0.5-agent-integration
related_documents: [PLAN-V05-B1, ADR-V05-001, ACCEPT-V05, HOMOLOG-V05, RISKS-V04, AUTH-ARCH, G1-REVIEW-V05]
---

# Checkpoint do B1 — Default Deny e remediação local

**Retomada em outra sessão ou máquina:**

```
git fetch origin
git switch feature/v0.5-agent-integration
npm ci
npm test
npm run test:browser
node scripts/meta-audit/table-mutations.mjs docs/evidence/v05-b1/mutations
```

Leia este checkpoint, o [[PLAN-V05-B1]] e o pacote de revisão [[G1-REVIEW-V05]].

## Autorização e limites
- B1 autorizado pelo proprietário em 2026-12-01, depois do G0 (merge do PR #12, `7d3bc86`, CI pós-merge 6/6).
- **Implementação:** Claude Opus. **Revisor independente do G1:** Codex. Mutações autorizadas no PR do B1 e antes do G1.
- **Fora do B1:** credenciais reais de agentes (seguem bloqueadas), rotas de agentes, B2, merge do B1. O parecer máximo desta etapa é **"G1 parcial: núcleo"**.

## Progresso (commits incrementais)

| Passo | Commit | Situação |
|---|---|---|
| E5: aceitação dos ADR-V05-002 a 005 | `9bd29e7` | feito (`proposed` → `accepted`, com estado anterior, data e autoria do aceite; texto das decisões inalterado) |
| Esquema declarado, tabela, testes vermelhos (E1, E3) | `7df3eff` | feito; execução vermelha em `docs/evidence/v05-b1/01-red-before-implementation.txt` |
| Verificador, autoridade do servidor, autoria do servidor, matriz E1, executor de mutações | `af4fc59` | feito; `npm test` 328 (326 aprovados, 2 pulados, 0 falhas); navegador 37/37 |
| Mutações (E2), cobertura dos sobreviventes | `5433393` | feito; campanha final: 855 mutações, 834 mortas, 21 equivalentes justificadas, 0 sobreviventes, 0 tempo esgotado |
| Documentação (AGENTS.md, AUTH-ARCH, DATA_MODEL, riscos, homologação) | `5433393` | feito |
| Pacote para o Codex ([[G1-REVIEW-V05]]) | este commit | pronto; npm test 352 (350/2/0) em `5433393`; navegador 37/37 medido em `af4fc59` (reexecutar no CI do PR) |

## Decisões de implementação tomadas no B1
1. **Tabela com papéis explícitos por ato**, não "papel mínimo" ordenado: o papel `agent` é lateral, não fica abaixo de colaborador.
2. **Transições enumeradas par a par**, sem curinga, incluindo a partir de "ausente" (criação). Um valor novo de estado sem linha é negado.
3. **Autoria do servidor por carimbo**, não por recusa. O cliente envia "Diretor" como autor fixo, e recusar quebraria os fluxos humanos. O servidor descarta os valores de autoria do cliente, grava a conta real e devolve `reload: true` para o cliente reler o estado. O histórico é comparado ignorando as chaves de autoria, para que uma cópia antiga do cliente não seja tomada por reescrita.
4. **Autoridade interna como símbolo** (`SERVER_AUTHORITY`): `applyChanges` recusa escrita sem verificador e sem o símbolo; texto ou outro símbolo de mesmo nome não valem.
5. **Selo de sessão só para encerrada** (`finished` ou com fim). A sessão interrompida volta a ser editável por quem escreve, compatível com os seis estados do B2. Isso **afrouxa** a regra da v0.4, de forma deliberada e prevista no plano.
6. **Campos novos opcionais** (`account`, `approverAccount`, `verifiedAccount`, `ownerAccount`) gravados só pelo servidor, sem mudar a versão do estado. Registros antigos sem dono: sessões só são alteradas por humanos que escrevem (o agente não as altera).
7. **`presets` negado:** nenhum fluxo grava a coleção.

## Comportamentos que mudaram em relação à v0.4 (para a revisão)
| Antes | Agora | Motivo |
|---|---|---|
| Origem diferente de `ui` dispensava a checagem (latente) | Nenhuma origem dispensa | DA-03 |
| Campo, coleção ou aninhado não classificados: permitidos a quem escreve | Negados a todos | ADR-V05-001 |
| Eventos `sync`, `external_change`, `evidence_import` criáveis pela interface | Só pelo servidor | R-03 |
| Autor e hora de eventos, históricos, aprovador, verificação, vínculos e propostas vindos do cliente | Definidos pelo servidor | R-03 |
| Agente alterava qualquer sessão aberta | Só a própria | R-13 |
| Sessão interrompida selada | Editável por quem escreve; encerrada continua selada | Seis estados (B2) |
| Quem aprova podia criar solicitação com histórico ou acrescentar ao histórico de aceite | Ninguém; o histórico é escrito a partir dos atos | ADR-V05-001 item 3 |
| Repositório gravava sem verificador | Exige verificador ou autoridade interna | E3 |

## Próximo passo
1. Abrir o PR do B1 contra a `main`, quando o proprietário autorizar, para rodar o CI completo, incluindo o job de mutações.
2. Entregar [[G1-REVIEW-V05]] ao Codex.

O parecer máximo continua sendo "G1 parcial: núcleo". Sem merge, sem B2 e sem credenciais reais.


## Remediação dirigida pós-auditoria independente (2026-12-01)

Parecer vigente do Codex: **NÃO APTO para G1 parcial: núcleo** (lacunas de evidência A-02, A-03, A-04; sem vulnerabilidade confirmada). Relatório completo e rastreabilidade A-01 a A-04: `docs/evidence/remediation-v05-b1/RELATORIO_REMEDIACAO.md`.

| Marco | Commit |
|---|---|
| Base auditada | `727e36f` |
| Auditoria do Codex incorporada sem alterações (autoria original) | `f33fdaa` |
| A-02 (validade das ingestões), A-04 (`codigo:11`), matriz golden e mutações por campo/papel | `8f155cf` |
| Matriz estendida (ausente→valor, histórico), equivalências executáveis, `MUTATION_EQUIV` | `2f329bf` (**versão final candidata do código**) |
| Relatório, evidências, checkpoint e handoff (somente documentação) | commits seguintes |

**Resultados no `2f329bf`:** `npm test` 518/518 (0 ignorados); navegador 37/37; smoke aprovado; testes do Codex 12/12 (executados no lugar, sem edição); campanha completa **2.787 mutações: 2.618 mortas, 169 equivalentes, 0 sobreviventes, 0 tempo esgotado, 0 inválidas**.

**Mudanças de comportamento do produto (únicas):** nenhuma ingestão grava dado fora do esquema declarado — enum inválido, campo ou aninhado desconhecido, tipo errado e chave `__proto__` são recusados por inteiro (restauração/migração: 422 `invalid_backup`; sincronização: `invalid`; gravação em bloco: erro dentro da transação, sem rastro). A autorização e a tabela Default Deny **não mudaram**. Quatro campos do esquema declarado foram corrigidos para a forma real (`agentRuns.context`, `nodes.fields`, `syncRuns.changes`, `connections.errors`).

**Equivalências:** das 21 da auditoria, **2 refutadas** (`codigo:11:completude`; `min:approvals.history:historico`) e agora detectadas; 19 mantidas; mais 150 equivalências de dupla defesa novas, cada uma com medição e precondição estrutural executável (`tests/v05-equivalence-preconditions.test.mjs`).

**Retomada:** `git fetch origin && git switch feature/v0.5-agent-integration && npm ci && npm test`. Para mutações use sempre uma **cópia isolada** (`docs/evidence/remediation-v05-b1/executar-lote.sh <sha> <saida> <ids>`), nunca a árvore de trabalho.

**Pendências:** reauditoria dirigida do Codex (`vault/09 - Handoffs/HANDOFF_REAUDIT_V05_B1.md`); R-A02-1 (dados antigos não revarridos), R-A02-2 (sincronização real não exercitada), REM-004 aberto. Sem merge, sem B2, sem credenciais reais; G1 integral não declarado.


## Segunda remediação: CI Windows e verificação de bancos (2026-12-01)

Run 46764052441 (sobre `a10ff31`): Linux verde; Windows falhou em 3 testes **meus**. Detalhe, reproduções e correções: `docs/evidence/remediation-v05-b1-ci/RELATORIO_CI_E_INTEGRIDADE.md`.

- **Causas:** (1) lista `.ids` lida com `split('\n')` e convertida em CRLF no checkout do Windows; (2) e (3) testes I5/I6 removiam a pasta temporária antes de fechar o SQLite (`t.after` roda em ordem de registro; Windows: EBUSY). Reproduzidas em Linux (CRLF; detector de arquivo aberto). Correção mínima, sem timeout maior nem teste enfraquecido; varredura da suíte inteira: nenhum outro teste com o defeito.
- **Verificação de bancos (nova, somente leitura):** `npm run hermes -- verify [arquivo.db]` (`server/persistence/inspect.mjs`); `restore` mostra o relatório da cópia como aviso não bloqueante. Nunca migra nem corrige.
- **`imported → declared` só para quem aprova:** impacto avaliado (1 decisão em 6.680; sem efeito na interface; proveniência preservada), **não implementado**: quebraria o teste do Codex `Risco 4`, que deve ser preservado. Decisão pendente (A/B/C em `IMPACTO_imported-declared.md`; patch pronto).
- **Política de arquivo inválido:** confirmada — recusa integral, sem quarentena parcial.
- **Versão final candidata do código:** `9d92271` (depois dele só documentação). `npm test` 523/523; navegador 37/37; smoke; testes do Codex 12/12; campanha 2.787 mutações sem sobreviventes (cópias isoladas).


## Terceira rodada (2026-12-02): política `imported → declared`, golden estruturalmente válida
Relatório: `docs/evidence/remediation-v05-b1-policy/RELATORIO.md`. Handoff: `vault/09 - Handoffs/HANDOFF_REAUDIT_V05_B1.md`. Decisão: `vault/03 - Decisions/DA-V05-B1-01-IMPORTED-DECLARED.md`.

- **Código final candidato: `9e8bc18`** (`server/` e `dist/` iguais a `e15b7a0`). `npm test` 531/531; navegador 37/37; smoke; 0 arquivos abertos; testes do Codex idênticos (blobs conferidos).
- **DA-V05-B1-01 (opção A, condicionada à revisão do Codex):** `imported → declared` só para proprietário e administração; teste original do Codex ("Risco 4") preservado, rodado sob a política anterior e excluído da execução normal só pelo nome; proibição ao colaborador e permissão a quem aprova cobertas em testes separados.
- **Seis estados sintéticos da reauditoria (`golden-estrutura.json`, `e85573d`):** eram registros gerados com estrutura aninhada inválida (`nodes.external`, `snapshots.nodes`); `fill` agora respeita o tipo declarado; teste de validade estrutural de toda a golden; 0 expectativas de autorização mudaram. A investigação das transições do agente a partir de estado ausente foi mantida **à parte** (não resolve a ressalva).
- **Mutações:** completa em `e15b7a0` (2.788: 2.619 mortas, 169 equivalentes, 0 sobreviventes) e 605 afetadas revalidadas em `9e8bc18` (idênticas). Sempre em cópias isoladas.
- **Pendências:** revisão do Codex (política, inspeção de bancos, golden estrutural); `verify` não repara nada; REM-004 aberto. Sem merge, sem B2, sem credenciais reais.


## Remediação final F-01/F-02 (2026-12-02) — homologação independente final (`ed64b00`, head auditado `aef7ca4`)
Relatório: `docs/evidence/remediation-v05-b1-f01/RELATORIO_F01_F02.md`. Handoff restrito: `vault/09 - Handoffs/HANDOFF_REAUDIT_F01_F02_V05_B1.md`.

- **Código final candidato: `a6206a2`.** A homologação confirmou política, golden e mutações; restavam F-01 (bloqueante) e F-02.
- **F-01:** `verify` criava `-wal`/`-shm` e alterava o `-shm` preexistente (abertura `readOnly` de banco WAL). Agora inspeciona **cópia isolada e consistente** (principal + WAL + journal, sem `-shm`, estabilidade conferida, recusa explícita se o banco mudar); o original nunca é aberto; sem `immutable=1`. A afirmação anterior de "somente leitura/sem auxiliares" estava errada e foi corrigida nos documentos.
- **F-02:** esquema incompleto vira relatório estruturado; `restore` recusa a cópia inutilizável com o diagnóstico, sem alterar o destino.
- Testes do Codex (`verificar-sqlite`, `contratos-finais`) incorporados sem edição e executados no `npm test` (547/547). Navegador 37/37; smoke aprovado.
- Nada mais mudou: autorização, golden e repositório idênticos a `aef7ca4`. Sem merge, sem B2, sem credenciais reais.

- **Encerramento SQLite (F-01a/F-01b/F-02a):** política DA-V05-B1-02 (só banco parado/backup autocontido); `verify`/`restore` recusam fonte com WAL/journal; restauração instala a cópia validada (SHA-256); `npm test` 558/558, navegador 37/37, smoke. 3 testes do Codex substituídos por decisão (variantes no teste novo). Handoff: `vault/09 - Handoffs/HANDOFF_FINAL_F01A_F01B_F02A_V05_B1.md`. Relatório: `docs/evidence/remediation-v05-b1-sqlite-escopo/RELATORIO_ESCOPO_SQLITE.md`.
- **Correção do CI 46796138330 (Windows):** `restoreDatabase` não manipula mais auxiliares do destino; destino dependente de WAL/journal é recusado; falha de instalação preserva o destino. `npm test` 560/560.
