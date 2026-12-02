# Encerramento da remediação SQLite do B1 — F-01a, F-01b, F-02a

Base: head auditado `8bb1676` (CI desse SHA: 7/7 verdes, inclusive mutações); reauditoria Codex `26d5d5f` (NÃO APTO por F-01a e F-01b). Política: **DA-V05-B1-02** (`vault/03 - Decisions/`), submetida ao Codex. Não declara o G1 integral aprovado.

## Reprodução antes da correção
`vermelho-8bb1676.txt`: contratos do Codex em `8bb1676` → 2 aprovados, **3 falham** (F-01 restauração com WAL, F-02a raiz temporária, F-01a gerações misturadas).

## Achado → correção
| Achado | Causa | Correção |
|---|---|---|
| **F-01a** cópia de gerações distintas aceita | tamanho/mtime tratados como prova de estabilidade | Removido o detector e as repetições. Fonte com `-wal`/`-journal` com conteúdo é **recusada** (`dependente-de-wal`) antes de qualquer cópia; só o arquivo único é copiado. A precondição "banco parado" é do operador, documentada (README, uso da CLI, decisão) |
| **F-01b** restore anuncia sucesso descartando WAL | a CLI inspecionava uma cópia com WAL e `restoreDatabase` instalava outra (só o principal) | `restoreDatabase` lê a fonte **uma vez**, inspeciona essa cópia, confere SHA-256 e a instala (arquivo preparado ao lado do destino, hash conferido, renomeação). Fonte com WAL é recusada. Origem e destino preservados; destino inexistente não é criado;  |
| **F-02a** falha de `mkdtemp` escapa do relatório | exceção não tratada | vira `FALHA [isolamento]` estruturada; nada alterado |

## Arquivos alterados
`server/persistence/inspect.mjs` (simplificado: sem stamps/retentativas), `server/persistence/repository.mjs` (`restoreDatabase`), `server/cli.mjs`, `scripts/test.mjs` (roda os contratos novos do Codex; exclui por nome exato 3 testes substituídos), `tests/v05-database-inspection-isolated.test.mjs` (reescrito: 24 testes), `README.md` (+ cópia em `dist/manual/`), decisão DA-V05-B1-02. **Inalterados:** autorização, política DA-V05-B1-01, golden, executor de mutações, esquema/migrações do banco, domínio, evidências de política.

## Contratos independentes do Codex
Nenhum arquivo editado (`blobs-independentes.txt`; `verificar-sqlite` 7fa333b9…, `contratos-finais` 33001229…). Passam sem alteração: F-02 raiz temporária, F-02 fonte inválida, `verificar-sqlite` (2), `contratos-finais` (5). **Três** testes de `contratos-f01-f02` (F-01 restauração com WAL; F-01 temporários/mtime; F-01 gerações) pressupõem o que a decisão retirou: ficam preservados e **não executados** no `npm test` (exclusão por nome exato), e suas variantes sob o novo escopo estão no teste novo (ver tabela da decisão). `contratos-codex-originais-pos-correcao.txt` mostra o resultado dos originais contra o código novo (2/5 — os 3 acima são a consequência declarada da decisão, a revisar pelo Codex).

## Resultados (Linux, Node v22)
`npm test` **558/558**; navegador **37/37**; smoke aprovado. Teste de substituição da fonte (TOCTOU) verificado por mutação: copiar da fonte em vez da cópia validada o faz falhar.

## Limites e riscos residuais
- Precondição "servidor parado" não verificável (sem mecanismo de exclusão operacional); banco ativo com WAL vazio (checkpoint recém-feito) pode passar como "parado".
- O custo é a cópia do arquivo único (proporcional ao banco).
- No Windows, arquivo bloqueado → `isolamento` (recusa explícita).
- Destino que dependa de WAL/journal com conteúdo: restauração recusada (nada removido).
- CI do SHA final a confirmar após o push.

## Correção do CI `46796138330` (Windows, head `b42972f`)
**Causa exata:** o teste "restoreDatabase preserva o banco anterior (principal e WAL)…" mantinha a conexão do destino ABERTA e `restoreDatabase` fazia `rmSync(destino-wal)`; o Windows não apaga arquivo aberto (Node 22.13: `EBUSY`; Node 24: `EPERM`, `repository.mjs:55`). A remoção de auxiliares do destino era uma funcionalidade adicional minha, não exigida por F-01/F-02. **Retirada.** Nova política (conservadora): destino com `-wal`/`-journal` com conteúdo → recusa sem alterar nada; nenhum auxiliar é removido; falha de instalação (incl. renomeação) preserva o destino e limpa o que foi criado; restauração legítima guarda o anterior. Testes novos: destino com WAL (banco aberto) recusado; restauração legítima sem criar/remover auxiliares e com cópia anterior idêntica; renomeação com `EBUSY` simulada. `npm test` 560/560, navegador 37/37, smoke aprovado. F-01a, F-01b, F-02a e os contratos independentes não mudaram.
