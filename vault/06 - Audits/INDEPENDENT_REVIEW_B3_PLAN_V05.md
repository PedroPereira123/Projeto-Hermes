# Parecer independente do B3 · primeira entrega operacional

**NÃO APTO, no estado atual, para autorizar a escrita operacional do B3 ou o piloto com dados reais.** A auditoria recomenda uma entrega incremental em sandbox, com revisão dirigida dos bloqueadores de cada marco. O treino humano pode reaproveitar o B2 com dados fictícios. A preparação de contratos, provas e ambiente pode avançar em paralelo. O início da implementação, a habilitação de escrita e cada gate continuam sujeitos à autorização explícita do proprietário.

| Marco | Parecer atual | Critério para avançar |
| --- | --- | --- |
| Treino humano no Atlas e na CLI em ambiente descartável | Viável com o B2 já homologado, no escopo do parecer anterior | Usar a base auditada e dados fictícios. |
| Leitura B3 em sandbox com Claude Code e Codex | Proposta viável. P0 de fronteira, isolamento e saída em aberto | Aprovar o delta de leitura, integrar as defesas e homologar ambos os clientes com credenciais descartáveis, sob autorização do proprietário. |
| Primeira entrega operacional em sandbox | Viável após remediação. **NÃO APTO enquanto os P0 do G1 estiverem abertos** | G1 integral, autorização explícita de escrita e prova do fluxo mínimo. Caso D10 ainda esteja pendente, registrar como entrega intermediária. |
| G2 | Pendente | Preservar D03, D04, D05 e D10 e leitura real nos dois clientes, conforme o plano vigente. |
| Piloto Capital SP ERP | **NÃO APTO sob o recorte de dados reais da EOM-1** | Passar por G1, G2 e G3 vigentes. Uma mudança dessa sequência exige decisão explícita do proprietário e provas correspondentes. |

O parecer original auditou `e65a82eb45c80a320c38f8bac752f479169c4597` sobre `96e80ecb86815a5e7e5d1e8bc90f1905b6b24f76` (PR #19). Esta revisão examina também a proposta EOM-1 em `ca92aea04d231777b42ca40ce7139df03b1f4820`. Seu delta é documental e os contratos anteriores continuam vigentes. O parecer técnico original permanece disponível no commit `16ab912`. [EOM-1](https://github.com/PedroPereira123/Projeto-Hermes/blob/ca92aea04d231777b42ca40ce7139df03b1f4820/vault/04%20-%20Development/V05_ENTREGA_OPERACIONAL_MINIMA.md) · [Matriz](../../docs/evidence/independent-b3-plan/MATRIZ.md) · [Evidências](../../docs/evidence/independent-b3-plan/EVIDENCIAS.md)

## Achados e prioridade por marco

P01–P11 são identificadores da auditoria. P0/P1/P2 indicam prioridade de entrega. Um item pode ser P0 para G2 ou G3 e ficar fora do primeiro marco em sandbox quando sua superfície está fechada. Os achados abaixo continuam abertos até haver correção e evidência. As decisões de escopo ficam na [matriz](../../docs/evidence/independent-b3-plan/MATRIZ.md).

| ID | Gravidade e prioridade | Correção mínima e prova exigida |
| --- | --- | --- |
| **P01 · Restore/RB2-R08** | Alta. **P0 G1** | C-B3-02 e AC01–08. As revogações moram no banco. A EOM-1 propõe invalidar tudo no restore oficial, mas deixa desprotegida a substituição do banco isolado por cópia anterior da mesma geração. Preservar no escopo de R1 os dois formatos, revogação individual, cookies, desativações, períodos de falha parcial, durabilidade e proteção contra rollback só do banco. |
| **P02 · Gate de escrita** | Alta. **P0 G1/escrita** | C-B3-14 e AC30/60. O flag no `workspace` pode voltar com o snapshot. Exigir autorização verificável e adequada à instância, ao candidato e ao escopo. Testar restore de backup habilitado, desabilitação, registro ausente/antigo, instância incorreta e todas as entradas. A marca sandbox não prova conteúdo sintético nem substitui os gates. |
| **P03 · Autorização e autoria** | Alta. **P0 da superfície exposta** | C-B3-00/04/11/15 e AC16–18/57–60. Preservar a tabela única, a golden e as decisões legadas. A nova forma de pedido precisa de lista fechada, autoridade por ato/estado e proibição de gate, decisão, histórico forjado e alteração do nó. `approvals` legado e humanos não podem mudar de comportamento. Usar guardas próprias para `closure`, docs e capacidades quando forem expostas. Cobrir campos desconhecidos, selos, identidade, supervisor e IDs cruzados com expectativas independentes. |
| **P04 · Saída por categoria** | Alta. **P0 leitura exposta e G3** | C-B3-07/08/15 e AC22–28/54. Começar com projeções mínimas de fontes classificadas por autoridade confiável. Texto operacional livre não ganha `technical_docs` por padrão. Redigir valores, refs permitidas, manifesto, erros e metadados, inclusive segredos conhecidos do Hermes. O manifesto pode registrar negativa com identificador opaco. Modo Git estrito não prova sensibilidade. O domínio do R-10 antes de dados reais é obrigação do G3. |
| **P05 · Replay e integridade** | Alta. **P0 escrita** | C-B3-06 e AC19–21/46. Cobrir todos os campos persistidos no digest e vincular a operação à linhagem do estado. Fazer autorização atual antes de consultar resultado anterior. Provar um efeito em perda de resposta após commit, resultados coerentes para replay de conflito/rejeição e isolamento entre projetos. Adaptar o ponto transacional do repositório existente. Cobrir a persistência dos conflitos, que no B2 ocorre fora da transação desfeita. |
| **P06 · Fila e recuperação** | Alta. **P0 quando exposta e no G2** | C-B3-13 e AC33–40/46–47/61. `discovery` global não é autorização offline por operação. Provar escopo anterior, integridade em repouso, concorrência, reenfileiramento, reinício e intervenção humana verificável na recuperação. Sem fila no marco intermediário, retornar erro honesto e preservar apenas o trabalho externo já autorizado. Isso não satisfaz D10. |
| **P07 · Ciclo da sessão** | Média. **P0 para guardas e P1 para o fluxo** | C-B3-09/10/12 e AC43–45/53/55. Preservar propriedade por conta, seis estados e selo. `handoffFrom` entre donos distintos é compatível se imutável, sem ciclos ou vazamento, e sem alterar `predecessor` e `isResumed`. `closure` exige ato conjunto com o encerramento e regra para reabertura. A presença desconhecida nunca encerra a sessão. Ajustes adicionais de visualização podem ficar para depois. |
| **P08 · Prova do candidato** | Média. **P0 no gate e P1 na execução** | C-B3-16 e AC13/59/61/64. `git write-tree` atesta o índice, não o worktree. Fixar SHA e checkout reais, restaurar índice e arquivos, registrar versões/digests, separar asserção de timeout/cancelamento e consolidar cobertura por ID. Resolver gatilhos de CI nos PRs empilhados. Em checkpoints, testar o delta e reutilizar evidência válida. No gate preservar a campanha obrigatória. |
| **P09 · API, MCP e descoberta** | Média. **P1**, com controles de fronteira em P0 | C-B3-03/05/08/17. Mapear operações e anotações em um catálogo comum. Usar o protocolo MCP negociado e distinguir versões Hermes. Fixar um nome de heartbeat, testar stdio, limites e chamada direta. Configuração explícita de projeto pode servir à sandbox como fallback, com revalidação do servidor e sem substituir a associação Git aprovada. |
| **P10 · Compatibilidade e aprendizagem** | Média. **P0 para migração/isolamento, P1 no fluxo e P2 no refinamento** | C-B3-00/08/12/15 e AC51/53–57. Testar legado, restore e novas formas sem editar migrações publicadas. Preservar sessão exploratória, procedência de contexto e aprendizados candidatos. Manter a proibição de ranking. Curadoria, promoção e avaliação ampla seguem nos blocos aprovados. Fixar referência de uso do briefing ou registrar adiamento da medição, sem fabricar indicadores. |
| **P11 · Sequência e CLI** | Média. **P0 antes de depender desses caminhos, e no uso não descartável/G3** | C-B3-01/16 e AC09–12/64. A restauração segura depende de trava e confirmação de fechamento, inclusive estado desconhecido e vários handles. Sequenciar esses contratos e a migração antes de validar a barreira. B3 pode paralelizar saneamento, executor e superfícies independentes. Preservar cópia validada e precondições B1/B2. |

## RB2-R08 · alcance da garantia

| Caso | Resultado da revisão | Prova mínima para encerrar P01 |
| --- | --- | --- |
| Restore oficial em claro e cifrado | A invalidação total é uma simplificação útil, desde que seja segura quando a operação para no meio. | Cobrir os dois caminhos convergentes. Validar a cópia, declarar intenção durável sob R1, reconciliar a autoridade e só então servir. |
| Cópia de banco com geração igual, inclusive zero | Aberto. Revogação, cookie encerrado e conta desativada podem retroceder dentro da mesma geração. | Recusar ou reconciliar o banco mais antigo mesmo em igualdade. Provar duas credenciais independentes, revogação posterior à cópia, cookie e desativação. |
| Barreira ausente, malformada ou retrocedida | A igualdade ou ausência não distingue bootstrap de perda. Banco de geração superior não tem contrato completo. | Distinguir inicialização autorizada e instância conhecida. Recusar formato inválido, origem incorreta e regressão sem recuperação explícita. |
| Falha parcial, energia, relógio e cache | Rename não prova durabilidade. Corte por hora não cobre igualdade/retrocesso. `mtime + tamanho` não atesta versão. | Definir publicação durável, fase pendente e saneamento transacional. Testar falhas durante publicação/instalação/commit, data igual ou regressiva e substituição com metadados iguais. Aplicar autoridade antes de atualizar telemetria. |
| Substituição de banco e âncora por quem controla o disco | O PRD trata o controle completo do disco como limite de confiança local. | Distinguir esse limite da cópia acidental só do banco. Se a implantação exigir proteção contra rollback de todo o estado de autoridade, o proprietário precisa decidir uma âncora independente homologável nas máquinas. |
| Login humano, emissão/renovação e cookies | Desativação externa seguida de falha no banco pode deixar autoridade divergente. Autorizações humanas restauráveis exigem política explícita. | Aplicar o estado mais restritivo até reconciliar. Cobrir login, cookies, emissão, renovação, Bearer e restauração com gate desabilitado. |

As evidências do B2 sustentam a análise de contrato. O `/replace` humano repõe domínio e preserva autenticação e associações atuais. O restore SQLite é outra fronteira. [Evidências e código](../../docs/evidence/independent-b3-plan/EVIDENCIAS.md)

## Respostas às 11 questões dirigidas

| Questão | Resultado |
| --- | --- |
| 1 · Restore | P01 bloqueia G1. Sessões e desativações continuam no escopo obrigatório. |
| 2 · Default Deny | P03, P04 e P07. Conservar os resultados legados da golden e garantir as novas guardas por operação real. |
| 3 · Continuidade | P07. Campo de handoff separado é adequado. Preservar dono, relação de supervisão, isolamento e linhagem legada. |
| 4 · Idempotência | P05. Vínculo atômico é viável quando todas as entradas, autorização atual e resultado original são cobertos. |
| 5 · Fila | P06. Lista fechada e prova de autoridade são necessárias. Postergar a superfície mantém D10 e G2 pendentes. |
| 6 · R-10 | P04. Categoria confiável, modo estrito e redação de toda saída são complementares. |
| 7 · MCP | P09. Separar leitura e escrita e considerar heartbeat mutável. Hints e filtragem orientam o cliente. A decisão cabe à API. |
| 8 · Ondas e gates | P02. Escrita antes do G1 só em ensaios isolados. Escrita operacional em sandbox depois do G1 e do ato do proprietário. G2 exige D10. G3 vigente antes do dado real. |
| 9 · Mutações | P08. Corrigir prova do worktree e do timeout. Distinguir campanha dirigida dos checkpoints da prova obrigatória do gate. |
| 10 · PRs | P08/P11. Pilha e fast-forward reduzem conflitos. A correção tardia exige propagação e revalidação do SHA candidato. |
| 11 · Rastreabilidade | A matriz preserva 38 decisões B3, 66 Q e dez DA originais, D01–D17 e EXT-01–05. Marcar requisitos de blocos seguintes como pendentes e as lacunas na seção de prioridade. |

## Caminho crítico, paralelismo e estimativa

**Caminho crítico:** confirmar a base do #19 e corrigir os contratos mínimos → autorização de B3 → núcleo de segurança e fluxo mínimo → candidato exato em CI, mutações e reauditoria dirigida → decisão do G1 e habilitação explícita → ensaio operacional com ambos os clientes. Revisão documental e preparação do ambiente podem avançar enquanto o CI da base roda.

**Frentes paralelas:** persistência/restore/CLI, API e modelo, adaptador/skill/fila em simulador, e preparo de provas e máquinas. Um integrador cuida da tabela e das migrações. Codex preserva a independência da revisão. O plano assume a capacidade atual, sem assinatura adicional nem terceiro agente. Reaproveitar B1/B2, fixtures, golden, CLI, interface e S1 dentro do escopo efetivamente comprovado.

| Resultado | Janela planejada |
| --- | --- |
| Treino humano B2 descartável | 0,5–1 dia útil após disponibilidade do ambiente |
| Leitura B3 em sandbox | Dias 4–7 |
| Primeira entrega com escrita em sandbox | Dias 8–13 |
| Candidato a G2 | Dias 10–17 |
| Piloto real sob os gates vigentes | 5–8 semanas, sujeito à agenda física e à homologação |

Dias úteis contam a partir da base reconciliada, autorização do proprietário e correções de contrato P0 definidas. São estimativas, assumem frentes paralelas e uma rodada dirigida de correção. A janela de 7–11 dias para dados reais em EOM-1 é condicionada às mudanças propostas de gate. O parecer recomenda permanecer com os gates atuais.

## Estabilização e decisão do proprietário

P2 inclui polimento visual, empacotamento adicional, consultas avançadas, mensagens e diagnósticos não bloqueantes. Curadoria, promoção institucional e UI ampliada continuam em B4/B5 conforme os critérios vigentes. Equipamentos, conectores, R-02/R-10 e resíduos em claro permanecem nos gates de origem. A matriz registra os itens da EOM-1 e as ressalvas B2 sem duplicar os registros de origem.

Para cada problema novo, registrar ID, prioridade, gravidade, descrição e componente, causa ou hipótese, impacto, evidência/localização, reprodução quando aplicável, motivo do adiamento, solução conhecida, dependências, bloco e SHA de origem e estado de resolução. Consolidar os IDs abertos no checkpoint antes da entrega. Um item postergado continua aberto até correção comprovada ou aceite residual aplicável. REM-004, diagnóstico da ponte e EPERM permanecem registrados. O handoff contém as decisões do proprietário e os passos de remediação.

A revisão foi documental, confrontada com o código da base, sem homologação de B3, Windows físico, DPAPI ou piloto real. G1 integral, G2, G3 e G4 seguem pendentes. [Checkpoint](../10%20-%20Checkpoints/INDEPENDENT_REVIEW_CHECKPOINT_B3_PLAN_V05.md) · [Handoff](../09%20-%20Handoffs/INDEPENDENT_REVIEW_HANDOFF_B3_PLAN_V05.md)
