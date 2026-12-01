---
id: TEST-V04
title: Testes e medições da v0.4
type: test-report
status: recorded
authors: [claude]
created: 2026-11-30
related_documents: [REPORT-V04, SEC-REVIEW-V04, PLAN-V04, REAUDIT-V04, CP-V04-REMEDIATION]
---

# Testes e medições da v0.4

Ambiente local: Windows 11 Pro 10.0.26200, Node 26.13.1, Git 2.56.0, AMD Ryzen 5 8600G, Microsoft Edge. Resultados do CI em [[REPORT-V04]] e no Pull Request.

## Suítes

| Camada | v0.3.2 | v0.4 |
|---|---|---|
| `npm test` | 167 aprovados, 2 pulados | 259 aprovados, 2 pulados |
| `npm run test:browser` | 28 | 37 |
| Smoke da v0.3 | aprovado | aprovado |

Depois da reauditoria (V04-REMEDIATION, commit `5432f79`): `npm test` 287 testes, 285 aprovados, 2 pulados, em Node 22.13.0, 24.23.0 e 26.13.1 (Windows 10 local) e no CI (Ubuntu ×3, Windows ×2); navegador 37. Ver [[CP-V04-REMEDIATION]].

Os 2 pulados são CLA-AUD-001 e 002, desativados no Windows pelo próprio teste; no Linux do CI eles rodam.

| Arquivo | Cobre |
|---|---|
| `v04-persistence` | ida e volta, integridade referencial, atomicidade, idempotência, histórico, esquema, backup e restauração |
| `v04-concurrency` | mesclagem, conflitos, grupos acoplados, exclusão, estado substituído, várias sessões |
| `v04-migration` | prévia, idempotência, quarentena, arquivos corrompidos, estado da v0.1, referências externas |
| `v04-auth`, `v04-security` | sessões, revogação, limites, CSRF, isolamento, papéis, autoridade do GitHub, tentativas de contorno |
| `v04-bridge` | pareamento, assinaturas, repetição, lista fechada, limites, revogação, desconexão |
| `v04-memory-git`, `v04-branch-ui` | lote, orçamento, cancelamento, modo estrito, proveniência, ancestralidade, redaction |
| `v04-github`, `v04-github-queries` | paginação, falha isolada, transferência, CI, sincronização no servidor, estrutura das consultas |
| `v04-remote` | motor de sincronização da interface contra o servidor real |
| `e2e/hermes.spec.mjs` | primeiro acesso, migração, persistência, sincronização, conflito, sessões, papéis, larguras de 320 a 1366 px |

## Alterações em testes anteriores (mudança de comportamento intencional)

- CLA-AUD-006: a nota removida só do worktree agora é `state: tracked` com `worktreeState: removed` (CLA-AUD-013).
- `v03-context`: os commits do relatório vêm de `exclusive` (CLA-AUD-009).
- A suíte de navegador antiga roda com `ATLAS_PERSISTENCE=off`.
- O guarda do CI passa a exigir o novo mínimo do Node pela mesma regra de antes.

## Defeitos encontrados durante o desenvolvimento

| Defeito | Como apareceu | Situação |
|---|---|---|
| Consulta principal do GitHub com uma chave a menos, introduzida pela paginação: a leitura real falharia | inspeção do texto gerado; as fixtures não interpretam GraphQL | corrigido, com teste de estrutura |
| Colaborador excluía solicitações, decisões e evidências verificadas, alterava conteúdo já aceito e apagava históricos | testes de ataque da revisão própria | corrigido |
| Consulta longa da ponte lia o banco já fechado no encerramento (500) | log nos testes da ponte | corrigido |
| Barra superior estourava 320 px com nome de projeto longo | teste de navegador | corrigido |

## Falha intermitente em aberto

> **Atualização (V04-REMEDIATION):** reaberta como REM-004. Não reproduzida em 20 execuções locais nem no CI; causa ainda não identificada; o teste agora registra requisições e campos se falhar. Ver [[CP-V04-REMEDIATION]], bloco 5.

Na primeira execução completa da verificação final, o teste "primeiro acesso" do modo central falhou: o segundo envio da configuração não tinha terminado após 5 s (a tela ainda mostrava o erro do primeiro envio, proposital, e os campos preenchidos). Nas **9 execuções completas seguintes**, 3 delas repetindo `npm ci` antes, os 37 testes passaram. Com registro de requisições, o mesmo envio levou de 13 a 255 ms. O rastro da execução que falhou foi sobrescrito antes de ser analisado. **A causa não foi identificada**; pode ser lentidão do ambiente ou um defeito não reproduzido. O tempo limite não foi alterado. Se voltar a ocorrer, preserve `test-results/` antes de rodar de novo.

## Reauditoria (V04-REMEDIATION)

- **Node 22.13.0 no Windows** não tinha sido executado: 3 testes falhavam (REM-002), corrigido. A suíte passa a rodar localmente em 22.13.0, 24 e 26.
- **Meta-auditoria por mutação:** 9 de 30 defesas críticas podiam ser desligadas sem nenhum teste falhar; agora 30/30 são detectadas (`scripts/meta-audit/`, `docs/evidence/v04-remediation/`).
- **Contrato GraphQL:** as fixtures do GitHub só podem devolver campos que a consulta seleciona, e variáveis declaradas e usadas precisam coincidir (`tests/helpers/graphql-contract.mjs`). Era a lacuna que deixou passar o defeito de `Q_ITEMS`.
- Números finais em [[REAUDIT-V04]] e no último bloco de [[CP-V04-REMEDIATION]].

## Medições

### Leitura de documentos do Git (`node scripts/benchmark-memory.mjs`)

Repositórios sintéticos, uma execução por tamanho, mesma máquina, antes e depois da mudança. Valores em ms.

| Documentos | Índice commitado antes → depois | Revisão histórica antes → depois | 1 processo por blob | `cat-file --batch` |
|---|---|---|---|---|
| 100 | 4.941 → 259 | 4.684 → 150 | 4.845 | 55 |
| 500 | 24.348 → 334 | 23.079 → 187 | 24.751 | 59 |
| 1.000 | 46.498 → 388 | 46.066 → 215 | 47.743 | 66 |
| 5.000 (índice cortado em 1.000) | 62.379 → 537 | 48.618 → 222 | 238.667 | 172 |

Com o limite ampliado só para a medição, o índice dos **5.000** documentos levou 591 ms. O limite do produto continua em 1.000 documentos e 10 MiB. No Linux a diferença deve ser menor, porque criar processos é mais barato; não foi medida.

### Persistência (`node scripts/benchmark-persistence.mjs`)

Mediana de 5 repetições; os projetos da demonstração mais um projeto sintético. O "ciclo de uma edição" inclui calcular a diferença, aplicar com validação e reler o estado.

| Nós importados | Carga inicial | Ler o estado | Ciclo de uma edição | Backup |
|---|---|---|---|---|
| 100 | 57 ms | 2 ms | 13 ms | 13 ms |
| 500 | 76 ms | 6 ms | 34 ms | 29 ms |
| 1.000 | 168 ms | 11 ms | 60 ms | 55 ms |

Nenhuma meta de desempenho foi definida. O estado é transferido inteiro ao navegador; não há leitura parcial.

## Roteiro manual com a linha de comando

Em pastas temporárias: `npm start` imprimiu o código de configuração; ponte pareada e executada com este repositório em modo estrito (41 documentos, nenhum indisponível); comparação `origin/main..HEAD` com o mesmo número de commits exclusivos do `git rev-list` (9 naquele commit); `backup`, `reset-password` (a sessão anterior passou a receber 401) e `restore`. O roteiro é temporário e não está versionado.

## Não verificado

- API real do GitHub: **verificada em leitura na reauditoria (2026-12-01)**, ver [[GH-HOMOLOG-V04]]. Continuam só com fixtures: listas com mais de uma página, CI importado pelo servidor e transferência de Issue.
- Ponte entre máquinas diferentes ou por HTTPS.
- Safari, Firefox, aparelhos físicos, leitor de tela e WCAG integral. Contraste das telas novas não foi medido.
- Testes de carga, execução prolongada e queda de energia.
