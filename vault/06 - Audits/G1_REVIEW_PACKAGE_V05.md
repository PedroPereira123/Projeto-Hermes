---
id: G1-REVIEW-V05
title: "Pacote de auditoria independente do G1 (núcleo) para o Codex"
type: review-package
status: ready-for-review
authors: [claude]
created: 2026-12-01
base_commit: 7d3bc86d39b704cfa14ae5c4a10fcc5c320dec96
branch: feature/v0.5-agent-integration
related_documents: [ADR-V05-001, PLAN-V05-B1, CP-V05-B1, ACCEPT-V05, RISKS-V04, AUTH-ARCH, HOMOLOG-V05]
---

# Pacote de auditoria independente do G1 (núcleo) — para o Codex

**Revisor designado pelo proprietário:** Codex (fornecedor diferente do implementador, Claude Opus).

**O que se pede:** parecer sobre o **"G1 parcial: núcleo"** (apto, apto com ressalvas ou não apto), com achados reproduzíveis.

**O que não se pede nem se autoriza:**
- não aprovar o G1 integral, que depende do B3 (ver seção 6);
- não habilitar credenciais reais;
- não fazer merge;
- não alterar a especificação.

## 1. Escopo
- **Diferença revisada:** `7d3bc86..feature/v0.5-agent-integration` (PR do B1 contra a `main`).
- **Normas:** [[ADR-V05-001]] e a nota de aplicação; DA-03; critérios do G1 em [[ACCEPT-V05]]; exigências E1–E5 em [[PLAN-V05-B1]].
- **Comportamentos que mudaram em relação à v0.4:** tabela em [[CP-V05-B1]].

## 2. Artefatos

| Artefato | Arquivo | O que revisar |
|---|---|---|
| Esquema declarado | `dist/domain/schema.mjs` | Toda coleção, campo e campo aninhado; enums vindos do domínio |
| Tabela única | `server/auth/permission-table.mjs` | Papéis por ato; transições par a par (sem curinga); travas; `AUTHORSHIP` |
| Verificador | `server/auth/permissions.mjs` | Interpretação da tabela; ausência de dispensa por origem; carimbo de autoria; `CONDITIONS` |
| Repositório | `server/persistence/repository.mjs` | `SERVER_AUTHORITY`; registro carimbado; `reload` |
| Rota e sincronização | `server/hermes/api.mjs`, `server/hermes/sync.mjs` | Identidade e nome da conta; autoridade interna só na sincronização |
| Cliente | `dist/features/hermes/store.mjs` | Relê o estado quando o servidor carimbou |
| Testes gerados | `tests/v05-default-deny.test.mjs` | Completude (esquema × tabela × semente × importação) e pares derivados da tabela |
| Testes independentes (E1) | `tests/v05-authorization-expectations.test.mjs` (matriz) e `tests/v05-authorization-behavior.test.mjs` (HTTP) | Expectativas escritas à mão; **não importam a tabela** |
| Fronteira (E3) | `tests/v05-trust-boundary.test.mjs` | Origem e autoridade forjadas; reaplicação de conflito; inventário de pontos de entrada |
| Mutações (E2) | `scripts/meta-audit/table-mutations.mjs` | Gerador e executor; tempo esgotado à parte |
| Evidências | `docs/evidence/v05-b1/` | Execução vermelha antes da implementação; resultado das mutações |

**Testes existentes alterados** (só para declarar a autoridade do servidor em chamadas diretas ao repositório, que testam mecânica e não autorização):
- `tests/helpers/v04.mjs` (cliente de repositório);
- `tests/v04-persistence.test.mjs`;
- `tests/v04-remediation.test.mjs`;
- `tests/v04-concurrency.test.mjs`;
- `scripts/benchmark-persistence.mjs`.

Nenhuma asserção foi afrouxada.

## 3. Pontos de entrada internos (E3)

| Ponto | Arquivo | Disparado por | Quem pode disparar | Autorização |
|---|---|---|---|---|
| Alterações do cliente | `server/hermes/api.mjs` (`POST /api/hermes/changes`) | Interface autenticada por cookie | Qualquer conta com associação ao projeto | Verificador, com a identidade da sessão; origem gravada como `ui` |
| Reaplicação de conflito | `api.mjs` (`POST /api/hermes/conflicts/:id`) → `repository.resolveConflict` | Autor do envio original | Quem ainda escreve no projeto | Verificador, com o papel **atual** (teste E3) |
| Sincronização GitHub e importação de CI | `server/hermes/sync.mjs` (`commit`) | `POST /api/hermes/sync`, `POST /api/hermes/ci` | Quem escreve num projeto conectado; importar Project novo, só o proprietário | `SERVER_AUTHORITY`; as operações vêm do provedor, não do corpo da requisição |
| Substituição de estado (semente, restauração) | `repository.replaceState` | `POST /api/hermes/replace` | Só o proprietário da instância | Interno (não usa `applyChanges`) |
| Migração e importação de projetos | `repository.importProjects` via `server/persistence/migration.mjs` | `POST /api/hermes/migration/*` | Só o proprietário da instância | Interno (não usa `applyChanges`) |

O teste "inventário" falha se surgir outra chamada a `applyChanges` sem verificador ou se a autoridade interna aparecer fora da sincronização.

## 4. Resultado das mutações (E2)

Campanha final em `5433393` (Windows 10, Node 26.13.1). Evidência em `docs/evidence/v05-b1/mutations/` (TSV por mutação e resumo JSON).

| Resultado | Quantidade |
|---|---|
| Mutações geradas | 855 |
| Mortas | 834 |
| Equivalentes, com justificativa | 21 |
| Sobreviventes | 0 |
| Tempo esgotado (não conta como detecção) | 0 |
| Inválidas | 0 |

**Quem detectou as 834 mortas:**
- só os testes gerados: 223;
- só a matriz E1, independente da tabela: 354;
- ambos: 252;
- só os testes HTTP do E1, do E3 ou a regressão da v0.4: 5.

**Tipos de mutação:**
- remoção de linhas e transições;
- papel mínimo rebaixado;
- servidor aberto ao cliente;
- ampliação a observador e a agente;
- transições indevidas;
- remoção e abertura de selos e travas;
- autoria removida;
- 35 mutações no código (origem, histórico, completude, condições, propriedade).

**Histórico da campanha:** a primeira rodada (847 mutações) deixou 40 sobreviventes. Eles foram cobertos por testes novos e por duas regras (eventos imutáveis; histórico sem transição negado). As 21 restantes são equivalentes, com motivo registrado no executor e no resumo. **Revisor: confira se cada equivalência se sustenta.**

## 5. Riscos e limitações conhecidos (para confirmar ou refutar)
1. **Carimbo com edição pendente.**
   - Se o cliente tiver edições ainda não enviadas quando o servidor carimba, ele não relê o estado e a cópia local fica com a autoria antiga.
   - Uma alteração posterior do mesmo histórico é comparada ignorando as chaves de autoria. A de outros campos carimbados é descartada, não recusada.
   - Efeito: só exibição até a próxima leitura. Sem ganho de privilégio.
2. **Sessões anteriores ao B1** não têm `ownerAccount`: nenhum agente as altera; humanos que escrevem, sim.
3. **Sessão interrompida deixou de ser selada.** É afrouxamento deliberado, previsto no plano para os seis estados do B2.
4. **`imported → declared` continua permitido a quem escreve**, como na v0.4. Fica a avaliar se deveria ser de quem aprova.
5. **Excluir projeto:** a tabela permite a administração, mas o repositório recusa a exclusão direta de projetos. Projetos só saem por substituição explícita.
6. **Condições em código.** As travas referenciam condições nomeadas implementadas em `CONDITIONS`. A tabela é declarativa, mas a semântica das condições é código, e as mutações cobrem cada condição.
7. **Validação de aninhados só na gravação pelo cliente.** Dados gravados pela sincronização (autoridade interna) não passam pelo verificador. A completude é conferida em teste com a semente e uma importação real de demonstração.
8. **Mutações de ampliação para observador e agente por coleção, não por campo:** um campo individual ampliado pode não ter mutação própria.
9. **Mutações da tabela:** os grupos HTTP só rodam quando a mutação sobrevive à matriz E1, para manter o tempo viável.
10. **Mesmo fornecedor:** a implementação e os testes E1 foram escritos pelo mesmo implementador. A independência real vem desta revisão.
11. **REM-004** segue aberto (fora do escopo do B1).

## 6. Critérios do G1: comprovado no B1 × dependente do B3 (E4)

| Item do G1 | Comprovado no B1 | Depende do B3 |
|---|---|---|
| 1 Tabela única | sim | — |
| 2 Sem desvio por origem | sim, no verificador, no repositório e na rota atual | teste nas rotas `agents/v1` |
| 3 Completude por esquema | sim (16 coleções, incluindo as vazias na semente) | revalidar com as coleções e campos novos do B2/B3 |
| 4 Pares, selos, autoria, AgentRun, isolamento | sim, com o papel `agent` atual | propriedade por credencial e identidade persistida (B2/B3) |
| 5 Mutações | sim, para as regras do B1 | mutações das regras novas do B2/B3 |
| 6 Agentes sem `changes` livre ou estado integral | só as regras do papel no verificador | testes das rotas de agentes (B3) |
| 7 R-01, R-03, R-13 | R-01 e R-03 no núcleo; R-13 no modelo atual | R-13 com credencial real de agente |
| 8 Revisão independente | **esta revisão (Codex)** | revisão complementar das rotas |
| 9 Sem dispensa por agente | sim | — |

**Parecer máximo possível nesta etapa: "G1 parcial: núcleo". Não libera credenciais reais.**

## 7. Como reproduzir

```
git fetch origin
git switch feature/v0.5-agent-integration
npm ci
npm test
npm run test:browser
node scripts/meta-audit/table-mutations.mjs <pasta-de-saída>
```

Para checar a independência do E1: `grep -n permission-table tests/v05-authorization-*.test.mjs` não deve encontrar nada.

## 8. Prompt para o Codex

> Você é o revisor independente do G1 parcial (núcleo) da v0.5 do Projeto Hermes. Leia este pacote, o ADR-V05-001 com a nota de aplicação, o PLAN-V05-B1 (E1–E5) e o checkpoint CP-V05-B1. Trate pareceres e testes do implementador como hipóteses.
>
> Procure ativamente:
> - campo, coleção, campo aninhado ou transição sem linha;
> - ato que um papel consegue fazer e não deveria (observador, colaborador, agente; aprovar, decidir, verificar, dispensar aceite, reescrever histórico);
> - qualquer forma de dispensar o verificador pela origem, pelo corpo da requisição ou por outra rota;
> - autoria que ainda venha do cliente;
> - sessão de agente alterável por outro agente;
> - selo contornável;
> - dado do GitHub editável;
> - divergência entre a tabela e a matriz E1;
> - mutação relevante que não exista no executor.
>
> Escreva testes e mutações próprios; tempo esgotado não conta como detecção. Confirme ou refute os riscos da seção 5. Entregue o parecer (apto, apto com ressalvas ou não apto) **somente para o "G1 parcial: núcleo"**, com achados reproduzíveis e gravidade.
>
> Não aprove o G1 integral, não habilite credenciais, não faça merge e não altere a especificação.
