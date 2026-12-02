# DA-V05-B1-02 — Escopo da inspeção e da restauração de bancos SQLite no B1

**Estado:** decidida pelo proprietário; **submetida à revisão do Codex** (a política só é definitiva após ela). Antecedentes: F-01/F-02 do Codex, reauditoria em `26d5d5f`.

## Decisão
1. `verify` e `restore` aceitam somente **banco parado** ou **cópia de segurança autocontida**. Banco ativo não é suportado.
2. Tamanho, mtime e ausência de auxiliares **não** provam que o banco está parado; nenhum é usado como prova (o detector por tamanho/mtime e as tentativas repetidas foram removidos).
3. Não existe, no Hermes, mecanismo de exclusão operacional entre o servidor e a CLI. A precondição "nenhum processo grava no arquivo" **não é verificável**: está documentada no README e na mensagem de uso, e é responsabilidade de quem opera.
4. `restore` aceita só fonte autocontida e consistente; fonte com `-wal` ou `-journal` **com conteúdo** é recusada (`kind: dependente-de-wal`) por `verify` e por `restore`. Sem recuperação automática, sem suporte adicional a banco ativo.
5. O arquivo instalado pela restauração é exatamente o validado: a origem é lida uma única vez para um diretório temporário, a cópia é inspecionada, e a instalação confere o SHA-256 antes de substituir o destino (preparo ao lado do destino + renomeação).
6. **Destino:** se o destino depende de `-wal` ou `-journal` com conteúdo, a restauração é recusada (`destinationDependent`); `restoreDatabase` **não remove nem reescreve auxiliares** do destino. A ausência de auxiliares não prova que o servidor está parado. Falha de instalação (inclusive de renomeação) deixa o destino intacto e remove o arquivo preparado e a cópia anterior criada. Em restauração legítima, o banco substituído é guardado (`.antes-da-restauracao-*`).
7. Em qualquer recusa, origem e destino ficam como estavam (o diretório de destino só é criado depois da validação). Falha ao criar o diretório temporário vira diagnóstico `isolamento` (F-02a).

## Consequência para os testes independentes do Codex (nada foi editado)
Três testes de `docs/evidence/independent-f01-f02-v05-b1/contratos-f01-f02.test.mjs` pressupõem o que a decisão retirou e são excluídos **pelo nome exato** do `npm test` (`scripts/test.mjs`, `SUPERSEDED`), como já ocorre com o "Risco 4" (DA-V05-B1-01). O arquivo original permanece byte a byte (blob nos registros de evidência). O que cada um protege está em variantes em `tests/v05-database-inspection-isolated.test.mjs` (prefixo `VARIANTE do contrato`):

| Teste original (Codex) | Premissa retirada | Variante |
|---|---|---|
| F-01: restauração aceita deve conservar documento confirmado no WAL… | `inspectDatabase(imagem com WAL).ok === true` (suporte a WAL) | imagem com WAL é recusada; destino preservado |
| F-01: temporários removidos após sucesso e recusa por mudança detectada | repetição por mtime (3 tentativas, `isolamento`) | temporários removidos após sucesso e após cada tipo de recusa |
| F-01: cópia que mistura gerações iguais em tamanho e mtime… | guarda `interleaved === true` (a cópia ocorre) | a fonte com WAL é recusada antes de qualquer cópia |

Os demais testes do Codex (F-02 raiz temporária; F-02 fonte inválida não cria destino; `verificar-sqlite`; `contratos-finais`) passam sem alteração.
