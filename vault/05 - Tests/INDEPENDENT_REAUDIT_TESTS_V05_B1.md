# Testes da reauditoria independente do B1

## Baseline

`a10ff31` deriva de `2f329bf` e preserva o código funcional desse candidato. A evidência da execução está em `docs/evidence/independent-reaudit-v05-b1/`.

| Verificação | Resultado |
|---|---|
| `npm ci --cache /tmp/hermes-npm-cache` e `npm test` | 518 aprovados em Linux |
| Playwright com a configuração Chromium da auditoria anterior | 37 aprovados |
| Smoke do workflow com Chromium | aprovado |
| `node --test docs/evidence/independent-reaudit-v05-b1/contratos-reaudit.test.mjs` | cinco aprovados |
| Lote `refutadas.ids` | os dois mutantes detectados e cópia restaurada |
| `MUTATION_EQUIV=1` para as 150 novas equivalências | nenhuma das 6.680 decisões mudou para cada ID |
| `verificar-golden.mjs` e `inventario.mjs` | 1.336 casos únicos, 6.680 decisões, seis lados sintéticos fora do esquema e reconciliação dos 2.787 IDs autorais |

Os cinco contratos novos cobrem atomicidade estrutural, limites da restauração SQLite e atomicidade de autorização com delegação dinâmica. Os 12 testes anteriores estão em `npm test`. Os manifestos de blob demonstram igualdade com o checkpoint anterior.

O lote `amostra-por-campo.ids` reexecutou cinco casos com o executor completo. Os três mutantes efetivos foram detectados e os dois redundantes mantiveram a decisão. O registro de restauração confirma as árvores originais. A remoção de `@ownedFields` foi detectada pela matriz E1 anterior, o que demonstra a contribuição de um grupo complementar à golden.

O quinto contrato usa um snapshot com critérios e bloqueio aninhados que passam pelo esquema. Confirma que o administrador pode alterá-lo, enquanto colaborador, agente e observador recebem 403.

O lote `anteriores.ids` terminou com 19/19 equivalentes, sem timeout ou inválida. Os três manifestos dos lotes completos somam 26 IDs distintos e correspondem aos TSVs e aos registros de restauração.
