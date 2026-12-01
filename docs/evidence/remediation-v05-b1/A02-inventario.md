# A-02 — Ingestões privilegiadas: inventário, lacunas e correção

**Princípio mantido:** autorização e validade são camadas distintas. A autoridade do servidor (`SERVER_AUTHORITY`) continua dispensando a **tabela de permissões** dos clientes (ADR-V05-001, item 1) — nenhuma operação legítima do servidor foi submetida a papéis. O que mudou é que nenhuma entrada, privilegiada ou não, grava dado que viole o **esquema declarado**.

## 1. Inventário dos caminhos (varredura de `server/` e `scripts/`)

| # | Entrada | Rota / chamador | Quem pode | Autorização | Gravação |
|---|---|---|---|---|---|
| I1 | Restauração por arquivo | `POST /api/hermes/replace` → `readImport` → `repo.replaceState` | proprietário | `ownerOnly` | `insertRecords` (transação) |
| I2 | Migração / importação de projetos | `POST /api/hermes/migration/{preview,apply}` → `previewMigration`/`applyMigration` → `repo.importProjects` | proprietário | `ownerOnly` | `insertRecords` (transação) |
| I3 | Gravação em bloco direta | `replaceState`/`importProjects` chamados por código interno (semente demo `{demo:true}`, benchmark) | código do servidor | interna | `insertRecords` |
| I4 | Sincronização GitHub e CI | `server/hermes/sync.mjs:41` → `applyChanges({authority: SERVER_AUTHORITY})` | quem escreve no projeto conectado; Project novo só o proprietário | `SERVER_AUTHORITY` (sem tabela) | `applyChanges` (transação) |
| I5 | Restauração de arquivo de banco | `hermes restore` (CLI, servidor parado) → `restoreDatabase` | operador local | — | cópia de arquivo |
| I6 | Migrações do esquema SQLite | `MIGRATIONS[]` em `openRepository` | abertura do banco | — | DDL |
| (ref.) | Gravação pela interface e resolução de conflito | `POST /changes`, `resolveConflict` → `applyChanges({authorize})` | papéis | tabela Default Deny | `applyChanges` |

Não há outro ponto que grave nas tabelas de registros: `write()` só é chamado por `applyChanges` e `insertRecords`.

## 2. Garantias por propriedade — antes da remediação (commit `727e36f`) → depois

Cada linha foi **medida** com fixtures malformadas (`tests/v05-ingestion-integrity.test.mjs`), não inferida do código.

| Propriedade | I1 restaurar | I2 migrar | I3 direta | I4 sync | Antes | Depois |
|---|---|---|---|---|---|---|
| Esquema: campo de 1º nível desconhecido | aceitava | aceitava | aceitava | aceitava | **lacuna** | recusa |
| Enums (execution, review, approval, status de decisão/solicitação, verification, nature, state de sessão, flags) | aceitava | aceitava | aceitava | aceitava | **lacuna** | recusa |
| Aninhados desconhecidos (`criteria[].x`, `blocked.x`, `external.x`, `history[].x`, `revisions[].x`) | aceitava | aceitava | aceitava | aceitava | **lacuna** | recusa |
| Tipos (lista onde cabe escalar, escalar onde cabe objeto, objeto onde cabe lista) | parte recusada por acidente; `docs.nodes` escalar derrubava o leitor com `TypeError` (500) | idem | aceitava | aceitava | **lacuna + defeito** | recusa limpa (422 / `invalid`) |
| Chave própria `__proto__` | aceitava | aceitava | aceitava | aceitava (`checkShape` já nega nome de campo, mas só em `fields`/`record` do cliente) | **lacuna** | recusa |
| Coleção desconhecida no arquivo | ignorada (não persiste) | ignorada | n/a | recusada (`checkShape`) | suficiente | inalterado |
| Integridade referencial | quarentena (`partition`) com propagação; `validate` fatal para ciclo/duplicado/pai de outro projeto | idem | FK diferida do SQLite, transação desfaz | `integrity()` compara antes/depois e recusa o que piora | **suficiente** | inalterado (reconfirmado) |
| Isolamento entre projetos | registro de projeto ausente → quarentena; pai de outro projeto → recusa | idem | FK composta `(project_id, ref)` | `checkRecord` exige `record.p === op.project` mesmo com autoridade | **suficiente** | inalterado (reconfirmado) |
| Rejeição atômica | `replaceState`/`importProjects` em transação | idem | idem | `applyChanges` em transação | **suficiente** no mecanismo; nada impedia a entrada inválida de chegar a ele | recusa antes de qualquer gravação; estado, revisão, época e quarentena idênticos |

I5 e I6 foram examinados e **não** reinterpretam registros: I5 só aceita arquivo com `integrity_check` e `user_version` conhecidos (testado: arquivo corrompido e de versão futura são recusados e o banco atual permanece); I6 é só DDL (testado: um banco v3 migra para a versão atual com o corpo do registro byte a byte igual). Os corpos nesses arquivos foram validados quando gravados por I1–I4 — **com a ressalva de que bancos criados antes desta remediação podem conter corpos que hoje seriam recusados** (risco residual R-A02-1).

## 3. Defeitos confirmados e correção mínima

1. **Defeito (validade):** `assertRecord` (`dist/domain/store.mjs`) só confere identificadores; `SCHEMA` só era consultado pelo verificador de permissões (caminho do cliente). I1–I4 nunca o consultavam.
2. **Defeito (robustez):** forma inesperada de dado derrubava o leitor de arquivos com `TypeError` → 500 em `applyMigration`.
3. **Imprecisão do esquema declarado (descoberta pelo teste de não regressão):** quatro campos estavam declarados com forma diferente da usada pelo produto — `agentRuns.context` (lista de ids, declarado escalar), `nodes.fields` (lista de campos do GitHub **ou** mapa legado, declarado mapa), `syncRuns.changes` (ids, declarado lista de mapas), `connections.errors` (texto ou mapa). Foram corrigidos no esquema (`dist/domain/schema.mjs`) em vez de afrouxar o validador. Os dados da semente e da sincronização demo passam sem exceção.

Correção (mínima, no domínio e nas três fronteiras):

- `schemaIssues(coleção, registro)` em `dist/domain/schema.mjs` (puro, sem DOM nem rede): campo desconhecido, aninhado não declarado, enum fora do domínio, tipo incompatível. **Não decide permissão.**
- `repository.insertRecords` valida todos os registros **antes de gravar** e lança dentro da transação (cobre I1, I2, I3 e qualquer chamador futuro de `replaceState`/`importProjects`).
- `repository.checkRecord` valida a criação inteira e, na alteração, só os campos tocados (um registro antigo e já gravado não bloqueia a edição de outro campo) — cobre I4 e também a interface (defesa em profundidade; a tabela continua sendo a autorização).
- `migration.parse` valida o arquivo inteiro após a migração de versão e converte qualquer falha de leitura em recusa 422 `invalid_backup`.

Política para arquivo inválido: **recusa do arquivo inteiro**, não quarentena parcial — um registro fora do esquema indica arquivo de versão incompatível ou adulterado, e quarentenar parte dele propagaria perdas pelas referências. A quarentena continua só para inconsistência referencial, como antes.

## 4. Evidência

- `tests/v05-ingestion-integrity.test.mjs`: 142 testes (fixtures malformadas × I1/I2/I3/I4, atualização por autoridade, isolamento e referência, HTTP ponta a ponta, I5, I6, controle positivo).
- Fase vermelha: **133 de 142 falhavam** no commit original `727e36f` (`A02-vermelho.txt`); após: 142/142 (`A02-verde.txt`).
- `tests/v05-default-deny.test.mjs` completude (esquema × tabela × semente × importação) e demais suítes continuam verdes.

## 5. Riscos residuais

- **R-A02-1:** bancos SQLite criados antes desta remediação, ou restaurados por I5, não são revarridos; um registro antigo com campo fora do esquema permanece legível e editável em outros campos. Mitigação sugerida (não feita, fora do escopo mínimo): varredura de leitura que reporte registros fora do esquema.
- **R-A02-2:** a sincronização real do GitHub depende de o mapeador só produzir campos declarados. Os testes cobrem o instantâneo demo e os fixtures ricos; um campo novo no mapeador passa a falhar de forma ruidosa e atômica (recusa), o que é o comportamento desejado, mas exige acrescentar o campo ao esquema e à tabela (`AGENTS.md`, item 1).
- Os tipos `map` seguem abertos por desenho (chaves livres, só gravadas pelo servidor).
