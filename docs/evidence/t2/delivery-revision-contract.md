# T2 — Contrato de Revisão e Identificação de Entregas (`ADR-HC-004`, crit. 1)

- **Data:** 2026-12-26
- **Implementação:** `packages/hermes-core/src/canonical.ts`, `packages/hermes-core/src/ops.ts`, `packages/hermes-core/src/progress.ts`, `packages/hermes-core/src/states.ts`, `packages/hermes-core/src/validate.ts`, `apps/server/src/hermes/HermesService.ts`
- **Suítes verificadoras:** `packages/hermes-core/test/canonical.test.ts`, `reg-d1-d2-d3.test.ts`, `fixtures-100-25.test.ts`, `apps/server/src/hermes/HermesService.test.ts`, `HermesWave4E2E.integration.test.ts` (Run `51900932205`)

## 1. Canonicalização (RFC 8785 + normalização contratual Hermes)

1. Ordenação de chaves de objetos por **unidades de código UTF-16** (`Array.prototype.sort`), não por `localeCompare` nem por ponto de código Unicode.
2. Pré-processamento textual aplicado **antes** da serialização nos campos textuais definidos pelo contrato: `trim()` e normalização de quebras de linha (`\r\n` e `\r` → `\n`).
3. **Sem normalização Unicode NFC:** sequências NFC e NFD produzem hashes distintos (coberto por vetor de teste).
4. **Exclusão de campos voláteis** (timestamps transitórios, estado derivado, contadores voláteis).
5. `undefined` omitido; `null` preservado explicitamente (campo ausente ≠ `null`).
6. Substitutos UTF-16 isolados tratados conforme especificação; critérios mantidos na ordem do domínio; evidências submetidas e filhas ordenadas por `id`.
7. Hashing provido via porta pura `DigestPort` (`sha256Hex(utf8Text)`), sem importar `node:crypto` em `packages/hermes-core/src/`.

## 2. Identificadores criptográficos de entrega

- **`deliveryContentHash`:** SHA-256 hexadecimal minúsculo (UTF-8) do conteúdo material canônico da entrega.
- **`deliveryRevision`:** SHA-256 hexadecimal minúsculo (UTF-8) da representação canônica de `{ "deliveryContentHash": ..., "nodeId": ..., "projectId": ..., "sequence": ... }` (chaves em ordem UTF-16; `sequence` inteiro positivo ≥ 1).

### Vetores de teste fixos verificados (Ubuntu e Windows 2025)

| Vetor | Valor esperado (SHA-256) | Arquivo de teste |
| --- | --- | --- |
| `deliveryContentHash` | `b2ef77038d781d174c0e4e463242d6e80c67e60815b9672498e5264b13ee3b8e` | `packages/hermes-core/test/canonical.test.ts:169` |
| `deliveryRevision` (`projectId: "atlas"`, `nodeId: "atlas-3"`, `sequence: 1`) | `28a5912656b197816213fe45e44195fedd50a99a915c43d00128786fad6ec54f` | `packages/hermes-core/test/canonical.test.ts:174` |

Vetor adicional coberto: `sequence: 2` altera o hash; `sequence: 0` lança `RangeError`; diferenças de emoji, `U+FF5E`, CRLF vs LF, espaços nas pontas, NFC vs NFD e ausente vs `null` verificadas nos dois sistemas operacionais (`hermes-core`: `149/149`, mais `boundary-rule`: `22/22` = `171/171` em Ubuntu e Windows 2025).

## 3. Regras de mudança material, revisão, aprovação e estado formal

| Regra | Comportamento contratual | Prova |
| --- | --- | --- |
| **Folha local aprovada — mudança material (`D1`)** | Edição de `title`, `description`, `criteria` (incluindo `met: true → false`) ou `addEvidence` invalida aceite via `resetAcceptance`, grava `acceptanceHistory`, `reviewStale.invalidated = true` e evento `Aceite desatualizado`. | `REG-D1-01..04` (RED → GREEN) |
| **Mudanças não materiais** | Alteração de planejamento (`weight`, dependências, metadados não materiais) e `criterion.met: false → true` **preservam** aceite. | `REG-D1-05` |
| **Ciclos via hierarquia (`D2`)** | Modelagem `start:`/`end:` detecta ciclos diretos e indiretos entre atividade e grupo ancestral reportando exatamente 1 issue (`dependency-cycle`); semente sintética válida. | `REG-D2-01..05` (RED → GREEN) |
| **Grupo e estado formal (`D3`)** | Conclusão formal (`formalState: "complete"`, `complete: true`) de grupo exige revisão, aprovação e critérios próprios; subgrupo incompleto bloqueia aprovação do pai; edição material de filha revoga aprovação dos ancestrais aceitos. | `REG-D3-01..03` (RED → GREEN) + `fixtures-100-25.test.ts` |
| **Separação `100/25` vs `100/100`** | Filhas pesos `3` e `1` executadas, apenas peso `1` aprovada → `execution: 100`, `completion: 25`, `formalState` ≠ `complete`. Ambas aprovadas → `100/100` nas métricas ponderadas; grupo segue `awaiting_approval` até aprovação própria. | `fixtures-100-25.test.ts` e `HermesWave4E2E.integration.test.ts` (`A3`, `A8`, `A9`) |
| **Patch misto** | `updateNode` que mistura campo material com `review`/`approval` no mesmo patch é recusado explicitamente. | `reg-d1-d2-d3.test.ts` |
| **Cálculo derivado** | Métricas agregadas (`execution`, `completion`, `complete`, `formalState`) são sempre derivadas via `progressOf` na leitura (`roadmapGet`, `nodesGet`), nunca armazenadas como agregados autoritativos no `hermes.sqlite` — distinto do valor individual de entrada `node.progress` (persistido em folhas) e dos registros históricos pontuais em `snapshots`. | `HermesService.ts`, `HermesWave4E2E.integration.test.ts` |
| **Vínculo aprovação ↔ revisão (`B-01`)** | `ApprovalRequest` persiste `deliveryContentHash` e `deliveryRevision` (campos `"server"`); `ApprovalHistoryEntry` registra `deliveryRevision`. Julgamento sobre solicitação sem revisão ou com revisão divergente da atual é recusado com `HermesConflictError` antes de qualquer mutação, inclusive em ciclos `A → B → A` (`isSubmitted(state, node)`) e movimentações de ida e volta `G → raiz → G` (`persistRecords` inclui `previousParent` em `touched`). Ao invalidar aceite (`invalidateAcceptance`), solicitações abertas paralelas de entrega têm `deliveryRevision` zerada. | `ops.ts`, `HermesService.ts`, `reg-d1-d2-d3.test.ts`, `HermesService.test.ts` |
| **Alinhamento canônico de `criterion.required` e `description` (`B-06`)** | `criteriaChanged` compara `old.required !== now.required` e `materialChange` compara `before.description !== after.description`, coincidindo com `canonical.ts` quanto a campos ausentes vs presentes (nova revisão invalida aceite da folha e dos ancestrais). *Ressalva `NB-08`:* a comparação textual ainda usa texto bruto em vez de `normalizeText`, podendo invalidar aceite de forma conservadora em edições canonicamente equivalentes (espaços/CRLF) sem avançar sequência. | `ops.ts`, `canonical.ts`, `reg-d1-d2-d3.test.ts`, `HermesService.test.ts` |
| **Semântica de grupo e patch no-op (`NB-06`)** | `updateNode` distingue grupo com filhas (`hasChildren`) e só redefine `review`/`approval` quando há mudança efetiva de estado em folha não executada/não cancelada. | `ops.ts`, `reg-d1-d2-d3.test.ts`, `HermesService.test.ts` |
| **Elegibilidade centralizada e bloqueio de patch (`B-02`)** | `canApproveDelivery(s, node)` valida elegibilidade antes de alterar qualquer registro (`requireEligible: true` no serviço recusa sem mutação). `validate` alinha o aceite de grupo com `hasChildren`. `nodesUpdate` bloqueia `approval: "approved"` / `"rejected"` e também bloqueia voltar de `"awaiting"`/`"rejected"` para `"not_required"` (`not_required` só é aceito na criação ou quando já é `"not_required"`). | `ops.ts`, `validate.ts`, `permissionTable.ts`, `hermesRpc.ts`, `fixtures-100-25.test.ts`, `permissionTable.test.ts`, `HermesService.test.ts` |
| **Redação antes de validação/hash e critérios (`B-04`)** | `identifiersIn(input)` recusa identificadores sujeitos a redação (`HermesValidationError`). `redactDeep` roda antes de `checkState`, `deliveryContentHash`/`deliveryRevision` e persistência (hash idêntico ao conteúdo gravado). `validate` detecta `criterion.id` duplicado no mesmo nó e `evidence.criterion` órfão. | `validate.ts`, `HermesService.ts`, `reg-d1-d2-d3.test.ts`, `HermesService.test.ts` |
| **Limpeza de carimbos em decisão (`B-05`)** | Rejeição ou reabertura de decisão via `approvalsDecide` ou `decisionsUpdate` compartilha a mesma regra (`applyDecisionApprovalStamps` / `applyVerdictToDecision`), limpando `approver`, `approverAccount` e `effective` e preservando carimbos anteriores apenas no histórico/eventos. | `ops.ts`, `HermesService.ts`, `reg-d1-d2-d3.test.ts`, `HermesService.test.ts` |
| **Linhagem de entrega** | Entradas `{ projectId, nodeId, sequence, deliveryContentHash, deliveryRevision, recordedAt }` persistidas em `hermes_delivery_lineage` (chave composta `(project_id, node_id, sequence)`). | `HermesMigrations.ts`, `HermesService.test.ts` |

## 4. Nota de divergência deliberada e ressalvas residuais (`ADR-HC-004: ATENDE COM RESSALVAS`)

Na portabilidade para `packages/hermes-core`, a única diferença textual deliberada no texto gerado de contexto é a normalização de travessão ` — ` para ` - `, mantendo `64/64` asserções dos casos de referência `PRES` intactas (`packages/hermes-core/test/golden-parity-map.json`).

Na confirmação final sobre `a53bbfca77` (`0` bloqueantes), ficaram registradas quatro ressalvas não bloqueantes para disposição na T3:
- **`NB-07` (média):** grupo com apenas revisão técnica (`approval: "not_required"`) pode não registrar sequência intermediária após invalidação enquanto não houver nova submissão.
- **`NB-08` (baixa):** `ops.ts` compara texto bruto em vez de `normalizeText` (invalidação conservadora em espaços/CRLF sem avanço de sequência).
- **`NB-09` (média):** `invalidateAcceptance` retorna cedo sem aceite aprovado, mantendo `rejected`/`in_review`/`changes_requested` em nova revisão material (sem aprovação indevida; julgamentos antigos seguem bloqueados).
- **`NB-10` (média):** reabertura prévia de execução (`in_progress`) seguida de regressão de `criterion.met` em patches separados não zera solicitação paralela aberta na mesma revisão (conteúdo/revisão idênticos e elegibilidade reavaliada no julgamento).

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
