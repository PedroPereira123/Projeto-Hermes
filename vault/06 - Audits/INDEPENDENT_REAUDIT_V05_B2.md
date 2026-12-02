# Reauditoria independente dirigida do B2

**PR-A: APTO COM RESSALVAS, condicionado ao CI do SHA exato. PR-B e combinado: NÃO APTO para o R1.** Os caminhos de CLI anteriormente sem trava foram corrigidos. No erro de escuta do servidor, o SQLite já está aberto quando a trava é liberada. Reproduzi essa ordem no PR-B e no combinado. O parecer é de B2 em sandbox.

## Alvos e proveniência

| Candidato | SHA avaliado | Parecer |
|---|---|---|
| PR #16 | `813dac71a261dad7ae844f8d8974c0e6b6d17925` | APTO COM RESSALVAS no escopo de Agent Core, sujeito a CI. O CLI isolado exige servidor parado por precondição. A garantia R1 para operações de agentes é da combinação. |
| PR #17 | `6de39ed4b6b961b8dfda8bd51752813b4587e9e2` | NÃO APTO até fechar SQLite antes de liberar a trava no erro de escuta e validar o CI. |
| Combinado | `021dbe9d55d52c5964ab5bd48c7ca6566ebfd3ed` | NÃO APTO pelos mesmos motivos do PR-B. Os dois heads congelados são ancestrais do commit publicado e esta árvore exata foi testada. |

A comparação usa os candidatos anteriores de `9e5bb33`, que permanecem preservados nas evidências. Li os contratos R0–R7, o relatório de remediação e o handoff do implementador. As conclusões anteriores sobre credenciais em condição nominal, isolamento, supervisão, migrações, R-02 e R-12 foram mantidas onde o delta não as afeta. O código e os testes de A são idênticos entre `966e9e7` e `813dac7`. A regressão autoral de B em `91f532a` antecedeu a ampliação do fallback de hard link e alterações nos testes. Reexecutei a suíte nos SHAs exatos. A árvore relevante de `26fdbbc` não tem delta de código/teste para `021dbe9`; validei o combinado publicado diretamente.

## Matriz dos 13 achados anteriores

| ID | Julgamento independente | Evidência resumida |
|---|---|---|
| B2-INF-01 | Resolvido | Pasta ausente passa a ser criada antes da aquisição e da instalação. Testes coordenados provam recusa de outra operação e limpeza de diretórios vazios criados pela própria tentativa. |
| B2-INF-02 | Resolvido nos caminhos anteriores | `reset-password` em B e `agent`/redefinição no combinado passam por `withInstanceLock`. O teste independente confirmou ambas as recusas sem mudança no hash do SQLite. Novo caminho excepcional abaixo. |
| B2-INF-03 | Resolvido no protocolo cooperativo | A trava de recuperação serializa a releitura e remoção. Na lacuna sem trava principal, a aquisição exclusiva que perder recebe recusa e não remove a nova trava. Auxiliar obsoleto exige intervenção manual. O fallback trata trava vazia como ocupada e inclui `EISDIR`/`EINVAL`, testados por simulação. |
| B2-S01 | Resolvido para gravações incrementais | Validação rejeita ciclos por projeto e a segunda sucessora. O contrato vermelho anterior passou sem edição. A correção não saneia linhagens inválidas já presentes em backups ou importações administrativas. |
| B2-ID-01 | Resolvido na sandbox | PR-A avisa após restore em claro. O combinado avisa nos dois formatos. A condição do G1 integral permanece. |
| B2-INF-04 | Resolvido no contrato de não sobrescrita | Publicação por link e fallback com criação exclusiva. Temporário próprio somente. Um teste independente confirma escrita completa mesmo com escritas parciais. O fallback não promete atomicidade para leitores durante a escrita. |
| B2-INF-05 | Condição aceita do G3 | Resíduos em claro e locais de staging documentados. Volume cifrado aprovado, permissões e procedimento verificável de limpeza continuam obrigatórios antes de dados reais. |
| B2-INF-06 | Resolvido no checkpoint de desligamento | `busy` é lido, tem tentativas limitadas e aviso. WAL preservado se não puder ser consolidado. O caminho de erro de escuta é distinto. |
| B2-S04 | Resolvido sob R2/R7 | `ownerAccount` comanda a invariância, independentemente de `agent`. A mudança de teste AC-14 sobre humanos decorre da mudança explícita de contrato e há controle positivo de mesmo dono. Retomada de sessão legada sem dono comprovável fica vedada quando a sucessora tem dono. |
| B2-A01 | Resolvido | Releitura e decisão de reativação ocorrem após o hash, na transação que condiciona a escrita ao estado efetivo e audita o resultado. Testes cobrem a desativação concorrente com e sem confirmação. |
| B2-S02 | Resolvido | Faixa 1–1440 validada no servidor, publicada em `/api/hermes/status` e consumida pela projeção da interface, sem mudar estado. |
| B2-S03 | Resolvido | `candidate` nasce por padrão no servidor e o domínio recusa curadoria ausente sem o carimbo. O contrato anterior verde foi reexecutado no combinado. |
| B2-INF-07 | Resolvido | `ATLAS_INSTANCE_ROOT` relativa calculada contra a raiz do repositório. Caminhos absolutos e perfis continuam cobertos. |

A aceitação de R2 distingue o caminho normal de escrita do carregamento de dados anteriores. O domínio detecta ciclos, mas a inspeção de backups filtra outro conjunto de erros e a prévia administrativa pode apenas avisar. Tratar a integridade da escrita como prova de saneamento do legado excederia o teste feito. Essa ressalva não bloqueia a sandbox sob R7.

## Novo achado e resíduos

**B2R-01 · média, bloqueia R1 no PR-B e no combinado.** Após `createApp` abrir a persistência, `server/index.mjs:26–30` trata o evento de erro de escuta liberando o arquivo de trava e saindo, sem chamar `shutdownStorage` primeiro. O teste independente ocupa uma porta efêmera de loopback e observa a ordem em um processo sintético. O servidor sai com `EADDRINUSE`; a trilha registra somente `trava-liberada`, sem o fechamento explícito do SQLite. Isso confirma a quebra da ordem de R1, sem evidência de corrupção, perda de dados nem corrida com um segundo escritor. Corrigir o cleanup para fechar a persistência antes da liberação e usar o teste como regressão.

**B2R-02 · baixa, estabilidade dos testes.** O primeiro `npm test` do combinado encontrou o teste de SIGTERM no intervalo entre as linhas “Dados em” e “Código de configuração”. `tests/helpers/v05-b2-c.mjs:22–34` sinaliza prontidão pela primeira linha; `tests/v05-b2-c-lock.test.mjs:180–189` exige imediatamente a segunda e não registra o filho na limpeza antes da asserção. A falha deixou o filho vivo. Encerrei somente esse processo sintético e preservei o relatório da primeira tentativa. Esperar pelo sinal específico e registrar a limpeza antes das asserções. Esse resultado não demonstra falha no desligamento normal nem explica, por si, o cancelamento antigo no Windows.

- **E2-05 aceito como não bloqueante:** sob trava, uma invocação inválida de `agent` recebe diagnóstico de ocupação antes da mensagem de uso. O teste confirmou a prioridade e não observou escrita no banco. Validar argumentos primeiro pode melhorar o diagnóstico.
- **E2-06 aceito somente dentro da precondição operacional:** o caminho textual exato é tratado como banco da instância. Um alias pode receber tratamento de cópia externa. O teste usou banco fechado e verificou o mesmo hash antes e depois. Uma ausência de WAL com conteúdo não prova que um banco ativo esteja parado; uma verificação por alias durante atividade não certifica consistência para restore. Usar o caminho padrão ou uma cópia autocontida fora de uso. Identificação de arquivo além do texto é melhoria recomendada.
- **G1 integral:** o aviso só é suficiente para sandbox descartável. Antes de credenciais reais, invalidar credenciais restauradas por padrão ou verificar revogação/geração independente do snapshot e testar restore em claro e cifrado, desativação, sessões e entrada B3.
- **G3:** proteger o volume de dados, backups e temporários, restringir acesso e validar o tratamento de resíduos em claro após interrupção. O formato cifrado não elimina a cópia temporária em claro.

## Regressão e mutações

Comparei a golden regenerada dos candidatos aplicáveis com a base real `5bfad90`: **6.680 decisões B1 preservadas**. As migrações 1–4 e os arquivos de testes independentes de `9e5bb33` permanecem idênticos. As suítes dirigidas do núcleo e os contratos anteriores de sessões e identidade passaram em A e no combinado. A infraestrutura dirigida passou em B e no combinado. Os testes anteriores e os contratos novos de exclusão no combinado passaram, incluindo os avisos nos fluxos de restore por meio da suíte dirigida.

O inventário do head A tem **3.202 IDs**, todos os 3.201 anteriores mais `autoria:learningLog.defaults`. Reconciliei os 307 IDs do lote autoral de `b81ac52` (284 detectados e 23 equivalentes). No head, a medição em memória dos 23 não alterou nenhuma decisão golden. Revisei as barreiras complementares: 15 alterações de transição a partir de `finished` seguem negadas pelo selo, e oito alterações nas travas relacionais não ampliam o papel agente nem as permissões subjacentes. O lote isolado no SHA final detectou a remoção de `predecessor` e do padrão de curadoria e manteve uma equivalência de papel humano. A restauração de arquivos da cópia foi verificada. O lote e a medição não substituem o CI integral.

## Execução e CI

Os logs de suítes, Chromium, smoke, contratos próprios e metadados estão em `docs/evidence/independent-reaudit-v05-b2/`. O navegador passou 37/37 e smoke passou na combinação publicada. Windows físico e FAT/exFAT físico não foram homologados. Na consulta aos heads congelados, ambos os PRs estavam abertos sem checks novos. A branch combinada não apresentou run próprio. A aprovação de workflows anteriores não é usada como evidência dos SHAs atuais.

Regressões completas em Linux e Node 24.22.3: **659/659 em A**, **640/640 em B** e **740/740 no combinado em reexecução com `CI=1` e `--test-concurrency=2`**. A primeira passagem do combinado registrou 739/740 após a intervenção no filho de SIGTERM. Os **13 contratos independentes de identidade, sessões, infraestrutura e exclusão** passaram no combinado, além de dois contratos de escrita parcial e posse assíncrona. O novo teste de ordem de encerramento falhou em B e no combinado, como registrado acima.
