# A-04 — `codigo:11:completude`: a equivalência não se sustenta

**Conclusão:** a mutação **não é equivalente**. O rótulo "equivalente" foi retirado de `scripts/meta-audit/table-mutations.mjs` e a mutação agora é detectada por teste. Isto é um *defeito de contrato de recusa* no verificador mutado, não uma vulnerabilidade do produto no commit auditado (a guarda existe lá).

## O que a mutação faz

`codigo:11` é a 11ª entrada da lista `CODE` e troca, em `server/auth/permissions.mjs` (criação de registro):

```js
for (const field of Object.keys(next)) if (!rules.fields[field] || !SCHEMA[op.collection][field]) throw denied('Campo não autorizado: …')
```

por `if (false) throw …` — isto é, remove a recusa de campo que **não tem linha na tabela** ou **não consta do esquema**.

## Por que a justificativa anterior estava incompleta

A justificativa ("campo desconhecido também é negado por `undeclaredPaths`") só vale para campo **ausente do esquema**. Há um segundo caso que `undeclaredPaths` não cobre: campo **declarado no esquema mas sem linha na tabela de permissões**. Nesse caso `undeclaredPaths` não acusa nada (o caminho está declarado), e quem decidia era justamente a guarda removida.

Análise por caminho (código original → mutado), com a sonda reproduzível `A04-sonda.mjs`:

| Caso (criação por colaborador) | Original | Mutado |
|---|---|---|
| campo fora do esquema (`zzz`) | 403 `Campo não autorizado` | 403 `Campo não declarado` (outra mensagem; mesmo desfecho) |
| campo fora do esquema, valor `undefined` | 403 | 403 |
| nome `constructor` | 403 | 403 |
| **campo no esquema, sem linha na tabela, com valor** | **403 `Campo não autorizado`** | **`TypeError: Cannot read properties of undefined (reading 'history')` — sem `status`; a rota responde 500 "Erro interno"** |
| **campo no esquema, sem linha na tabela, valor `undefined`** | **403** | **aceito em silêncio** (o campo some do registro devolvido) |

Evidência bruta: `A04-sonda-original.txt` e `A04-sonda-mutado.txt`.

Portanto a retirada da guarda **muda o contrato de recusa** em dois pontos: (1) a recusa deixa de ser um 403 estruturado e vira erro interno; (2) um campo sem regra deixa de ser negado e passa (Default Deny violado) quando o valor é `undefined`. O efeito sobre dados persistidos é nulo hoje porque o teste de completude garante que a tabela cobre todo o esquema — por isso a suíte existente não percebia a diferença. Mas o ADR-V05-001 (item 1) exige que "campo ausente da tabela seja recusado", e essa propriedade só era garantida **por essa guarda**.

## Teste que detecta a mutação

`tests/v05-default-deny.test.mjs` — *"Default Deny: campo declarado no esquema mas sem linha na tabela é recusado com 403, na criação e na alteração"*.

- Para **cada campo de cada coleção**, retira temporariamente a linha da tabela (restaurada em `finally`) e confere, para os 5 papéis, com valor e com `undefined`, que a criação é recusada com **403**; confere também a alteração.
- Um caso sem trava que se antecipe (`docs.summary`) afirma a **mensagem exata** `Campo não autorizado: docs.summary.`

Resultado: original **10/10**; com a mutação aplicada **falha** (`TypeError … reading 'history'`) — `A04-teste-sob-mutacao.txt`. O nome começa com `Default Deny`, portanto entra no grupo `gerados` do executor de mutações, e a campanha final registra `codigo:11:completude` como **MORTA**.

## Resultado na campanha final (`2f329bf`)

`codigo:11:completude`: **MORTA** (detectada por `gerados`), 1 s. Está fora do conjunto de equivalentes.

## Segunda equivalência refutada: `min:approvals.history:historico`

Revisão de todas as 21 equivalências sob a nova matriz de comportamento (A-03) mostrou que **outra** das "sustentadas" pela auditoria também não é equivalente. A justificativa ("toda mudança de status exige aprovador") ignora a transição **ausente → `Aguardando aprovação`**, que é de quem escreve e que ocorre na *alteração* de uma solicitação sem `status` (registro antigo, ou criado sem o campo — a criação não exige o campo).

Sonda `A04b-sonda.mjs` (saída em `A04b-sonda.txt`): colaborador, solicitação sem `status`, `status: null → Aguardando aprovação` com uma entrada de histórico. Original: **403**. Com o papel de histórico ampliado: **aceito**, com `by`/`at`/`account` carimbados pelo servidor e o `reason` escrito pelo cliente. Impacto: um colaborador escreveria texto livre numa entrada de histórico de aprovação (autoria do servidor preservada; não ocorre aprovação). Detectada pela matriz golden (casos `approvals.estado+historico:status:null>…@sem-status`).

## As outras 19 equivalências da auditoria

Permanecem equivalentes na campanha final, com as justificativas da auditoria (`equivalencias.md`): 17 de tabela (travas `decisionDecided`, `evidenceVerified`, `always` de snapshots/syncRuns/connections, listas vazias de `connections`) mais `codigo:15:papel` e `codigo:23:servidor` (mudam só o texto do 403). As de tabela agora também são exercitadas, uma a uma, pela matriz golden, que não as distingue — consistente com o caráter de dupla defesa.
