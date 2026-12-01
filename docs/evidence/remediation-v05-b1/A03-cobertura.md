# A-03 — Cobertura independente e mutações por campo individual e papel

## 1. Testes independentes do Codex — incorporados sem alteração

- `docs/evidence/independent-audit-v05-b1/contratos.test.mjs` (8 testes) e `sensibilidade.test.mjs` (4 testes) estão **byte a byte** como entregues em `audit/v0.5-g1-core` (`78c3238`): blobs `52b4589…` e `99c3891…` idênticos (`git hash-object`). Foram trazidos num commit próprio, com a autoria original (`Pedro Arruda`), antes de qualquer alteração minha.
- `scripts/test.mjs` passou a **executá-los no lugar** dentro de `npm test` (não foram copiados nem reescritos para `tests/`). As expectativas continuam as do Codex.
- Resultado: 12/12 (`testes-independentes-codex.txt`) e dentro do `npm test` (518/518).
- Também fazem parte, como grupo `independentes-codex`, dos grupos que o executor de mutações roda sobre cada mutação sobrevivente.

## 2. Matriz de comportamento com expectativas fixas (golden)

`tests/v05-authorization-golden.test.mjs` + `tests/fixtures/v05-authorization-golden.json` (gerado por `scripts/meta-audit/golden-authorization.mjs`).

- **1.336 casos × 5 papéis = 6.680 decisões**, cada uma `A` (aceita com efeito), `S` (aceita sem efeito: campo de carimbo, valor do cliente descartado) ou `N` (negada).
- A **lista de casos é enumerada a partir do esquema declarado e dos enums do domínio, não da tabela de permissões**: coleção × (criar, excluir, cada campo, limpar cada campo, cada par de estado `de → para`, inclusive "ausente → valor" na alteração) × contexto de trava (GitHub, aprovada/fechada, decidida, verificada, importada, sessão encerrada/com fim/interrompida/alheia/legada, registro sem o campo de estado) × papel. Ampliar ou estreitar um papel na tabela muda o resultado, mas não muda o caso: é detectado.
- Teste de completude: o conjunto de casos regenerado do esquema tem de coincidir com o arquivo — campo novo exige nova linha revisada.
- **Invariantes escritas à mão do ADR-V05-001**, que não leem a fotografia como "o que deveria ser": observador nunca escreve; agente só cria eventos/evidências declaradas e só altera a própria sessão ativa (alheia, legada, encerrada: nunca); o que foi aceito (aprovado, decidido, verificado, encerrado) só muda por quem aprova; identificador, projeto e campos do servidor não mudam pelo cliente (nem pelo proprietário); valores de carimbo enviados pelo cliente nunca têm efeito; `connections` é só do servidor; papéis monotônicos (proprietário ⊇ administração ⊇ colaborador ⊇ agente); isolamento — sem papel no projeto, todo caso é 404.
- **Limite honesto:** a fotografia foi gerada do comportamento atual e revisada contra o ADR pelas invariantes; ela é detector de mudança, não prova de que a política está certa. A revisão da política continua sendo do revisor independente.

## 3. Família de mutações por campo e papel (um papel por mutação)

Em `scripts/meta-audit/table-mutations.mjs`, tipo `campo-papel` (1.932 mutações): para cada linha da tabela — lista de criação, lista de exclusão, campo comum, preencher/esvaziar, histórico, **cada transição**, **papéis de cada trava** e **cada campo protegido por trava** — acrescenta ou retira **um único papel** por vez (5 papéis).

Isso fecha a lacuna apontada pela auditoria (R-8: as ampliações existentes eram por coleção, `obs:C.campos`) e cobre, por construção, campos protegidos, autoria/carimbos, propriedade (`runOfAnotherAgent`), selos, isolamento e transições sensíveis.

## 4. Resultado da campanha completa na versão final candidata (`2f329bf`)

Execução em 4 lotes paralelos, cada um numa cópia isolada do commit (`executar-lote.sh`); controle sem mutação aprovado em todos; a restauração de `server/` e `dist/` foi conferida ao final de cada lote.

| | Total | Mortas | Equivalentes | Sobreviventes | Tempo esgotado | Inválidas |
|---|---|---|---|---|---|---|
| **Todas** | **2.787** | **2.618** | **169** | **0** | **0** | **0** |
| 855 da auditoria | 855 | 836 | 19 | 0 | 0 | 0 |
| 1.932 novas (`campo-papel`) | 1.932 | 1.782 | 150 | 0 | 0 | 0 |

- **Das 21 equivalências da auditoria, 2 foram refutadas** e agora são detectadas: `codigo:11:completude` (A-04, `A04-equivalencia.md`) e `min:approvals.history:historico` (`A04b-sonda.mjs/.txt`: numa solicitação sem `status`, a transição `ausente → Aguardando` é de quem escreve; com o papel de histórico ampliado o colaborador grava junto uma entrada de histórico). As 19 restantes seguem equivalentes.
- **Descoberta durante a ampliação:** a primeira versão da matriz deixava sobreviver 221 mutações novas. Ao incluir "ausente → valor" na alteração e os atos de histórico, 71 delas passaram a ser detectadas — a hipótese inicial ("criação exige `create`, então a transição `null → X` do observador é redundante") valia só para criação.
- **As 150 equivalências novas** são de *dupla defesa*: o papel já é negado por outra camada do verificador (trava que exclui o papel; lista de criação/exclusão; campo só do servidor; condição que só vale para `agent`; histórico exigindo transição que o papel não tem). Cada uma tem **(1) medição**: zero das 6.680 decisões mudam (`MUTATION_EQUIV=1`) e **(2) precondição estrutural executável** (`scripts/meta-audit/equivalences.mjs`), fixada por `tests/v05-equivalence-preconditions.test.mjs` com as 150 IDs. Solidez conferida: das 1.932 mutações, 0 com efeito comportamental receberam justificativa; a justificativa só é aplicada a quem também sobreviveu a todos os grupos de teste.
- Detalhe por tipo e por grupo que matou: `campanha-final/resumo.json`; cada resultado: `campanha-final/cobertura.tsv`; justificativas: `campanha-final/equivalentes.json`.
- 508 mutações são detectadas **somente** pela matriz golden (as demais suítes não as veem).

## 5. Limites

- A campanha é de **mutação da tabela e de trechos do verificador**; não cobre mutações das rotas agents/v1 (B3), da persistência por credencial nem de Windows.
- Equivalência aqui significa "nenhum comportamento observável do espaço enumerado muda E há outra camada que nega"; não é prova formal sobre entradas arbitrárias.
