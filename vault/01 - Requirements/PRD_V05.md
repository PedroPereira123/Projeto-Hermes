---
id: PRD-V05
title: "PRD da v0.5 · Agent Integration"
type: requirements
status: active
related_documents: [ACCEPT-V05, AGENT-INT-ARCH, ADRS-V05, PLAN-V05, DOC-AUDIT-V05, HANDOFF-V05, ADR-V05-001]
authors: [claude]
created: 2026-12-01
---

# PRD — Projeto Hermes v0.5 · Agent Integration

**Data:** 2026-12-01 · **Estado:** especificação revisada após a auditoria documental. Não autoriza implementação funcional, merge, tag ou publicação.

**Base verificada:** `main` = `9d497f2`. A tag `v0.4.0` (anotada, publicada no remoto) aponta para `cdbff56`, o merge do PR #10. O CI pós-merge passou com 6/6 em `cdbff56` (run 46689071472) e em `9d497f2` (run 46692195732). A homologação local pós-merge está registrada (`npm test` 303: 301 aprovados, 2 pulados, 0 falhas; navegador 37/37; smoke) e foi reexecutada na auditoria em `9d497f2` com o mesmo resultado. **REM-004 permanece aberto.** O `HANDOFF_V03` existe em `docs/HANDOFF_V03.md`; a estratégia de integração Notion por API descrita nele está superada (ver §7).

**Revisões:**
- Q63–Q66 incorporadas em 2026-12-01.
- Auditoria documental e decisões DA-01–DA-09 do proprietário incorporadas em 2026-12-01 (ver [[INTERVIEW_V05|entrevista, adendo]] e [[DOC-AUDIT-V05|parecer]]).
- DA-10 (R-10 obrigatório antes de dados reais) e registro no vault pelo B0 em 2026-12-01.

## 1. Produto e objetivo

Hermes é uma plataforma local de governança, supervisão e aprendizagem institucional para projetos executados por humanos e agentes. Ele conecta Claude Code e Codex por MCP, registra sessões, evidencia resultados, distribui contexto, facilita decisões humanas e preserva conhecimento. Não é um executor de modelos.

- O primeiro projeto operacional real será o Capital SP ERP, de forma progressiva e reversível.
- A API do Hermes não implica consumo de créditos de IA; os clientes externos continuam sujeitos aos próprios planos.
- Referências à futura orquestração pelo Hermes Agent ou por soluções Google não constituem compromisso.

**Nomenclatura:** "Hermes" designa o produto e o servidor local. "Atlas" é o nome histórico da interface e de módulos (Atlas Memory, Atlas Connect), mantido onde já existe. Nenhuma rota ou ID é renomeado por causa disso.

## 2. Atores e autoridade (Q01–Q15, Q23, DA-01, DA-04)

**Proprietário**
- Administra a instância e as credenciais.
- Define escopos e categorias de saída de dados.
- Autoriza decisões estratégicas, riscos e atos protegidos.

**Papéis humanos**
- Os papéis existentes (proprietário, administrador, colaborador, observador) são preservados, sob Default Deny.
- O aceite formal é dado só por humano autorizado.
- A administração de credenciais de agentes é exclusiva do proprietário.

**Agente**
- Tem identidade persistente própria (uma por agente, DA-04) e várias **credenciais independentes**, uma por máquina ou instalação do cliente, cada uma com expiração e revogação próprias.
- Pode estar associado a vários projetos, com autorização individual em cada um.
- Tem um perfil funcional: desenvolvedor, auditor, revisor, arquiteto, documentador ou personalizado. O perfil não é papel de autorização.
- Um mesmo agente pode ter várias sessões.

**Hierarquia recomendada por projeto:** humano > supervisor > executores/revisores.
- A relação supervisor→executor é atributo da associação no projeto, sem ciclos. Não é um novo papel de autorização.
- O supervisor vê o contexto integral **autorizado** do projeto. Não recebe acesso automático a outros projetos, segredos, aprovação ou administração.
- O que o supervisor faz (orientação, intervenção, curadoria, validação técnica) gera **registros próprios do supervisor**, que referenciam o trabalho do executor. O supervisor nunca edita a sessão ou as declarações de outro agente.
- Supervisão não equivale a orquestração.

**Fronteira de confidencialidade (DA-01)**
- O isolamento obrigatório é entre **projetos**.
- O contexto limitado do executor é **direcionamento operacional**: um pacote padrão, com consulta complementar e ampliação registradas. Não é barreira de confidencialidade entre documentos ordinários do mesmo projeto.
- Isso não concede acesso a segredos, a fontes restritas nem a dados não autorizados. Fontes restritas e raízes sensíveis dependem de autorização explícita por associação.

**Limites de autoridade dos agentes**
- Agentes propõem atividades, mudanças e bloqueios; não os incorporam unilateralmente ao planejamento.
- Autorrevisão não substitui revisão independente.
- O supervisor que implementa uma correção não conta como revisor independente dela.

## 3. Requisitos funcionais

| ID | Requisito | Origem |
|---|---|---|
| RF-01 | **Modo portátil.** Instância e dados no SSD, com caminhos relativos ao SSD ou configuráveis; isso inclui as raízes de memória, que hoje exigem caminho absoluto. Verificação de Node, Git e dependências. Uma instância escritora por vez, com trava. Desligamento seguro. Backup separado e **cifrado**. Dados reais do piloto cifrados em repouso. | Q03, Q08, Q57, DA-05 |
| RF-02 | **Identidade e credenciais.** Cadastro de agentes; associação e hierarquia por projeto. Várias credenciais opacas por agente (uma por máquina ou instalação), com expiração padrão de 30 dias configurável e revogação individual. Armazenamento no servidor só por hash. Segredo fora do código e de configuração desprotegida. | Q09–Q13, DA-04 |
| RF-03 | **API e protocolo.** API interna local versionada. MCP como adaptador prioritário, com configuração copiável sem segredo, teste de conexão e protocolo operacional versionado (PROJECT_MANAGEMENT v1, com regras por projeto anexas). | Q16–Q17, Q20, Q22 |
| RF-04 | **Leitura autorizada** de projetos, atividades, dependências, próximas ações, histórico, decisões, aprovações, vault, handoffs, contexto e Branch Intelligence, por comandos semânticos. Sem entrega do estado integral do projeto ao agente. | Q18, DA-01 |
| RF-05 | **Escrita por comandos explícitos:** sessões próprias, declarações, descobertas, bloqueios, propostas, solicitações e handoffs. Só depois do gate G1. Agentes não têm acesso ao envio genérico de `changes`. | Q05, Q19, Q55 |
| RF-06 | **AgentRun** vinculado a atividade ou exploratório. Seis estados; presença independente do estado; concorrência; alertas de sobreposição; última observação; retomada por nova sessão vinculada. Migração explícita dos estados atuais. | Q04, Q24–Q29 |
| RF-07 | **Operação com o Hermes indisponível,** dentro do escopo já autorizado. Fila durável e idempotente no adaptador local, conflito explícito, novas aprovações bloqueadas, nada reenviado com autoridade diferente. | Q06 |
| RF-08 | **Learning Log** por sessão; curadoria supervisionada; documentos, skills e memória permanentes com proveniência. Skills propostas pelo supervisor, aprovadas por humano e versionadas. Promoção institucional sanitizada e aprovada. Retenção configurável que preserva a auditoria. | Q14, Q30–Q34, Q37, DA-06 |
| RF-09 | **Context Builder** determinístico, com manifesto versionado, alerta de contexto desatualizado e ampliação autorizada e registrada. Documentos formais do Notion entram **por referência**, nunca por cópia. | Q14, Q27, Q35–Q36, DA-01 |
| RF-10 | **Evidências** por referência, classificadas como declaradas, importadas ou verificadas. A validação técnica feita por agente é registrada à parte e não equivale a verificação formal nem a aceite. | Q38–Q39 |
| RF-11 | **Finding** vinculado; reauditoria; risco residual aceito somente por humano; gates que reutilizam as estruturas existentes; intervenção do supervisor auditável. | Q40–Q45 |
| RF-12 | **Interface:** Agent Center com árvore e tabela, sessões e dados observáveis; Central de Aprovações ampliada; solicitações executivas com detalhes técnicos expansíveis. | Q46–Q50 |
| RF-13 | **Comunicação e indicadores:** comunicação operacional estruturada e vinculada; Atlas Memory com filtros de aprendizagem; alertas agrupados; métricas com fonte declarada, **sem ranking competitivo**. | Q51–Q54 |
| RF-14 | **Piloto real** progressivo com o Capital ERP, sem escrita direta do Hermes em GitHub ou Notion. | Q07, Q21, Q60 |
| RF-15 | **Capacidades externas** por agente e projeto: Notion MCP/conector, GitHub e acesso local ao vault, com disponibilidade declarada ou observada, referência, escopo, resultados e erros. Cadastrar uma capacidade não é autorização externa. | Q63, Q66 |
| RF-16 | **Fontes de verdade.** Notion como fonte primária da documentação formal dos projetos; Obsidian como memória operacional em Markdown, editável por ferramentas locais autorizadas; referências cruzadas sem duplicação canônica. O próprio Hermes é exceção registrada: seu PRD e sua especificação permanecem no repositório. | Q64–Q65, DA-07 |
| RF-17 | **Saída de dados por categoria.** O manifesto registra a categoria de cada fonte servida. Uma fonte de categoria não autorizada para o projeto não é servida ao agente, e a negativa fica registrada. No piloto, as categorias iniciais permitidas são código autorizado, documentação técnica e dados sintéticos. Dados pessoais, contratos, credenciais e informações comerciais confidenciais exigem autorização específica. | DA-02, Q55, Q57 |

### Sessões
- **Estados operacionais:** em execução, aguardando aprovação, aguardando supervisão, pausada, interrompida, encerrada.
- **Presença** (observada ou desconhecida) é uma dimensão independente do estado. Ausência de heartbeat nunca encerra a sessão.
- Encerrar um AgentRun não conclui a atividade.
- A retomada por outro agente cria uma nova execução vinculada à anterior.
- Somente a sessão **encerrada** é selada. Os demais estados continuam editáveis pelo próprio agente, nas transições permitidas.
- Registram-se fatos relevantes, não conversas completas nem cada comando.
- Cada sessão conserva o vínculo ao projeto e a identidade autenticada. Contexto e evidências entram por referência.
- **Migração:** `started` → em execução; `interrupted` → interrompida; `finished` → encerrada. Nenhum estado histórico é inventado.

### Memória e aprendizagem
Quatro abrangências:
- **sessão:** temporária;
- **atividade:** checkpoints e handoffs;
- **projeto:** documentação formal no Notion e memória operacional no vault Markdown;
- **institucional:** conhecimento reutilizável, aprovado e sanitizado.

O conhecimento institucional é modelado como um **projeto institucional** com associação explícita. Promover significa criar um novo registro sanitizado, cuja referência à origem só é visível a quem tem acesso à origem.

O Learning Log registra problema, contexto, tentativas, resultado, solução e referências. O supervisor revisa, elimina duplicidade, classifica e propõe consolidação.

Exigem aprovação humana:
- skills novas ou alteradas (DA-06);
- políticas e arquitetura;
- promoção de conhecimento entre projetos, que também exige remoção de detalhes sensíveis.

O arquivamento segue retenção configurável, com prazos propostos pela engenharia (DA-06). Nunca expurga histórico de atos nem registros selados.

O Hermes não grava diretamente em fontes externas. Os agentes usam ferramentas autorizadas, e o Hermes referencia e reindexa.

### Fontes de verdade e capacidades externas (Q63–Q66, DA-07)

| Fonte | Autoridade | Operação |
|---|---|---|
| Notion | Documentação formal dos projetos: PRD, Design System, especificações, planejamento documental, relatórios consolidados e materiais visuais | O agente usa conector ou MCP próprio, com autorização real. O Hermes mantém referências; não escreve nem sincroniza |
| Obsidian / vault | Memória operacional: notas, dificuldades, aprendizados, troubleshooting, checkpoints e handoffs | Agentes editam o Markdown local autorizado. O Hermes indexa em leitura. O Git dá o histórico quando o vault é versionado |
| GitHub / repositório | Código, Issues, PRs, testes, contratos, ADRs técnicos e documentos necessários à reprodução | Ferramentas próprias dos agentes. O Hermes importa em leitura |
| Hermes | Estado operacional, permissões internas, evidências, aprovações, sessões, capacidades e relações | API/MCP local e regras do núcleo |

**Classificação de documentos híbridos** (exigida pela Q63–Q66):

| Documento | Fonte primária | Observação |
|---|---|---|
| PRD, Design System e especificação de produto dos projetos | Notion | O repositório guarda só o link |
| ADR técnico, contrato de API/MCP, critério de aceite executável, relatório de teste, migração | Repositório | Link para o documento formal correspondente |
| Handoff, checkpoint, Learning Log consolidado, known issue, troubleshooting | Vault | Sem cópia de PRD |
| Relatório consolidado de release ou de auditoria | Notion (formal) com evidência técnica no repositório | O relatório referencia commits e execuções |
| PRD e especificação do **próprio Hermes** | Repositório (exceção DA-07) | Registrada no ADR-V05-004 |

**Regras de acesso a fontes externas**
- O Notion não precisa ser integrado ao núcleo. O Hermes fornece ao agente URL ou ID da fonte, finalidade, escopo e instrução de consulta.
- Registram-se a versão ou última edição observável, a data e a proveniência, quando disponíveis.
- A integração do ChatGPT ou do Claude comum não prova disponibilidade no Codex ou no Claude Code. Cada cliente é configurado e homologado separadamente.
- O acesso externo não é concedido pela hierarquia do Hermes.
- Se a fonte estiver indisponível ou offline: indicar o contexto ausente ou desatualizado, não inventar leitura e não concluir trabalho que dependa de documento obrigatório. Continuar só o que não depende da fonte faltante, no escopo já autorizado.
- Agentes só editam Notion ou vault mediante autorização aplicável, releitura e verificação do resultado. A referência a uma mudança externa não equivale a verificação formal.
- Evitar segredos, cópias integrais e duplicação de PRDs no vault.

### Evidência e governança
- **Classes de evidência:** a do agente é declarada; o CI obtido pelo servidor é importado; a verificação formal requer autoridade competente.
- A validação técnica por outro agente é registrada à parte (registro ou campo próprio, nunca um novo valor de `verification`) e explicada em linguagem acessível.
- **Aprovação humana proporcional ao risco.** É obrigatória para arquitetura, mudança de escopo, aceite de risco, merge protegido, produção e políticas ou permissões. A implementação ordinária é configurável, e a correção simples pode ser dispensada conforme regra.
- **Revisões selecionáveis:** auto, técnica, independente, reauditoria, homologação e aceite.
- **Finding:** identificação, gravidade, descrição, evidência, atividade, correção e reauditoria. Não exige Issue.
- **Aceite de risco** não fecha o defeito. Requer explicação de por que prosseguir, consequências, alternativas e condições.
- Os gates reutilizam critérios, dependências e aprovações existentes.

### Experiência operacional
- **Agent Center:** identidade, fornecedor, função, projeto, sessões, credenciais (por máquina, sem segredo), última observação, capacidades externas com situação declarada ou observada, e pendências. Árvore e tabela. Não simula conexão.
- **Central de Aprovações:** prioriza a intervenção humana e explica o que ocorreu, o motivo, as alternativas, as consequências e uma recomendação fundamentada, com detalhes técnicos.
- **Comunicação operacional** registrada, sem chat.
- **Atlas Memory** organiza Learning Logs, Known Issues, Troubleshooting, Lessons Learned, Skills e referências a ADRs e documentos formais, sem duplicar o vault.
- **Alertas:**
  - críticos: segurança;
  - altos: aprovações e bloqueios;
  - médios: conflitos e contexto desatualizado;
  - baixos: encerramentos;
  - informativos: conhecimento.

  São configuráveis e agrupados.
- **Indicadores:** atividades, tempo registrado, achados, correções validadas, aprendizados e retrabalho, com fonte e limites explícitos. Sem ranking competitivo. Não inventar uso de tokens nem produtividade.

## 4. Requisitos não funcionais e segurança

### 4.1 Default Deny (ADR-V05-001, vigente e não negociável)
- Tabela única e explícita de campos e transições por papel; autoria e históricos definidos pelo servidor.
- Isolamento; sessão do próprio agente; completude; pares permitido/negado; mutações detectadas; revisão independente.
- **Sem exceção por origem (DA-03).** Só a autoridade do servidor (sincronização, importação, restauração) dispensa a tabela, e por uma lista fechada, testada e mutada. Qualquer outra origem, incluindo a API de agentes e o MCP, passa pela tabela.
- A completude é verificada contra o **esquema declarado** de todas as coleções, não só contra a semente: três coleções estão vazias na semente atual.
- Nenhuma credencial real antes da aprovação integral do gate G1. "Credencial real" é qualquer credencial de agente emitida em instância que contenha dados não fictícios (ver os critérios de aceite).

### 4.2 Confiança e saída de dados
- **Hierarquia de confiança:** políticas do servidor > decisões humanas autorizadas > protocolo e skills aprovadas > documentos como informação.
- Todo conteúdo servido carrega proveniência e a marcação de dado não confiável. Nenhum conteúdo altera políticas, escopos ou aprovações.
- O servidor não controla as ferramentas externas do cliente nem o que o modelo faz com o conteúdo. Essa é uma limitação aceita, declarada e não "resolvida".
- **"Local" não significa que os dados ficam na máquina.** O que o Hermes entrega a Claude Code ou Codex segue para os provedores de modelo. A saída é governada por categoria (RF-17, DA-02).

### 4.3 Exposição e SSD
- Somente loopback; sem exposição por rede, túnel ou proxy. A VPS futura exige a resolução de todos os riscos que bloqueiam exposição remota.
- A API de agentes aceita só `Authorization: Bearer`; recusa cookie e `Origin` de navegador e mantém a verificação de `Host`.
- **SSD:** segredos fora do versionamento; dados reais do piloto e backups **cifrados** (DA-05); backups verificados; portabilidade homologada em duas máquinas **antes** de consolidar a tecnologia de cifragem.
- Não confiar em processo local malicioso com acesso ao disco.

### 4.4 Compatibilidade e custo
- Compatibilidade com dados existentes e recuperação verificada; não apagar a fonte de migração.
- Versionamento independente de API, MCP e protocolo; mudanças incompatíveis sinalizadas.
- Sem custo obrigatório adicional de IA nem dependência paga; o núcleo local não depende da nuvem.
- O Obsidian é opcional como aplicativo. O Notion é a documentação formal, acessada pelas ferramentas dos agentes, com dependência de rede para consulta atual. O GitHub é somente leitura para o Hermes.

### 4.5 Modelo de ameaça local (resumo)

| Ameaça | Controle no Hermes | Fora do alcance do Hermes |
|---|---|---|
| Agente escreve fora do permitido | Default Deny, comandos semânticos, autoria do servidor | — |
| Agente lê outro projeto | Isolamento por projeto; inexistente e não autorizado respondem igual | — |
| Hardlink no vault expõe arquivo externo (R-02) | Recusar `nlink > 1` e reconferir o caminho real | Escrita direta no disco pelo agente |
| Conteúdo malicioso (prompt injection) | Marcação, proveniência, servidor nega atos indevidos | Obediência do modelo no cliente |
| Credencial copiada | Hash no servidor, token protegido por máquina, revogação individual | Processo malicioso do mesmo usuário do SO |
| Página web chamando a API local | Recusa de `Origin` e de cookie; `Host` conferido | — |
| Segredo ou informação não autorizada servida ao agente (R-10) | Categorias de saída, redação do conteúdo servido, modo estrito nas fontes servidas a agentes; tratado antes de dados reais (DA-10) | Padrão de segredo ainda desconhecido: limite declarado |
| SSD perdido | Cifragem obrigatória dos dados reais e backups | — |
| Riscos remotos (R-04 a R-09) | Continuam bloqueando qualquer exposição remota | — |

## 5. Fora de escopo (Q62)
Orquestração autônoma, execução arbitrária de comandos pelo Hermes, acesso remoto ou hospedagem pública, chat próprio, APIs pagas de IA pelo Hermes, escrita direta no GitHub ou no Notion, cliente Notion próprio, treinamento de modelos, marketplace, gestão financeira do consumo de IA.

## 6. Decisões de engenharia (não são decisões de produto)
Propostas pela engenharia, com base nos testes de viabilidade S1–S3, e consolidadas por ADR só depois da homologação indicada:

| Tema | Proposta | Evidência | Consolidação |
|---|---|---|---|
| Transporte MCP | Adaptador **stdio** fino, sem acesso ao banco, que fala HTTP loopback com a API `agents/v1` | S1: 23/23 cenários; handshake real com o Codex | ADR-V05-002, depois da homologação do Claude Code (B3) |
| Credencial no cliente | Token por máquina protegido pelo DPAPI (CurrentUser) no Windows; variável de ambiente só como alternativa homologada | S2: o arquivo protegido não contém o token; leitura ~1 s | ADR-V05-005, depois de D09 (duas máquinas) |
| Cifragem de backup | AES-256-GCM com chave derivada por scrypt (`node:crypto`, sem dependência) | S2: integridade preservada, adulteração e frase errada detectadas | ADR-V05-005, depois de D09 |
| Cifragem do volume com dados reais | Candidatos: VeraCrypt (gratuito) ou equivalente. O BitLocker To Go não está entre as edições da Microsoft que o habilitam (Home ausente; inferência a confirmar) | S2 e documentação Microsoft | ADR-V05-005, depois da homologação (DA-05) |
| Heartbeat | O adaptador sinaliza enquanto o processo do cliente está vivo; presença "desconhecida" depois de 5 min sem sinal (configurável) | proposta | B2/B3 |
| Fila | 100 itens ou 1 MiB por credencial; item com `opId`, base e credencial de origem | S1 | B3 |
| Retenção | Prazos por categoria propostos no B4; nunca para histórico de atos | proposta | B4, aprovação humana |
| Esquema | Estado v3 (AgentRun e referência de agente); banco com migrações novas a partir da 4, sem editar as publicadas | S3 | B2 |

## 7. Documentos substituídos ou superados
Detalhes no [[ADRS-V05|ADR-V05-004]]. Nada é apagado: cada documento recebe uma nota de substituição no B0.

- **ADR-LOCAL-FIRST-001:** superado em parte. O Local First do núcleo continua vigente. Ficam substituídos o papel "memória estratégica" do Notion e a condição "a API do Notion depois de persistência e autenticação".
- **STRATEGIC_KNOWLEDGE_POLICY:** superada pelo ADR-V05-004.
- **DATA_MODEL:** a linha "Notion (memória estratégica)" é atualizada.
- **ROADMAP:** as linhas 6, 9 e 21 são atualizadas.
- **NOTION_INTEGRATION.md e `docs/HANDOFF_V03.md`:** a estratégia `RealNotionProvider`/`syncDocument` fica superada. O contrato `NotionProvider` em `server/notion/provider.mjs` passa a obsoleto (o mock é mantido como demonstração até o B4).
- **Candidatos 1 a 8 do pacote original de ADRs:** consolidados em ADR-V05-002 a 005, conforme o mapeamento em [[ADRS-V05|V05_ADRS.md]].

## 8. Aceite
Ver [[ACCEPT-V05|critérios]], [[AGENT-INT-ARCH|arquitetura]], [[PLAN-V05|plano definitivo]], [[ADRS-V05|ADRs]] e [[INTERVIEW_V05|entrevista]]. A Q61 é mantida integralmente (DA-09). Nenhum estado de implementação ou homologação da v0.5 é declarado neste PRD.

---

## Anexo A — Matriz de rastreabilidade

**Legenda dos ADRs:**
- 001 = ADR-V05-001 (Default Deny, vigente);
- 002 = Integração de agentes;
- 003 = Identidade e supervisão;
- 004 = Fontes de verdade;
- 005 = Portabilidade e segredos;
- V04-xxx = ADRs vigentes da v0.4.

**Critérios:** D01–D17 e EXT-01–EXT-05. **Blocos:** B0–B7.

| Origem | Tema | Requisito | ADR | Critério | Bloco |
|---|---|---|---|---|---|
| Q01 | Natureza | §1, §5 | 002 | D15 | B0 |
| Q02 | Clientes | §1, RF-03 | 002 | D02 | B3, B6 |
| Q03 | Implantação | RF-01, §4.3 | 002, 005, V04-006 | D09 | B2, B6 |
| Q04 | Unidade de trabalho | RF-06 | 002 | D05 | B2 |
| Q05 | Planejamento | RF-05, §2 | 002 | D04, D05 | B3, B4 |
| Q06 | Indisponibilidade | RF-07 | 002 | D10 | B3 |
| Q07 | Piloto | RF-14 | — | D11 | B7 |
| Q08 | Portabilidade | RF-01 | 005 | D09 | B2, B6 |
| Q09 | Identidade | RF-02 | 003 | D04 | B2 |
| Q10 | Projetos | RF-02 | 003, V04-007 | D04 | B2 |
| Q11 | Credenciais | RF-02 | 003 | D04 | B2 |
| Q12 | Validade | RF-02 | 003 | D04 | B2 |
| Q13 | Perfis | §2, RF-02 | 003 | D04 | B2 |
| Q14 | Contexto (revisada) | §2, RF-08, RF-09 | 003, 004 | D04, D07 | B2, B4 |
| Q15 | Revisão | §2 | 003 | D13 | B4, B6 |
| Q16 | Interface | RF-03 | 002 | D03 | B3 |
| Q17 | Configuração | RF-03 | 002 | D02, D03 | B3 |
| Q18 | Leitura | RF-04 | 002, 003 | D03 | B3 |
| Q19 | Escrita | RF-05 | 001, 002 | D01, D03 | B1, B3 |
| Q20 | Protocolo | RF-03 | 002 | D03, D15 | B0, B3 |
| Q21 | Externos | RF-14, RF-16 | 004 | D02, D15 | B3, B4 |
| Q22 | Versões | RF-03 | 002 | D03 | B3 |
| Q23 | Hierarquia | §2 | 003 | D04 | B2 |
| Q24 | Concorrência | RF-06 | 002, V04-003 | D05 | B2 |
| Q25 | Sessão | RF-06 | 002 | D05 | B2 |
| Q26 | Presença | RF-06 | 002 | D05 | B2, B3 |
| Q27 | Intervenção | RF-09, §2 | 003 | D05, D07 | B4 |
| Q28 | Retomada | RF-06 | 002 | D05 | B2 |
| Q29 | Registro | RF-06 | 002 | D05 | B2 |
| Q30 | Memória | RF-08 | 004 | D06 | B4 |
| Q31 | Diário | RF-08 | 004 | D06 | B2, B4 |
| Q32 | Curadoria | RF-08 | 004 | D06 | B4 |
| Q33 | Skills | RF-08 | 004 | D06 | B4 |
| Q34 | Transversalidade | RF-08 | 004, V04-007 | D06, D12 | B4 |
| Q35 | Context Builder | RF-09 | 004 | D07 | B4 |
| Q36 | Atualidade | RF-09 | 004 | D07 | B4 |
| Q37 | Retenção | RF-08 | 004, V04-008 | D06 | B4 |
| Q38 | Evidências | RF-10 | — | D05, D12 | B4 |
| Q39 | Verificação | RF-10 | — | D13 | B4 |
| Q40 | Aprovação | RF-11 | — | D14 | B4 |
| Q41 | Revisão | RF-11 | — | D13 | B4, B6 |
| Q42 | Achados | RF-11 | — | D13 | B4 |
| Q43 | Risco | RF-11 | — | D14 | B4 |
| Q44 | Gates | RF-11 | — | D14 | B4 |
| Q45 | Supervisão | RF-11, §2 | 003 | D05 | B4 |
| Q46 | Central | RF-12 | — | D08 | B5 |
| Q47 | Dados | RF-12 | — | D08 | B5 |
| Q48 | Hierarquia (UI) | RF-12 | — | D08 | B5 |
| Q49 | Atenção | RF-12 | — | D08 | B5 |
| Q50 | Explicação | RF-12 | — | D08 | B5 |
| Q51 | Comunicação | RF-13 | — | D08 | B5 |
| Q52 | Memória (UI) | RF-13 | 004 | D06, D08 | B5 |
| Q53 | Alertas | RF-13 | — | D08 | B5 |
| Q54 | Indicadores | RF-13 | — | D08 | B5 |
| Q55 | Riscos | §4.1, §4.5 | 001, 003 | D01, D12, D14 | B1 |
| Q56 | Confiança | §4.2 | 002, 004 | D12 | B4 |
| Q57 | SSD | RF-01, §4.3 | 005, V04-008 | D09 | B2, B6 |
| Q58 | Testes | matriz Q58 | 001 | D12 | B1–B6 |
| Q59 | Auditoria | §3 governança | — | D13 | B6 |
| Q60 | Piloto progressivo | RF-14 | — | D11 | B7 |
| Q61 | DoD | §8 | — | D01–D17 | B6, B7 |
| Q62 | Fora do escopo | §5 | 002 | D15 | todos |
| Q63 | Ferramentas externas | RF-15 | 004 | D02, EXT-01, EXT-03 | B3, B7 |
| Q64 | Documentação formal | RF-16 | 004 | D15, EXT-05 | B0, B4 |
| Q65 | Segundo cérebro | RF-16 | 004 | D06, EXT-02 | B4 |
| Q66 | Capacidades | RF-15 | 004 | EXT-03, EXT-04 | B3 |
| DA-01 | Fronteira = projeto | §2, RF-04, RF-09 | 003 | D04, D07 | B2, B3 |
| DA-02 | Saída por categoria | RF-17, §4.2 | 002 | D11, D12 | B3, B7 |
| DA-03 | Bloqueadores e sem desvio por origem | §4.1 | 001 | D01, D14 | B1, B2 |
| DA-04 | Várias credenciais | RF-02 | 003 | D04 | B2 |
| DA-05 | Cifragem obrigatória | RF-01, §4.3 | 005 | D09, D11 | B2, B6 |
| DA-06 | Q33/Q37 confirmadas | RF-08 | 004 | D06 | B4 |
| DA-07 | Exceção do Hermes | RF-16 | 004 | D15 | B0 |
| DA-08 | Pré-condição do B6 | §8 | — | D02, D09, D11 | B6 |
| DA-09 | Q61 integral | §8 | — | D02 | B6, B7 |
| DA-10 | R-10 antes de dados reais | RF-17, §4.5 | 002 | D11, D12, D14 | B3, B7 |

Sem órfãos: cada Q e cada DA tem requisito, critério e bloco. As questões sem ADR (Q38–Q54, Q59–Q61) são requisitos sem alternativa de custo relevante e ficam só no PRD, conforme a regra do próprio pacote.
