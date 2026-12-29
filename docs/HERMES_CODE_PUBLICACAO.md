# Hermes Code — relatório da publicação sanitizada

- **Data:** 2026-12-27
- **Autorização:** decisão de Pedro de 27/12/2026, registrada em [t5-homologation-decision-2026-12-27.md](evidence/t5/t5-homologation-decision-2026-12-27.md)
- **Destino:** branch `docs/hermes-code-governance-sanitized`, criada a partir de `main` em `2c7aa63a7fa3697c60e9c9ad4c654300f21ac982`
- **Índice:** [HERMES_CODE_GOVERNANCA.md](HERMES_CODE_GOVERNANCA.md)

## 1. O que foi publicado

| Conjunto | Documentos |
| --- | ---: |
| Documentos principais T1–T5 e ADRs, autorizados | 53 |
| Registro de homologação da T5 e pacote de transição T6 | 7 |
| Índice, este relatório e a ficha de referência da auditoria de arquitetura | 3 |

O segundo conjunto não fazia parte dos 53. Ele está aqui porque a mesma decisão pediu o registro da homologação, a preparação da T6 e um handoff recuperável pelo GitHub.

Não foram publicados capturas, CSVs, logs, scripts, evidências brutas nem o histórico das branches locais. Os originais não foram alterados.

## 2. O que mudou nas cópias

| Regra | Ocorrências |
| --- | ---: |
| Caminho local virou `<USER_HOME>`, `<HERMES_T13_ROOT>` ou `<PROJETO_HERMES>` | 8 |
| Endereço de conversa local do T3 Code virou "thread local", com ou sem "não pública" | 26 |
| Outros identificadores locais viraram `<ID_LOCAL>` | 2 |
| Dados da máquina (compilação do sistema, versões locais, PID, horário de processo) ocultos | 25 |
| Endereço de página privada do Notion trocado pelo título da página | 18 |
| Checksum de original com identificador pessoal virou `<HASH_PRIVADO>` | 4 |
| Nome completo reduzido ao primeiro nome | 1 |
| Link para código local trocado por link permanente no SHA auditado | 47 |
| Link relativo quebrado corrigido | 3 |
| Link para arquivo não publicado virou texto com "(não publicado)" | 43 |

Cada cópia termina com uma nota que diz quantas trocas teve. Placeholders que já existiam nos originais foram mantidos. A comparação palavra a palavra com os originais mostrou só essas trocas.

## 3. Checksums

"Publicado" é o SHA-256 do arquivo desta branch, com fim de linha LF. "Original" é o SHA-256 do arquivo local e só aparece quando nenhum identificador foi mascarado. Nos outros casos ele fica retido, porque permitiria confirmar um palpite sobre o texto oculto. A tabela completa está no Notion privado do projeto.

O original e a cópia têm checksums diferentes mesmo sem máscara, por causa da nota final.

### 3.1 Documentos autorizados (53)

| Etapa | Arquivo | Publicado | Original |
| --- | --- | --- | --- |
| ADRs | `vault/03 - Decisions/HC_ADRS.md` | `f6a02f16d95f6906be458448768d19b305f4ebc4246f4a77a2329d72919f526c` | retido (1 máscara) |
| ADRs | `vault/03 - Decisions/ADR-HC-001-PIVOT-MODULARITY.md` | `b274ce3bdb0fd9d5db060213efa431f203a87dfef22b4767eb8ba4f5dc46f96a` | `7fc655b37140707b7a4867ed3b07956d79956f8adcccaa8597b3b45d9f3b5865` |
| ADRs | `vault/03 - Decisions/ADR-HC-002-IDENTITY-AUTHORIZATION.md` | `94fe8054034c4488c4df0b081bc553f2f097b3fb69aa8c32c99664d8045025e3` | `5ea76c6acd63f465e0ab41eb23e5f289218c0d65dd6adb838937fbd66e08a6df` |
| ADRs | `vault/03 - Decisions/ADR-HC-003-PERSISTENCE-RECOVERY.md` | `aeda5f4766e02cb20538172a25b4806633b973760bdc8afb8fe7c1247980b8cf` | `678ae7ccfc55cea8ba6efe96a5c232d2ce1ff3b9239125d390715fa6f0bba2e5` |
| ADRs | `vault/03 - Decisions/ADR-HC-004-SESSIONS-EVIDENCE-APPROVAL.md` | `4d6727532076bba05c830a9583f820c9f7c49677af8b11b82379ee770dd7e611` | `2f04bc66fb96154c6c33a8ae783885027ef2571f94204c5249ae63639beac81c` |
| ADRs | `vault/03 - Decisions/ADR-HC-005-UPSTREAM-CONTINUITY.md` | `317c0e0dd0e7718b1d8208b0446f66346ca66d55cc97fa9d488e94d20b14c334` | `b7155ba377870deac1573006aabaf5c1bd44fd47d74d94ccbdac5c424ddd4017` |
| T1 | `vault/06 - Audits/DOSSIE_HOMOLOGACAO_T1.md` | `052aa04c42aba8e976614ae8342785abd4cc70698698cc3d54898aeccf92b25a` | retido (3 máscaras) |
| T1 | `vault/06 - Audits/DOSSIE_T1_GOV_TRANSICAO_T2.md` | `772dd6aa1682b84c82d831a87a1b63ff1066d81fc14ca876607a7e12e5746b7c` | retido (5 máscaras) |
| T1 | `vault/06 - Audits/PARECER_T1_2.md` | `b71446425af0bda57aedca95d318c14df8f739ac0fa49d573d78dfc798ab16b3` | retido (18 máscaras) |
| T1 | `vault/06 - Audits/PARECER_T1_3.md` | `169a1c0303375e922f063f8d27d63f328f2c8f95edb99ce9edc291776e0aa6e1` | retido (3 máscaras) |
| T1 | `vault/06 - Audits/PARECER_T1_4.md` | `22a68d65096c62b2347630d919377d6fcdac506d83d93ae4a8d8c2c55d361f23` | `aa9efb63b336d4e3fe840f8bd2f496900286554e73323e7c913ec2e7385e51b7` |
| T1 | `docs/evidence/t1-terminal/s1-traceability-matrix.md` | `ce3a446bb3fa51c59c35908e25c3f202e2eb7ef64d70ceea45bd35f06c5f5cd1` | `034547c81aa1fb407a688009f7dd4e3d7023e413b9c5fa5704f8acfeb01b99d0` |
| T1 | `docs/evidence/t1-terminal/policy-decisions-rr01-rr16-rr18.md` | `528492a75e11b194623f873175958cc722b4c0163cd7c910f6bf0d4840245793` | retido (1 máscara) |
| T1 | `docs/evidence/t1-gov/by-bypass-map.md` | `93c443a7358fb0605d3407b8594958aadd0651b488ca79f0aec89932181c7a58` | retido (1 máscara) |
| T1 | `docs/evidence/t1-gov/governance-inventory-and-reconciliation.md` | `298406d9937e5406c7105736ba474a4fdebdf0cbf48a75e670af151b9870ad71` | retido (3 máscaras) |
| T1 | `docs/evidence/t1-gov/privacy-and-publication-proposal.md` | `f1d20d8d88c168356f1c8f0af81ee8cd8c532fa88ec0e557b1f33f2523e32819` | retido (1 máscara) |
| T2 | `vault/06 - Audits/DOSSIE_HOMOLOGACAO_T2.md` | `91560cea4e674b85f7c0954a051d6b2157223cfabd2a56e9228422b644ffec6d` | retido (3 máscaras) |
| T2 | `vault/06 - Audits/DOSSIE_TRANSICAO_T3.md` | `4403c86d54a321cd920db7d8e9160ad1bc5df97f6c227d957ae529e01068920a` | retido (2 máscaras) |
| T2 | `docs/evidence/t2/t2-homologation-dossier.md` | `029afde31a84dd033a05d43f67951dac2f3ff92cc0c58932dce5ebd81b61ca56` | `7cf48523ae07dc397205435500323c20e60ed251e01fb086795e17e419a6e285` |
| T2 | `docs/evidence/t2/parity-and-acceptance-matrix.md` | `43826b50b7ae181957ea9a32c1c1938e2745a3d7ffffc641af4b6f1316a042a1` | `ca40a46c6892549eee32538a09ea092f6b39bc7dc7f38243af417acf51677b77` |
| T2 | `docs/evidence/t2/delivery-revision-contract.md` | `a1a472bc72dd01cba2d97d0dc73b21892b91b93a732a5e64583de8348941dce3` | `dcc81ce2fa2d2fbc5edf9704f576bd1e217f1e9e42e5fcb9c7bd79cf7f77ce99` |
| T2 | `docs/evidence/t2/threat-model-t2.md` | `b15925259d482520e126b64cad59a6b6294cb91885ef2aacc312affac5832265` | `4973594ff933a01c2e5cfc74a1d0320e3f47a6b5fa107d904701d4676be97abe` |
| T2 | `docs/evidence/t1-gov/PROMPT_INICIO_T2.md` | `8bc84bef24d418779814b50c2373aa254b853717fedb9d07547af374a58261a8` | retido (1 máscara) |
| T2 | `docs/evidence/t1-gov/t2-executable-plan.md` | `9131f5f9e878b74748567dc31e0ce60efdce355d2555a7749c7c00eb70156985` | retido (1 máscara) |
| T2 | `docs/evidence/t1-gov/t2-readiness-matrix.md` | `4de9483fcfe45e0c8ebf847b2cac5438a5f67d76b8cba40e9bc599f60907fcf4` | `03936a71a4dd81dbaaf31256919b9be76f0e6accac408e164251269300aca20b` |
| T2 | `docs/evidence/t1-gov/t2-executive-authorization-2026-12-25.md` | `a9b425549161ca0abea2a790f36f619fe4786b548f943cc36ab8bc1aedc88c44` | `be2e5af23bb32a9984d38304e5d8c849dc72b52beb748f2980a51f9362abc71b` |
| T2 | `docs/evidence/t1-gov/t2-stage0-hc3-decision-dossier.md` | `15104a91b1652ef77464e807a05778c4f3249d9bb1de25fe12e34750191ba805` | `723294b99691b901e67085604bdfc944d1aebd507812f12af0bc300733d62205` |
| T3 | `vault/06 - Audits/DOSSIE_HOMOLOGACAO_T3.md` | `e3b04aa713bff50e00297aa8c88a350f7ad3b6c8beb47e12bf87727f1bdcb77d` | retido (2 máscaras) |
| T3 | `vault/06 - Audits/DOSSIE_TRANSICAO_T4.md` | `4d246afd16114a44251bf1ac9f9007eb31985d688ee276a0b46074412a760c94` | retido (3 máscaras) |
| T3 | `docs/evidence/t3/t3-executive-authorization-2026-12-26.md` | `583877a4e516486f79af233ad20e51398378a01077249a846fff679519717e40` | `af6bff0f329f281f80d71663f7b8d676b7c440142a67747ce32d5fd8dde8ffb0` |
| T3 | `docs/evidence/t3/t3-homologation-decision-2026-12-26.md` | `59b430d1c2534af933fd07fba2c66430b553c517bf5cee136929f89f3ed5bcf5` | `7b71ea6e3c593eca2021544241acc01bcc6a7812c557c372476341dc23684ccc` |
| T3 | `docs/evidence/t3/t3-continuity-manifest.md` | `7b3b9483a91d1fa4e9e6310b3fc1ec92e717e7b538232d2ebfd03ea776afd4d7` | `b852002ad2c1d085f3f9bce3d83e00231439a7923e53b627a5826cecc4ce1a7d` |
| T3 | `docs/evidence/t3/wave0-by11-and-debt-closure.md` | `0c9723bea44f8fd05d7c53eb20d062e8b79539ea7ac94b03e4b9de671ec294f0` | retido (4 máscaras) |
| T3 | `docs/evidence/t3/wave1-management-ui-and-nba03.md` | `6c6fdbf27d314c05e810bf0c16150f85d588e36380596b5948740418f7021a8e` | retido (2 máscaras) |
| T3 | `docs/evidence/t3/wave2-context-builder-and-two-provider-briefing.md` | `bffd907ed80be27099b5bce316272607467c60c2694cc30d67093103662ff426` | retido (6 máscaras) |
| T3 | `docs/evidence/t3/wave3-continuity-handoff-fatigue-and-e2e.md` | `961d8ed8637ac59a118cedfb8686da015b6034bab330303445608fbfdc37f0a5` | `8bc3ced5d5c82e88dfc019420792566a6f54aa2c056ae68d50904e34da323894` |
| T3 | `docs/evidence/t3/upstream-touchpoints-t3.md` | `2d161fbcad589eebab7d5c3d31395187181ef7bb23ff7cac54b1522af13edde0` | `3fa5b90dca22857ad9813243d8930075dedf857457d127f3b8f30b467798e401` |
| T4 | `vault/06 - Audits/DOSSIE_HOMOLOGACAO_T4.md` | `d10b8dfa22bfe70f1630968cbd857ce15b6cf4fbd1211d193ba4d6d4f5e49327` | `dcdceb77569640a6b950e52def9aa0759547405111bfd59c0009fffe4c7acae1` |
| T4 | `docs/evidence/t4/t4-homologation-decision-2026-12-27.md` | `6b0dc7371ccae37d461a3372713ea03630430241a763b81272ddba2b3ca12b41` | `e40535f06c5b393e93479d45529902470b48db11fe460ea93e98aec780e0f57a` |
| T4 | `docs/evidence/t4/t4-readiness-and-acceptance-matrix.md` | `1a407a10ea38e2690fba65aaa056232113aed8138d047079bb94f6c2304f2d67` | `2954441c92d3454ea76941b381f7ce44499ee784b8aefd0a5df809767cd7a40b` |
| T4 | `docs/evidence/t4/t4-continuity-checkpoint.md` | `e46c5bf091954c8437bc5f55a5ca449263c279eabd7618b5947b5cef956f5f9a` | `0844bf2dba9c28fe92b8c484fbbd491f873abff1b33c09be84895216ebfc2ed7` |
| T4 | `docs/evidence/t4/t4-orchestration-evaluation-grok-2026-12-27.md` | `0c283d4c710c6c1a7b21ee21fa433f746acb22dd8f9071271a2fc6c4527ebd40` | retido (3 máscaras) |
| T5 | `vault/06 - Audits/DOSSIE_HOMOLOGACAO_T5.md` | `71085e6719eaa0dd9e93c5d3519dc54dce8811980f0eae83fd1f0fe208ab1f5d` | `16e5a52c6d61a6f2aaf39858d16800ab07bf0a00c57e9cce1684b4d520b4ff9e` |
| T5 | `docs/evidence/t5/t5-continuity-checkpoint.md` | `66933826c7dab37e8a97c25491db99d87d177eca9017becb2cd9c44d418ff4dc` | retido (1 máscara) |
| T5 | `docs/evidence/t5/t5-executive-authorization-2026-12-27.md` | `54965716ca396e1f618dbda781048b845be2b7425526fcfea18266c7747d95e4` | retido (1 máscara) |
| T5 | `docs/evidence/t5/t5-independent-audits.md` | `c4b8b92504f6475b9bb669ae22b771ecfd5dd2c66895241053e5fe31de202fcf` | retido (2 máscaras) |
| T5 | `docs/evidence/t5/t5-wave2-by05-by07-by10.md` | `5f1fab04fa0bde1d1e2050be4ab01fa491fc175973446814c90af192cd00e4b1` | `812c60389cc47fc8091477a8c0ec9988f7f5d107a5664bdfc3b75fbec5f211b5` |
| T5 | `docs/evidence/t5/t5-r8-and-sync-deferral.md` | `8cd30e9e44646b770436955925d8f04ac8320d7539024c325ca60e11583b622a` | `ecbb72096afe013ba9ccb70273ada15d16ada2738059427b38f338a52c6ad81d` |
| T5 | `docs/evidence/t5/t5-orchestration-evaluation-claude-2026-12-27.md` | `6c5d180d5a7186bb9872ca9553d1687bbcf854e7a2cea6eb0b1ad1600a952b19` | `fa34c4ffbe8ca029d14127bf849f1a0a7e280e510f587fb13de6b4e30c352f18` |
| T5 | `docs/evidence/t5/t5-documentation-inventory.md` | `620a438f44c0b8e206e0b7756e2665bace99e016c3325f18438ea1e4632b9800` | retido (8 máscaras) |
| T5 | `vault/06 - Audits/DOSSIE_TRANSICAO_T5.md` | `ad4d90ade242e3e8e507ea9a96a0b83537737f69beba99c8513569201c925694` | `673e982085c7e69536364617e2bbbae2889cf10a3b6c9ea75e5105f30782045d` |
| T5 | `docs/evidence/t5/t5-readiness-and-acceptance-matrix.md` | `1ddcfa9251f0f2c98ea72a3c141a5dbce9381c2f83e962efe2c01e15bc1b7457` | `467b2aa110a9e8b5b1a47bb045fe14a5facf3a55a43ebb71d554568e8807303d` |
| T5 | `docs/evidence/t5/PROMPT_MESTRE_T5.md` | `de1cc87fbcc547bc0f410ce3f8e260888dd52aaa6cfbd123f32afd3bed8ca9b6` | retido (6 máscaras) |

### 3.2 Homologação T5 e pacote T6 (7)

| Etapa | Arquivo | Publicado | Original |
| --- | --- | --- | --- |
| T5 | `docs/evidence/t5/t5-homologation-decision-2026-12-27.md` | `6dbb9ae55a32bf3f6a8e49a6a3b75237a1f8b29741b16c37d8a9b369e96db8cf` | `0576fc1e6a20abc3d0b02dd616c23b167386365d2bb6b7c2e7009b4ae0f96a59` |
| T6 | `vault/06 - Audits/DOSSIE_TRANSICAO_T6.md` | `f4cc89ee38d0f00d70c7e2d5e9409cf95966019670441f32b887ae4a1353fedc` | `b56f4c1ec3d1c5b0e45980aabd4df17e7c2e9e3170208c092e75b909dd14b8b6` |
| T6 | `docs/evidence/t6/t6-readiness-and-acceptance-matrix.md` | `f89cd5b924ebdfd5a51e04c280e2c35ec99dddac199ad6a1ae161fc677ff496e` | retido (2 máscaras) |
| T6 | `docs/evidence/t6/t6-threat-model.md` | `27cdc8129b5d943ca7ce83cdec18bd23d0975df2ba92941cefa167aaf9a63ee7` | `14bb47e981eee6eb5dc24e858b8bfebce28d50baa48ab3a67aeb62fa23ef25a0` |
| T6 | `docs/evidence/t6/hermes-code-operational-readiness.md` | `ae2282e7ce4bf78786f952d153e3c98f1692ebe2f569319656c309c9861cd8fc` | `392f3339450332172bd078516d6f75bcb06f55561dce35322ccb85d9a7d79ea7` |
| T6 | `docs/evidence/t6/HANDOFF_T6_CODEX.md` | `9b09a650f9f11d063c12143f72c6f447e0ef0fb7ba3c15182d935cc406dff562` | retido (1 máscara) |
| T6 | `docs/evidence/t6/t6-transition-audits.md` | `7da6d37f6d23853a0944ba19de5c237880cbc0bbf5acd353074a1bd9383d2ebf` | `000ade3eeb929032f0437a5f5a2ebc0d0ab947420c96dadec7f0aba11c46aafc` |

## 4. Verificações feitas antes do envio

- Varredura por nome de usuário, nome da máquina, caminhos, e-mail, IP, tokens, chaves, UUIDs e endereços do Notion.
- Comparação palavra a palavra de cada cópia com o original.
- Links relativos, links do GitHub e referências do vault (`scripts/meta-audit/vault-links.mjs`).
- Revisão integral independente por agente de outro provedor. O resultado está em [t6-transition-audits.md](evidence/t6/t6-transition-audits.md).

## 5. Inventário e limites

- O inventário de 27/12/2026 ([t5-documentation-inventory.md](evidence/t5/t5-documentation-inventory.md)) contava 108 arquivos e nenhum no GitHub. Desses, **53 estão agora nesta branch**. Os outros 55 são evidência bruta, rascunho, versão superada ou arquivo com identificadores, e seguem só na máquina de Pedro.
- Os ADRs HC publicados são as versões aceitas. As notas de substituição parcial que a mesma ratificação acrescentou aos ADRs V04 e V05 não estão nesta branch.
- O texto da auditoria `AUDIT-ARCH-HERMES-T3` não foi autorizado, e só a ficha dela está aqui.
- Os documentos históricos foram preservados como estavam. Onde um deles diz "não publicado" ou "aguarda homologação", vale o estado do [índice](HERMES_CODE_GOVERNANCA.md).
- Esta branch é documental. Ela não foi integrada à `main`, e nenhum PR, tag ou release foi criado.

## 6. Adendo de execução T6-0

O inventário anterior registra a transição. Este adendo identifica os textos vigentes após a definição da branch e o aceite de RR-04. Os hashes SHA-256 se referem aos bytes do Git, com fim de linha LF. O relatório não inclui o próprio hash.

| Documento | SHA-256 |
| --- | --- |
| [Índice](HERMES_CODE_GOVERNANCA.md) | `46eb4de8df29ff33783b40530f2ac582b01ebbef01654457ea5450e7c2a329a1` |
| [Checkpoint](evidence/t6/t6-execution-checkpoint.md) | `08cd5b57543f522013b0941f5c81b8c6d91a3f603212128461a4e69ed7846360` |
| [Proposta futura](evidence/t6/t6-upstream-integration-proposal.md) | `5d3e9b95b1ac95536ca9c8fad2b4043a33ba296eec77790b1aecb4fdc031db26` |

As referências ao upstream identificam mudanças públicas para avaliação. O registro não publica o inventário privado, diagnósticos operacionais, resultados brutos ou dados de perfil.

## 7. Adendo de encerramento técnico da T6

Publicado em 29/12/2026, para a decisão de homologação. Os hashes SHA-256 seguem a regra da seção 6 e substituem os dela para os mesmos arquivos e o da prontidão na seção 3.2.

| Documento | SHA-256 |
| --- | --- |
| [Índice](HERMES_CODE_GOVERNANCA.md) | `16bc32b34eda8ac26995f736cf63cee81aedee4e173940c07a57444f1930ee62` |
| [Dossiê de homologação](../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T6.md) | `66c6b09a850197e340ec10ee7f0226fe63bdb59e7a5203c12bc6a4539ee15f10` |
| [Checkpoint](evidence/t6/t6-execution-checkpoint.md) | `f71902d04f8cafc7d4a108dcca0c9a372b3e2e458193e8edb4bba767fb31e1af` |
| [Auditorias](evidence/t6/t6-independent-audits.md) | `c5ddf9612aadcc8b7059dcf672ebee60b7e8eb7df6e6cd2ba38926ebfd96c6de` |
| [Prontidão operacional](evidence/t6/hermes-code-operational-readiness.md) | `766d04830b4f330d5c161f73eb3e7f03163ea99ff125ddc2de6fa558be0e2eee` |
| [Kit de instalação](evidence/t6/t6-operational-kit.md) | `0db91bb8cb5e3cdb37322323fc37a920b6efbe49ab64c1608f0a37c932be60c3` |
| [Ensaio sintético](evidence/t6/t6-synthetic-rehearsal.md) | `92a8275cfacda218fd72fb3f4626d851ef484a3c2f17da5ecbbe84eafbcff0d7` |
| [Proposta T6-D4](evidence/t6/t6-d4-pilot-proposal.md) | `44c7717c4ae6c535bbcec786f6324cadd8d057e337679fea379575c1d51b13a0` |

Ficaram só na máquina de Pedro: o instalador, os pedidos feitos aos auditores e as respostas integrais, os logs e o patch da pendência `R99`.

## 8. Adendo da homologação da T6

Publicado em 29/12/2026, depois da decisão de Pedro. Substitui os hashes da seção 7 para os mesmos arquivos. As auditorias não mudaram.

| Documento | SHA-256 |
| --- | --- |
| [Índice](HERMES_CODE_GOVERNANCA.md) | `5cc8e2b806348c543bffc21c63ad7129094dad59ebcd673c239d0f5220c82d23` |
| [Decisão de homologação](evidence/t6/t6-homologation-decision-2026-12-29.md) | `60257ec2e4772641e99455bd13db559f5bcd1b4e00d87ae77b405f4854843965` |
| [Instalação e ensaio](evidence/t6/t6-local-installation-and-rehearsal-2026-12-29.md) | `f344116fcab178cae254c3ae62f3f93cd5e9ce4893ee14c0ead1e14931bfe80b` |
| [Dossiê de homologação](../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T6.md) | `11b66256f08e1c6153f92030b9b9ea94df943156bfcd924144f4ebef59a9a034` |
| [Checkpoint](evidence/t6/t6-execution-checkpoint.md) | `d4a5929aa72233e309abef73bea9d01c50fa79990c509c9adcce52dab6d2f4e4` |
| [Prontidão operacional](evidence/t6/hermes-code-operational-readiness.md) | `65990720ec528a780a25b38356af6b229093159de3e0a247d936060bbaa2c36e` |
| [Kit de instalação](evidence/t6/t6-operational-kit.md) | `8c87a9ce9ea61bed5ace5d128bf119d9bb5becb9ceb331e4318e53ae680106c2` |
| [Ensaio sintético](evidence/t6/t6-synthetic-rehearsal.md) | `e4c7cc68ae5549b97d760bb3b56e70d34ab1e77294b4bc17d876020f6379a7cf` |
| [Proposta T6-D4](evidence/t6/t6-d4-pilot-proposal.md) | `3bab6b81b3bd9d38ca1e43bc035bf5c7537cecb339d20a8499760604f93e028b` |
