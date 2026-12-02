# F-01 e F-02 — inspeção SQLite não destrutiva

Escopo **estritamente** F-01 (bloqueante) e F-02 (não bloqueante) da homologação independente final (`audit/v0.5-g1-core-final`, `ed64b00`; head auditado `aef7ca4`). Política de autorização, golden, mutações de tabela e demais componentes **não foram alterados**. Sem merge, sem B2, sem credenciais reais; G1 integral não declarado.

- **Código final candidato:** `a6206a2` (somente documentação depois dele). Ambiente: Linux, Node 22.23.5.
- Teste independente incorporado sem edição, com a autoria original (`Pedro Arruda`): `docs/evidence/independent-final-v05-b1/verificar-sqlite.test.mjs` (blob `7fa333b…`), mais `contratos-finais.test.mjs` (blob `3300122…`), vault/06 e vault/09 da homologação. Todos executados no `npm test`, no lugar.

## 1. Defeito reproduzido (antes da correção)
Contra o código de `aef7ca4`, em cópia isolada (`F01-F02-vermelho-aef7ca4.txt`): 10 de 11 testes falham (o restante passa só por acidente, ver F-02).
- **Causa-raiz (confirmada por experimento):** abrir um banco em modo WAL — mesmo com `readOnly: true` — cria `-wal` e `-shm` ao lado do principal e, se o `-shm` já existe, **altera o seu conteúdo** (o hash do `-shm` mudou até num banco ativo). Num banco fechado, o diretório passa de `hermes.db` para `hermes.db, hermes.db-shm, hermes.db-wal`.
- Meu relatório anterior dizia que o `verify` "não cria arquivos auxiliares". **Estava errado**; os testes de então usavam uma cópia `VACUUM INTO` (não WAL) e não cobriam o caminho padrão. Corrigido nos documentos.

## 2. Estratégias avaliadas
| Estratégia | Resultado |
|---|---|
| Abrir o original `readOnly` | **Rejeitada**: cria/altera `-wal` e `-shm` (o defeito). |
| `immutable=1` no original | **Rejeitada** (vedada): ignora o WAL e não vê transações confirmadas; inseguro em banco ativo. |
| Copiar **só o principal** | **Rejeitada**: em banco ativo perde as transações do WAL — no experimento, nem a tabela apareceu. |
| `VACUUM INTO`/backup API a partir do original | **Rejeitada**: exige abrir o original (mesmos efeitos no `-shm`). |
| **Cópia isolada: principal + WAL (+ journal quente), sem `-shm`, com conferência de estabilidade** | **Adotada.** Principal e WAL copiados enxergam as transações confirmadas (experimento: 3 linhas, 2 só no WAL); o `-shm` é reconstruído na cópia a partir do WAL. |

## 3. Solução (`server/persistence/inspect.mjs`)
- **O original nunca é aberto** — só lido com `statSync`, leitura do cabeçalho e `copyFileSync`. Nada é escrito, truncado, "checkpointado" ou apagado no diretório original; `-wal` e `-shm` preexistentes ficam intactos (testado por hash).
- Antes de copiar: o arquivo existe e tem o cabeçalho `SQLite format 3`. A **versão do esquema é lida na cópia** (`PRAGMA user_version`), não no cabeçalho do principal: num banco WAL ela pode estar só no WAL (erro que meus próprios testes pegaram).
- **Consistência:** `(tamanho, mtime em ns)` do principal, do WAL e do journal são lidos antes e depois da cópia; se mudarem, nova tentativa (3, com pausa); esgotadas, **recusa** com `kind: 'isolamento'` ("o banco mudou durante a cópia… leitura consistente não garantida; nada foi alterado"). Falha de cópia (EBUSY/EPERM…) também recusa com diagnóstico. Não há cópia "às cegas" de banco ativo.
- A cópia vive em diretório temporário próprio e é apagada ao final (com repetição, por causa do Windows).
- Relatório: `ok`, `kind` (`inexistente`, `corrompido`, `versao`, `estrutura`, `isolamento` ou `null`), `file`, `version`, `counts`, `issues`, `missing`, `notes`; o `notes` registra que a inspeção foi feita em cópia e se incluiu WAL.
- **Limites declarados:** (a) a garantia de consistência para banco **ativo** é "estável durante a cópia"; um escritor que altere o banco entre as leituras de estado e a cópia é detectado pela data/tamanho, não por um bloqueio do SQLite — por isso o resultado é "recusa", nunca dado parcial; (b) a cópia custa espaço e tempo proporcionais ao banco (o diretório temporário é `os.tmpdir()`, ajustável pela opção `temporaryDirectory`); (c) no Windows a cópia de um WAL aberto pode ser recusada pelo sistema — o resultado é a recusa explícita (`isolamento`), não dado parcial.

## 4. F-02 — esquema incompleto
- Tabelas obrigatórias (derivadas das próprias migrações da versão do banco) e colunas lidas pela verificação (`id/body`; `project_id/key/body`) são conferidas **antes** de qualquer consulta: ausência vira `kind: 'estrutura'`, `missing.tables`/`missing.columns`, `file` e mensagem ("Esquema incompleto na versão N (tabelas ausentes: c_nodes)…"). Qualquer outra falha de leitura do SQLite durante a análise também vira relatório estruturado, nunca exceção/stderr.
- **`restore` (CLI):** antes, a inspeção prévia lançava exceção e a restauração só era interrompida **por acidente**. Agora, qualquer falha estrutural/versão/integridade/isolamento da cópia **recusa a restauração com o relatório** (exit 1) e **não altera nem cria nada no destino** (testado por hash e listagem). Achados de conteúdo continuam sendo só aviso.
- Fora de escopo e inalterado: `restoreDatabase()` (a API) mantém seus controles (integridade e versão); a recusa por esquema incompleto está no comando da CLI.

## 5. Testes (`tests/v05-database-inspection-isolated.test.mjs`, 9, + os 2 do Codex)
Comparam SHA-256 de cada arquivo e a listagem do diretório antes e depois: banco WAL fechado só com o principal; **WAL e SHM preexistentes** (imagem de queda) com transação confirmada só no WAL visível e auxiliares idênticos; **banco ativo** (conexão aberta; em Linux exige leitura bem-sucedida, noutros sistemas aceita a recusa explícita) e o dono ainda grava depois; banco que **muda durante a cópia** (recusa); esquema incompleto (tabela e coluna); arquivo inválido, vazio, inexistente e de versão futura; CLI `verify`; CLI `restore` recusado/aceito. Vermelho em `aef7ca4`, verde agora (`F01-F02-verde.txt`).

## 6. Resultados (`a6206a2`)
| Verificação | Resultado |
|---|---|
| `npm test` | **547/547**, 0 ignorados (inclui os testes do Codex da homologação final) |
| Testes independentes do Codex | `verificar-sqlite` 2/2, `contratos-finais` 5/5, os anteriores como antes; todos os arquivos com blob idêntico ao da auditoria |
| Navegador / smoke | 37/37 / aprovado |
| Arquivos abertos na limpeza (detector EBUSY) | 0 |
| Mutações de código (35 `codigo:*`), cópias isoladas de `a6206a2` | 33 mortas, 2 equivalentes (`codigo:15`, `codigo:23`), 0 sobreviventes, idênticas ID a ID à campanha completa de `e15b7a0`; restauração conferida (`mutacoes-codigo-a6206a2/`) |
| CI | no comentário do PR após o push (não aqui, para evitar commit documental posterior) |

Autorização, golden e mutações de tabela **não mudaram**: `server/auth`, `server/persistence/repository.mjs`, `dist/` e a fixture golden são idênticos aos de `aef7ca4` (conferido por `git diff`); a campanha completa de `e15b7a0` e as classificações continuam valendo, e o job de mutações do CI roda no head final.

## 7. Riscos residuais
Registros antigos fora do esquema continuam apenas **diagnosticados**; leitura de banco ativo é "consistente se estável, recusada se não"; o custo de cópia em bancos muito grandes; REM-004 aberto; GitHub real não exercitado; identidade por credencial e API de agentes dependem de B2/B3.
