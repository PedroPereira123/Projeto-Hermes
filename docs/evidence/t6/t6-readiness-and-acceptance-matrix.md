# T6 — Matriz de prontidão, escopo e aceite

- **Data:** 2026-12-27
- **Base homologada, somente leitura:** `t5/hermes-memory-sources` @ `881f7225e6b7374a3c8d0df272fb0c024be5a6ad`, run [`52176799717`](https://github.com/PedroPereira123/hermes-code/actions/runs/52176799717)
- **Dossiê:** [DOSSIE_TRANSICAO_T6.md](../../../vault/06%20-%20Audits/DOSSIE_TRANSICAO_T6.md)
- **Estado:** **`T6 = PREPARADA — AGUARDANDO AUTORIZAÇÃO HUMANA`**
- **Implementação:** não iniciada. Nenhuma branch de implementação existe.

Esta matriz recolhe obrigações já registradas. Onde a alocação à T6 não vem de uma especificação, ela diz isso e pede decisão.

## 1. De onde vem o escopo da T6

| Fonte | O que ela atribui à T6 |
| --- | --- |
| Plano v0.1 (página privada do Notion) §6 | Auditoria independente, correções dirigidas, segurança de operação remota, backup e importação, piloto Capital SP ERP de baixo risco, release própria. Saída: gates aprovados, ponta a ponta, rollback, nenhum dado real antes da autorização |
| Plano v0.2 (página privada do Notion) §12 | Reauditoria, remediação, backup, importador e rollback, piloto de baixo risco, marca própria. Saída: ponta a ponta, risco residual aceito, release, merge e publicação autorizados à parte |
| [Matriz T4](../t4/t4-readiness-and-acceptance-matrix.md) §4 | Electron empacotado (`BY-11`), `RR-04`, `DA-05` integral, volume cifrado para banco vivo e WAL, avaliação de exportação por projeto |
| [Matriz T5](../t5/t5-readiness-and-acceptance-matrix.md) §4 | Confirma os itens acima. Põe `R8`, sync e escrita externa **fora** da T6 |
| [ADR-HC-003](../../../vault/03%20-%20Decisions/ADR-HC-003-PERSISTENCE-RECOVERY.md) itens 5 a 10 | Recusa de versão mais nova, recuperação, importador "se houver", cifragem antes de dado real |

## 2. Alocação de cada tema

**Na T6** = especificação original ou transição homologada atribui. **Condicional** = só entra com decisão. **Fora** = pertence a outra decisão. **Residual** = continua declarado, sem critério de encerramento.

| Tema | Alocação confirmada | Situação no código homologado | Tratamento |
| --- | --- | --- | --- |
| Reauditoria e correções dirigidas | **Na T6** (v0.1, v0.2) | — | `T6-5` |
| Electron empacotado, `BY-11` | **Na T6** (matrizes T4 e T5) | O servidor instala a barreira nas páginas do desktop que ele controla. Nenhum teste prova isso no aplicativo empacotado | `T6-1` |
| Marca e identidade próprias | **Na T6** (v0.2; `ADR-HC-005` item 12) | O pacote ainda usa nome, ícones e identificador do T3 Code | `T6-1` |
| Perfil isolado do aplicativo empacotado | **Na T6** por consequência do Electron; risco `R10` da auditoria de arquitetura | Sem configuração, o pacote usa a pasta de dados padrão do T3 Code. `T3CODE_HOME` muda só essa pasta: o perfil do Electron fica em outra, e no Windows o primeiro início pode copiar um arquivo de um perfil anterior do T3 Code | `T6-1` |
| Preload, IPC, esquema próprio e links do sistema | **Na T6** por consequência do Electron | O pacote usa o mesmo esquema de links do T3 Code. Separação entre janela principal e navegador interno sem prova no pacote | `T6-1` |
| `RR-04`, assinatura | **Na T6** (inventário T1; matrizes T4 e T5) | Sem Authenticode | Decisão `T6-D2`. O certificado público costuma ser pago, e o regime é de custo zero |
| `DA-05`, cifragem e guarda da frase | **Na T6**, antes de dado real | Backup cifrado só com frase válida. Banco vivo e WAL em claro | `T6-2` e `T6-D3` |
| Backup e restauração | **Na T6** (v0.1, v0.2; residual `T4-A9`) | Sem frase, o backup fica em claro. A restauração conserva uma cópia anterior em claro | `T6-2` |
| Migração, compatibilidade e rollback | **Na T6** (v0.2) | Versão mais nova é recusada sem escrita. Banco V6 não abre na T4 | `T6-3` |
| Importador do standalone | **Condicional** (v0.2; `ADR-HC-003` item 9, "se houver") | Não existe | Decisão `T6-D5` |
| Exportação por projeto | **Avaliar: na T6** (matriz T4). **Implementar: condicional** | O backup copia o banco inteiro | Avaliação escrita em `T6-2` |
| Piloto Capital SP ERP | **Condicional**: na T6 original, com autorização própria de dados | Dados reais bloqueados | `T6-P`, decisão `T6-D4` |
| `DA-01`, multiusuário e remoto | **Fora**: v0.1 citava operação remota; `ADR-HC-002` passou a exigir nova decisão de arquitetura | Só instalação local de confiança | Restrição até existir ADR. **Provar** a restrição antes de dado real é da T6 (`ADR-HC-002` item 10): `T6-A10` |
| Pastas acima da raiz | **Não alocado** pelas especificações. Limite reconhecido na T5 | Confiadas ao operador | Propor aceite escrito em `T6-4` |
| Caminhos no histórico | **Não alocado**. Decisão técnica da T5 | O evento guarda caminhos por extenso, e eventos não são apagados | Decidir antes de dado real, `T6-4` |
| Limites do detector (`BY-10`) | **Residual**; a matriz T5 manda revalidar | Reconhece padrões; não prova ausência | Revalidar e declarar, `T6-4` |
| `BY-06`, `BY-08`, `R11` | **Residual contínuo** (matriz T4) | Aviso ativo; sem recibo não há leitura verificada | Manter o aviso. Encerrar não é critério |
| `BY-05`, `BY-07` | Revalidar se o pacote mudar a superfície (matriz T5) | Controles mantidos na T5 | `T6-1` |
| Residuais Windows da T1 (`RR-06..RR-11`, `RR-17`, `RR-20`, `RR-21`, `T14-R1..R3`) | "Monitoramento contínuo / T6" (matriz T4) | Sem registro posterior para parte deles | Retestar só o que o pacote toca, `T6-1` |
| Paridade desktop | **Na T6** por consequência do Electron | O desktop carrega o mesmo cliente web, sem teste | `T6-1` |
| Paridade mobile | **Condicional** ("com autorização") | Não existe painel no mobile | Fora, salvo nova decisão |
| `R8`, sync, `T5-A8`, escrita externa | **Fora** (matriz T5 §4) | Adiados ou recusados | Continuam bloqueados |
| Atualização controlada do upstream | **Não alocado**. `ADR-HC-005` critério 2 segue aberto | Base `40c2f88e9d3b7fdb0d60d64d1825a09b99f99009`; o upstream estava 1.088 commits à frente em `01ab84ceb286083324283d8230920a64c7a7c6e8`, medido em 28/12/2026 às 00:48 UTC | Decisão `T6-D6`. A triagem de segurança **não** cumpre esse critério: a atualização controlada continua devida |
| Plano de retorno ao standalone | **Não alocado**. `ADR-HC-001` critério 4 segue aberto | Não encontrado nos registros | Documento em `T6-3` |
| Duas máquinas, aprendizagem e OpenCode "se homologado" | **Lacuna**: o Plano v0.2 §12 os punha na T5, e nenhuma matriz os recolheu | A portabilidade entre ambientes teve prova parcial na T2 (`HC3-E7`), sem uso em duas máquinas físicas. Aprendizagem existe no núcleo, com escrita negada no servidor e sem tela. OpenCode não foi homologado | Decisão `T6-D7` |
| Supervisão | **Não alocada**: está na matriz de paridade do Plano v0.2 §7, sem etapa | Modelo no núcleo; escrita negada no servidor, sem tela | Decisão `T6-D7` |

## 3. Prontidão

| ID | Pré-requisito | Estado |
| --- | --- | --- |
| `T6-P01` | T0–T5 homologadas | `READY` |
| `T6-P02` | Base congelada e CI reproduzível | `READY` |
| `T6-P03` | Empacotar no Windows em CI gratuita | `READY`: o instalador NSIS sem assinatura já foi gerado e aberto na T1 (`t1-validation.yml`) |
| `T6-P04` | Caminhos que a T6 pode tocar | `DECISION_REQUIRED` (`T6-D1`): lista fechada na seção 8.1 |
| `T6-P05` | Alvo de uso: pessoal ou distribuição | `DECISION_REQUIRED` (`T6-D2`) |
| `T6-P06` | Tecnologia de cifragem e guarda da frase | `DECISION_REQUIRED` (`T6-D3`) |
| `T6-P07` | Autorização de dados reais | `BLOCKED` até `T6-D4` |
| `T6-P08` | Escolha sobre o upstream | `DECISION_REQUIRED` (`T6-D6`) |
| `T6-P09` | Máquina de teste para o que a CI não cobre | `READY` para verificações leves. A máquina local tem pouca memória e não roda suítes completas |
| `T6-P10` | Auditores de outros provedores | `READY`, sujeito a cota |

## 4. Critérios de aceite

| ID | Critério | Evidência exigida | Onda |
| --- | --- | --- | --- |
| `T6-A1` | Base preservada | T1–T5 sem mudança; migrações V1–V6 literais; novo catálogo de mutações; só caminhos da lista 8.1 alterados | `T6-0` |
| `T6-A2` | Aplicativo com identidade própria | Nome, ícones e identificador próprios; aviso de produto não oficial; licença MIT preservada; instala e remove ao lado do T3 Code oficial sem afetá-lo | `T6-1` |
| `T6-A3` | Perfil isolado por padrão | Primeira abertura sem configuração não **lê** nem escreve em nenhum local do T3 Code: pasta de dados, perfil do Electron atual e perfis antigos. Negativo com esses locais já preenchidos e leitura monitorada. Se a pasta configurada for do T3 Code, o aplicativo recusa e avisa | `T6-1` |
| `T6-A4` | Atualização automática segura | Sem canal próprio, a atualização fica desligada; o pacote nunca aceita atualização do produto oficial | `T6-1` |
| `T6-A5` | `BY-11` no pacote | No aplicativo empacotado no Windows, a automação do navegador interno não aprova nem alcança o plano de controle do servidor, inclusive por janela nova e redirecionamento. A leitura de PDF assinado, exceção já homologada, continua permitida e testada; a pessoa consegue aprovar. Inventário de ferramentas MCP (`BY-05`) e handoff não governado (`BY-07`) refeitos no pacote | `T6-1` |
| `T6-A6` | Painel no desktop | Fluxo ponta a ponta do painel no pacote: roteiro, briefing, fontes, aprovação e reinício | `T6-1` |
| `T6-A7` | Nenhum backup em claro no modo protegido | Sem frase válida, o backup é recusado; a cópia anterior à restauração é cifrada ou removida após confirmação; queda no meio não deixa sobra em claro. Avaliação escrita da exportação por projeto, sem obrigação de implementá-la | `T6-2` |
| `T6-A8` | Banco vivo e WAL cifrados em repouso | Solução de `T6-D3` provada com dado sintético, na máquina-alvo; verificação de que o estado está no local cifrado; procedimento de guarda e de perda da frase ensaiado; força mínima da frase verificada; varredura prova que ela não aparece em logs, eventos, banco, backups nem ambiente persistido | `T6-2` |
| `T6-A9` | Recuperação e rollback | Cópia obrigatória antes de migrar; migração de cada versão publicada até a atual; recusa de versão mais nova sem escrita; pedido antigo sem linhagem rejeitado; reconciliação e integridade conferidas após restaurar; volta ao aplicativo anterior com backup; restauração entre Windows e Linux; plano de retorno ao standalone escrito | `T6-3` |
| `T6-A10` | Condições técnicas para dado real | Teste de que os métodos Hermes não respondem fora da instalação local (`ADR-HC-002` item 10); detector revalidado (`BY-10`); aviso de `BY-06`, `BY-08` e `R11` no pacote; decisão escrita de Pedro sobre caminhos no histórico, pastas acima da raiz e residuais do detector. **Não libera dado real**: as condições completas são as da seção 5.1 | `T6-4` |
| `T6-A11` | Upstream tratado | Conforme `T6-D6`: triagem das correções de segurança ou integração em branch própria, com conflitos, tempo e CI registrados | `T6-0` |
| `T6-A12` | Paridade, CI, mutações, auditoria e dossiê | Matriz de paridade web e desktop preenchida; dossiê final da T6; regressão T1–T5; mutações T2–T6 todas detectadas; dois pareceres sem bloqueante no mesmo SHA, um de correção e um de segurança | `T6-5` |
| `T6-A13` | Assinatura | Checksum do instalador sempre. Conforme `T6-D2`: assinatura verificada, ou uso pessoal sem distribuição com risco `RR-04` aceito por escrito | `T6-1` |
| `T6-A14` | Piloto | Só com `T6-D4` e a seção 5.1 cumprida: atividade real de baixo risco, ponta a ponta, rollback provado e risco residual aceito | `T6-P` |
| `T6-A15` | Fronteira do aplicativo desktop | No pacote Windows: esquema e links do sistema próprios, que não abrem nem são abertos pelo T3 Code; funções da janela principal (preload e IPC, inclusive credencial local) inacessíveis ao navegador interno e a página não confiável; entrada externa inválida ou não confiável recusada; nenhum link aprova nem executa sozinho uma ação sensível | `T6-1` |
| `T6-A16` | Importador, só com `T6-D5` favorável | Prévia obrigatória, mapa de IDs, contagens, quarentena, repetição sem duplicar e origem preservada (`ADR-HC-003` item 9) | `T6-3` |

Um critério condicional sem decisão favorável fecha como **não aplicável por decisão humana formal** ou **obrigação futura**. Nunca como aprovado.

## 5. Ondas

| Onda | Entrega | Depende de | Porta de saída |
| --- | --- | --- | --- |
| `T6-0` Fundação | Branch, `t6-validation.yml`, catálogo de mutações, caminhos permitidos, ADR de empacotamento, **proposta** de ADR de cifragem (fechada só com `T6-D3`), triagem de segurança do upstream | `T6-D1`, `T6-D6` | `T6-A1`, `T6-A11` |
| `T6-1` Aplicativo empacotado | Identidade, perfil isolado, atualização, `BY-11` no Electron, painel, instalação e remoção | `T6-0`, `T6-D2` | `T6-A2..A6`, `T6-A13`, `T6-A15` |
| `T6-2` Dados em repouso | Backup sem saída em claro, restauração, banco vivo e WAL, guarda da frase | `T6-0`, `T6-D3` | `T6-A7`, `T6-A8` |
| `T6-3` Recuperação | Compatibilidade de migrações, rollback, retorno ao standalone; importador só com decisão favorável | `T6-2`, `T6-D5` respondida | `T6-A9`; `T6-A16` se houver importador |
| `T6-4` Condições para dado real | Histórico, raiz, detector, avisos, manual de operação pessoal | `T6-1`, `T6-3` | `T6-A10` |
| `T6-5` Validação final | Regressão, mutações, ponta a ponta, auditorias, dossiê | Todas acima, `T6-D7` respondida | `T6-A12`; para em `TECNICAMENTE CONCLUÍDA — AGUARDANDO HOMOLOGAÇÃO HUMANA` |
| `T6-P` Piloto | Atividade real de baixo risco | Homologação de `T6-5` e a seção 5.1 inteira | `T6-A14` |

`T6-1` e `T6-2` podem andar em paralelo **se** o plano de `T6-0` confirmar que os caminhos não se cruzam. `T6-D2` é pedida no início para não travar `T6-1`, mas não bloqueia `T6-0`: só `T6-D1` e `T6-D6` bloqueiam. O piloto fica depois da homologação técnica para que nenhum dado real entre num candidato ainda em mudança.

### 5.1 Entrada do piloto e de qualquer dado real

Todas são obrigatórias, e nenhuma substitui a outra:

1. T6 homologada por Pedro, com `T6-A7`, `T6-A8`, `T6-A9` e `T6-A10` aprovados.
2. Prova de que os métodos Hermes não ficam expostos fora da instalação local.
3. Frase guardada fora da máquina, com recuperação ensaiada.
4. Sistema operacional da máquina-alvo ainda recebendo correções de segurança, conferido nela.
5. Categorias de dado autorizadas por escrito.
6. Residuais de `BY-06`, `BY-08`, `BY-10`, `R11`, caminhos no histórico e pastas acima da raiz aceitos por escrito.
7. `T6-D4` concedida.

## 6. Estratégia de validação

| Camada | Como | Onde |
| --- | --- | --- |
| Regressão | Suítes T1–T5 inteiras em cada candidato | CI, Ubuntu e Windows 2025, em jobs paralelos |
| Mutações | Catálogos T2–T5 e um novo para a T6. Um mutante só conta quando cai por asserção | CI |
| Pacote real | Gerar o instalador, instalar em runner ou perfil de sistema descartável, abrir, usar o painel, remover | CI, Windows 2025 |
| Convivência | Repetir com pasta de dados e perfis falsos do T3 Code já existentes; conferir que não são lidos nem mudam | CI |
| Cifragem | Procurar texto sintético conhecido nos arquivos do banco, WAL, temporários e backups, antes, durante e após queda | CI para backup e temporários; máquina-alvo para o volume |
| Recuperação | Bancos sintéticos de V1 a V6, quedas injetadas, restauração cruzada | CI |
| Upstream | Comparação somente leitura; integração, se autorizada, em `integration/upstream/AAAA-MM-DD` | CI |
| Auditoria | Dois provedores diferentes do implementador, com escopos declarados, sobre o SHA exato | Somente leitura |

Resultados possíveis: `PASS`, `FAIL`, `NOT_RUN` e `BLOCKED`. O que exigir a máquina de Pedro e não for executado fica `NOT_RUN`, nunca `PASS`.

## 7. Restrições

| ID | Restrição |
| --- | --- |
| `T6-R1` | Sem `T6-D1`: nenhuma branch de implementação, nenhum código. Com ela: só dado sintético, só os caminhos aprovados |
| `T6-R2` | Permanente, inclusive depois de `T6-D1`: merge, PR, tag, release, deploy, distribuição, produção, dado ou credencial real (`DA-05`), uso remoto ou multiusuário (`DA-01`), sync, escrita externa, `R8`, mobile, mudança no standalone, `D4`, `D5`, mudança de permissões de compartilhamento e envio das branches históricas proibidas exigem decisão própria. Silêncio não autoriza |
| `T6-R3` | Custo incremental de US$ 0. Qualquer compra, inclusive certificado, exige decisão |
| `T6-R4` | T1–T5 homologadas não mudam |

**Três identificadores parecidos.** `D5` vem da T1-GOV e trata da publicação de evidência e dos seis documentos v0.5 que já expõem o nome de usuário na `main`. Em 27/12/2026 Pedro autorizou uma parte: a cópia sanitizada na branch documental. O resto de `D5` continua proibido, inclusive mexer na `main`. `T5-D5` é a recusa da escrita externa. `T6-D5` é o importador.

## 8. Decisões humanas

| ID | Decisão | Recomendação | Quando |
| --- | --- | --- | --- |
| `T6-D1` | Autorizar `T6-0` a `T6-5` a partir de `881f7225`, com dado sintético, nos atos e caminhos da seção 8.1 | **Autorizar** | Para começar |
| `T6-D2` | Alvo do aplicativo e assinatura (`RR-04`) | **Uso pessoal, sem distribuição e sem certificado pago**, com checksum e risco aceito. A marca própria entra mesmo assim, para conviver com o T3 Code oficial | Pedida no início; obrigatória antes de `T6-1` |
| `T6-D3` | Cifragem do banco vivo e guarda da frase (`DA-05`) | **Volume cifrado gratuito, com VeraCrypt como primeiro candidato**, como o `ADR-V05-005` já indica. Pedro instala, guarda a frase e escolhe onde fica a cópia de recuperação | Antes de `T6-2` |
| `T6-D6` | Upstream | **Triagem de segurança em `T6-0`**, e atualização controlada numa etapa própria, que continua devida pelo `ADR-HC-005`. Se a triagem achar correção que afete o uso, ela volta como decisão | Para começar |
| `T6-D4` | Piloto com dados do Capital SP ERP | **Adiar** até a homologação técnica da T6 | Depois de `T6-5` |
| `T6-D5` | Importador do standalone | **Adiar**, salvo se houver dado do standalone que você precise trazer | Antes de `T6-3` |
| `T6-D7` | Itens do Plano v0.2 sem etapa: duas máquinas, aprendizagem e OpenCode (T5 original) e supervisão (matriz de paridade) | **Registrar como adiadas** e decidir após o uso pessoal | Antes de `T6-5` |

`DA-01`, mobile, `R8`, sync e escrita externa não precisam de resposta agora: continuam proibidos.

### 8.1 O que `T6-D1` precisa dizer

As autorizações da T5 valiam só para a branch da T5. Para a T6 funcionar, `T6-D1` precisa cobrir de forma expressa:

| Ato | Limite |
| --- | --- |
| Criar uma branch T6 a partir de `881f7225` e enviar **só ela** a `PedroPereira123/hermes-code` | Sem merge, PR ou tag |
| Rodar a CI gratuita nessa branch | Sem segredo, sem publicação de pacote |
| Delegar a outros provedores já configurados | Dentro das cotas, US$ 0 |
| Instalar e abrir o pacote | Só em runner ou perfil de sistema descartável |
| Atualizar a documentação T6 no Notion e na branch documental sanitizada | Com nova revisão de privacidade antes de cada envio |
| Regime de trabalho | `REMOTE-FIRST / HUMAN-ON-EXCEPTION` foi aprovado até **05/01/2027**. Depois disso, depende de renovação |

Lista fechada de caminhos propostos. O que não casar com uma linha é recusado, e a tabela de exclusões prevalece sobre esta:

| Caminho | Uso | Ondas |
| --- | --- | --- |
| `apps/desktop/**` | Identidade, perfil, atualização, esquema, fronteira do navegador interno | `T6-1` |
| `scripts/build-desktop-artifact.ts`, `scripts/build-desktop-artifact.test.ts`, `scripts/smoke-desktop-app.ts`, `scripts/verify-windows-desktop-artifact.ts` | Empacotar e provar o pacote | `T6-1` |
| `scripts/apply-web-brand-assets.ts`, `scripts/export-brand-icons.ts`, `scripts/lib/brand-assets.ts`, `scripts/lib/icon-export.ts`, `scripts/lib/desktop-external-packages.ts` | Marca e dependências do pacote | `T6-1` |
| `assets/hermes/**` (pasta nova) | Ícones próprios. Os do T3 Code não mudam | `T6-1` |
| `apps/server/src/httpCors.ts`; em `packages/shared/src/`: `codexAuthHandoff.ts`, `providerAuthReturnUrl.ts`, `promptLinks.ts`, `remote.ts` e os respectivos `*.test.ts` | **Só** o nome do esquema de links. Nenhuma mudança em autenticação ou acesso remoto | `T6-1` |
| `apps/server/src/auth/EnvironmentAuth.test.ts` e `apps/server/src/ws.test.ts` | Exceção nominal às exclusões. **Só** trocar a origem positiva pela do Hermes e acrescentar a recusa da origem oficial. O código de autenticação não muda | `T6-1` |
| `apps/web/src/components/desktop/DesktopWebLinkCoordinator.browser.test.tsx` | **Só** adaptar as URLs de pareamento do teste e verificar a recusa do esquema oficial. O pareamento remoto continua desligado (`DA-01`) | `T6-1` |
| `apps/server/src/preview/ServerBrowser.ts` e seu teste | **Só** a barreira `BY-11` | `T6-1` |
| `apps/server/src/hermes/**`, `packages/hermes-core/src/**`, `packages/hermes-core/test/**`, `packages/contracts/src/hermesDomain.ts`, `packages/contracts/src/hermesRpc.ts`, `packages/contracts/src/hermesRpc.test.ts` | Backup, restauração, recuperação, condições de dado | `T6-1` a `T6-4` |
| `apps/web/src/hermes/**` e `apps/web/src/i18n/translations/*.json`, só chaves do Hermes | Painel e avisos | `T6-1`, `T6-4` |
| `.github/workflows/t6-validation.yml` | CI da T6 | `T6-0` |
| `scripts/hermes/t6-*` (arquivos novos) | Verificador de caminhos, testes e mutações da T6 | Todas |
| `docs/internals/*_hermes-*.md` e `docs/README.md` | Documentação do Hermes | Todas |

**Exclusões, que prevalecem, salvo os dois testes nominais acima:** `apps/mobile/**`, `apps/mobile-nitro/**`; em `apps/server/src/`, as pastas `orchestration-v2`, `auth`, `mcp` e `persistence`; todo workflow e ação anteriores; `scripts/hermes/protected-paths.ts`, `mutation-catalogs.test.ts`, `mutation-runner.*` e os catálogos `t2` a `t5`; as quatro suítes de referência de `packages/hermes-core/test` (`domain`, `operations-v021`, `sync-v021`, `v03-context`); `pnpm-lock.yaml`; `scripts/update-release-package-versions.ts`; o standalone.

Login do provedor, links de prompt ou de conversa e pareamento remoto usam o esquema do T3 Code. No pacote Hermes eles passam a usar o esquema próprio ou ficam indisponíveis. Nunca encaminham ao produto oficial, e o pareamento remoto continua desligado (`DA-01`).

**Migração nova do banco:** a lista supõe que a T6 fica na V6. Um teste da T5 fixa a versão 6, e ele está nas exclusões. Se a T6 precisar da V7, pare e leve a Pedro o ajuste desse teste, antes de subir a versão. Os catálogos anteriores continuam intactos, e a cópia ajustada entra como `scripts/hermes/t6-*`.

Precisar de um caminho fora da lista é motivo para voltar a Pedro.

---

> **Cópia publicada e sanitizada.** 2 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
