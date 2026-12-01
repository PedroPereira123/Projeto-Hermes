# Impacto da proposta: `imported → declared` só para quem aprova

**Estado: avaliada e, depois, IMPLEMENTADA** — o proprietário escolheu a opção A (condicionada à revisão independente do Codex). Registro da decisão: `vault/03 - Decisions/DA-V05-B1-01-IMPORTED-DECLARED.md`. O teste original do Codex foi preservado inalterado como evidência da política anterior. O texto abaixo é a avaliação feita antes da decisão.

## 1. A proposta
Hoje `imported → declared` é de quem escreve (proprietário, administração, colaborador), como na v0.4. Proposta: restringir a proprietário e administração, preservando proveniência e histórico.

Mudança mínima (arquivo `imported-declared-proposta.patch`, uma linha em `server/auth/permission-table.mjs`):
`: from === 'verified' ? A : W` → `: from === 'verified' || from === 'imported' ? A : W`.

## 2. Impacto medido (a mudança foi aplicada numa cópia isolada de `9d92271`; nada foi alterado na branch)
| Dimensão | Resultado |
|---|---|
| Comportamento | **1 decisão em 6.680** muda: `evidence.estado:verification:imported>declared@base`, colaborador `A → N`. Administração e proprietário continuam `A`; observador e agente já eram `N`. |
| Interface | **Nenhuma.** Não há ação da interface que reclassifique evidência importada; só a API de `changes`. Nenhum teste de navegador depende disso. |
| Sincronização | Sem efeito: a importação de CI não reescreve `verification` de evidência já existente (só `externalState` e `date`, `ops.mjs`); uma reclassificação por quem aprova não é desfeita pela próxima sincronização. |
| Proveniência | Preservada **independentemente** da mudança: `origin` é `fixed` (não muda depois de criada) e o selo `evidenceImported` (`ref`, `title`, `node`; papéis: ninguém) é por **origem**, não por `verification`. Uma evidência de CI reclassificada continua não editável nesses campos. |
| Histórico | O registro de mudanças (`changes`) guarda quem alterou `verification` e quando, com a conta autenticada. Evidência não tem lista de histórico própria (não foi criada para isso). A reclassificação por quem aprova continua rastreável. |
| Mutações | Os 5 IDs `fp:evidence.verification:imported>declared:*` seguem detectados (a decisão do colaborador muda `A → N` na matriz e as mutações de um papel continuam alterando o comportamento); a fotografia golden muda em 1 caso (diff revisável). Nenhum dos 150 IDs de equivalência envolve esta transição (conferido). |
| Semântica | Reforça o princípio do ADR: rebaixar o que já passou por conferência (verificada **ou** importada de fonte externa) é de quem verifica. Em contrapartida, um colaborador que importou/vinculou CI e quer marcá-lo como "declarado" passa a depender de um aprovador. |

## 3. Testes que a mudança quebra (executado em cópia)
1. `regra · evidência: declarar é de quem escreve e do agente; verificar é de quem aprova; importar é do servidor` (`tests/v05-authorization-expectations.test.mjs`, matriz E1 **escrita pelo implementador**): atualizável por mim, expectativa passa de "quem escreve" a "quem aprova".
2. `golden: cada decisão, por papel, é a fotografia revisada`: regenerar a fotografia (1 caso) e revisar.
3. **`Risco 4: reclassificação mantém proveniência da evidência` (`docs/evidence/independent-audit-v05-b1/contratos.test.mjs`, autoria do Codex): exige que um *colaborador* consiga `imported → declared`.** Esse teste registra a decisão vigente da v0.4 e a auditoria disse que o papel "continua decisão de política".

## 4. Por que não implementei, e o que preciso
Implementar quebraria o teste (3), que você pediu para preservar sem alteração; deixar a suíte vermelha ou editar o teste do Codex não são opções aceitáveis. Caminhos:
- **A. (recomendado)** Você e o Codex confirmam a política; o **Codex** atualiza o próprio teste `Risco 4` (colaborador negado, administração permitida, proveniência preservada) na reauditoria, e eu aplico o patch, a regeneração do golden e a atualização do E1 no mesmo commit.
- **B.** Manter a v0.4 (colaborador pode), registrando-a como decisão de política aceita; nada muda.
- **C.** Aplicar o patch e **excluir** o teste (3) do `npm test` — **não recomendado**: enfraquece a evidência independente.

Se o Codex preferir manter o teste e a política, o patch fica pronto em `imported-declared-proposta.patch`.
