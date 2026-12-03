# Quarta reauditoria independente do B2

**B2R-01a resolvido no ciclo de vida do servidor.** Nos candidatos #17 e #18, quando `db.open()` falha, a trava só é removida depois de confirmar o fechamento ou a ausência do handle. Se a confirmação falha, a trava é mantida. A execução independente em Linux confirmou essa ordem no Node 22.13.0, 24.23.0 e 26.14.0.

| Candidato | SHA auditado | CI do SHA | Parecer técnico no escopo B2 em sandbox |
| --- | --- | --- | --- |
| PR-A #16 | `813dac71a261dad7ae844f8d8974c0e6b6d17925` | [46962254300 · 7/7](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46962254300) | **APTO COM RESSALVAS.** Parecer anterior preservado, com a condição de CI satisfeita. A versão isolada mantém a precondição de servidor parado nas operações administrativas de agentes. |
| PR-B #17 | `810a2dd4463190cc22ea39acdd212030e0e07ab4` | [46987365704 · 10/10](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46987365704) | **APTO COM RESSALVAS.** Encerrado o bloqueio da abertura do banco no servidor. Aplicam-se os riscos residuais abaixo. |
| Combinado #18 | `2c7aa63a7fa3697c60e9c9ad4c654300f21ac982` | [46987393902 · 10/10](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46987393902) | **APTO COM RESSALVAS.** Ambos os heads são ancestrais desta árvore, que foi testada separadamente. |

A aptidão técnica não substitui a autorização do proprietário. O PR #18 permanece aberto como rascunho, **NÃO INTEGRAR**. G1 integral e G3 continuam pendentes, incluindo o tratamento de credenciais restauradas antes de credenciais reais e a proteção de resíduos em claro antes de dados reais. [Baseline e consultas](../../docs/evidence/independent-reaudit4-v05-b2/README.md)

## Causa raiz e prova de encerramento

No Node 22.13.0, o construtor chama `Open()` quando a abertura automática está habilitada. `sqlite3_open_v2` escreve em `connection_` e a rotina pode lançar sem fechá-la ou zerá-la. O teste histórico da terceira reauditoria demonstrou que, depois de uma abertura recusada, uma segunda chamada recebe `database is already open` e o fechamento nativo é bem-sucedido. Nos Nodes 24.23.0 e 26.14.0, a rotina inclui a limpeza em caso de falha. [Fonte do Node 22.13.0](https://github.com/nodejs/node/blob/v22.13.0/src/node_sqlite.cc#L234-L305) · [Node 24.23.0](https://github.com/nodejs/node/blob/v24.23.0/src/node_sqlite.cc#L1020-L1048) · [Node 26.14.0](https://github.com/nodejs/node/blob/v26.14.0/src/node_sqlite.cc)

Em `server/persistence/repository.mjs:71–124`, `new DatabaseSync(file, {open: false})` retém o objeto sem iniciar a abertura nativa. A preparação do caminho e esse construtor ainda podem produzir `not-opened`. A chamada `db.open()` está no bloco que conserva o erro primário e passa pelo fechamento. O critério em `server/persistence/closing.mjs:9–23` permanece o retorno do `close()` ou a condição exata `ERR_INVALID_STATE / database is not open`, com `isOpen === false` onde disponível. A incapacidade de escrita não é usada como prova.

O teste independente observou a conexão real e a decisão imediatamente antes da remoção da trava, sem fechar a conexão durante a observação. No Node 22.13.0, o `close()` nativo concluiu antes da remoção. Nos Nodes 24.23.0 e 26.14.0, retornou a condição esperada de conexão já fechada. Em complemento, a sonda executada pelos testes do implementador ofereceu verificação nativa adicional nesse ponto e constatou zero handles abertos nas conexões observadas. [Contrato independente](../../docs/evidence/independent-reaudit4-v05-b2/contrato-abertura.test.mjs) · [Observador](../../docs/evidence/independent-reaudit4-v05-b2/observar-abertura.mjs)

## Contenção e recuperação

Interrompi o encerramento do filho sintético no momento da tentativa de fechar. Com o dono vivo, tanto a aquisição normal quanto a tentativa de recuperação receberam `LOCK_HELD`. Depois de deixar a tentativa sintética lançar, o processo saiu com código 1, a trava manteve o PID original e o stderr conservou a falha SQLite primária, a falha de fechamento e a instrução de recuperação. Após a saída, a aquisição normal recebeu `LOCK_STALE`. Removida a obstrução de teste, `--recuperar-trava` no mesmo host recuperou a trava e o servidor abriu o SQLite. Uma falha controlada de escuta encerrou esse processo com SQLite fechado antes da nova liberação. A leitura do caminho de recuperação confirmou a releitura e a remoção sob a trava de recuperação serializada de R1. [Resultados por candidato e versão](../../docs/evidence/independent-reaudit4-v05-b2/README.md)

A falha de abertura é real. A falha de fechamento é sintética e exercita a decisão do produto sob incerteza. A evidência cobre manutenção da exclusão, diagnósticos, código de saída e recuperação. Ela não mede a frequência de falhas nativas de `close()` nem reproduz todos os erros de compartilhamento do Windows.

## Contratos históricos e teste interno

Reexecutei os três arquivos de testes históricos das reauditorias anteriores, incluindo o contrato de erro de escuta, sem edições. Contratos e observadores são idênticos ao checkpoint `3de36a5` em ambos os candidatos. A coleta dirigida de 29 casos por par de candidato e runtime deu 27 aprovações e duas falhas no Node 22.13.0, e 28 aprovações e uma falha em cada runtime mais recente.

| Divergência reproduzida | Decisão |
| --- | --- |
| `fechamento-falhas.test.mjs` no Node 22.13.0 exigia apenas `trava-liberada` | **Premissa superada.** Agora aparece `sqlite-fechado` antes da remoção. A conexão parcial exige esse fechamento. Diagnóstico original, saída 1 e liberação continuam corretos. |
| `contrato-complementar.test.mjs` esperava `storage: not-opened` para a abertura de um diretório | **Caracterização histórica superada no produto.** O estado observado mudou para `closed` nas três versões. A diferença nativa entre versões continua demonstrada pelos testes novos. |

O caso atualizado da matriz interna da segunda remediação tolera a diferença de trilha entre runtimes e conserva a obrigação de diagnóstico, saída e liberação. Sua asserção isolada não exige prova de fechamento. A prova foi movida para o teste estrito da quarta remediação e foi verificada pelos contratos independentes. Os demais casos da matriz passaram. A cobertura conjunta preserva a obrigação e rejeita a liberação prematura. [Logs históricos e novos](../../docs/evidence/independent-reaudit4-v05-b2/README.md)

## Mutações

Revisei as 12 substituições. Elas exercitam liberação prematura (M01–M02), abertura classificada indevidamente (M03–M04), confirmação omitida ou genérica (M05–M07), contenção suprimida (M08–M09), falha de escrita usada como prova (M10–M11) e perda de diagnóstico (M12).

Reexecutei as 12 no PR-B com o Node mínimo e as quatro prioritárias também no combinado, em árvores descartáveis, com controle verde, validação sintática, restauração byte a byte e inspeção do TAP. Todas foram detectadas por asserções sem timeout. M03, M04, M05 e M10 passaram na matriz rem2 usada como comparador pela campanha e foram rejeitadas pelos testes rem4 nos dois candidatos, respectivamente com 8, 7, 7 e 7 falhas de casos. Os workflows dos dois candidatos aprovaram os jobs de mutação dirigida das três versões. [Verificação independente](../../docs/evidence/independent-reaudit4-v05-b2/README.md)

O executor do implementador valida ocorrências da substituição, roda controles e confere o hash restaurado. Ele também pode contar uma saída diferente de zero ou um timeout interno como detecção e pode ocultar um timeout no segundo grupo. Um filtro que não seleciona nenhum ID não falha nesse executor. O TAP da reexecução independente excluiu essas causas para os mutantes reexecutados. Rodar as mutações somente em Linux é suficiente para medir a sensibilidade às decisões de estado, fechamento e diagnóstico. O comportamento de compartilhamento e remoção do Windows tem evidência dos testes regulares daquele sistema, sem medição independente de sensibilidade a mutações nele.

## Riscos residuais e preservação

| Questão | Classificação | Efeito |
| --- | --- | --- |
| `verifyFile` em `repository.mjs:26–32` e abertura em `inspect.mjs:68–82` | **Dívida técnica** | Usam abertura automática em cópias. A verificação da cópia gera erro e a inspeção recusa restaurá-la se a abertura falha. Esses handles não são a conexão principal da instância. |
| Retenção do handle de cópia no Node 22.13.0 e limpeza no Windows | **Ressalva não bloqueante para B2 em sandbox, condição de G3 se houver resíduo em claro** | Um erro de abertura pode atrasar a remoção até a saída ou coleta do objeto. A inspeção pode silenciar um erro de remoção. Se a verificação do backup em claro falhar antes de `repo.backup()` retornar, a CLI cifrada ainda não tem o caminho atribuído para removê-lo. São efeitos possíveis pela leitura do código. A retenção de arquivo temporário no Windows não foi reproduzida nesta rodada. |
| Falha de `close()` injetada | **Ressalva não bloqueante de evidência** | Valida o tratamento da falha e da incerteza sem medir a ocorrência de falhas nativas. |
| Política da CLI em `withInstanceLock` | **Fora do contrato de encerramento do servidor, dívida técnica de R1 na CLI** | A CLI libera a trava ao terminar o callback mesmo que a operação tenha propagado `close-failed`. Chamadores também ignoram estados devolvidos por `repo.close()`. Em falha real, isso pode abrir uma janela antes da saída do processo. A condição já existia, não é homologada pelo parecer do servidor e não reabre o bloqueio dirigido em sandbox. |
| Diagnóstico da ponte, `EPERM` transitório e regressões diretamente relacionadas | **Ressalvas anteriores não bloqueantes** | A perda do diagnóstico da ponte permanece. A recusa conservadora no Windows permanece. Nenhuma regressão do delta foi demonstrada. |

B2R-01b e B2R-01c permanecem encerrados após a reexecução dos casos correspondentes. B2R-02, AC-20, INF-07 e A-08 permanecem aceitos. Os jobs de Windows, navegador, smoke e mutações terminaram aprovados nos três SHAs consultados. [CI por SHA e evidências](../../docs/evidence/independent-reaudit4-v05-b2/README.md)
