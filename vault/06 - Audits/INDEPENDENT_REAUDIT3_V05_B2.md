# Terceira reauditoria independente do B2

**PR #17 e combinado: NÃO APTOS para integração.** B2R-01b e B2R-01c foram resolvidos. B2R-01a foi corrigido para falhas de inicialização depois de abrir a conexão, mas ainda viola o contrato de R1 quando a própria abertura SQLite falha no Node 22.13.0, a versão mínima suportada.

| Candidato | SHA auditado | Parecer |
| --- | --- | --- |
| PR-B #17 | `b0907c5a78191188b7359af1a0a99052b802bafc` | NÃO APTO pelo caso de abertura no Node 22.13.0. O CI do SHA exato passou 7/7, incluindo mutações. |
| Combinado | `630aa95b4ebc92d26910a6df5e37de0c7fd7b873` | NÃO APTO pelo mesmo caso. O SHA exato não tinha CI publicado. |
| PR-A #16 | `813dac71a261dad7ae844f8d8974c0e6b6d17925` | Preservado o parecer APTO COM RESSALVAS, condicionado ao CI no SHA congelado. |

Os três SHAs foram conferidos no remoto. O PR-A congelado e o PR-B auditado são ancestrais do combinado. As conclusões anteriores fora desse delta foram preservadas, incluindo B2R-02 resolvido e as condições pendentes de G1 integral e G3. [Baseline e comandos](../../docs/evidence/independent-reaudit3-v05-b2/README.md)

## Contrato de encerramento

| Estado | Condição que o justifica | Liberação |
| --- | --- | --- |
| `not-opened` | Inicialização interrompida antes de obter uma conexão, ou execução sem persistência | Sim. A inferência a partir de uma exceção do construtor falha na versão mínima, conforme o achado abaixo. |
| `open` | A conexão foi obtida e ainda não houve fechamento confirmado | Não |
| `closed` | `close()` concluiu ou devolveu exatamente `ERR_INVALID_STATE` com `database is not open`. Se `isOpen` existe, precisa ser `false`. | Sim |
| `close-failed` | Falha ao fechar ou indicação incompatível com fechamento | Não |
| Ausente ou desconhecido | Resultado de encerramento sem classificação | Não |

A regra em `server/persistence/closing.mjs:7–22` só aceita os dois estados autorizados. Uma exceção genérica de consulta deixou de servir como confirmação. Em conexões reais, confirmei a condição de banco já fechado no Node 22.13.0, 24.23.0 e 26.14.0. A propriedade `isOpen` estava disponível nas duas últimas versões. Os chamadores do servidor recebem sempre o método `shutdownStorage` de `createApp`. O helper genérico ainda trata um objeto sem esse método como `not-opened`, uma suposição que depende desse ponto de chamada. As operações CLI preexistentes ficam fora da homologação desse delta de encerramento do servidor. [Testes complementares](../../docs/evidence/independent-reaudit3-v05-b2/contrato-complementar.test.mjs)

## B2R-01a · Abertura parcial na versão mínima

**Média, bloqueante para o contrato de R1.** Em `server/persistence/repository.mjs:71–74`, qualquer exceção do construtor resulta em `not-opened`. O contrato anterior, sem alterações, confirmou que o servidor libera a trava nesse caso. No Node 22.13.0, o construtor com abertura automática chama a mesma rotina nativa que `db.open()`. Quando `sqlite3_open_v2` falha, a rotina pode deixar um handle associado até uma operação de fechamento ou destruição.

O teste complementar usou um diretório temporário no lugar de um arquivo de banco. Nos dois candidatos, o repositório devolveu `not-opened`. Medindo a rotina nativa com abertura explícita no Node 22.13.0, a segunda abertura devolveu `database is already open`, seguida de um `close()` bem-sucedido. No Node 24.23.0 e 26.14.0, a segunda abertura repetiu o erro e `close()` informou banco fechado. O handle retido no ensaio rejeitado era inutilizável como escritor. A evidência demonstra uma liberação sem prova de ausência ou fechamento, sem demonstrar concorrência efetiva de escritores ou corrupção. [Teste complementar](../../docs/evidence/independent-reaudit3-v05-b2/contrato-complementar.test.mjs) · [Fonte do Node 22.13.0](https://github.com/nodejs/node/blob/v22.13.0/src/node_sqlite.cc#L234-L305) · [Fonte do Node 24.23.0](https://github.com/nodejs/node/blob/v24.23.0/src/node_sqlite.cc#L1020-L1048)

A correção do caso anterior, que ocorre depois da abertura durante a inicialização, passou. Com falha ao fechar, o erro de inicialização sai como primário, o de fechamento sai como secundário, a trava permanece e o servidor sai com código 1. Para encerrar o caso da versão mínima, manter a referência com `new DatabaseSync(file, {open: false})`, abrir explicitamente e aplicar a confirmação de fechamento se a abertura lançar. Preservar os dois diagnósticos se essa limpeza falhar. [Resultados por versão](../../docs/evidence/independent-reaudit3-v05-b2/README.md)

## B2R-01b e B2R-01c · Casos anteriores encerrados

- **B2R-01b.** No SIGTERM com falha sintética ao fechar, o servidor mantém a trava e sai com código 1. A sonda genérica foi removida. O desligamento normal fecha o banco antes de liberar a trava, com saída 0.
- **B2R-01c.** A exceção síncrona de `listen()` e o evento assíncrono `EADDRINUSE` seguem pelo encerramento controlado. Ambos preservam o erro de escuta e fecham SQLite antes de liberar. Quando o fechamento falha, o teste confirma erro secundário, trava retida e saída 1. A escolha de tratar a exceção depois de abrir a persistência é válida. Uma validação equivalente antes da abertura exigiria adaptar o contrato para também aceitar ausência comprovada de conexão.
- **Ressalva não bloqueante de diagnóstico.** Em `server/app.mjs:305–312`, se o encerramento da ponte lança e o fallback fecha o SQLite, `gracefulStop` resolve e o diagnóstico da ponte se perde. O teste complementar confirmou a perda e a ordem correta da trava nesse cenário. Preservar o diagnóstico da ponte sem substituir a confirmação do SQLite. A exceção do callback assíncrono de prontidão durante `needsSetup()` também permanece fora do `try` de `listen()`. A leitura do código indica que uma falha ali deixa a trava, sem liberar prematuramente. [Testes e localização](../../docs/evidence/independent-reaudit3-v05-b2/README.md)

## Compatibilidade e CI

**Padrões.** A revisão do delta não encontrou violação às regras documentadas do repositório. Os testes independentes anteriores e seus observadores são idênticos a `fa68c01` nos dois candidatos. Rodei 35 casos dirigidos por candidato e versão, com 210 aprovações em Linux. Os quatro casos complementares por candidato e versão registram explicitamente o comportamento nativo e a perda de diagnóstico da ponte. [Logs](../../docs/evidence/independent-reaudit3-v05-b2/README.md)

- **AC-20.** Restaura o diretório de trabalho antes da limpeza, preservando as asserções de resolução.
- **INF-07.** Cria a pasta-alvo na mesma unidade do checkout e exige caminho relativo, preservando a verificação de destino do banco.
- **A-08.** Continua rejeitando conteúdo vazio, JSON inválido e erros inesperados. Windows registra `EPERM`, `EBUSY` e `EACCES` como erros de compartilhamento distintos. No produto, um `EPERM` transitório na leitura propaga a recusa. O efeito residual é indisponibilidade pontual e diagnóstico genérico. Uma falha equivalente na remoção pode exigir recuperação explícita da trava.
- Os testes de importação do observador usam URL `file:`, compatível com caminho Windows. O teste de checkpoint controla o próprio estado do leitor em vez de depender de `isOpen` no Node mínimo.

O workflow 46950463560 está associado ao SHA exato de PR-B. O workflow terminou com 7/7 jobs aprovados. A coleta final confirmou os cinco jobs Linux/Windows, navegador/smoke e o job de mutações. A evidência Windows provém desse workflow. Para o combinado e o PR-A a consulta ao GitHub Actions não mostrou workflow nos SHAs exatos. O resultado de PR-B não se transfere ao combinado. [Workflow do PR-B](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46950463560) · [Captura por SHA](../../docs/evidence/independent-reaudit3-v05-b2/README.md)
