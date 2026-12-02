# Segunda reauditoria independente do B2

**B2R-01 permanece bloqueante para o PR #17 e para o candidato combinado. B2R-02 está resolvido no escopo dirigido.** O parecer do PR #16 segue APTO COM RESSALVAS no escopo de Agent Core, condicionado ao CI do SHA congelado. A recomendação é adiar a integração do PR #17 e do combinado até corrigir os caminhos restantes de B2R-01 e obter CI do candidato exato.

| Candidato | SHA confirmado no remoto | Parecer |
| --- | --- | --- |
| PR #16 | `813dac71a261dad7ae844f8d8974c0e6b6d17925` | APTO COM RESSALVAS, conforme o parecer anterior. |
| PR #17 | `e61f5d4e10fe4a2365e845053b35d38c405231c0` | NÃO APTO. O contrato R1 ainda falha e o CI concluiu com falha. |
| Combinado | `9ebeaf66e248af37cd4cc918e3ba8db80354440d` | NÃO APTO. Reproduz as mesmas falhas de R1 e carece de CI publicado. |

O PR #17 auditado é o segundo pai do combinado. O PR #16 congelado é seu ancestral. No conflito em `server/hermes/api.mjs:24–47`, a resolução preservou a validação de presença antes de abrir o banco e aplicou a proteção pós-abertura aos serviços de autenticação, sincronização, bridge, credenciais e agentes. O contexto de autorização manteve `lookup` e `supervises`. Os cinco testes dirigidos de rotas e contexto passaram no combinado. [Baseline e testes](../../docs/evidence/independent-reaudit2-v05-b2/README.md)

## B2R-01 · R1 e exclusão operacional

O contrato independente de `EADDRINUSE` e seu observador permanecem idênticos ao checkpoint `11bb7ac`. O teste passou nos dois candidatos com SQLite fechado antes da liberação e diagnóstico de escuta preservado. Falha antes de abrir o banco, falha após a abertura com fechamento confirmado e SIGTERM normal também produziram a ordem esperada. Os testes do implementador passaram quando o erro da sonda realmente corresponde ao banco fechado ou quando a sonda consegue observar que continua aberto. [Resultados e reprodução](../../docs/evidence/independent-reaudit2-v05-b2/README.md)

| Caso | Gravidade e efeito | Evidência observada no PR #17 e no combinado | Correção indicada |
| --- | --- | --- | --- |
| B2R-01a · Falha dentro de `openRepository` seguida de falha ao fechar | Média, bloqueante para R1 | O catch em `server/persistence/repository.mjs:99–109` perde o erro original quando `db.close()` lança. A proteção de `server/hermes/api.mjs:24–47` começa após o retorno de `openRepository`. O processo ainda chama a liberação da trava e sai com código 1. A trilha contém `sqlite-aberto → sqlite-close-falhou → trava-liberada`. | Preservar o erro primário e anexar o erro de fechamento na camada que já possui a conexão. Propagar a falha de confirmação até o dono da trava. |
| B2R-01b · Fechamento falha e a sonda dá erro inesperado | Média, bloqueante para R1 | `server/lifecycle.mjs:31–34` interpreta qualquer exceção de `prepare` como fechamento confirmado. No SIGTERM com falhas sintéticas distintas de fechamento e de sonda, o processo liberou a trava e saiu com código 0, sem diagnóstico. A trilha contém `sqlite-close-falhou → sonda-erro-desconhecido → trava-liberada`. | Exigir confirmação positiva de fechamento ou reconhecer apenas a condição comprovada de banco fechado nas versões suportadas. Erro desconhecido deve manter a trava e produzir diagnóstico. |
| B2R-01c · Exceção síncrona em `listen` | Baixa, disponibilidade operacional | Em `server/index.mjs:42–44`, o listener cobre o evento de erro, mas `listen` pode lançar diretamente. Com porta inválida, preservou-se o diagnóstico nativo `ERR_SOCKET_BAD_PORT`, porém a trilha ficou vazia e restou uma trava obsoleta após a saída. | Validar a porta antes de abrir a persistência ou encaminhar a exceção síncrona pelo mesmo encerramento controlado. |

A injeção de falhas verifica o comportamento de limpeza local quando o fechamento não pode ser confirmado. Os efeitos demonstrados são quebra da ordem R1, perda de diagnóstico ou trava obsoleta. Os testes usaram bancos sintéticos em diretórios isolados. [Contratos independentes e trilhas](../../docs/evidence/independent-reaudit2-v05-b2/README.md)

## B2R-02 · Prontidão e limpeza do teste AC-24

`tests/helpers/v05-b2-c.mjs:22–42` espera a linha completa de prontidão e entrega o filho à limpeza assim que ele é criado. `tests/v05-b2-c-lock.test.mjs:180–189` espera a linha do código de configuração antes de tentar usá-lo. O delta conserva as asserções originais e o tempo limite. A caracterização com atraso intencional passou. Em cinco rodadas no PR #17 e cinco no combinado com Linux, Node 24.22.3, `CI=1` e concorrência 2, passaram as 40 execuções de casos dirigidos, sem processos filhos residuais encontrados nas árvores de teste. A rodada dirigida no Node 22.13.0 também passou nos dois candidatos. [Logs de estabilidade](../../docs/evidence/independent-reaudit2-v05-b2/README.md)

## CI por SHA

A consulta de 2 de dezembro de 2026 não encontrou checks nem workflows para os SHAs exatos de PR #16 e do combinado. No PR #17, o workflow 46939324436 terminou com dois jobs de teste aprovados (Linux com Node 24 e 26), três reprovados (Linux com Node 22.13.0 e Windows com Node 22.13.0 e 24) e mutações ignoradas. A API registrou falha em `Run npm test` nos três jobs. O CDN dos logs respondeu HTTP 403 e as anotações continham somente a saída 1. A causa dos três jobs permanece indeterminada. A passagem local dos testes dirigidos no Node 22.13.0 em Linux cobre apenas os casos selecionados. [Workflow do PR #17](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46939324436)

## Condições preservadas

As conclusões de `11bb7ac` fora desse delta continuam válidas. O G1 integral segue condicionado ao tratamento de credenciais restauradas antes de credenciais reais. O G3 segue condicionado à proteção de dados e ao tratamento verificável dos temporários em claro. [Parecer anterior](https://github.com/PedroPereira123/Projeto-Hermes/blob/11bb7ac/vault/06%20-%20Audits/INDEPENDENT_REAUDIT_V05_B2.md)
