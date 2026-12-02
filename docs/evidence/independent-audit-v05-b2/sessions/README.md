# AgentRun, supervisão e migrações — revisão independente

Alvo: PR-A em `7fc63dc6b839796ace86924884967398ba01efaa`. Base: `5bfad90`. Os testes rodaram em Linux, Node 24, em uma cópia por `git archive`, com bancos sintéticos temporários. As fixtures originais permanecem intactas. Os contratos C0–C7 e C11–C12 e os critérios AC-08–AC-17 orientam esta frente.

## Resultados

| Verificação | Resultado |
|---|---|
| Migrações publicadas | Importei os módulos de esquema do commit base e do candidato de forma independente. A saída das quatro primeiras migrações é exatamente igual, com SHA-256 em `migracoes-publicadas.txt`. |
| Fixtures reais com dados sintéticos | Ambas as cópias v4 passam para v6 e preservam as linhas de todas as tabelas publicadas, projetando as colunas originais. A reabertura é idempotente e `foreign_key_check` fica limpo. |
| Banco novo, rollback, migração de navegador | A suíte de fundação compara estrutura de banco novo e migrado, restaura o backup v4, e prova que o estado v2 passa para v3 sem repor documentos removidos. |
| Decisões do B1 | Regerei a matriz em memória no candidato e comparei com `git show 5bfad90:tests/fixtures/v05-authorization-golden.json`. Os 1.336 objetos e suas 6.680 decisões estão idênticos. O B2 enumera 1.745 casos no total. |
| Seis estados, propriedade, papel e supervisor | 41 testes dirigidos do repositório passaram. Incluem matriz de transições, selo, retenção das chaves legadas, carimbos, supervisor de outro projeto e ciclos na associação de supervisão. A revisão de `server/auth/permissions.mjs:39–48` e `server/auth/permission-table.mjs:135–149,187–199` separa propriedade do AgentRun e autorização sobre registros próprios de supervisão. As permissões de supervisor não implicam aprovação ou administração. |
| Testes independentes | 3 aprovados e 2 falhas de contrato em `contratos-independentes-pr-a.txt`. |

## Achados

| ID | Gravidade | Evidência e impacto | Remediação sugerida |
|---|---|---|---|
| B2-S01 | Média, AC-14 | `dist/domain/validate.mjs:23–34` valida predecessor por aresta e impede autoreferência, sem checar ciclos indiretos no grafo. O teste puro do validador aceita um ciclo com duas sessões pausadas e a mesma identidade. `dist/domain/ops.mjs:192–193` excluiria ambas da projeção de abertas como sessões já retomadas. A validação final do lote acontece depois de aplicar suas linhas, em `server/persistence/repository.mjs:283–285`, de modo que não basta validar cada predecessor isoladamente. Isso é integridade de sessão em sandbox, sem demonstração de escalada. | Detectar ciclos por projeto e adicionar teste de contrato do validador. Decidir se um mesmo predecessor pode ter várias sucessoras. |
| B2-S02 | Baixa, AC-13/C1 | A documentação especifica `ATLAS_PRESENCE_MINUTES`; a variável não tem consumidor no candidato. `dist/domain/ops.mjs:198–203` aceita um argumento para o limite, mas `dist/ui/operations.mjs:70` usa sempre o padrão. O domínio e a presença sem transição de estado funcionam, mas a configuração do operador não tem efeito. | Ligar a configuração ao estado de execução exibido ou ajustar formalmente o contrato. |
| B2-S03 | Baixa, C5 | A tabela permite `null → candidate` quando o estado é fornecido, mas o caminho de criação só avalia campos presentes, e o esquema aceita ausentes. Referências: `server/auth/permissions.mjs:96–103,150–170`, `server/auth/permission-table.mjs:195–199` e `dist/domain/schema.mjs:130–133`. Um teste legítimo de criação por colaborador persiste entrada de Learning Log com sessão existente e `curation` indefinido. | Carimbar `candidate` ou exigir o valor antes da escrita, com teste de ausência. |

A configuração de presença, a falta de validação do grafo e a inicialização da curadoria devem ser discutidas antes do aceite de AC-13/14 e C5. Não extrapolei a suíte para Windows físico, heartbeat do B3 ou rotas de agentes.

## Reprodução

A partir da raiz de uma cópia do PR-A, rode:

```sh
npm ci --cache /tmp/hermes-npm-cache
node --test tests/v05-b2-{a-supervisao,b-agentrun-domain,b-agentrun-repo,b-agentrun-ui,t1-foundation,integrador-retomada,integrador-rota-contexto}.test.mjs
node --test docs/evidence/independent-audit-v05-b2/sessions/integridade-sessoes.test.mjs
```

Os testes independentes devem ser copiados deste diretório de auditoria para o mesmo caminho da cópia. O segundo comando de testes retorna 1 no candidato pelo resultado de B2-S01 e B2-S03.
