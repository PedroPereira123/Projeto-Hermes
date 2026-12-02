# Terceira rodada: política `imported → declared`, inspeção de bancos e estados sintéticos

Decisões do proprietário recebidas: (1) rejeição integral de arquivo inválido — confirmada; (2) abordagem não destrutiva de inspeção de bancos — aprovada; (3) `imported → declared` — **opção A, condicionada à revisão independente do Codex**, com teste original preservado como evidência da política anterior. Sem merge, sem B2, sem credenciais reais, G1 integral não declarado.

- **Código final candidato:** `9e8bc18` (somente documentação depois dele). `server/` e `dist/` são idênticos aos de `e15b7a0` (a correção da golden mexeu só em testes e scripts). Base da rodada: `9d92271`.
- **Publicação:** um único push consolidado (para evitar ciclos de CI motivados só por documentação). O run em andamento sobre `8b85746` **não foi interrompido**: o push só ocorreu depois do término dele.

## 1. O que mudou
| Item | Mudança | Arquivos |
|---|---|---|
| Política | `imported → declared` só para proprietário e administração (`DA-V05-B1-01`) | `server/auth/permission-table.mjs` (1 linha) |
| Teste do Codex "Risco 4" | **Inalterado** (blob `52b4589…`); rodado sob a política anterior por pré-carregamento; excluído da execução normal **só pelo nome** | `tests/helpers/legacy-policy-imported-declared.mjs`, `scripts/test.mjs`, grupo `independentes-codex` em `scripts/meta-audit/table-mutations.mjs` |
| Expectativas da política nova | política, proveniência, histórico e evidência histórica | `tests/v05-policy-imported-declared.test.mjs`; matriz E1 (`tests/v05-authorization-expectations.test.mjs`) com comentário citando a decisão |
| Golden | 1 decisão muda (colaborador `A → N`), nenhuma outra; invariante "o que já foi conferido (verificada ou importada) só muda por quem aprova" estendida | `tests/fixtures/v05-authorization-golden.json`, `tests/v05-authorization-golden.test.mjs` |
| Seis estados sintéticos (reauditoria) | `fill` recursivo por tipo; validade estrutural testada; 0 expectativas mudaram | `scripts/meta-audit/golden-authorization.mjs`, `tests/v05-authorization-golden.test.mjs` |
| Transições do agente a partir de estado ausente | investigação adicional, **separada** (não resolve a ressalva) | `tests/v05-agent-absent-state-transitions.test.mjs` |
| Mutação nova | `min:evidence.verification:imported>declared` (devolver a transição a quem escreve): o conjunto passa de 2.787 para **2.788** IDs | gerado pelo executor |

Inspeção de bancos e correções do CI Windows: entregues na rodada anterior (`remediation-v05-b1-ci/`), publicadas junto neste push.

## 2. Impacto da política (medido)
1 de 6.680 decisões; nenhuma ação de interface; sem efeito na sincronização; origem fixa e selo de origem preservam proveniência; mudança registrada com a conta autenticada (teste). Detalhe: `remediation-v05-b1-ci/IMPACTO_imported-declared.md`.

## 3. Seis estados sintéticos da golden (reauditoria) — correção
Os seis casos apontados pelo Codex (`golden-estrutura.json`, `e85573d`) eram registros **sintéticos com estrutura aninhada inválida** (`nodes.external` ×4 e `snapshots.nodes` ×2), gerados por `fill` sem respeitar o tipo de cada chave. Minha leitura anterior (transições do agente) estava errada e foi desfeita.

| Item | Resultado |
|---|---|
| Correção | `fill` recursivo por tipo declarado (`scripts/meta-audit/golden-authorization.mjs`); golden regenerada |
| Expectativas de autorização | **0 de 6.680 mudaram**; 50 registros sintéticos mudaram de valor (os 6 inválidos e 44 que já eram válidos) |
| Teste novo | validade estrutural de **todo** registro sintético (gerado e arquivado) + gerador respeita cada tipo do esquema (`tests/v05-authorization-golden.test.mjs`); vermelho antes da correção, verde depois |
| Classificações de mutação | `MUTATION_EQUIV` nas 1.932 `campo-papel`: mesmo conjunto de 164 com diff zero, **nenhuma contagem mudou**; o teste de precondições das 150 equivalências continua verde |
| Mutações afetadas revalidadas no código final | 605 mutações das coleções `nodes` e `snapshots` reexecutadas em 4 cópias isoladas de `9e8bc18`: **579 mortas, 26 equivalentes, 0 sobreviventes, idênticas ID a ID à campanha completa** (`mutacoes-afetadas-9e8bc18/`) |

**Investigação adicional, registrada à parte** (`tests/v05-agent-absent-state-transitions.test.mjs`; handoff 3-B): transições do agente a partir de estado ausente — 2 inalcançáveis, 4 alcançáveis sem escalada; **não resolve a ressalva** acima.

**Política `DA-V05-B1-01`:** continua condicionada à revisão do Codex. A expectativa nova cobre **explicitamente** a proibição ao colaborador (e a observador e agente) e a permissão a proprietário e administração, em testes separados (`tests/v05-policy-imported-declared.test.mjs`); o teste histórico do Codex segue rastreável (inalterado, executado sob a política anterior, excluído da execução normal só pelo nome).

## 4. Resultados (código `9e8bc18`)
| Verificação | Resultado |
|---|---|
| `npm test` | **531/531**, 0 falhas, 0 ignorados |
| `npm run test:browser` | 37/37 |
| smoke | aprovado |
| Testes do Codex | 11 de 12 executados normalmente (todos passam); "Risco 4" passa **sob a política anterior** e falha sob a vigente (ambos verificados por teste); arquivos idênticos aos da auditoria |
| Varredura de arquivos abertos (Windows/EBUSY) | 0 ocorrências |
| Campanha completa em 4 cópias isoladas | **Completa em `e15b7a0`: 2.788 IDs, 2.619 mortas, 169 equivalentes, 0 sobreviventes, 0 tempo esgotado, 0 inválidas** (o único ID novo, `min:evidence.verification:imported>declared`, é detectado); restauração conferida. Correção posterior da golden revalidada em `9e8bc18` (seção 3). `campanha-completa-e15b7a0/` |
| CI | `8b85746` (rodada anterior): **verde por inteiro** — Linux 3/3, Windows 2/2, navegador e smoke, mutações (43 min). O CI do head final é registrado no comentário do PR (não aqui, para não gerar commit documental depois do push). |

## 5. Riscos residuais
Os da rodada anterior (dados antigos já gravados — agora **detectáveis** por `verify`, não corrigidos; sincronização real do GitHub não exercitada; REM-004 aberto) e: a política é **condicional** à revisão do Codex; a exclusão por nome do "Risco 4" é um mecanismo a validar por ele; os quatro estados sintéticos alcançáveis seguem permitidos.
