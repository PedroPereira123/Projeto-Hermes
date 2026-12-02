# Reauditoria dirigida do núcleo B2

Deltas de `abf8f48` às árvores de `813dac71a261dad7ae844f8d8974c0e6b6d17925` e `021dbe9d55d52c5964ab5bd48c7ca6566ebfd3ed`. Usei exportações isoladas em Linux e Node 24.22.3, com dados sintéticos. A comparação de `966e9e7` a `813dac7` em `server/`, `dist/`, `tests/`, `scripts/` e `e2e/` é vazia. As evidências de `9e5bb33` permaneceram idênticas no combinado.

| Achado | Resultado | Verificação |
|---|---|---|
| B2-S01 · ciclo/ramificação | Resolvido nas gravações normais | `dist/domain/validate.mjs:26–55` percorre o grafo de predecessores por projeto, aponta os membros de ciclos e recusa mais de uma sucessora. Os casos de lote do candidato provam rollback para um ciclo e segunda sucessora. O teste independente anterior de ciclo passou sem edição. A cadeia válida de 2.048 sessões preserva a projeção por projeto no novo contrato independente. |
| B2-S04 · dono persistido | Resolvido | `dist/domain/validate.mjs:35` usa só `ownerAccount`. O carimbo já existente protege o campo de mudanças pelo cliente. A substituição de C1 por R2 é explícita, aplica o mesmo proprietário a humanos e agentes e mantém caso positivo equivalente. Sem dono comprovado no predecessor legado, abre-se sessão sem vincular predecessor. O contrato próprio confirma a aceitação do registro legado e a recusa da associação nova incompatível. |
| B2-S02 · presença | Resolvido | `dist/domain/ops.mjs:201` valida a faixa 1–1440, com ausência ou string vazia tratada como não configurado. `server/hermes/api.mjs:25,61` valida antes de abrir o banco e entrega milissegundos no status. `dist/features/hermes/index.mjs:157` guarda o ajuste, que `dist/ui/operations.mjs:70` usa na projeção. Testei os limites da faixa sem alterar estado ou dono. |
| B2-S03 · curadoria | Resolvido no comando de criação normal | `server/auth/permission-table.mjs:214` declara `candidate` como padrão de Learning Log. `server/auth/permissions.mjs:161` só o aplica na criação sem valor. A validação do repositório recusa ausência sem a passagem pelo carimbo. O teste independente anterior de criação passou sem edição. |
| B2-A01 · redefinição com conta desativada | Resolvido | Após calcular o hash, `server/auth/auth.mjs:132–151` relê a conta na transação, exige confirmação pelo estado efetivo ou recusa e condiciona a escrita a esse estado. Revogação de sessões e auditoria seguem a mesma transação. Os testes dirigidos cobrem desativação entre a leitura inicial e a escrita, com e sem confirmação, e ausência de falso evento de reativação. |
| B2-ID-01 · aviso na restauração | Resolvido na CLI da sandbox | O caso dirigido em claro valida aviso só no sucesso. No combinado, `server/cli.mjs:90–117` também imprime o aviso após sucesso do caminho cifrado. O aviso não altera credenciais dentro da cópia. |

**Limite de integridade de importações:** R7 declara que o ciclo não é fatal na leitura. A gravação incremental bloqueia novos problemas, mas o delta não muda as rotinas administrativas de importação e troca de estado. `server/persistence/migration.mjs:75–79,94,100–116` trata problemas de domínio como avisos na prévia e aplica separadamente a partição referencial. `server/persistence/repository.mjs:370–397` restaura/importa sem passar pela validação incremental. A inspeção SQLite filtra apenas três códigos de domínio (`inspect.mjs:28,133`). Portanto, não estendo o encerramento de S01 a rejeição ou saneamento de uma linhagem inválida contida em backup/importação administrativa. Avaliação estática, sem ensaiar importação de estado malformado.

**Gates:** `docs/evidence/v05-b2/rem-b/CONDICAO_G1_CREDENCIAIS_RESTAURADAS.md` preserva a obrigatoriedade de invalidar credenciais restauradas ou consultar uma revogação independente da cópia antes de credenciais reais, cobrindo os dois formatos, conta, sessões e transporte futuro. `docs/evidence/v05-b2/rem-d/RESIDUOS_TEMPORARIOS.md` mantém cifragem do volume, permissões e limpeza após interrupção como condições do G3. As medidas de gate permanecem pendentes.

## Instruções de reprodução

1. Exporte `5bfad90`, `813dac7` e `021dbe9` com `git archive` para três pastas separadas.
2. Rode `node comparar-b1.mjs <base> <pr-a> <combinado>` a partir deste diretório ou use o caminho absoluto do script. A regeneração comparou 1.336 casos, **6.680 decisões** e o texto completo das migrações 1–4 em cada candidato.
3. Nas duas árvores candidatas rode `npm ci --cache /tmp/hermes-npm-cache`. Copie `linhagem-reaudit.test.mjs` desta pasta para a mesma posição relativa no candidato, depois execute-o com `node --test`. Foram **3/3** em cada árvore.
4. Na raiz de cada árvore candidata, a suíte dirigida foi **55/55** com:

```sh
node --test \
  tests/v05-b2-rem-{a-integridade,a-presenca-ui,b-reset-password-corrida,b-restore-aviso}.test.mjs \
  tests/v05-b2-integrador-curadoria.test.mjs tests/v05-b2-t1-foundation.test.mjs \
  tests/v05-b2-b-agentrun-repo.test.mjs tests/v05-authorization-golden.test.mjs \
  docs/evidence/independent-audit-v05-b2/sessions/integridade-sessoes.test.mjs \
  docs/evidence/independent-audit-v05-b2/identity/contratos.test.mjs
```
