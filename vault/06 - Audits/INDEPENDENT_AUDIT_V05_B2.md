# Auditoria independente do B2 · Agent Core e portabilidade

**Parecer: NÃO APTO para integração dos PRs #16 e #17, isolados ou em conjunto.** No PR-A, o validador aceita um ciclo indireto de AgentRuns, contrariando AC-14. No PR-B e na combinação, a exclusão operacional da restauração tem caminhos sem reserva de escritor. Esses achados se aplicam à sandbox do B2. O parecer não encerra o G1 integral.

## Identidade do código e evidência

| Alvo | SHA e relação | Parecer |
|---|---|---|
| Base homologada | `5bfad906473f84ca1fe28c73211b64c2706d6c58` | Base de comparação |
| PR-A #16 | `7fc63dc6b839796ace86924884967398ba01efaa` | **NÃO APTO**. Integridade de retomada e aviso de restauração no CLI isolado. |
| PR-B #17 | `93c8a8d22223f315a577fd228aac93c3d6f25100` | **NÃO APTO**. Exclusão operacional, recuperação de trava e publicação do backup. |
| Integração publicada | `abf8f482d74d393d00134ebee91f7441db2d413d`, pais `eb175b5` e `93c8a8d` | **NÃO APTO**. O pai A antecede o head final. |
| Combinação avaliada | Árvore temporária de `abf8f48` + delta `eb175b5..7fc63dc`, sem criar merge ou SHA substituto | **NÃO APTO**. Preserva os bloqueios de ambas as frentes e acrescenta comandos de credenciais fora da exclusão de restauração. |

Confirmei os refs remotos. O candidato declarado do PR-A, `08f579f`, tem o mesmo produto que `7fc63dc`; há alterações posteriores em `scripts/meta-audit/table-mutations.mjs` e `tests/v05-b2-authorization-expectations.test.mjs`, além de documentos. O ancestral comum A/B é `81ec938`. O único arquivo de servidor que ambas as frentes alteraram após esse ponto foi `server/cli.mjs`.

O conflito do CLI preservou os comandos `agent`, `--reativar`, caminhos relativos, trava de backup e restauração e fluxos cifrados. A combinação passou o contrato independente de criar uma credencial descartável, fazer backup cifrado, recusar restore sob trava, restaurar a cópia sem concorrência e reencontrar os metadados do agente sem imprimir o segredo. Esse contrato prova o fluxo ordinário. A revisão separada dos caminhos escritores encontrou a lacuna descrita em B2-INF-02.

## Achados por gravidade

| ID | Gravidade e escopo | Evidência e impacto |
|---|---|---|
| B2-INF-01 | Alta, bloqueante · B e combinação | `server/cli.mjs`, função `exclusive`. Se a pasta ainda não existe, a operação roda sem reserva. Uma inicialização ou restauração concorrente pode começar entre a checagem e a instalação. AC-21/22/28. Análise estática. |
| B2-INF-02 | Alta, bloqueante · B e combinação | `server/cli.mjs`, ramos `reset-password` e, na combinação, `agent`. Eles escrevem sem a trava de restore. A serialização interna do SQLite não coordena a substituição do arquivo por renomeação. Uma escrita pode confirmar no banco anterior ao instalado, com impacto em revogações, redefinições e auditoria. A permissão C12 para escrita pontual não resolve essa interação. Análise estática. |
| B2-INF-03 | Alta, bloqueante · B e combinação | `server/instance-lock.mjs:55–63`. A comparação da trava antiga e sua remoção são separadas. Duas recuperações podem validar a mesma trava antiga e uma remoção tardia atingir a nova. Publicação inicial por link é atômica. Recuperação concorrente não tem a mesma propriedade. AC-21. Análise estática. |
| B2-S01 | Média, bloqueante para AC-14 · A e combinação | `dist/domain/validate.mjs:24–34` rejeita autopredecessor, mas não ciclos indiretos de retomada. Caso independente do domínio confirmou um ciclo com duas sessões pausadas. A projeção de sessões abertas pode omitir as duas como retomadas. O problema não se confunde com ciclos de supervisão. |
| B2-ID-01 | Média, impede recomendar A isolado · A | `server/cli.mjs:34–45` do PR-A conclui restore sem aviso de reversão de revogações. A combinação avisa nos dois formatos. A revogação mora no banco restaurado, portanto o aviso é aceitável apenas em sandbox descartável, isolada e com revisão/revogação antes de reutilizar. Análise estática. |
| B2-INF-04 | Média, importante · B e combinação | `server/persistence/backup-crypto.mjs:59–67`. Checagem de existência anterior à cifragem não reserva a publicação. A renomeação pode substituir outro resultado e, ao encontrar temporário de outra operação, o tratamento de erro tenta removê-lo. A trava por instância não protege saída explícita compartilhada. Análise estática. |
| B2-INF-05 | Média, condição antes de dados reais · B e combinação | Backups em claro e arquivos decifrados passam por disco temporário. O caminho nominal limpa esses arquivos. Volume aprovado e tratamento de resíduos após interrupção são condições para o piloto real. |
| B2-INF-06 | Média, importante · B e combinação | `server/app.mjs:291–299`, `server/lifecycle.mjs:4–16`. O caminho de desligamento não avalia o retorno `busy` do checkpoint. O teste nominal confirma a consolidação. Isso não demonstra perda de dados sob conflito. |
| B2-S04 | Média, importante · A e combinação | `dist/domain/validate.mjs:24,32` identifica sessão de agente pela igualdade entre o campo de apresentação `agent` e `ownerAccount`. Humanos autorizados ainda editam o campo de apresentação, então essa comparação não é um marcador estável para preservar a invariância do predecessor. A trava de acesso à sessão usa `ownerAccount` e continua distinta. Análise estática, sem escalada demonstrada. |
| B2-A01 | Média, importante · A e combinação | R-11, `server/auth/auth.mjs:132–141`. A rotina decide se a conta precisa de confirmação antes do `await hash`, depois grava `disabled_at = NULL` sem revalidar. Se uma desativação legítima ocorrer nesse intervalo, a redefinição inicialmente autorizada como não reativadora pode sobrescrever a desativação. Análise estática. Condicionar a escrita ao estado atual e auditar a transição efetiva. |
| B2-S02 | Baixa · A e combinação | AC-13/C1 expõe `ATLAS_PRESENCE_MINUTES`, mas a UI usa o padrão de cinco minutos e a variável não tem consumidor. Presença continua independente do estado. |
| B2-S03 | Baixa · A e combinação | Criação legítima de Learning Log persiste registro sem `curation: candidate`. Confirmado no teste independente. C5. |
| B2-INF-07 | Baixa · B e combinação | `server/data-dir.mjs:8–15`. Uma raiz de instância que seja ela própria relativa ancora no diretório corrente. A raiz absoluta e a padrão funcionaram. Especificar a precondição ou resolver o relativo contra a raiz do repositório. |

Os casos de concorrência acima resultam de revisão estática. Os testes próprios de infraestrutura exercitam fluxos nominais e recusas esperadas. Os dois testes funcionais vermelhos de sessões foram preservados como evidência e devem passar após a correção.

## Contratos do núcleo, migrações e regras

- **C0, C7, AC-16/17.** Comparei as migrações executáveis 1–4 com a base real, não só com digests do autor. As duas fixtures de SQLite v4 foram migradas em cópia, preservaram as linhas legadas e passaram no `foreign_key_check`. Banco novo, reabertura idempotente, restauração e estado v2→v3 têm cobertura. Os índices do catálogo permanecem estáveis.
- **C3, C4, C6, AC-01–10.** Emissão e renovação pelo proprietário, expiração, revogação individual, isolamento por projeto, hash, ausência do segredo persistido e autoria têm controles dirigidos. Contratos independentes confirmaram revogação de uma credencial sem afetar a outra, e retirada do vínculo de supervisão removendo o direito relacional. O supervisor não recebe autoridade administrativa ou de aprovação. A autorização por transporte de agente pertence à etapa seguinte.
- **C1, C2, C5, AC-11–15.** A matriz dos seis estados, selo, N sessões, presença derivada e autoria têm cobertura nominal. AC-14 continua bloqueado por B2-S01. Os limites de propriedade e a inicialização da curadoria constam dos achados.
- **AC-18/19 e AC-25.** R-11 exige confirmação explícita no caso nominal. A decisão não é revalidada se o estado mudar durante o hash, conforme B2-A01. R-12 devolve conflito no caminho autorizado e reautoriza a reaplicação. A checagem de conflito usa a visão anterior declarada pelo cliente. Isso limita a certeza sobre o conteúdo histórico desse registro de conflito. R-02 usa `fstat` no descritor e nova verificação do caminho, com testes de hardlink no Linux. R-11/R-12 pertencem ao PR-A; R-02 ao PR-B.
- **AC-20–29.** Portabilidade nominal, versão do Node, backup cifrado, autenticação do cabeçalho/corpo e restauração do B1 passaram nos testes Linux. AC-21/22/28 têm os bloqueios descritos. O checkpoint nominal de desligamento foi observado. Sinais em Windows físico, SSD em duas máquinas, FAT/exFAT físico, DPAPI e cifragem de volume seguem fora da evidência desta rodada.
- **AC-30–33.** Golden regenerada byte a byte e todas as 6.680 decisões B1 preservadas. A fotografia B2 tem 1.745 casos e 8.725 decisões. Revisei a cobertura das regras novas, a ausência de autoridade alternativa na entrada e as 12 exceções relacionais explícitas do head. Dez mudam papéis humanos em guardas que só atuam para agentes. As duas aberturas de supervisão continuam negando a quem não passa pela guarda ou regra base. Essa justificativa vale para as regras revisadas, sem atribuir poder de prova universal à amostra golden ou ao classificador automático.

### Mutações

O executor lista **3.201 IDs no PR-A** e **2.788 na base**, com **413 adicionais** e todos os IDs anteriores presentes. O log autoral de 978 é um lote ampliado, não 978 IDs novos no head. Ele inclui 574 IDs que já existiam no B1 e registra inicialmente **874 detectados, 95 equivalentes e nove sobreviventes**. A classificação posterior destes nove no código tem fundamento relacional revisado. A comparação está em `reconciliacao-mutacoes.txt`. Dez IDs novos do head não constam desse lote inicial, e um ID do lote foi renumerado ou deixou de existir na forma registrada. Assim, a saída original e a classificação posterior não constituem reexecução integral no SHA final.

O lote independente de seis IDs resultou em **quatro detectados e dois equivalentes**, sem timeout ou inválida. As árvores da cópia foram restauradas. O job integral do CI no SHA exato é a fonte para confirmar a campanha completa. Medi também 102 variantes de tabela do lote autoral em memória no head, com zero decisões da golden alteradas em cada uma. A fotografia é evidência complementar. Ausência de diferença nessa amostra não prova equivalência universal. Os dois mutantes de código desse conjunto são classificações herdadas do B1 e não entram nessa medição.

## Restauração e credenciais antes de uso real

A combinação fornece aviso em restore claro e cifrado. O PR-A isolado precisa de aviso equivalente ou de entrega vinculada à resolução combinada. Valido o aviso como mitigação operacional apenas em sandbox local descartável. Antes de credenciais reais, exigir invalidação segura ao restaurar ou fonte de revogação/geração independente do snapshot, com validação dos dois formatos. Cobrir também desativação, sessões, revogação individual e o transporte HTTP/MCP do B3. Nenhuma credencial revogada foi usada após restauração nesta auditoria.

## Execução e CI

`npm test` local em Linux, Node 24.22.3: **639/639** no PR-A, **600/600** no PR-B, **678/678** na integração publicada e **679/679** na cópia combinada. Navegador passou 37/37 e smoke passou nas quatro árvores. A integração foi testada localmente, sem run próprio encontrado para a branch publicada.

O run A [46875193208](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46875193208) e o B [46875198043](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46875198043) foram consultados pelo SHA. Na consulta final, A tinha seis jobs aprovados, incluindo Windows e navegador, com mutações em andamento. A primeira tentativa de B foi cancelada. A segunda também terminou cancelada, com três jobs Linux aprovados, os dois Windows cancelados durante a execução e os jobs de navegador/smoke e mutações pulados. Os metadados não bastam para atribuir a causa do cancelamento. AC-34 exige CI nos SHAs relevantes. AC-35 e AC-36 têm documentação e revisão independente desta rodada, com os limites acima.

A sequência recomendada é corrigir a invariância de sessões e a exclusão operacional, validar cada SHA corrigido e publicar uma integração derivada dos dois heads corrigidos para repetir os testes conjuntos. Não recomendo integrar os SHAs desta rodada.
