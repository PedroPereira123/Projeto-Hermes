# Evidências da segunda reauditoria dirigida do B2

`B` identifica o PR #17 em `e61f5d4e10fe4a2365e845053b35d38c405231c0`. `AB` identifica o combinado em `9ebeaf66e248af37cd4cc918e3ba8db80354440d`. Cada candidato foi exportado para um diretório temporário próprio. Os testes do implementador e o contrato anterior rodaram a partir da árvore original de cada candidato. Para os contratos novos, foram copiados apenas os dois arquivos `.mjs` deste diretório. Os filhos dos testes novos usam diretórios temporários, modo demo e loopback.

| Evidência | Conteúdo |
| --- | --- |
| `baseline.txt` | Ambiente, refs remotas, parentesco, identidade do contrato anterior e resultado final do workflow do PR #17. |
| `direcionados-*.txt` | Contrato anterior de escuta e testes do implementador diretamente afetados. 8 casos por candidato com Node 24.22.3. A seleção com Node 22.13.0 inclui também os dois testes AC-24 de sinais, 10 casos por candidato. |
| `independentes-*.txt` | Novos contratos, incluindo as falhas que mantêm B2R-01 aberto. Os arquivos com `-22-` foram gerados com Node 22.13.0. |
| `estabilidade-*.txt` | Cinco rodadas por candidato no Node 24.22.3, quatro casos por rodada. Cada rodada registra uma verificação do processo Node com caminho da árvore de teste após o comando. |
| `contexto-AB.txt` | Cinco testes de rotas e contexto na resolução do conflito. |
| `ci-*.json` | Resultados por SHA e conclusões por job para o workflow do PR #17. O endpoint de workflows para o repositório base devolveu zero para todos os SHAs. Os checks do commit e a consulta direta ao ID identificaram o workflow do PR #17. |

Em uma árvore isolada do SHA desejado, instale com `npm ci` e rode os comandos abaixo a partir da raiz. Copie os dois arquivos `.mjs` deste diretório para o mesmo caminho relativo na árvore isolada antes de rodar o contrato novo.

```bash
node --test \
  docs/evidence/independent-reaudit-v05-b2/ordem-falha-listen.test.mjs \
  tests/v05-b2-rem2-ciclo-vida.test.mjs tests/v05-b2-rem2-prontidao.test.mjs
node --test docs/evidence/independent-reaudit2-v05-b2/fechamento-falhas.test.mjs
CI=1 node --test --test-concurrency=2 --test-name-pattern='AC-24: SIG|B2R-02' \
  tests/v05-b2-c-lock.test.mjs tests/v05-b2-rem2-prontidao.test.mjs
```

A auditoria usou Linux x86_64, Node 24.22.3 e Node 22.13.0. Os contratos que enviam sinais a filhos dependem da semântica POSIX, conforme as condições dos próprios testes.
