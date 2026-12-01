# Terceira rodada: política `imported → declared`, inspeção de bancos e estados sintéticos

Decisões do proprietário recebidas: (1) rejeição integral de arquivo inválido — confirmada; (2) abordagem não destrutiva de inspeção de bancos — aprovada; (3) `imported → declared` — **opção A, condicionada à revisão independente do Codex**, com teste original preservado como evidência da política anterior. Sem merge, sem B2, sem credenciais reais, G1 integral não declarado.

- **Código final candidato:** `e15b7a0` (somente documentação depois dele). Base da rodada: `9d92271`.
- **Publicação:** um único push consolidado (para evitar ciclos de CI motivados só por documentação). O run em andamento sobre `8b85746` **não foi interrompido**: o push só ocorreu depois do término dele.

## 1. O que mudou
| Item | Mudança | Arquivos |
|---|---|---|
| Política | `imported → declared` só para proprietário e administração (`DA-V05-B1-01`) | `server/auth/permission-table.mjs` (1 linha) |
| Teste do Codex "Risco 4" | **Inalterado** (blob `52b4589…`); rodado sob a política anterior por pré-carregamento; excluído da execução normal **só pelo nome** | `tests/helpers/legacy-policy-imported-declared.mjs`, `scripts/test.mjs`, grupo `independentes-codex` em `scripts/meta-audit/table-mutations.mjs` |
| Expectativas da política nova | política, proveniência, histórico e evidência histórica | `tests/v05-policy-imported-declared.test.mjs`; matriz E1 (`tests/v05-authorization-expectations.test.mjs`) com comentário citando a decisão |
| Golden | 1 decisão muda (colaborador `A → N`), nenhuma outra; invariante "o que já foi conferido (verificada ou importada) só muda por quem aprova" estendida | `tests/fixtures/v05-authorization-golden.json`, `tests/v05-authorization-golden.test.mjs` |
| Seis estados sintéticos | caracterização (alcançabilidade e efeito), sem mudar comportamento | `tests/v05-golden-synthetic-states.test.mjs` |
| Mutação nova | `min:evidence.verification:imported>declared` (devolver a transição a quem escreve): o conjunto passa de 2.787 para **2.788** IDs | gerado pelo executor |

Inspeção de bancos e correções do CI Windows: entregues na rodada anterior (`remediation-v05-b1-ci/`), publicadas junto neste push.

## 2. Impacto da política (medido)
1 de 6.680 decisões; nenhuma ação de interface; sem efeito na sincronização; origem fixa e selo de origem preservam proveniência; mudança registrada com a conta autenticada (teste). Detalhe: `remediation-v05-b1-ci/IMPACTO_imported-declared.md`.

## 3. Seis estados sintéticos da golden
Seis decisões `A` do agente em registros sem campo de estado: 2 de eventos **inalcançáveis** (eventos só recebem acréscimos) e 4 alcançáveis sem escalada (evidência `null>declared`; sessão própria `null>started|interrupted|finished`). Nada foi alterado; a pergunta de política vai ao Codex (handoff, seção 3).

## 4. Resultados (código `e15b7a0`)
| Verificação | Resultado |
|---|---|
| `npm test` | **528/528**, 0 falhas, 0 ignorados |
| `npm run test:browser` | 37/37 |
| smoke | aprovado |
| Testes do Codex | 11 de 12 executados normalmente (todos passam); "Risco 4" passa **sob a política anterior** e falha sob a vigente (ambos verificados por teste); arquivos idênticos aos da auditoria |
| Varredura de arquivos abertos (Windows/EBUSY) | 0 ocorrências |
| Campanha completa em 4 cópias isoladas | __CAMPANHA__ |
| CI | __CI__ |

## 5. Riscos residuais
Os da rodada anterior (dados antigos já gravados — agora **detectáveis** por `verify`, não corrigidos; sincronização real do GitHub não exercitada; REM-004 aberto) e: a política é **condicional** à revisão do Codex; a exclusão por nome do "Risco 4" é um mecanismo a validar por ele; os quatro estados sintéticos alcançáveis seguem permitidos.
