# T5 — Auditorias independentes

- **Data:** 2026-12-27
- **Regra:** quem implementou (Claude Opus 5.6, com Claude Sonnet 5.6 no painel) não auditou. Todos os auditores tiveram acesso só de leitura.
- **Resultado final:** `881f7225e6b7374a3c8d0df272fb0c024be5a6ad` **APTO**, `0` bloqueantes e `0` não bloqueantes, pelos dois auditores.

| Rodada | SHA | Auditor | Escopo | Veredito | Bloqueantes / não |
| --- | --- | --- | --- | --- | --- |
| 1 | `5a78b3cc` | Codex `gpt-6.3-astra` high | geral | NAO_APTO | 8 / 4 |
| 2 | `90aca2d3` | Codex `gpt-6.3-astra` high | geral | interrompida, sem veredito | 5 achados aproveitados |
| 3a | `8c3c938d` | Codex `gpt-6.3-astra` high | correção | NAO_APTO | 5 / 1 |
| 3b | `8c3c938d` | Grok 4.7 | segurança e aceite | NAO_APTO | 1 / 0 (o mesmo C-05) |
| 4a | `232757cd` | Codex `gpt-6.3-astra` high | correção | NAO_APTO | 5 / 0 (um recusado) |
| 4b | `232757cd` | Grok 4.7 | segurança e aceite | NAO_APTO | 1 / 0 (o mesmo D-05) |
| 5a | `734070d4` | Codex `gpt-6.3-astra` high | correção | NAO_APTO | 1 / 0 |
| 5b | `734070d4` | Grok 4.7 | segurança e aceite | **APTO** | 0 / 0 |
| **6a** | **`881f7225`** | Codex `gpt-6.3-astra` high | correção | **APTO** | **0 / 0** |
| **6b** | **`881f7225`** | Grok 4.7 | segurança e aceite | **APTO** | **0 / 0** |

**Por que dois auditores.** Na rodada 2, o filtro de segurança da OpenAI interrompeu o Codex. O pedido não foi repetido. A auditoria de segurança passou ao Grok, e o Codex ficou só com a revisão de correção.

**O que isso limita.** Depois da rodada 1, nenhuma auditoria de segurança do Codex chegou a um veredito. O aceite de segurança do SHA final apoia-se no Grok. O Grok deu APTO a `734070d4` sem ver o E-01, que o Codex achou no mesmo commit.

## Principais achados e destino

| ID | Problema | Correção |
| --- | --- | --- |
| B-01..B-08, NB-01..NB-04 | Token colado a `_`, vínculos, troca de pasta, restauração offline, leitura sobrescrita, mutante vivo e outros | `90aca2d3` |
| Rodada 2 | Formato antigo no E2E, `sk-` após dígito, marca alterada no lugar, cópia em claro após falha, limite em subpasta | `8c3c938d` |
| C-01 | Restauração apagava leituras citadas por eventos | `232757cd` |
| C-02 | Arquivo removido aparecia como "limite atingido" | `232757cd` |
| C-03 | Fonte revogada mantinha o motivo da última falha | `232757cd` |
| C-04, D-03 | Erro de disco dito como "não encontrado" ou "mudou" | `232757cd`, `734070d4` |
| C-05 / B3-01 | Prova `BY-11` começava antes de o worker controlar a página | `232757cd` |
| NC-01 | Foco do teclado perdido entre leituras | `232757cd` |
| D-01 | Apagar o projeto apaga as leituras | **recusado**: regra de todos os registros desde a T2; aceito pelos dois auditores |
| D-02, E-01 | Escopo ambíguo, e depois redigido, no evento de autorização | `734070d4`, `881f7225` |
| D-04 | Falha ao fechar um arquivo perdia a leitura inteira | `734070d4` |
| D-05 / B4-01 | Mutante terminava em erro em vez de reprovação | `734070d4` |

## Pareceres integrais

Transcritos como recebidos. Só o caminho pessoal da máquina virou `<USER_HOME>`.

### Rodada 1, Codex, `5a78b3cc`

#### NAO_APTO — 8 bloqueantes, 4 não bloqueantes

Auditoria independente do candidato `5a78b3cc76ec298ad9bbaaf558610372bf802240` contra a T4 homologada `be798a869033c54d82ea5be300889685d2bb7332`. Examinei exclusivamente os objetos Git desses commits. Todas as sondagens utilizaram dados sintéticos em diretório temporário.

##### Bloqueantes

| ID | Local | Constatação e correção mínima |
|---|---|---|
| **B-01** | [hermesSourceReader.ts:140](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/apps/server/src/hermes/hermesSourceReader.ts#L140), [redact.ts:148](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/packages/hermes-core/src/redact.ts#L148) | **Vazamento BY-10 reproduzido.** Um nome `ata_${SECRETS.github}.md` passa pelo detector porque `_` elimina a fronteira `\b`. O segredo apareceu na listagem, prévia, SQLite, WAL e backup. O mesmo prefixo no rótulo vazou em eventos, exportação governada e manifesto do briefing. Corrigir os limites do detector e testar todos esses destinos. |
| **B-02** | [hermesSourceReader.ts:201](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/apps/server/src/hermes/hermesSourceReader.ts#L201) | Uma junction intermediária para fora do vault revela se um arquivo existe. Reproduzi `path_mismatch` para o existente e `not_found` para o ausente. Validar cada ancestral antes de consultar o descendente e uniformizar a recusa. |
| **B-03** | [hermesSourceReader.ts:166](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/apps/server/src/hermes/hermesSourceReader.ts#L166), [linha 214](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/apps/server/src/hermes/hermesSourceReader.ts#L214) | **TOCTOU reproduzido.** Trocar o diretório após validar o marcador permitiu observar um arquivo de outro vault sem marcador. Trocar temporariamente uma pasta durante `readdirSync` revelou o nome de arquivo externo nas omissões. Vincular a leitura à identidade dos diretórios e do marcador, recusando resultados quando essa garantia se perde. |
| **B-04** | [HermesService.ts:1209](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/apps/server/src/hermes/HermesService.ts#L1209), [sources.ts:15](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/packages/hermes-core/src/sources.ts#L15) | Autorizei e observei `.oculto` como vault sintético. A recusa de pasta oculta existe no escopo interno, mas falta no nome do vault. Aplicar a mesma restrição nas duas entradas. |
| **B-05** | [HermesSqlite.ts:692–696](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/apps/server/src/hermes/HermesSqlite.ts#L692) | A restauração offline publica o banco antes de suspender autorizações. Simulei o estado imediatamente posterior ao `renameSync` e reiniciei. A fonte voltou autorizada, serviu uma observação e permitiu nova leitura. Migrar, rotacionar a linhagem e suspender todas as fontes na cópia temporária antes da substituição definitiva. |
| **B-06** | [sources.ts:106–155](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/packages/hermes-core/src/sources.ts#L106), [HermesService.ts:1283](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/apps/server/src/hermes/HermesService.ts#L1283) | **Proveniência por leitura perdida.** Observei duas versões do mesmo arquivo. O segundo registro reutilizou o ID e eliminou o primeiro hash de todas as tabelas. O evento conserva apenas contagens. Preservar uma ocorrência imutável por leitura, com referência à fonte, escopo, data, hash e omissões. |
| **B-07** | [hermesSourceReader.ts:230](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/apps/server/src/hermes/hermesSourceReader.ts#L230), [sources.ts:130](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/packages/hermes-core/src/sources.ts#L130) | Dois arquivos com nomes confidenciais na mesma pasta viraram uma única omissão porque ambos recebem `[nome oculto]` e o `Map` os colapsa. Confirmei contagem incorreta na listagem e no briefing. Preservar multiplicidade por identificador opaco ou contador. |
| **B-08** | [t5-mutations.json:77](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/scripts/hermes/t5-mutations.json#L77), [sources.test.ts:299](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/packages/hermes-core/test/sources.test.ts#L299) | O mutante `t5-core-leak-denied-category` sobreviveu no CI. Remover `Fonte` torna o evento desconhecido e ele continua excluído pela filtragem. Adicionar caso positivo com `content` e `history` autorizados e caso negativo que realmente permita detectar divulgação indevida. |

##### Não bloqueantes

| ID | Local | Constatação e correção mínima |
|---|---|---|
| **NB-01** | [hermesSourceReader.ts:87–90](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/apps/server/src/hermes/hermesSourceReader.ts#L87) | O crescimento entre `lstat` e `open` contorna os limites. Reproduzi leitura de 6 bytes com limites individual e total de 2 bytes. Revalidar tamanho e orçamento no descritor aberto antes da alocação. |
| **NB-02** | [sources.ts:28](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/packages/hermes-core/src/sources.ts#L28), [linha 210](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/packages/hermes-core/src/sources.ts#L210) | Rótulos aceitam sintaxe de imagem e link Markdown e chegam intactos ao briefing. Reproduzi com domínio `.invalid`. Escapar o rótulo também no histórico e nas omissões. Não confirmei carregamento remoto pelo renderizador. |
| **NB-03** | [protected-paths.ts:8](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/scripts/hermes/protected-paths.ts#L8) | O guard protege `Migrations.ts`, mas aceita todos os **211 arquivos** existentes em `persistence/Migrations/`, além de `persistence/AuthSessions.ts`. Ampliar os padrões e acrescentar testes com caminhos reais. O candidato atual não modificou esses arquivos. |
| **NB-04** | [t5-mutations.json:91–98](https://github.com/PedroPereira123/hermes-code/blob/5a78b3cc76ec298ad9bbaaf558610372bf802240/scripts/hermes/t5-mutations.json#L91) | Os dois mutantes de links são mortos também por diferenças no motivo da recusa. As verificações redundantes ainda podem impedir a leitura. Acrescentar asserções de ausência de acesso externo e cobertura das trocas de diretório de B-03. |

##### Aceite

| Critério | Resultado | Fundamentação |
|---|---|---|
| T5-A1 | **PASS** | V6 aditiva, SQL V1–V5 preservado, checksums, contratos, classificação das 29 coleções e 49 RPCs. |
| T5-A2 | **FAIL** | B-06 e B-07 comprometem a proveniência e a declaração completa das omissões. |
| T5-A3 | **FAIL** | B-02 a B-05 permitem exposição ou leitura indevida. |
| T5-A4 | **PASS** | Leitor sem escrita, conteúdo canônico ausente, nenhum cliente Notion ou sincronização introduzido. |
| T5-A5 | **PASS** | Inventário MCP Hermes vazio e `mcp-client` recusado. |
| T5-A6 | **PASS** | Regressão BY-07 aprovada, sem aceite por handoff não governado. |
| T5-A7 | **FAIL** | B-01 reproduzido em diversos canais de saída e persistência. |

T5-A8 e A9 permanecem adiados pelas decisões D3 e D2. T5-A10 falha pelo sobrevivente e pelos bloqueantes.

##### Execução e evidências

- `git diff BASE CANDIDATE`, `git show` e `git diff --check` em 36 arquivos. Nenhum caminho proibido alterado.
- `vp test run src/hermes/hermesSourceReader.test.ts --testTimeout=60000 --maxWorkers=1` em cópia temporária do candidato. **36 passaram, 1 pulado** por plataforma.
- `vp test run src/hermes/hermesT5Sources.test.ts --testTimeout=60000 --maxWorkers=1` na mesma cópia. **31 passaram**.
- Sondagens adicionais confirmaram recusa de 8.3, ADS, caixa divergente, travessia e Unicode decomposto divergente. A corrida entre observação e revogação retornou `HermesConflictError` e nenhuma observação servida. A linhagem antiga retornou `HermesLineageError`.
- Restauração V5 sintética verificada nos dois modos, sem fontes residuais. Restaurações V6 concluídas normalmente suspenderam as fontes. A falha de B-05 ocorre na interrupção do fluxo.
- O filtro sem `content` manteve o segredo fora da prévia e da exportação testadas. O manifesto do backup permaneceu limpo, embora o arquivo SQLite do backup contenha o segredo.
- Na chamada direta ao serviço, uma chave desconhecida contendo o segredo também reapareceu em `HermesAuthorizationError.path`. Recomendo sanitizar esse campo. Não confirmei sua exposição pelo transporte RPC estrito.

###### CI

No [run 52161397586](https://github.com/PedroPereira123/hermes-code/actions/runs/52161397586), os jobs de contratos, painel web, servidor e núcleo passaram. `Checks` falhou pelo `TS2739` conhecido no mock do painel, fora deste escopo.

| Catálogo | Resultado |
|---|---:|
| T2 | 22/22 |
| T3 | 49/49 |
| T4 sobre V6 | 14/14 |
| T5 | **25/26** |
| Total | **110/111** |

Revisei os 26 mutantes. O [log T5](https://github.com/PedroPereira123/hermes-code/actions/runs/52161397586/job/161294931643) confirmou um sobrevivente, zero erros de compilação e `targetsUnchanged: true`. O catálogo T4 original permanece intacto e sua adaptação altera exclusivamente a âncora de versão. O workflow exige os quatro catálogos e preserva as regressões anteriores.

**Limites da auditoria:** algumas regressões T1 ainda estavam em andamento na última consulta. Não executei build, suíte integral, painel em edição, dados reais ou operações externas. A interrupção offline foi simulada pelo estado persistido imediatamente após a troca do arquivo. Nenhum arquivo do repositório foi modificado.

### Rodada 2, Codex, `90aca2d3` (registro parcial)

Auditoria 2 (Codex gpt-6.3-astra high) sobre 90aca2d3ad554351789206d70f58eb5cd6ee2446. INTERROMPIDA pelo filtro de ciberseguranca do provedor antes do relatorio final. Sem veredito. Achados registrados nas mensagens parciais:
B2-01 HermesWave4E2E.integration.test.ts:416 esperava o formato antigo da resposta; os dois jobs de servidor da CI falharam so nisso.
B2-02 Token `sk-` logo apos um digito passa pelo detector e chega a listagem, previa, eventos e backup.
B2-03 Alterar o marcador sintetico no proprio arquivo durante a leitura ainda permite obter o hash.
B2-04 Falhas em tres etapas da restauracao offline deixam a copia temporaria em claro; o banco ativo permanece identico.
B2-05 Limite de 500 itens atingido numa subpasta: arquivo existente marcado como ausente e outro sem omissao.
Confirmado por ele: 126 mutantes mortos no CI (22+49+14+41); suites locais do leitor (43) e do servico (37) passaram.
Correcoes no commit 8c3c938d1382a485dec3eaf49fcb1703c335ff16.

### Rodada 3a, Codex, `8c3c938d`

#### Parecer — NAO_APTO

**5 bloqueantes e 1 não bloqueante** no candidato `8c3c938d13`, comparado à base `be798a8690`. Quatro bloqueantes foram reproduzidos localmente com dados sintéticos. O quinto é uma falha de CI.

##### Achados bloqueantes

| ID | Local | Resultado incorreto e correção mínima |
|---|---|---|
| C-01 | [HermesSqlite.ts:162](https://github.com/PedroPereira123/hermes-code/blob/8c3c938d1382a485dec3eaf49fcb1703c335ff16/apps/server/src/hermes/HermesSqlite.ts#L162) | Observar, criar backup, observar mais duas vezes e restaurar. As observações caíram de 3 para 1, mas os eventos posteriores permaneceram apontando para registros inexistentes. Preservar as observações imutáveis por união de IDs na restauração, mantendo suspensas as autorizações restauradas. |
| C-02 | [sources.ts:131](https://github.com/PedroPereira123/hermes-code/blob/8c3c938d1382a485dec3eaf49fcb1703c335ff16/packages/hermes-core/src/sources.ts#L131) e [hermesSourceReader.ts:317](https://github.com/PedroPereira123/hermes-code/blob/8c3c938d1382a485dec3eaf49fcb1703c335ff16/apps/server/src/hermes/hermesSourceReader.ts#L317) | Ler `Notas/A/old.md`, removê-lo, percorrer `A` vazia e atingir o limite dentro de `B`. O arquivo removido recebe `limit_files` apesar de sua pasta ter sido integralmente examinada. Registrar quais subpastas foram concluídas e restringir o motivo do limite à parte não examinada. |
| C-03 | [HermesService.ts:1260](https://github.com/PedroPereira123/hermes-code/blob/8c3c938d1382a485dec3eaf49fcb1703c335ff16/apps/server/src/hermes/HermesService.ts#L1260) e [sources.ts:203](https://github.com/PedroPereira123/hermes-code/blob/8c3c938d1382a485dec3eaf49fcb1703c335ff16/packages/hermes-core/src/sources.ts#L203) | Fonte indisponível com `not_found`, seguida de revogação. O briefing informa “não servida: não encontrado”, ocultando a revogação. Limpar o motivo anterior ao revogar e preservar o tratamento específico da suspensão por restauração. |
| C-04 | [hermesSourceReader.ts:57](https://github.com/PedroPereira123/hermes-code/blob/8c3c938d1382a485dec3eaf49fcb1703c335ff16/apps/server/src/hermes/hermesSourceReader.ts#L57) | Com arquivo existente, simulei `EIO` em `lstatSync`. A observação gravaria `not_found`. Distinguir ausência efetiva de falha de leitura e retornar `read_failed` para erros de E/S. |
| C-05 | [HermesUiBy11.integration.test.ts:831](https://github.com/PedroPereira123/hermes-code/blob/8c3c938d1382a485dec3eaf49fcb1703c335ff16/apps/server/src/hermes/HermesUiBy11.integration.test.ts#L831) | CI Ubuntu recebeu `controlling: false` e `sawFetch: false`. O teste inicia a operação antes de garantir o controle pelo service worker. Sincronizar o início com a confirmação de controle e repetir a validação. Arquivo herdado da T4, sem alteração neste diff. |

##### Achado não bloqueante

**NC-01 — [HermesMemorySources.tsx:195–241](https://github.com/PedroPereira123/hermes-code/blob/8c3c938d1382a485dec3eaf49fcb1703c335ff16/apps/web/src/hermes/HermesMemorySources.tsx#L195)**. Ao acessar uma leitura anterior pelo teclado, o botão acionado desaparece durante o carregamento, sem transferência explícita de foco ou anúncio do resultado. Manter o controle montado ou restaurar o foco e anunciar a mudança por região de status. Constatado por inspeção estática.

##### Matriz de aceite

| Critério | Parecer no escopo |
|---|---|
| T5-A1 | Atende à migração aditiva e à correspondência entre contratos, schema e tabela. Ressalva de restauração em C-01. |
| T5-A2 | **Falha** — C-01, C-02 e C-04. |
| T5-A3 | **Falha na declaração da omissão** — C-03. A consulta de observações revogadas é recusada. |
| T5-A4 | Atende à inspeção de referências sem cópia de conteúdo. |
| T5-A5–A7 | Cobertura de regressão identificada. Auditoria de segurança fora deste parecer. |
| T5-A8–A9 | Não aplicáveis conforme decisões do proprietário. |
| T5-A10 | **Falha** — C-05 e auditoria com bloqueantes. |

##### Verificações realizadas

- `vp test run test/sources.test.ts --testTimeout=60000` — **27/27 passaram**.
- Provas isoladas com SQLite temporário, leitor sintético e erros simulados reproduziram C-01 a C-04. A repetição da mesma chave não fez nova leitura. A consulta histórica e o vínculo `previous` funcionaram.
- V1–V5 preservadas literalmente. V6 acrescenta duas tabelas.
- **11 catálogos**, cada um com 60 novas chaves correspondentes, sem alteração de traduções anteriores.
- **129/129 mutações eliminadas no CI**, distribuídas em 22, 49, 14 e 44. Todos os catálogos registraram `targetsUnchanged: true`.
- O workflow preserva as verificações da T4. `evidence` depende dos nove grupos ativos, incluindo `boundaries`. A atualização de lockfile é mutuamente exclusiva.

**[CI 52169797212](https://github.com/PedroPereira123/hermes-code/actions/runs/52169797212) em andamento na última consulta.** Servidor Ubuntu com 412/413 testes aprovados. Servidor Windows, painel web, contratos, checks e mutações aprovados. Regressões T1 ainda em execução.

Não executei build, suítes completas, navegador local, leitor de tela ou auditoria de segurança. O worktree permaneceu limpo.

### Rodada 3b, Grok, `8c3c938d`

#### NAO_APTO — 1 bloqueante, 0 não bloqueantes

Auditoria somente leitura do candidato `8c3c938d1382a485dec3eaf49fcb1703c335ff16` contra a T4 `be798a869033c54d82ea5be300889685d2bb7332`. Os 17 achados anteriores estão fechados no código e nas sondagens sintéticas. A CI [52169797212](https://github.com/PedroPereira123/hermes-code/actions/runs/52169797212) terminou em **failure**: o job Hermes server (ubuntu-latest) falhou e o Evidence recusou o conjunto.

Pedido de origem: Implementar pedido do contexto anexado (thread local, não pública).

##### Fechamento dos 17 achados

| ID | Estado | Caso original e variantes próximas |
|---|---|---|
| B-01 | Fechado | `ata_${ghp_…}` e o mesmo prefixo no rótulo: detector pega o token; leitura omite o nome; rótulo sai redigido. Variantes `2026`, `9`, `_`, letra e `Notas/` também redigem. |
| B-02 | Fechado | Junction `Atalho/privado.md` e `Atalho/nada.md` devolvem ambos `path_mismatch`. |
| B-03 | Fechado | Troca da pasta durante `readdir`, inclusive com reposição: omissão `changed_during_read`, sem o nome externo. |
| B-04 | Fechado | Vault `.oculto` recusado com `unsafe_path`. |
| B-05 | Fechado | Teste de restore offline inspeciona o banco no `rename`; fontes suspensas. Suíte T5 passou. |
| B-06 | Fechado | Segunda leitura cria outro ID, guarda `previous` e conserva o hash antigo. |
| B-07 | Fechado | Cinco nomes ocultos na mesma pasta: uma omissão com `count: 5`. |
| B-08 | Fechado | Mutante `t5-core-leak-denied-category` morto na CI; teste positivo com `content` e negativo sem a categoria. |
| NB-01 | Fechado | Arquivo que cresce entre `lstat` e `open` é recusado (`too_large`) sem ler o excesso. |
| NB-02 | Fechado | Rótulo com imagem, link, `://` ou `www.` é recusado. |
| NB-03 | Fechado | Guarda recusa `persistence/Migrations/001_…` e `persistence/AuthSessions.ts`. CI Protected paths PASS. |
| NB-04 | Fechado | Testes de link afirmam ausência de acesso externo e cobrem troca de pasta. |
| B2-01 | Fechado | E2E Wave4 espera o formato novo; Ubuntu e Windows passaram essa suíte. |
| B2-02 | Fechado | `sk-` após dígito (`9sk-…`, `2026sk-…`) é detectado e some da leitura. |
| B2-03 | Fechado | Marcador reescrito no próprio arquivo durante a listagem: `changed_during_read`. |
| B2-04 | Fechado | Falhas em `copyFileSync`, `fsyncSync` e `renameSync` não deixam `.restoring`; banco vivo idêntico. Suíte T5 passou. |
| B2-05 | Fechado | Limite dentro da subpasta declara `limit_files`; arquivo já visto não vira `not_found`. |

##### Achado novo

| ID | Local | Caso, impacto, correção mínima |
|---|---|---|
| **B3-01** | [HermesUiBy11.integration.test.ts:394](https://github.com/PedroPereira123/hermes-code/blob/8c3c938d1382a485dec3eaf49fcb1703c335ff16/apps/server/src/hermes/HermesUiBy11.integration.test.ts#L394) e [linha 821](https://github.com/PedroPereira123/hermes-code/blob/8c3c938d1382a485dec3eaf49fcb1703c335ff16/apps/server/src/hermes/HermesUiBy11.integration.test.ts#L821); job [Hermes server ubuntu](https://github.com/PedroPereira123/hermes-code/actions/runs/52169797212/job/161321984262) | A prova BY-11 no Ubuntu falhou: `controlling` e `sawFetch` vieram `false` (esperado `true`). `__attack` lê `navigator.serviceWorker.controller` logo após `registration.ready`, sem esperar o controller; o teste só espera o controller depois e reutiliza essa promessa já concluída. Windows passou o mesmo teste; o arquivo não mudou desde a T4. **Impacto:** T5-A10 exige regressão T1–T4; a CI deste SHA está vermelha. **Correção mínima:** em `__attack`, esperar o controller antes de amostrar `controlling`/`sawFetch`; repetir a CI até o job Ubuntu passar. |

##### Aceite T5-A1..A10

| Critério | Resultado | Base |
|---|---|---|
| T5-A1 | **PASS** | V6 só acrescenta duas tabelas; V1–V5 literais no diff; 29 coleções e Default Deny; 250 testes da tabela e 340 de RPC auth passaram. |
| T5-A2 | **PASS** | Fonte, escopo, hash, data e omissão declarada; conteúdo e caminho de máquina ausentes da leitura. |
| T5-A3 | **PASS** | Junction, vault oculto, vault sem marcador, raiz ausente e revogação durante a leitura não servem a fonte. |
| T5-A4 | **PASS** | Leitor só lê; observação sem campo de conteúdo; teste T5 recusa cliente Notion/`fetch`/`applyImport` no servidor Hermes. |
| T5-A5 | **PASS** | `mcp-client` recusado nas quatro RPCs novas, antes de qualquer leitura. |
| T5-A6 | **PASS** | Teste BY-07: observar fonte não move execução, revisão, aprovação nem evidência. |
| T5-A7 | **PASS** | Segredo sintético ausente de respostas, SQLite, WAL e backup na suíte T5; nomes com token omitidos. |
| T5-A8 | **não aplicável por decisão humana** | T5-D3 adiou o sync; redação pré-`applyImport` fica obrigação futura. |
| T5-A9 | **não aplicável por decisão humana** | T5-D2 adiou R8. |
| T5-A10 | **FAIL** | Mutações 22+49+14+44 mortas, `targetsUnchanged: true`. A regressão Ubuntu do servidor falhou (B3-01). Não achei `DOSSIE_HOMOLOGACAO_T5.md`. |

T5-D5 permanece recusada: o diff não introduz escrita externa.

##### O que rodei

- `git diff` BASE→CANDIDATE: 56 arquivos; guarda de caminhos **PASS**, 0 recusados.
- `hermesSourceReader.test.ts`: **45 passaram, 1 pulado**.
- `packages/hermes-core/test/sources.test.ts`: **27 passaram**.
- `hermesT5Sources.test.ts`: **40 passaram**.
- `permissionTable.test.ts`: **250 passaram**.
- `hermesRpcAuth.test.ts`: **340 passaram**.
- `scripts/hermes/mutation-catalogs.test.ts`: **22 passaram**.
- Restore de backup do schema 1: **1 passou**.
- Sondagens em `%TEMP%\t5-audit-b3-grok`: tokens e variantes; nomes comuns de projeto intactos; tempos 20k→80k sem crescimento quadrático (razões ~1,7–4,3); junction, marcador, limite, crescimento, 8.3 `NOMELO~1` → `path_mismatch`; revogação no meio da observação → `HermesConflictError`, lista sem observação, prévia sem o caminho.
- CI: mutações T5 **44/44**; painel web **113/113**; Checks **PASS**; servidor Windows **PASS**; servidor Ubuntu **412/413**, falha só em `hermes-ui-by11`.

##### O que não verifiquei

- Não rodei o painel no browser local; a CI web passou.
- `i18n-check` local travou e foi interrompido; o job Checks da CI passou `i18n:check`.
- Não reexecutei `HermesUiBy11` nem o runner de mutações nesta máquina.
- Não abri o dossiê de homologação T5 (arquivo não encontrado).
- Limites declarados, fora dos achados: pastas acima da raiz configurada; detector só por padrão; DB/WAL sem cifra; cópias `.before-restore-*` em claro.

### Rodada 4a, Codex, `232757cd`

#### NAO_APTO — 5 bloqueantes, 0 não bloqueantes

Candidato `232757cd`. Dos seis achados anteriores, cinco estão encerrados no cenário original e um está parcialmente corrigido.

##### Revisão dos achados anteriores

| ID | Resultado | Evidência |
|---|---|---|
| C-01 | Encerrado | Restauração repetida preserva as observações, inclusive com backup V5. Há problemas adjacentes em D-01 e D-02. |
| C-02 | Encerrado | Remoção, reaparecimento, pasta convertida em arquivo, escopos múltiplos e limites em posições diferentes produziram os motivos esperados. |
| C-03 | Encerrado | A revogação remove o motivo anterior de indisponibilidade. |
| C-04 | Parcial | EIO persistente está corrigido. EIO transitório no marcador ainda grava motivo incorreto. |
| C-05 | Encerrado | A tentativa começa após a confirmação de controle pelo service worker. CI Ubuntu passou. |
| NC-01 | Encerrado | Foco transferido à região de status e devolvido ao botão. Teste de navegador incluído e job web aprovado. |

##### Achados bloqueantes

**D-01 — Exclusão do projeto apaga observações citadas pelos eventos.** [HermesMigrations.ts:261](https://github.com/PedroPereira123/hermes-code/blob/232757cd241f703eacfc59deb071c8f550e406ca/apps/server/src/hermes/HermesMigrations.ts#L261), [HermesRepository.ts:257](https://github.com/PedroPereira123/hermes-code/blob/232757cd241f703eacfc59deb071c8f550e406ca/apps/server/src/hermes/HermesRepository.ts#L257).

Reproduzi duas observações seguidas de `projectsDelete`. A exclusão retornou `ok`, restaram dois eventos citando as leituras e zero observações. A tabela herda `ON DELETE CASCADE`. Preservar as observações históricas em tabela sem exclusão em cascata, com migração aditiva e teste de exclusão.

**D-02 — Restauração perde a identificação inequívoca do escopo.** [HermesSqlite.ts:161](https://github.com/PedroPereira123/hermes-code/blob/232757cd241f703eacfc59deb071c8f550e406ca/apps/server/src/hermes/HermesSqlite.ts#L161), [HermesService.ts:1251](https://github.com/PedroPereira123/hermes-code/blob/232757cd241f703eacfc59deb071c8f550e406ca/apps/server/src/hermes/HermesService.ts#L1251).

Autorizei duas fontes após um backup V5, com escopos `["A, B"]` e `["A","B"]`. Após leituras indisponíveis e restauração, permaneceram duas observações, nenhuma fonte e dois eventos com o mesmo texto `Vault: A, B`. O escopo original não pode ser reconstruído sem ambiguidade. Registrar vault e escopo estruturado na observação imutável ou preservar o cadastro histórico suspenso.

**D-03 — EIO transitório registra alteração inexistente.** [hermesSourceReader.ts:235–238](https://github.com/PedroPereira123/hermes-code/blob/232757cd241f703eacfc59deb071c8f550e406ca/apps/server/src/hermes/hermesSourceReader.ts#L235).

Injetei EIO somente no primeiro `lstatSync` do marcador. A consulta seguinte teve sucesso. O serviço gravou `changed_during_read` na observação e nos arquivos anteriores. Priorizar `markerFound.refused === "read_failed"` e testar falha única.

**D-04 — Falha ao fechar o arquivo perde a leitura.** [hermesSourceReader.ts:140](https://github.com/PedroPereira123/hermes-code/blob/232757cd241f703eacfc59deb071c8f550e406ca/apps/server/src/hermes/hermesSourceReader.ts#L140).

Após uma leitura válida, injetei EIO no fechamento do Markdown. O serviço retornou `HermesUnavailableError` sem gravar observação. A leitura seguinte pulou a tentativa. Tratar a falha de fechamento como `read_failed`, descartando o resultado daquele arquivo.

**D-05 — Mutação obrigatória termina em crash.** [hermesT5Sources.test.ts:467](https://github.com/PedroPereira123/hermes-code/blob/232757cd241f703eacfc59deb071c8f550e406ca/apps/server/src/hermes/hermesT5Sources.test.ts#L467).

Reproduzi em memória `t5-service-overwrite-read`. A segunda observação retorna `HermesConflictError`, e o teste acessa `value.record.observation` inexistente, causando `TypeError`. Verificar `outcome.tag` e a presença do registro por asserção antes do acesso. O critério T5-A10 está pendente.

##### Verificação executada

| Verificação | Resultado |
|---|---|
| `sources.test.ts` | 29/29 passaram |
| `hermesT5Sources.test.ts` | 44/44 passaram |
| Âncoras T2/T3/T4/T5 | 22/22, 49/49, 14/14 e 53/53 encontradas exatamente uma vez |
| Comparação dos workflows | Nenhum enfraquecimento identificado |
| Experimentos adicionais | SQLite V5, restauração repetida e offline, exclusão, limites, indisponibilidade, EIO e mutante em memória |

**[CI 52173269213](https://github.com/PedroPereira123/hermes-code/actions/runs/52173269213)** ainda em andamento na consulta final. O [job de mutações T5](https://github.com/PedroPereira123/hermes-code/actions/runs/52173269213/job/161333131458) já falhou com 52/53 `killed`, zero sobreviventes, um `crash` e `targetsUnchanged: true`. T2, T3 e T4 passaram.

Não executei build, suíte completa, navegador ou catálogo completo de mutações localmente. Segurança permaneceu fora do escopo. Nenhum arquivo do repositório foi alterado por esta revisão.

### Rodada 4b, Grok, `232757cd`

#### NAO_APTO — 1 bloqueante, 0 não bloqueantes

Reauditoria somente leitura do candidato `232757cd241f703eacfc59deb071c8f550e406ca` contra a T4 `be798a869033c54d82ea5be300889685d2bb7332`, depois do diff `8c3c938d..232757cd`. Pedido de origem: Implementar pedido do contexto anexado (thread local, não pública).

Os seis casos pedidos fecham no código e nas sondagens. A CI [52173269213](https://github.com/PedroPereira123/hermes-code/actions/runs/52173269213) ainda corre, mas o job [Mutations (t5-mutations)](https://github.com/PedroPereira123/hermes-code/actions/runs/52173269213/job/161333131458) já terminou em **failure**: 52/53 killed, 1 crash.

##### Fechamento

| ID | Estado | Caso original e variantes próximas |
|---|---|---|
| B3-01 | Fechado | A prova espera `navigator.serviceWorker.controller` e só então chama `__startAttack()`. As asserções `controlling`, `sawFetch`, `intercepted: false` e o socket recusado permanecem. Ubuntu e Windows: `hermes-ui-by11` 1/1. |
| C-01 | Fechado | Restore vivo conserva as 3 leituras; fonte suspensa; leitura posterior e a de fonte sumida devolvem `HermesNotFoundError`; segundo restore não duplica; backup antigo do schema 1 restaura. |
| C-02 | Fechado | Pasta listada + limite depois: arquivo removido sai `not_found`; arquivo ainda presente continua observado. Pasta não listada continua `limit_files`. |
| C-03 | Fechado | Revogar depois de `not_found` ou de `read_failed` apaga `reason`; o briefing diz autorização revogada. |
| C-04 | Fechado | `EIO`/`EACCES` em raiz, vault, marcador, pasta e arquivo viram `read_failed`; `ENOENT` continua `not_found`. |
| NC-01 | Fechado | O foco vai para `role="status"` e volta ao botão da leitura anterior. O job do painel na CI passou. |

##### Achado novo

| ID | Local | Caso, impacto, correção mínima |
|---|---|---|
| **B4-01** | [t5-mutations.json:323](https://github.com/PedroPereira123/hermes-code/blob/232757cd241f703eacfc59deb071c8f550e406ca/scripts/hermes/t5-mutations.json#L323), [HermesService.ts:1288](https://github.com/PedroPereira123/hermes-code/blob/232757cd241f703eacfc59deb071c8f550e406ca/apps/server/src/hermes/HermesService.ts#L1288), [hermesT5Sources.test.ts:465](https://github.com/PedroPereira123/hermes-code/blob/232757cd241f703eacfc59deb071c8f550e406ca/apps/server/src/hermes/hermesT5Sources.test.ts#L465) | O mutante `t5-service-overwrite-read` reutiliza o id da leitura anterior. Na CI de `8c3c938d` ele foi **killed** (2 falhas). Neste SHA o runner marcou **crash**: 4 testes falharam, e o critério só aceita `killed` quando toda falha é asserção. **Impacto:** T5-A10 exige 100% killed; o job T5 falhou com `targetsUnchanged: true`. **Correção mínima:** o teste novo de restore deve exigir `tag: "ok"` antes de ler `value.record.observation`; repetir o catálogo até 53/53 killed. |

##### Aceite

| Critério | Resultado | Base |
|---|---|---|
| T5-A1 | **PASS** | V6 só acrescenta tabelas; V1–V5 literais; restore do schema 1 passou; Default Deny intacto no diff. |
| T5-A2 | **PASS** | Fonte, escopo, hash, data e omissão; C-01/C-02/C-04 fechados nas suítes e sondagens. |
| T5-A3 | **PASS** | Junction, fonte revogada/sumida e restore não servem a leitura. |
| T5-A4 | **PASS** | Leitor só lê; suíte T5 recusa cliente Notion/`fetch`/`applyImport` no servidor Hermes. |
| T5-A5 | **PASS** | `mcp-client` recusado nas RPCs de fonte, antes de qualquer leitura. |
| T5-A6 | **PASS** | Observar fonte não move execução, revisão, aprovação nem evidência. |
| T5-A7 | **PASS** | Segredo sintético ausente de leitura, eventos, respostas e SQLite nas suítes e na sondagem. |
| T5-A8 | **não aplicável por decisão humana** | T5-D3 adiou o sync. |
| T5-A9 | **não aplicável por decisão humana** | T5-D2 adiou R8. |
| T5-A10 | **FAIL** | B4-01. T2 22, T3 49 e T4-on-V6 14 passaram. Servidor Ubuntu 420/420; Windows 419/420 (1 skip de plataforma). T1 ainda em curso. Dossiê fora desta auditoria. |

T5-D5 permanece recusada: o diff não introduz escrita externa. `t5-validation.yml` acrescenta o gate de caminhos protegidos e os catálogos T4-on-V6 e T5; a guarda local viu 57 arquivos e 0 recusados.

##### O que rodei

- `git diff` `8c3c938d..232757cd` e `BASE..CANDIDATE`; `git diff --check` limpo.
- `hermesSourceReader.test.ts`: **48 passaram, 1 pulado**.
- `packages/hermes-core/test/sources.test.ts`: **29 passaram**.
- `hermesT5Sources.test.ts`: **44 passaram**.
- `scripts/hermes/mutation-catalogs.test.ts`: **22 passaram**. Os 53 `find` batem uma vez cada.
- Restore do schema 1: **1 passou**.
- Sondagens em `%TEMP%\t5-audit-b4-grok`: **21/21**. Nomes listados com token não saíram em leitura, eventos, respostas nem SQLite; `known` ficou só na última leitura da própria fonte; `EIO`≠`ENOENT`; revogação após `read_failed`; restore vivo; junction.
- CI no encerramento: run **in_progress**. Passaram Checks, contratos, núcleo, painel, Protected paths, mutações T2/T3/T4, servidor Ubuntu e Windows, T1 Ubuntu 1/4. Falhou só T5 mutations. T1 Ubuntu 2–4 e T1 Windows ainda corriam.

##### O que não verifiquei

- Não rodei BY-11 localmente: faltam `apps/server/dist/bin.mjs` e `apps/web/dist/index.html`. A CI Ubuntu e Windows passou essa suíte.
- Não rodei o painel no browser local; a CI web passou.
- Não reexecutei o mutante nesta máquina: o runner local caiu em `ENOENT` no overlay Windows. O resultado usado é o da CI.
- Não esperei o restante da T1 nem o job Evidence.
- Limites declarados, fora dos achados: pastas acima da raiz; detector só por padrão; DB/WAL sem cifra; cópias `.before-restore-*` em claro.

### Rodada 5a, Codex, `734070d4`

##### Veredito — NAO_APTO

Candidato `734070d4` · **1 bloqueante, 0 não bloqueantes.**

| Achado anterior | Resultado |
|---|---|
| D-01 | Mantido como comportamento intencional. Nenhum critério contrário identificado. |
| D-02 | Parcialmente corrigido. A ambiguidade com vírgulas foi resolvida, mas outra variante permanece. |
| D-03 | Fechado. Falha transitória no marcador resulta em `read_failed`. |
| D-04 | Fechado. Falha ao fechar um arquivo preserva os demais. |
| D-05 | Fechado. Mutante detectado por asserções, sem `TypeError`. |

###### E-01 — Perda do escopo no evento de autorização

**Bloqueante** · [HermesService.ts:1252](https://github.com/PedroPereira123/hermes-code/blob/734070d40818aba2893bd88a6738b0df79293a14/apps/server/src/hermes/HermesService.ts#L1252) · [redact.ts:125](https://github.com/PedroPereira123/hermes-code/blob/734070d40818aba2893bd88a6738b0df79293a14/packages/hermes-core/src/redact.ts#L125)

Reprodução confirmada em cópia temporária do candidato:

1. Criar um backup antes das autorizações.
2. Autorizar separadamente `Projetos` e `Rascunhos` no vault sintético `DesignToken`.
3. Executar ambas as leituras com sucesso.
4. Restaurar o backup e consultar os eventos de autorização.

Os dois eventos registram `DesignToken: "[segredo removido]"`. O redator interpreta o nome do vault seguido de dois-pontos e valor entre aspas como atribuição de credencial. Após a restauração, perde-se o escopo original das duas autorizações.

**Correção mínima:** serializar o conjunto com `JSON.stringify([vault, ...normalized])`, preservar a redação existente e acrescentar essa variante ao teste de restauração.

###### Verificação

- Leitor — **49 aprovados, 1 ignorado no Windows**.
- Serviço — **45 aprovados**.
- Catálogo — **55/55** entradas distintas, cada uma com exatamente uma correspondência.
- Mutações dirigidas locais — **4/4 detectadas por asserção**, zero crashes.
- [CI 52175172123](https://github.com/PedroPereira123/hermes-code/actions/runs/52175172123) em andamento. O job das 55 mutações T5 já concluiu com sucesso.

Não executei localmente os outros 51 mutantes, a suíte completa, o build ou a revisão de segurança. Worktree preservado, sem alterações.

### Rodada 5b, Grok, `734070d4`

**Veredito: APTO** — 0 bloqueantes, 0 não bloqueantes.

Candidato `734070d40818aba2893bd88a6738b0df79293a14` sobre a base T4 `be798a869033c54d82ea5be300889685d2bb7332`. A CI [52175172123](https://github.com/PedroPereira123/hermes-code/actions/runs/52175172123) terminou **success** no mesmo SHA; o artefato `t5-evidence` registra **PASS**.

##### Encerramento B4-01 e D-01..D-04

| ID | Estado | Evidência |
| --- | --- | --- |
| **B4-01** | Fechado | O teste de restore afirma `outcome.tag === "ok"` antes de ler `observation`. Localmente e na CI, `t5-service-overwrite-read` saiu **killed** (4 asserções), não crash. |
| **D-01** | Não é defeito | Concordo com o líder: `recordTable` usa `ON DELETE CASCADE`; `hermes_events` é append-only e sem FK. Sonda sintética: após `projectsDelete`, fontes=0, leituras=0, eventos=5 (autorização, observação e exclusão permanecem). É o regime T2, agora em [docs/internals/19_hermes-outside-sources.md:11](https://github.com/PedroPereira123/hermes-code/blob/734070d40818aba2893bd88a6738b0df79293a14/docs/internals/19_hermes-outside-sources.md). |
| **D-02** | Fechado | Evento grava `Vault: "A, B"` vs `Vault: "A", "B"`. Aspas são ilegais em nome (`UNSAFE`). Mutante `t5-service-blur-scope-in-event` **killed**. |
| **D-03** | Fechado | Falha passageira no marcador (`lstat` EIO/EACCES só na 1.ª olhada, e `realpath` EIO) devolve `read_failed`. Mutante `t5-reader-hide-late-failure` **killed**. |
| **D-04** | Fechado | `closeSync` falho omite só aquele arquivo; o marcador torna a fonte `unavailable`/`read_failed`. Mutante `t5-reader-trust-failed-close` **killed**. Handles: 0 restantes nos caminhos felizes e de erro, salvo mock que recusa fechar. |

A correção de D-04 fecha o descritor em [hermesSourceReader.ts:114-120](https://github.com/PedroPereira123/hermes-code/blob/734070d40818aba2893bd88a6738b0df79293a14/apps/server/src/hermes/hermesSourceReader.ts) depois de `readOpenFile`, que já captura as próprias falhas. D-03 trata o marcador em [hermesSourceReader.ts:251-254](https://github.com/PedroPereira123/hermes-code/blob/734070d40818aba2893bd88a6738b0df79293a14/apps/server/src/hermes/hermesSourceReader.ts).

##### Achados novos

Nenhum.

##### T5-A1..A10 e restrições

| ID | Resultado |
| --- | --- |
| T5-A1 | **PASS** — V1–V5 literais; só V6 acrescenta duas tabelas; Default Deny com teste. |
| T5-A2 | **PASS** — fonte, escopo, hash, data e omissão na leitura autorizada. |
| T5-A3 | **PASS** — revogada, MCP, outro projeto, caminho inseguro e vault ausente não são servidos. |
| T5-A4 | **PASS** — o leitor não grava no vault; o teste de módulos Hermes recusa cliente Notion/`applyImport`. |
| T5-A5 | **PASS** — inventário MCP Hermes = 0; `mcp-client` recusado. |
| T5-A6 | **PASS** — observação não move execução/revisão/aprovação/evidência nem governa handoff. |
| T5-A7 | **PASS** — segredo sintético ausente de resposta, registro, arquivo e erro. |
| T5-A8 | **não aplicável por decisão humana** (`T5-D3` adiado; escrita externa recusada). |
| T5-A9 | **não aplicável por decisão humana** (`T5-D2` adiado). |
| T5-A10 | **PASS** na CI, mutações e nesta auditoria. O dossiê fica para depois desta auditoria (limite declarado). |
| T5-R1 / T5-R2 | **PASS** — fixtures sintéticas, zero escrita no vault, zero Notion/MCP Hermes, caminhos protegidos intactos, sem escrita externa. |

`t5-validation.yml` cobre o de T4 e acrescenta boundaries, suítes T5 e os quatro catálogos. Os 55 mutantes T5 casam exatamente uma vez; CI: T2 22/22, T3 49/49, T4-on-v6 14/14, T5 55/55, `targetsUnchanged: true`. Ubuntu rodou o leitor 50/50, inclusive o caso de link/pipe; no Windows esse único teste é pulado de propósito.

##### O que rodei

Local, uma suíte por vez: `mutation-catalogs` 22/22; `hermesSourceReader` 49 pass + 1 skip Windows; `hermesT5Sources` 45/45; `sources` 29/29; `permissionTable` 250/250; `hermesBy05` 1/1; `hermesRpcAuth` 340/340. `protected-paths` local: PASS, 57 arquivos, `refused: []`. Sondas em `%TEMP%\t5-audit-b5-65a6e466`: handles, D-03, D-04, D-01, D-02. Mutantes locais killed: overwrite-read, trust-failed-close, blur-scope-in-event, hide-late-failure.

CI: todos os jobs ativos **success**; Evidence **PASS** no commit `734070d4`.

##### O que não verifiquei aqui

Não rodei suíte completa, build nem `i18n-check` nesta máquina; isso ficou com a CI, que passou. Não reexecutei localmente os 140 mutantes; a CI matou todos.

### Rodada 6a, Codex, `881f7225`

**APTO** para o escopo revisado. Zero bloqueantes e zero novos achados não bloqueantes.

**E-01 encerrado.** A correção em [HermesService.ts:1252](https://github.com/PedroPereira123/hermes-code/blob/881f7225e6b7374a3c8d0df272fb0c024be5a6ad/apps/server/src/hermes/HermesService.ts#L1252) preserva `"Projetos" (DesignToken)` após restauração. As aspas delimitam os caminhos sem ambiguidade, inclusive com vírgulas, espaços e parênteses. A ocultação intencional de credenciais permanece funcional.

**Verificações realizadas**
- 45/45 testes do serviço passaram.
- 10/10 combinações adicionais preservadas após restauração real em SQLite, incluindo o limite de 20 caminhos de 400 caracteres.
- 14.868 combinações avaliadas no formatador e redator, sem colisões entre escopos normalizados distintos.
- 55/55 mutações encontradas exatamente uma vez.
- `git diff --check` passou.

[CI 52176799717](https://github.com/PedroPereira123/hermes-code/actions/runs/52176799717) ainda em execução.

Não executei a campanha completa de mutações, testes de navegador ou revisão de segurança. Nenhum arquivo do repositório foi alterado.

### Rodada 6b, Grok, `881f7225`

**APTO** — candidato final `881f7225e6b7374a3c8d0df272fb0c024be5a6ad`: **0 bloqueantes, 0 não bloqueantes**.

O worktree está em `t5/hermes-memory-sources`, HEAD igual ao candidato, árvore limpa. `git diff 734070d4 881f7225` altera só o evento de autorização e o teste correspondente.

##### Achados novos
Nenhum. Sem IDs B6-xx / NB6-xx.

A correção de E-01 está em [HermesService.ts:1252](https://github.com/PedroPereira123/hermes-code/blob/881f7225e6b7374a3c8d0df272fb0c024be5a6ad/apps/server/src/hermes/HermesService.ts#L1252): o evento passa a gravar `"Rascunhos" (DesignToken)`. No formato antigo, `DesignToken: "Rascunhos"` era lido como chave de segredo e o escopo saía do evento. O teste em [hermesT5Sources.test.ts:503](https://github.com/PedroPereira123/hermes-code/blob/881f7225e6b7374a3c8d0df272fb0c024be5a6ad/apps/server/src/hermes/hermesT5Sources.test.ts#L503) cobre vírgula no caminho e o vault `DesignToken`.

Sondas sintéticas (vault, caminho, rótulo; tokens `ghp_`, `hag_`, Slack, Google, Stripe, npm, JWT, AWS; nomes `token=<valor>` e `password: …`): **0 regressões**. Nenhum segredo permanece no formato novo depois de `redact`/`redactDeep`. O formato antigo também os removia. Vault/caminho com padrão residual continuam recusados como identificadores; o rótulo entra no título e é redigido.

##### Matriz T5

| ID | Resultado | Base desta auditoria |
| --- | --- | --- |
| T5-A1 | Cumprido | V6 aditiva; V1–V5 literais no diff de migração; checksums no teste; `memorySources`/`sourceObservations` no schema e na tabela; Default Deny em `authorize.ts`; 250 testes da tabela |
| T5-A2 | Cumprido | Leitura autorizada grava fonte, escopo, hash, data e omissão; conteúdo não é copiado |
| T5-A3 | Cumprido | Revogada, outro projeto, MCP, escopo insuficiente, vault/caminho inseguro: não servidos |
| T5-A4 | Cumprido | Leitor só lê disco; módulos Hermes do servidor sem cliente Notion/`fetch`/`applyImport` |
| T5-A5 | Cumprido | Inventário MCP Hermes = 0; `mcp-client` recusado nas operações novas |
| T5-A6 | Cumprido | 2 testes BY-07; fonte observada não move execução/revisão/aprovação/evidência |
| T5-A7 | Cumprido | BY-10 no serviço, no leitor e nos nomes; detector continua só por padrão (limite declarado) |
| T5-A8 | Adiado (`T5-D3`) | Sem sync; obrigação futura registrada |
| T5-A9 | Adiado (`T5-D2`) | `R8` não ativado |
| T5-A10 | Parcial nesta auditoria | Catálogos e suítes pontuais ok; CI ainda em curso; dossiê fica para depois (limite declarado) |

**T5-R1 / T5-R2:** fixtures sintéticas com marca; raiz só pelo operador; escrita externa recusada (`T5-D5`); `receivedStatus: "unverified"` mantido. Caminhos protegidos: **PASS**, 57 arquivos, 0 recusados.

Mutantes com ocorrência única: T2 **22**, T3 **49**, T4-on-v6 **14**, T5 **55**. O `find` de `t5-service-blur-scope-in-event` ainda casa uma vez após a mudança de formato.

##### O que rodei
- Diff pontual e `BASE..CANDIDATE`; `protected-paths.ts` → PASS.
- Contagem de mutantes nos quatro catálogos → todos exatamente 1.
- Sondas de redação em `%TEMP%\hermes-t5-audit-b6-dbb1a0be`.
- `mutation-catalogs.test.ts`: 22 passed.
- `sources.test.ts`: 29 passed.
- `hermesBy05.test.ts`: 1 passed.
- `permissionTable.test.ts`: 250 passed.
- `hermesT5Sources.test.ts`: 45 passed.
- `hermesSourceReader.test.ts`: 49 passed, 1 skipped (`skipIf(isWindows)` em link/pipe).
- `HermesContinuity.integration.test.ts -t BY-07`: 2 passed, 73 skipped pelo filtro.

##### CI
[Run 52176799717](https://github.com/PedroPereira123/hermes-code/actions/runs/52176799717) no SHA `881f7225`: **in progress**. Já verdes: Protected paths, Checks, Contracts and authorization, Hermes panel, hermes-core Ubuntu/Windows, Hermes server Ubuntu, Mutations t2/t3/t5. Ainda em curso: T1 Ubuntu 1–4, T1 Windows, Hermes server Windows, Mutations t4-on-v6. Run em curso não entra como achado.

##### O que não verifiquei
Suíte completa, build, i18n-check, regressão T1–T4 local, runner de mutação local, teste Unix de link/pipe, conclusão da CI, dossiê de homologação. Limites declarados (pastas acima da raiz, detector só por padrão, DB/WAL sem cifra, `.before-restore-*` em claro) permanecem fora dos achados.

---

> **Cópia publicada e sanitizada.** 2 identificador(es) mascarado(s) e 47 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
