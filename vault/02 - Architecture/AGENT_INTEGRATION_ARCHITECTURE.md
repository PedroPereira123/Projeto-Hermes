---
id: AGENT-INT-ARCH
title: "Arquitetura de integração de agentes (v0.5)"
type: architecture
status: proposed
related_documents: [PRD-V05, ADRS-V05, AUTH-ARCH, CONCURRENCY-ARCH, BRIDGE-ARCH, PERSISTENCE-ARCH]
authors: [claude]
created: 2026-12-01
---

# Arquitetura — Agent Integration v0.5

**Estado:** desenho revisado após a auditoria documental e os testes de viabilidade S1–S3. Ainda não implementado.

**Base:**
- ADR-V05-001 (vigente, prevalece);
- ADR-V05-002 a 005 ([[ADRS-V05|V05_ADRS.md]]);
- ADR-V04-002/003/005/006/007/008;
- ADR-LOCAL-FIRST-001, superado em parte pelo ADR-V05-004.

**Repositório de referência:** `main` = `9d497f2`, tag `v0.4.0` em `cdbff56`.

## Visão lógica

```mermaid
flowchart TD
 H[Humano autorizado] --> UI[Interface Hermes / Atlas]
 C[Claude Code / Codex] -- stdio --> AD[Adaptador MCP hermes-mcp/1]
 AD -- lê credencial da máquina --> KS[(Armazenamento protegido do SO)]
 AD -- fila durável local --> Q[(Fila do adaptador)]
 AD -- HTTP loopback, Bearer --> A[API agents/v1]
 UI -- cookie de sessão --> CORE[Hermes Core]
 A --> CORE
 CORE --> AUTH[Identidade / Default Deny / escopo / categorias / gates]
 AUTH --> STORE[(SQLite cifrado em repouso no piloto)]
 AUTH --> GH[GitHub: somente leitura]
 AUTH --> V[Vault e Git: somente leitura]
 V -. referências .-> N[Notion: documentação formal]
 C -. ferramentas externas próprias e autorizadas .-> GH
 C -. MCP/conector próprio autorizado .-> N
 C -. edição local autorizada .-> V
 C == contexto entregue segue para ==> P[Provedor do modelo]
```

A seta para o provedor do modelo é deliberada. Todo conteúdo que o Hermes entrega ao cliente sai da máquina. Por isso a saída é governada por categoria (RF-17, DA-02).

## Componentes e fronteiras

| Componente | Responsabilidade | Não faz |
|---|---|---|
| Adaptador MCP (stdio, Node, sem dependência paga) | Traduz MCP em comandos `agents/v1`; lê a credencial protegida; fila durável; heartbeat enquanto o cliente vive | Não acessa banco nem arquivos protegidos; não decide autorização; não guarda segredo em claro no disco |
| API `agents/v1` | Autentica por Bearer; recusa cookie, `Origin` de navegador e `Host` estranho; valida payload, versão e idempotência | Não aceita `changes` genéricos nem entrega o estado integral |
| Núcleo | Autorização (tabela única), autoria do servidor, transações, eventos, manifesto, categorias | Não escreve em GitHub, Notion ou no conteúdo do vault |
| Interface | Administração humana, aprovações, Agent Center | Não é fronteira de segurança |

**Regras transversais**
- Toda operação MCP e de interface passa pelas regras do núcleo; as permissões não são duplicadas no adaptador.
- O processo local usa só loopback. Não há necessidade de chave de modelo para o Hermes.
- Um processo com acesso direto ao disco, ou às ferramentas externas, pode contornar os limites da aplicação. O sistema operacional, as credenciais e os escopos desses clientes são protegidos à parte.

## Identidade, credenciais e escopo (ADR-V05-003)

**Separação de conceitos**
- identidade (uma por agente);
- credencial (várias por identidade, uma por máquina ou instalação);
- perfil funcional;
- associação por projeto (papel `agent` + supervisor opcional);
- sessão (AgentRun).

**Credencial**
- Opaca, de alta entropia, com prefixo identificável (`hag_`); hash no servidor.
- Expiração padrão de 30 dias, configurável; revogação individual.
- Mostrada uma única vez na emissão; nunca aparece em log, exportação ou repositório.
- Só o proprietário emite, renova e revoga.

**Escopo**
- A fronteira de confidencialidade é o **projeto** (DA-01). Inexistente e não autorizado respondem igual.
- Dentro do projeto, o pacote do executor é direcionamento; consultas fora dele e ampliações ficam registradas.
- Fontes restritas, raízes sensíveis e categorias de dados dependem de autorização explícita por associação.

## Contrato lógico de integração

Os nomes são ilustrativos; as rotas finais saem no B3. As ferramentas MCP são agrupadas, com `readOnlyHint` nas de leitura, para que os clientes apliquem a política de aprovação por tipo.

| Classe | Operações semânticas | Controle |
|---|---|---|
| Descoberta | versão, capacidades, credencial em uso, situação da conexão | Credencial válida |
| Consulta | listar projetos, atividades e dependências; estado e próxima ação; histórico, decisões, aprovações | Associação |
| Contexto | pacote, documento, skill ou handoff autorizado; comparação Git; manifesto e mudanças | Fonte e categoria autorizadas, orçamento, sanitização, marcação de dado não confiável |
| Sessão | iniciar, atualizar, pausar ou encerrar a sessão própria; heartbeat; checkpoint e handoff | Identidade autenticada, dono, transição permitida |
| Declaração | evidência, dificuldade, descoberta, bloqueio, resultado técnico | Autor do servidor; só acréscimo onde aplicável; nunca promovida a verificada |
| Solicitação | proposta de atividade ou decisão, pedido de revisão ou aceite, ampliação de contexto | Não altera o plano nem concede permissão |
| Supervisão | orientação, intervenção, curadoria candidata, validação técnica | Relação de supervisão na associação; registros próprios; sem aprovação formal |

**Validação dos comandos**
- Toda escrita é comando semântico com validação de payload, identidade, projeto, permissões, versão, estado, idempotência (`opId`) e limites.
- A transação é persistente, e a resposta traz resultado e proveniência.
- O autor vem do ato autenticado; campos como `by` ou `author` vindos do cliente são ignorados.
- A data declarada pelo cliente e a data recebida pelo servidor são registradas separadamente.

**Erros tipados:**
- `unauthenticated`, `revoked`, `expired`;
- `not_found` (também para projeto não autorizado);
- `forbidden`, `conflict`, `incompatible_version`, `queue_full`, `core_unavailable`, `credential_unavailable`.

## Modelo de domínio (extensões; tabelas finais no B2)

Reaproveitar WorkNode, AgentRun, Evidence, ApprovalRequest, Decision, ActivityEvent, critérios, dependências e Context Builder.

| Entidade | Campos principais | Observação |
|---|---|---|
| AgentCredential (só no banco) | id, agente, rótulo da máquina ou instalação, hash, criada, expira, revogada, último uso | Várias por agente (DA-04) |
| Associação de agente | projeto, agente, papel `agent`, perfil, supervisor (opcional), fontes e categorias autorizadas | Sem ciclos de supervisão |
| AgentRun | id, agente (derivado), projeto, atividade opcional, objetivo, manifesto, predecessor, estado, presença observada, eventos, referências, handoff | Selo só quando encerrada |
| Registro de supervisão | supervisor, alvo, tipo (orientação, intervenção, curadoria, validação técnica), motivo, escopo adicional, resultado, datas | Nunca edita o alvo |
| Learning Log | id, execução, problema, contexto, tentativa, resultado, solução, referências, estado de curadoria, destino consolidado | — |
| Finding | id, projeto/atividade, gravidade, descrição, evidências, responsável, situação, reauditoria | Sem Issue obrigatória |
| Capacidade externa | agente/projeto, tipo (Notion, GitHub, vault), finalidade, referência, escopo declarado, disponibilidade declarada ou observada, data, evidência | Sem token externo |
| Documento por referência | fonte, ref (ID/URL), categoria, `observedAt`, `declaredBy`, declarado ou verificado | Sem `content` canônico |
| Manifesto | fontes, versões, commit/ref, data, escopo, seleção, omissões, categorias servidas e negadas | Registra a saída |

### Estados do AgentRun

| De \ Para | em execução | aguardando aprovação | aguardando supervisão | pausada | interrompida | encerrada |
|---|---|---|---|---|---|---|
| em execução | — | agente | agente | agente | agente ou humano | agente |
| aguardando aprovação | agente | — | — | agente | agente ou humano | agente |
| aguardando supervisão | agente | — | — | agente | agente ou humano | agente |
| pausada | agente | — | — | — | agente ou humano | agente |
| interrompida | — | — | — | — | — | agente ou humano |
| encerrada | selada | | | | | |

- "Agente" é o dono da sessão, autenticado. "Humano" é quem tem `canApprove` no projeto.
- O supervisor não muda o estado da sessão alheia: pede, por registro de supervisão.
- A ausência de heartbeat altera a presença, nunca o estado.
- A retomada é um novo AgentRun com `predecessor`.
- **Migração:** `started` → em execução; `interrupted` → interrompida; `finished` → encerrada.

`agentState` (que hoje supõe no máximo uma execução aberta por agente e projeto) passa a agregar N sessões. A penalidade "Agente com outra execução aberta" em `nextActions` vira um alerta de sobreposição, sem bloquear.

## Hermes indisponível e concorrência

**Significado de "offline".** Na v0.5, "offline" significa **Hermes indisponível** (servidor parado ou SSD desconectado). Notion ou rede indisponíveis são tratados no EXT-04.

**Continuidade**
- O trabalho externo só continua dentro da autorização já concedida.
- A fila durável fica no adaptador e é limitada por credencial (proposta inicial: 100 itens ou 1 MiB).
- Cada item leva `opId`, base de versão e a credencial de origem, e nunca é reenviado com autoridade diferente.

**Ao reconectar**
- O núcleo revalida identidade, revogação, expiração, associação e estado.
- Duplicatas são idempotentes.
- Conflito é explícito, nunca "último a gravar".
- Item recusado vira rejeição registrada.

**Proibido.** A fila nunca serve para contornar aprovação, e uma ação rejeitada nunca é registrada como aceita.

**Heartbeat.** Enquanto o processo do cliente está vivo, o adaptador sinaliza a sessão ativa. Depois de 5 min sem sinal (configurável), a presença passa a "desconhecida", e a sessão não é encerrada.

**Reaproveitamento.** `epoch`, `opId` e o controle de versão por registro da v0.4 são reaproveitados. R-12 (registro excluído em paralelo devolve 403) passa a ser conflito no B2.

## Conhecimento e confiança

**Fluxo:** contexto selecionado → execução → Learning Log → curadoria do supervisor → conhecimento candidato → aprovação quando exigida → gravação por ferramenta externa autorizada → referência e reindexação pelo Hermes.

- **Fontes:** o vault é a memória operacional; o Notion é a fonte primária da documentação formal, sem sincronização de conteúdo; a biblioteca institucional é um projeto próprio, sanitizado e aprovado.
- **Skills** são orientações versionadas, não autorização.
- **Conteúdo externo** é tratado como dado: todo trecho servido leva proveniência e marcação. O servidor não executa comandos e não permite alterar políticas por conteúdo de fontes.
- **Injeção:** testar injeção e limite de escopo, inclusive depois da ingestão de conhecimento e com notas escritas por um agente e servidas a outro.
- **Limites:** redação de segredos e limites de leitura não são garantia total; não autorizar raízes sensíveis desnecessárias. R-10 é tratado no B3, antes de qualquer dado real servido a agentes (DA-10): redação do conteúdo servido, modo estrito nas fontes servidas e negação por categoria.

## Capacidades externas e referências (Q63–Q66)

**Registro da capacidade**
- Associação agente/projeto ↔ capacidade, com finalidade, referência da fonte, escopo declarado, disponibilidade declarada ou observada, data, evidência e última operação reportada.
- Sem tokens OAuth nem segredos dos conectores.
- O registro interno não concede nem revoga privilégios externos. A revogação externa é feita no serviço ou no cliente.
- O Default Deny protege o núcleo, não as ferramentas externas.

**Fluxo Notion**
1. O Hermes devolve a referência e o contexto mínimo.
2. O cliente consulta o próprio conector autorizado.
3. O agente reporta origem e última edição quando disponível.
4. O supervisor valida as alterações propostas.
5. O agente autorizado relê, edita e verifica.
6. O Hermes registra referência e evidência declarada, sem espelhar o documento.

Sem API própria do Notion (ADR-V05-004).

**Fluxo vault**
1. O agente lê e escreve Markdown na raiz autorizada.
2. O supervisor consolida.
3. O Hermes reindexa em leitura e preserva proveniência e commit/ref.

Antes do piloto com escrita no vault, a leitura do Hermes recusa arquivos com `nlink > 1` e reconfere o caminho real (R-02, DA-03).

## Portabilidade e exposição (ADR-V05-005)

**Caminhos e instância**
- `ATLAS_DATA_DIR` e as raízes de memória ficam relativas ao SSD ou resolvidas por perfil de máquina. Hoje `ATLAS_MEMORY_BINDINGS` exige caminho absoluto: muda no B2.
- Trava de instância escritora; desligamento completo antes da remoção.
- Backup cifrado, em dispositivo separado, restaurado com o servidor parado.
- Nunca copiar um SQLite aberto.

**Segredos**
- A credencial do agente é protegida por máquina: DPAPI no Windows.
- A chave do núcleo da ponte sai do banco e dos backups antes de qualquer uso da ponte por agentes.
- Dados reais do piloto ficam cifrados em repouso; a tecnologia é escolhida depois de D09.

**Exposição.** A VPS é uma evolução separada; nenhum túnel agora.

## Pontos do código atual que mudam (inventário da auditoria)

| Local | Situação atual | Mudança | Bloco |
|---|---|---|---|
| `server/auth/permissions.mjs` `authorizeChange` | `if (origin !== 'ui') return` | Lista fechada de origens do servidor; o resto passa pela tabela | B1 |
| `permissions.mjs` `SEALED.agentRuns` | Sela tudo que não é `started` | Sela só a sessão encerrada | B1 |
| `permissions.mjs` `guardAgent` | Aceita qualquer `agentRuns` com `next` | Só a sessão própria, com `agent` derivado | B1 |
| `permissions.mjs` (geral) | Regras por bloqueio; 71 de 149 campos sem citação | Tabela única, Default Deny | B1 |
| `server/hermes/api.mjs` | Só cookie; `GET state` integral | Rotas `agents/v1` com Bearer; sem estado integral para agentes | B3 |
| `dist/domain/ops.mjs` `AGENT_STATES`/`agentState` | Mistura agente e sessão; uma execução aberta | Seis estados; agregação de N sessões | B2 |
| `dist/domain/actions.mjs` `nextActions` | Penaliza agente com outra execução | Alerta de sobreposição | B2 |
| `dist/model.mjs` `agents` | Catálogo estático referenciado por índice | Semente demonstrativa; dados reais por identidade | B2 |
| `server/memory/local.mjs` | Sem verificação de `nlink` | Recusar `nlink > 1` | B2 |
| `server/memory/api.mjs` | Exige caminho absoluto; cria a estrutura do vault | Caminhos portáveis; criação só por ação explícita do proprietário | B2, B4 |
| `server/notion/provider.mjs` | Contrato `syncDocument` (cópia) | Obsoleto; documento por referência | B4 |
| `PROJECT_MANAGEMENT.md` | Sem versão; regra 2 exige Issue | Protocolo v1; Issue quando houver | B0 |
