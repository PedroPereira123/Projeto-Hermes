# Handoff final — F-01a, F-01b e F-02a (v0.5 / B1)

Restrito a estes achados. Base auditada: `8bb1676`; reauditoria `26d5d5f`. PR #13. Código e evidência: `docs/evidence/remediation-v05-b1-sqlite-escopo/RELATORIO_ESCOPO_SQLITE.md`. Decisão: `vault/03 - Decisions/DA-V05-B1-02-ESCOPO-SQLITE.md`.

## O que revisar
1. **Política DA-V05-B1-02** (escopo: só banco parado / backup autocontido; sem suporte a banco ativo; tamanho/mtime fora das provas).
2. **F-01a:** a fonte com `-wal`/`-journal` com conteúdo é recusada antes de copiar (`inspect.mjs`); não há mais detector por mtime.
3. **F-01b:** `restoreDatabase` instala a cópia inspecionada (SHA-256, preparo ao lado do destino, renomeação); recusas preservam origem e destino.
4. **F-02a:** falha de diretório temporário vira diagnóstico `isolamento`.
5. **Três testes seus substituídos por consequência da política** (exclusão por nome exato em `scripts/test.mjs`; arquivo intacto; variantes em `tests/v05-database-inspection-isolated.test.mjs`). Confirme se as variantes preservam o que cada contrato protegia.

6. **Destino (correção do CI 46796138330):** `restoreDatabase` recusa destino com `-wal`/`-journal` com conteúdo e não remove auxiliares; falha de instalação preserva o destino.

## Como reproduzir
```
node --test docs/evidence/independent-f01-f02-v05-b1/contratos-f01-f02.test.mjs   # 2 ok; 3 substituídos (esperado)
node --test tests/v05-database-inspection-isolated.test.mjs tests/v05-database-inspection.test.mjs
npm test        # 560/560
```

## Fora do escopo / abertos
Banco ativo; recuperação automática; mecanismo de exclusão operacional servidor × CLI; riscos do B1 já registrados (REM-004 etc.). Sem merge, sem B2, sem credenciais reais, G1 integral não declarado.
