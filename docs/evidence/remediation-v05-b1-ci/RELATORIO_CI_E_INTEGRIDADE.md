# Remediação do CI Windows (run 46764052441) e verificação de bancos

Run analisada: 46764052441 sobre `a10ff31`. Linux: 3/3 verdes. Windows (Node 22.13.0 e 24): falha em **3 testes**, todos **meus** (acrescentados na remediação anterior); nenhum teste do Codex, nenhuma regressão de produto.

## 1. Causas, reproduções e correções

| # | Sintoma no log | Causa | Reprodução | Correção |
|---|---|---|---|---|
| 1 | `identificador não interpretado: fp-trava:projects:githubProject:update:collaborator` | A lista `tests/fixtures/v05-equivalentes-campo-papel.ids` é lida com `split('\n')`; o checkout do Windows converte para CRLF e o identificador ganha `\r` no fim, que o `parse` (regex ancorada) não aceita. | Em Linux, converter o arquivo para CRLF reproduz **exatamente** a mensagem (`…:collaborator\r`). | Leitura com `split(/\r?\n/)` e `.gitattributes` fixando LF em `tests/fixtures/*.ids` e `*.json`. A regex **não** foi afrouxada. |
| 2 | `EBUSY … unlink hermes.db` / `hermes.db-shm` (teste I5) | O helper registra o `rm` da pasta em `t.after` **antes** de o teste registrar o fechamento do banco reaberto. Os ganchos rodam em ordem de registro: a pasta é removida com o SQLite aberto. O Linux permite; o Windows recusa. | `detector-arquivo-aberto.mjs` (Linux) intercepta `rm` e lista descritores abertos na pasta: antes da correção acusa `hermes.db, hermes.db-wal, hermes.db-shm`. | O banco reaberto é fechado em `try/finally` dentro do teste. |
| 3 | `EBUSY … unlink antigo.db` (teste I6) | Mesma causa: `rm` registrado antes de `repo.close()`. | Detector: `antigo.db, antigo.db-wal, antigo.db-shm`. | Um único gancho que fecha o banco e só então remove a pasta. |

Depois: o detector não acusa nada nos dois testes **nem em nenhum dos demais arquivos de teste** (varredura de toda a suíte: 0 ocorrências; ou seja, não havia o mesmo defeito latente em outros testes). Nenhum timeout foi alterado, nenhum teste foi enfraquecido ou ignorado, e os testes do Codex permanecem idênticos (blobs conferidos).

## 2. Integridade de bancos antigos e restaurados

**Fato medido:** `restoreDatabase`/`verifyFile` só checam `integrity_check` e `user_version`; migrações de esquema são só DDL; portanto, **o conteúdo dos registros de bancos criados antes da remediação anterior não é examinado**. Demonstração: um banco criado pelo código de `727e36f` (que aceitava dado inválido) com `execution = 'Bogus'` e um campo desconhecido é aberto normalmente pelo Hermes (`verify-banco-criado-pelo-codigo-antigo.txt`).

> **CORREÇÃO (F-01/F-02, homologação independente final):** a afirmação de que `verify` abre o banco `readOnly` sem criar arquivos auxiliares **estava errada**: em banco WAL isso cria `-wal`/`-shm` (e altera o `-shm` preexistente). Desde `a6206a2` a inspeção usa uma **cópia isolada e consistente** e nunca abre o original; `restore` recusa a cópia inutilizável. Ver `docs/evidence/remediation-v05-b1-f01/RELATORIO_F01_F02.md`.

**Verificação proposta e implementada (sem correção; texto original, corrigido acima):** `server/persistence/inspect.mjs` + comando `npm run hermes -- verify [arquivo.db]`.
- Abre em modo somente leitura (`readOnly`), **não migra**, não cria arquivos auxiliares e não escreve (testes comparam SHA-256 do arquivo e a listagem da pasta antes e depois).
- Relata: versão do esquema (futura/zero = falha; anterior = nota de migrações pendentes); `integrity_check` e `foreign_key_check` do SQLite; por registro, campo desconhecido, aninhado não declarado, enum fora do domínio, tipo (`schemaIssues`); chave × identidade do registro; projeto declarado × projeto gravado; e inconsistências fatais de domínio (id duplicado, ciclo de hierarquia, pai de outro projeto). Cada achado localiza `coleção/chave/caminho`. Limite de 200 achados com contagem do restante.
- Saída com código 1 se houver achados; nunca “conserta”. A nota final orienta a corrigir **na origem** (restaurar uma cópia anterior ou reimportar) e verificar de novo.
- `restore` da CLI passa a mostrar o relatório da cópia **antes** de restaurar, como aviso **não bloqueante** (bloquear impediria recuperar uma cópia própria legada; a decisão fica com a pessoa).
- Uso sugerido: depois de atualizar o Hermes e antes de usar dados reais, `verify` no banco em uso e em cada cópia que possa ser restaurada.

Testes: `tests/v05-database-inspection.test.mjs` (5): íntegro, adulterado por SQL direto (enum, campo, identidade, projeto) sem alteração do arquivo, versão futura/corrompido/inexistente sem exceção, esquema anterior lido sem migrar, e a CLI.

**Não incluído (decisão consciente):** reparo automático, quarentena de registros já gravados e varredura na abertura do servidor — mudariam dados ou o tempo de inicialização e exigem decisão sua.

## 3. Regressão (código `9d92271`)
`npm test` 523/523 (0 ignorados); navegador 37/37; smoke aprovado; testes do Codex 12/12. Campanha completa de mutações em 4 cópias isoladas de `9d92271` (`campanha-final/`): **2.787 identificadores, 2.618 mortas, 169 equivalentes, 0 sobreviventes, 0 tempo esgotado, 0 inválidas**; idêntica, ID a ID, à campanha anterior (`2f329bf`); restauração de `server/` e `dist/` conferida em cada lote.

## 4. CI do PR #13 no head `8b85746`
Linux 3/3, **Windows 2/2 (Node 22.13.0 e 24)**, Navegador e smoke · Chrome: verdes. O job de mutações do CI executa a campanha inteira em sequência (limite de 150 min); seu resultado está registrado no comentário do PR.
