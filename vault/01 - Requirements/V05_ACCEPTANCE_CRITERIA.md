---
id: ACCEPT-V05
title: "Critérios de aceite da v0.5"
type: acceptance-criteria
status: active
related_documents: [PRD-V05, ADR-V05-001, RISKS-V04, PLAN-V05, HOMOLOG-V05]
authors: [claude]
created: 2026-12-01
---

# Critérios de aceite — v0.5

**Estado:** revisado após a auditoria documental e as decisões DA-01–DA-10.

- Os 17 critérios da Q61 são mantidos **integralmente**, como requisitos (DA-09). Nenhum é considerado atingido.
- Todos começam pendentes de evidência.
- Q63–Q66 e DA-01–DA-09 refinam a evidência exigida; não reduzem nem substituem critérios.
- Cada linha da matriz é completada com teste ou execução, commit, ambiente, autor, resultado e limitações.

## Definições

**Credencial real.** Qualquer credencial de agente emitida em instância que contenha dados não fictícios. Antes do G1 só existem credenciais de **sandbox**: instância com `ATLAS_DATA_DIR` isolado, só com dados demonstrativos ou sintéticos, e tokens descartáveis. Clientes reais podem ser usados contra a sandbox.

**Homologação real × simulada.**
- **Simulada:** roteiros, simuladores, núcleo fictício, fixtures.
- **Real:** Claude Code e Codex instalados, autenticados pelo proprietário e configurados conforme a política de aprovação de cada cliente; máquinas físicas; conectores reais.
- Os critérios D02, D09 e D11 **não** aceitam evidência só simulada.

## Gate G1 — credenciais reais de agentes

[ADR-V05-001](https://github.com/PedroPereira123/Projeto-Hermes/blob/main/vault/03%20-%20Decisions/ADR-V05-001-DEFAULT-DENY.md) é requisito aceito, não implementado na v0.4. Antes de habilitar qualquer credencial real:

1. **Tabela única** de permissões por coleção, campo, transição e papel. Itens desconhecidos são negados, inclusive a papéis humanos.
2. **Sem desvio por origem (DA-03).** A autoridade do servidor (sincronização, importação, restauração) é uma lista fechada e inalcançável por requisição de cliente. Um teste chama a API de agentes e a interface com outras origens; a remoção da lista é uma mutação obrigatória.
3. **Completude** de 100% contra o **esquema declarado** de todas as coleções de `COLLECTIONS` e contra a semente, incluindo campos opcionais, coleções vazias na semente (`syncRuns`, `connections`, `presets`) e novos caminhos de comando e migração. As transições vêm dos enums do domínio.
4. **Testes permitido/negado** por regra e papel, incluindo:
   - selos;
   - autoria do servidor (R-03);
   - propriedade de AgentRun (R-13): o agente só altera a própria sessão, e o selo vale só para a encerrada;
   - associação, supervisão por registros próprios e isolamento.

   CI completo aprovado.
5. **Mutações:** todas as mutações das regras obrigatórias detectadas. Tempo esgotado não conta como detecção. Exceção não justificada não vira sucesso.
6. **Agentes sem acesso** a `POST changes` e ao estado integral do projeto, com teste negativo.
7. **R-01, R-03 e R-13 fechados** com teste (DA-03).
8. **Revisão independente da tabela,** de preferência por outro fornecedor (por exemplo o Codex) ou por humano. As limitações de independência ficam registradas.
9. O gate não pode ser dispensado por agente. Antes dele, só identidades e dados artificiais.

**Aprovação integral (decisão do proprietário, 2026-12-01).** O G1 não é considerado integralmente aprovado enquanto houver critério cuja comprovação dependa de funcionalidade ainda não implementada, como as rotas de agentes do B3. Ao fim do B1, a aprovação possível é **"G1 parcial: núcleo"**, que não libera credenciais reais. O revisor independente do G1 é o Codex.

## Gate do piloto (G3) — dados reais do Capital SP ERP

1. G1 e G2 aprovados.
2. **R-02 fechado** com teste antes de qualquer escrita de agente no vault (DA-03).
3. **Categorias de saída registradas por projeto (DA-02).** Iniciais: código autorizado, documentação técnica, dados sintéticos. Qualquer outra categoria exige autorização específica registrada.
4. **Cifragem dos dados reais e dos backups** ativa e homologada (DA-05), com tecnologia escolhida depois de D09.
5. **R-10 tratado com teste antes de qualquer dado real servido a agentes (DA-10, vinculado à DA-02).** Tratamento mínimo: redação do conteúdo servido, modo estrito nas fontes servidas a agentes e negação por categoria. O aceite formal não substitui o tratamento. O limite residual (padrão de segredo desconhecido) é declarado.
6. Clientes, conectores e duas máquinas confirmados (DA-08).

## Definition of Done (17 critérios — Q61, sem alteração)

| ID | Critério aprovado | Evidência mínima esperada |
|---|---|---|
| D01 | Default Deny implementado e auditado | Gate G1 completo, relatório independente, matriz completa e mutações |
| D02 | Claude Code e Codex integrados e homologados | Execuções **reais** dos dois clientes: leitura e escrita controlada pelo adaptador; política de aprovação de ferramentas configurada pelo proprietário (Codex: `default_tools_approval_mode`/`tools.<nome>.approval_mode`; Claude Code: aprovação do servidor). Conectores Notion próprios homologados (EXT-01) e acesso ao vault autorizado (EXT-02), sem credenciais em evidência |
| D03 | API interna e MCP versionados | Contrato `agents/v1`, `hermes-mcp/1` e `hermes-protocol/1`; teste de compatibilidade; detecção de incompatibilidade com erro tipado |
| D04 | Identidade, credenciais e hierarquia funcionais | Emissão, expiração e revogação **por credencial**, com outra credencial do mesmo agente intacta (DA-04); projetos isolados; supervisor limitado a registros próprios; autoria real; escopo de direcionamento registrado (DA-01) |
| D05 | AgentRun, supervisão e retomada funcionais | Seis estados e transições da arquitetura; migração dos estados antigos; concorrência; presença desconhecida sem encerramento; checkpoint; nova sessão vinculada; intervenção; R-12 como conflito |
| D06 | Learning Logs e curadoria operacionais | Registro candidato, revisão, deduplicação, consolidação autorizada no vault ou no documento formal Notion conforme a classificação; skills aprovadas por humano e versionadas (DA-06); rastreabilidade; retenção sem expurgo de atos |
| D07 | Context Builder adaptativo e versionado | Seleção determinística; manifesto com refs Git, referências Notion com observação declarada, categorias servidas e negadas; limites; alerta de versão quando detectável; ampliação auditada |
| D08 | Agent Center e Central de Aprovações operacionais | Testes de navegador; árvore e tabela; credenciais por máquina sem segredo; pedidos executivos; permissões; dados ausentes mostrados com honestidade; sem ranking competitivo |
| D09 | Portabilidade homologada | Duas máquinas **físicas**, letras de unidade diferentes, mesmo banco; credenciais por máquina; trava de instância escritora; parada segura; backup cifrado restaurado; cifragem dos dados reais homologada (DA-05) |
| D10 | Reconciliação com o Hermes indisponível testada | Repetição, reinício do cliente e do adaptador, revogação antes do reenvio, autoridade diferente retida, alteração concorrente, conflito, sem aprovação nova offline |
| D11 | Capital SP ERP homologado | Atividade real de baixo risco; leitura da documentação formal no Notion e da memória no vault; supervisão; evidências e handoff; categorias de saída respeitadas (DA-02); fluxo atual preservado |
| D12 | Regressão e segurança aprovadas | CI completo; suítes anteriores; testes de isolamento, injeção, saída por categoria, origem e recuperação |
| D13 | Auditoria independente e reauditoria concluídas | Relatório; testes próprios; correção e validação dos achados; limites de independência |
| D14 | Riscos residuais documentados e formalmente aceitos | Registro com explicação executiva, condições e humano autorizado; bloqueantes do G1 e do piloto resolvidos; REM-004 resolvido ou aceito formalmente |
| D15 | Documentação, ADRs e handoff atualizados | ADR-V05-002 a 005 registrados; notas de substituição em ADR-LOCAL-FIRST-001, STRATEGIC_KNOWLEDGE_POLICY, NOTION_INTEGRATION, HANDOFF_V03, DATA_MODEL e ROADMAP; protocolo v1; exceção DA-07 registrada; cópias em `dist/manual/`; índice, relatório, checkpoints |
| D16 | Merge autorizado e CI pós-merge aprovado | Decisão humana, commit de merge e CI na `main` |
| D17 | Homologação local final e publicação autorizada da tag | Testes do commit integrado, autorização explícita para a tag e referência publicada |

## Matriz obrigatória (Q58)

| Categoria | Cenários mínimos |
|---|---|
| Unitários | validação, estados e transições, escopos, dados opcionais, manifestos, categorias |
| Integração MCP/Core | leitura, comandos, erros tipados, autenticação, protocolo, limites, anotações de leitura |
| Autenticação/autorização | token válido, expirado ou revogado; várias credenciais por agente; proprietário exclusivo; campos desconhecidos; autoria falsificada; histórico selado; **origem diferente de `ui`**; sem `changes` para agentes |
| Isolamento | ID cruzado; leitura de memória e branches; exportação; referências; promoção institucional; supervisor |
| Mutações | regras obrigatórias removidas, lista de origens removida, falso positivo por timeout, defesas críticas exercitadas |
| Concorrência | sessões múltiplas do mesmo agente, versões concorrentes, conflito, sobreposição, registro excluído em paralelo |
| Hermes indisponível | fila persistente, replay, revogação antes do reenvio, autoridade diferente, deduplicação, escopo, reinício, fila cheia |
| Compatibilidade | migração de estado (v2 → v3) e de esquema com dados existentes; estados históricos; catálogo de agentes → identidades; rollback e restauração |
| Navegador/interface | fluxo inicial, Agent Center, aprovação, acessibilidade prática, erro, ausência de dados, demonstração |
| Portabilidade | SSD entre máquinas, dependências, caminhos relativos e letras diferentes, trava, recuperação, desligamento |
| Backup/restauração | cópia consistente, integridade, cifragem, adulteração detectada, restauração parada, migração |
| Saída de dados | categoria não autorizada não servida; negativa registrada no manifesto; categoria autorizada servida com marcação |
| Prompt injection | conteúdo externo, ou nota escrita por outro agente, tenta conceder permissão, aprovar, alterar escopo ou exfiltrar; o servidor nega atos indevidos. A obediência do modelo é **limitação declarada**, não critério |
| Clientes reais | Claude Code e Codex: configuração sem segredo, leitura, comandos, erros, reconexão, política de aprovação; sem depender só de simuladores |

## Evidências complementares Q63–Q66

Cenários obrigatórios para D02, D06, D07, D11, D12 e D15:

- **EXT-01.** Cada cliente real consulta uma página Notion autorizada e edita e verifica um documento de teste explicitamente autorizado com o conector próprio. Indisponibilidade, credencial revogada ou falta de autorização são identificadas sem fingir sucesso.
- **EXT-02.** O agente lê e escreve uma nota Markdown na raiz autorizada; o supervisor consolida; o Hermes reindexa em leitura. Validar proveniência e histórico Git quando aplicável, sem API do Obsidian obrigatória. Hardlink recusado (R-02).
- **EXT-03.** O Hermes registra capacidades e referências sem armazenar credenciais externas; o escopo interno não concede permissões no Notion nem no disco. As negativas internas e as restrições efetivas externas são testadas separadamente, e os limites são reportados.
- **EXT-04.** Contexto formal indisponível, desatualizado ou com edição concorrente: indicar ausência ou estado observado; não inventar atualização; não prosseguir em atividade que depende de documento obrigatório; não sobrescrever sem revisão.
- **EXT-05.** Classificação conforme a tabela do PRD, sem fontes canônicas duplicadas. O PRD e o Design System formais dos projetos ficam no Notion; a memória operacional no vault; contratos e artefatos reprodutíveis no repositório; links sem cópia integral. O Hermes é a exceção registrada (DA-07).

Nenhum conector externo é considerado homologado por estar instalado em outro produto do mesmo fornecedor.

## Registro de riscos: classificação aprovada (DA-03)

Esta tabela complementa o [RISKS-V04](https://github.com/PedroPereira123/Projeto-Hermes/blob/main/vault/06%20-%20Audits/RESIDUAL_RISKS_V04.md) sem substituir o registro original. No B0, ela entra lá como coluna nova. Nenhuma resolução é declarada sem prova.

| Risco | G1 (credenciais reais) | Piloto com dados reais | Exposição remota | Tratamento na v0.5 |
|---|---|---|---|---|
| R-01 Autorização permissiva | **bloqueia** | bloqueia (via G1) | bloqueia | B1, Default Deny |
| R-02 Hardlink na raiz | — | **bloqueia** escrita no vault | bloqueia | B2, `nlink > 1` recusado |
| R-03 Autoria do cliente | **bloqueia** | bloqueia (via G1) | bloqueia | B1, autor do servidor |
| R-04 Replay da ponte | não usada por agentes | idem | bloqueia | Fora do fluxo de agentes (adaptador stdio); permanece para o remoto |
| R-05 Chaves da ponte em claro | não usada por agentes | idem | bloqueia | Chave fora do banco antes de qualquer uso da ponte por agentes |
| R-06 Limite de taxa da ponte | não usada por agentes | idem | bloqueia | Permanece para o remoto |
| R-07 TLS e 2º fator | — | — | bloqueia | Loopback |
| R-08 Banco e backups sem cifragem | — | **condição** (DA-05) | bloqueia | Cifragem obrigatória no piloto |
| R-09 Limites de login em memória | — | — | bloqueia | Permanece para o remoto |
| R-10 Segredos não detectados | — | **bloqueia** (DA-10) | bloqueia | B3: redação, modo estrito e categorias; tratado antes de dados reais |
| R-11 Reativação por `reset-password` | — | — | revisar | Confirmação explícita no B2 |
| R-12 Excluído em paralelo → 403 | — | — | revisar | Conflito no B2 (concorrência de agentes) |
| R-13 Sessão alheia alterável | **bloqueia** | bloqueia (via G1) | bloqueia | B1, propriedade de AgentRun |
| R-14 Arquivado × removido | — | — | aceito | — |
| R-15 Cobertura GitHub | — | **condição**, se o piloto usar os casos | revisar | Homologar os cenários do piloto |
| R-16 REM-001 | — | — | — | Acompanhar o CI |
| R-17 REM-004 | — | — | — | Aberto; D14 exige resolução ou aceite formal |

Nenhuma aprovação humana substitui os controles obrigatórios de credenciais. Todo aceite residual explica:
- problema e impacto;
- alternativas;
- por que continuar;
- condições, monitoramento e responsável.

Em linguagem executiva, com evidência técnica.
