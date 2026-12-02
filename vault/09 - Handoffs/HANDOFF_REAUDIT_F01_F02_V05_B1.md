---
id: HANDOFF-REAUDIT-F01-F02-V05-B1
title: Handoff restrito aos achados F-01 e F-02 · inspeção SQLite
type: handoff
status: active
authors: [claude]
created: 2026-12-02
base_commit: aef7ca4
branch: feature/v0.5-agent-integration
related_documents: [CP-V05-B1, HANDOFF-REAUDIT-V05-B1]
---

# Handoff — reauditoria restrita a F-01 e F-02

**Escopo:** somente os achados F-01 (bloqueante) e F-02 (não bloqueante) da homologação final (`ed64b00`, head auditado `aef7ca4`). **Nada mais foi alterado**: política `DA-V05-B1-01`, golden, autorização, repositório e mutações de tabela estão idênticos a `aef7ca4` (`git diff aef7ca4 a6206a2 -- server dist tests/fixtures scripts/meta-audit` só mostra `server/cli.mjs` e `server/persistence/inspect.mjs`).

**Código final candidato: `a6206a2`** (depois dele, só documentação). Relatório: `docs/evidence/remediation-v05-b1-f01/RELATORIO_F01_F02.md`.

```
git fetch origin && git diff aef7ca4 a6206a2 -- server scripts tests
node --test docs/evidence/independent-final-v05-b1/verificar-sqlite.test.mjs
node --test tests/v05-database-inspection-isolated.test.mjs
```

## F-01 — o que conferir
| Ponto | Alegação | Como refutar |
|---|---|---|
| Causa | Abrir banco WAL, até `readOnly`, cria `-wal`/`-shm` e **altera o `-shm` preexistente**. Meu relato anterior de "não cria auxiliares" estava errado. | `F01-F02-vermelho-aef7ca4.txt` (10 falhas no head auditado, em cópia isolada). |
| Solução | O original **nunca é aberto**; inspeção de **cópia isolada** (principal + WAL + journal quente, sem `-shm`) em diretório temporário, apagado ao final. | Leia `server/persistence/inspect.mjs`. Procure uma chamada que abra, escreva, apague ou faça checkpoint no original. |
| Transações no WAL | Incluídas (a cópia reconstrói o índice a partir do WAL). Teste com dado só no WAL, em imagem de queda e em banco ativo. | `tests/v05-database-inspection-isolated.test.mjs`, casos 2 e 3. |
| Consistência (banco ativo) | `(tamanho, mtime ns)` de principal/WAL/journal conferidos antes e depois; 3 tentativas; senão **recusa** `kind: 'isolamento'`. Sem `immutable=1`; sem cópia só do principal. | Caso 4 (banco que muda durante a cópia). Tente achar uma sequência de escrita que passe despercebida; o limite está declarado no relatório (§3). |
| Preservação | Hash de cada arquivo e listagem do diretório antes/depois: WAL fechado, auxiliares preexistentes, ativo. | Casos 1–3 e o seu teste, que passa sem edição. |
| Versão do esquema | Lida **na cópia**, não no cabeçalho do principal (no WAL o `user_version` pode não estar no principal). | Caso 3 (banco ativo) falhava com `versao` antes dessa correção. |

## F-02 — o que conferir
- Tabelas e colunas obrigatórias ausentes viram relatório estruturado (`kind: 'estrutura'`, `file`, `missing.tables|columns`) e mensagem com a estrutura; qualquer outra falha de leitura também (nenhuma exceção no stderr). Casos 5–6 e o seu segundo teste.
- **`restore` (CLI):** falha da inspeção prévia **recusa** a restauração com o relatório e não altera/cria nada no destino (caso 9). Antes a interrupção era acidental (exceção). `restoreDatabase()` (API) não mudou.
- Arquivo inválido, vazio, inexistente e de versão futura: caso 7.

## Pontos em aberto para você decidir
1. O `restore` da CLI deve **recusar** diante de qualquer falha da inspeção (inclusive `isolamento`)? Escolhi recusar por segurança.
2. Cópia isolada custa espaço/tempo proporcionais ao banco; aceitável para o B1 (servidor parado ou cópias de backup)?
3. No Windows, um WAL aberto pode não ser copiável: o resultado é recusa explícita (o teste do banco ativo aceita isso fora de Linux).

## Fora de escopo (inalterado)
Registros antigos fora do esquema (apenas diagnosticados), GitHub real, REM-004 e B2/B3.
