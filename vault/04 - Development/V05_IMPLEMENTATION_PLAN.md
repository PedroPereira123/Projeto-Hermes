---
id: PLAN-V05
title: "Plano definitivo de implementação da v0.5"
type: plan
status: active
related_documents: [PRD-V05, ACCEPT-V05, BACKLOG-V05, PLAN-V05-B1, HOMOLOG-V05, CP-V05-B0]
authors: [claude]
created: 2026-12-01
---

# Plano definitivo de implementação — Hermes v0.5

**Estado:** definitivo quanto à sequência, aos gates e ao conteúdo dos blocos. **Não autoriza o início.** Cada bloco começa só com autorização explícita do proprietário. A `main` é preservada; merge e tag só por decisão humana.

**Base:** `main` = `9d497f2`, tag `v0.4.0` em `cdbff56`, CI 6/6, homologação local reconfirmada em 2026-12-01. REM-004 aberto. Os testes de viabilidade S1–S3 foram concluídos em sandbox (ver [[DOC-AUDIT-V05|parecer]]).

## Regras de execução (valem para todos os blocos)

**Branches e Issues**
- B0 em `docs/v0.5-especificacao`; B1–B7 em `feature/v0.5-agent-integration`, a partir da `main`.
- **Uma Issue por bloco** (oito no total), sem sub-issue por achado ou requisito. Um bloco só é subdividido se passar de um PR revisável.

**Disciplina de testes**
- O teste vem antes da correção.
- `npm test` e `npm run test:browser` a cada entrega; CI completo (Linux e Windows, Node 22.13, 24 e 26) antes de cada gate.

**Mudanças de forma, banco e documentação**
- Mudança de forma do estado: migração em `dist/domain/store.mjs` (v2 → v3).
- Mudança de banco: nova migração em `server/persistence/schema.mjs`, a partir da 4, sem editar as publicadas.
- Coleção ou campo novo: linha na tabela Default Deny.
- `.md` da raiz alterado: cópia em `dist/manual/`.

**Rastro de cada bloco**
- Cada bloco produz checkpoint, evidências, riscos e handoff no vault.
- O bloco seguinte começa a partir de `docs/EXECUTION_CHECKPOINT.md`.

**Limites permanentes**
- Nenhuma credencial real antes do G1.
- Nenhum dado real antes do G3.
- Nenhuma exposição remota.
- Nenhuma escrita do Hermes em GitHub ou Notion.
- Nenhuma dependência paga.

## Sequência e gates

```
B0 ─▶ G0 ─▶ B1 ─▶ G1 ─▶ B2 ─▶ B3 ─▶ G2 ─▶ B4 ─▶ B5 ─▶ B6 ─▶ G3 ─▶ B7 ─▶ G4
                         (B2 começa com credenciais de sandbox antes do G1, sem escrita por agente real)
```

| Gate | Condição de passagem | Pendências já registradas neste gate | Quem decide |
|---|---|---|---|
| G0 | Especificação revisada aceita; ADRs 002–005 e notas de substituição registradas em branch; protocolo v1 | Revisão e merge do PR do B0 | Proprietário |
| G1 | Gate G1 completo (critérios de aceite, itens 1 a 9); revisão independente da tabela. Ao fim do B1 só cabe "G1 parcial: núcleo"; a aprovação integral exige as comprovações que dependem do B3 ([[PLAN-V05-B1]], E4) | Revisor independente: **Codex** (decisão do proprietário) | Proprietário, com parecer independente |
| G2 | Integração local segura: B2 e B3 entregues; D03, D04, D05 e D10 com evidência; homologação **real** de leitura dos dois clientes contra a sandbox | **Autenticação dos clientes:** Claude Code CLI autenticado e servidor aprovado pelo proprietário; política de aprovação de ferramentas do Codex configurada pelo proprietário. Hoje: homologação parcial ([[HOMOLOG-V05]]) | Proprietário |
| G3 | Gate do piloto (itens 1 a 6); D08, D09, D12 e D13 com evidência; DA-08 confirmada | **Portabilidade:** duas máquinas físicas e letras de unidade diferentes. **Cifragem:** tecnologia de volume escolhida e homologada (BitLocker To Go indisponível na edição Home; candidato VeraCrypt), guarda da frase de recuperação definida. **Conectores:** Notion próprio no Claude Code e no Codex (EXT-01). **R-10** tratado (DA-10). **R-02** tratado | Proprietário |
| G4 | D01–D17 aprovados; merge, CI na `main`, homologação local final, tag | REM-004 resolvido ou aceito formalmente (D14) | Proprietário |

Os gates usam as estruturas de aprovação existentes. Não há mecanismo paralelo. A situação de cada pendência (viabilidade técnica, homologação parcial, homologação real concluída) é mantida em [[HOMOLOG-V05]].

---

## B0 — Baseline documental (sem código funcional)

**Situação:** executado na branch `docs/v0.5-especificacao` em 2026-12-01 ([[CP-V05-B0]]). Aguarda revisão e merge do proprietário (G0).

**Entrada:** autorização do proprietário para a branch de documentação (concedida em 2026-12-01).

**Entregas:**
1. Importar a especificação revisada para o repositório, em `vault/` (requisitos, decisões, handoff), com índice atualizado.
2. Registrar os ADR-V05-002 a 005 e a nota de aplicação ao ADR-V05-001, sem alterar a decisão.
3. Notas de substituição, sem apagar texto, em:
   - ADR-LOCAL-FIRST-001 (`superseded-in-part`);
   - STRATEGIC_KNOWLEDGE_POLICY;
   - NOTION_INTEGRATION.md;
   - `docs/HANDOFF_V03.md`;
   - DATA_MODEL;
   - ROADMAP (linhas 6, 9 e 21).
4. RISKS-V04: nova coluna "agentes" com a classificação DA-03, mantendo as linhas originais.
5. `PROJECT_MANAGEMENT.md` v1: cabeçalho de versão; regra 2 aplicável "quando houver Issue"; regras críticas no servidor; anexos por projeto. Copiar para `dist/manual/`.
6. Registrar a exceção DA-07 (PRD do Hermes no repositório).
7. Checkpoint com a baseline: inventário S3, `npm test` 303/301/2, navegador 37/37.

**Saída:** PR de documentação revisado e mesclado pelo proprietário. **G0.**

## B1 — Default Deny e remediação local (gate G1)

**Entrada:** G0.

**Testes primeiro:**
- completude contra esquema declarado;
- pares permitido/negado gerados da tabela;
- origem diferente de `ui`;
- agente sem `changes`;
- propriedade de AgentRun;
- autoria forjada.

Todos falham antes da mudança.

**Entregas:**
1. Esquema declarado de todas as coleções. São 16; S3 mediu 149 campos de primeiro nível na semente e 3 coleções vazias.
2. Tabela única e declarativa (coleção, campo, transição → papel mínimo, condição de selo, condição de supervisão), separada do código de verificação. Transições a partir dos enums do domínio.
3. Substituir `if (origin !== 'ui') return` por lista fechada de origens do servidor (DA-03).
4. Históricos de atos e eventos de natureza do servidor escritos só pelo servidor (R-03).
5. AgentRun: `agent` derivado da conta; o agente só altera a própria sessão; selo só para a encerrada (R-13, A-05).
6. Fluxos legítimos que dependiam do padrão permissivo (`docs`, `links`, `presets`, verificação simulada) declarados na tabela.
7. Conjunto de mutações: uma por regra e a lista de origens. Tempo esgotado não conta.
8. Revisão independente da tabela, de preferência pelo Codex ou por humano, com as limitações registradas.

**Saída:** R-01, R-03 e R-13 fechados com teste; regressão v0.4 intacta. **G1.**

## B2 — Agent Core e modo portátil

**Entrada:** G1 para o que envolver escrita de agente. O modelo e as migrações podem começar antes, com sandbox.

**Entregas:**
1. **Identidade e credenciais.** Tabela de credenciais (várias por agente, DA-04): emissão pelo proprietário com exibição única, hash, expiração configurável (30 dias), revogação individual, último uso.
2. **Associação.** Associação por projeto com perfil e supervisor opcional, sem ciclos. Registros de supervisão como entidade própria.
3. **AgentRun.** Seis estados e as transições da arquitetura; presença independente; predecessor; Learning Log preliminar.
4. **Migrações:**
   - estado v3: estados antigos e `agent` → identidade;
   - catálogo `dist/model.mjs` isolado como demonstração;
   - banco: migração 4+;
   - testes sobre um banco v0.4 existente (lição do IND-V04-004).
5. **Ajustes de concorrência e conta:** `agentState` para N sessões; `nextActions` com alerta em vez de penalidade; R-12 como conflito; R-11 com confirmação explícita.
6. **Modo portátil:** `ATLAS_DATA_DIR` e raízes de memória relativas ou por perfil de máquina; trava de instância escritora; verificação de Node e Git; desligamento seguro.
7. **R-02:** a leitura recusa `nlink > 1` e reconfere o caminho real.
8. **Backup cifrado** (AES-256-GCM + scrypt, `node:crypto`), com restauração parada e teste de adulteração. A cifragem de volume fica pendente da homologação (DA-05).

**Saída:** D04 e D05 com evidência em sandbox; migrações testadas com dados existentes.

## B3 — API `agents/v1` e adaptador MCP stdio

**Entrada:** G1, para escrita.

**Entregas:**
1. Rotas `agents/v1`: Bearer obrigatório; cookie, `Origin` de navegador e `Host` estranho recusados; descoberta de versão e capacidades; erros tipados; sem estado integral.
2. Comandos semânticos das classes da arquitetura. Leitura primeiro; escrita depois do G1.
3. **Adaptador stdio,** evolução do protótipo S1:
   - credencial por DPAPI com leitura preguiçosa;
   - fila (100 itens ou 1 MiB por credencial), revalidação, retenção por autoridade diferente;
   - `readOnlyHint`;
   - heartbeat.
4. **Manifesto com categorias (DA-02):** categoria não autorizada não é servida, e a negativa é registrada. Marcação de dado não confiável e proveniência em todo conteúdo.
4a. **R-10 (DA-10):**
   - redação unificada aplicada a todo conteúdo servido a agentes, não só às exportações;
   - modo estrito obrigatório nas fontes Git e memória servidas a agentes;
   - testes com segredos conhecidos e com variações.

   O limite residual (padrão desconhecido) fica declarado. Deve estar tratado antes de qualquer dado real (G3).
5. **Registro de capacidades externas** e documentos por referência (sem token externo).
6. **Configuração copiável sem segredo,** com instruções para os dois clientes:
   - Codex: `[mcp_servers.hermes]` com `command`/`args`/`env`; `default_tools_approval_mode = "writes"` recomendado ao proprietário;
   - Claude Code: `.mcp.json` ou escopo local, com aprovação do servidor pelo proprietário.

   O Hermes nunca grava a configuração do cliente.
7. **Homologação real em sandbox (credenciais não reais):** o proprietário autentica e aprova os clientes. Cenários: reinício, timeout (Codex: 10 s na inicialização, 60 s por ferramenta), erro, repetição, revogação.

**Saída:** D03 e D10 com evidência; leitura real dos dois clientes. **G2.**

## B4 — Aprendizagem, revisão e supervisão

**Entradas:** G2.

**Entregas:**
1. Learning Log completo; curadoria do supervisor; promoção para o projeto institucional (sanitizada e aprovada); skills aprovadas por humano e versionadas (DA-06).
2. Retenção configurável com prazos propostos pela engenharia e aprovados pelo proprietário. Nunca expurga histórico de atos nem registros selados; inclui o expurgo de `changes`, `operations` e `security_log` pendente da v0.4.
3. Context Builder: documento por referência, manifesto completo, alertas de desatualização, ampliação auditada.
4. Contrato `NotionProvider`/`syncDocument` removido ou isolado como demonstração; criação da estrutura do vault restrita a ação explícita do proprietário.
5. Validação técnica como registro próprio; Finding; intervenção auditada; risco residual; gates sobre as estruturas existentes.
6. Testes:
   - injeção, inclusive nota de vault escrita por um agente e servida a outro;
   - acesso entre projetos;
   - supervisor que implementou tentando revisar como independente;
   - aprovação de risco e de skill;
   - EXT-02 a EXT-05 em sandbox.

**Saída:** D06 e D07 com evidência.

## B5 — Interface

**Entradas:** G2. Pode correr em paralelo com o B4 depois de fixado o contrato do B3.

**Entregas:**
- Agent Center: árvore e tabela, credenciais por máquina sem segredo, capacidades declaradas ou observadas, presença honesta.
- Configuração de agentes pelo proprietário.
- Central de Aprovações ampliada com pedidos executivos e detalhes técnicos.
- Comunicação estruturada; filtros na Atlas Memory; alertas agrupados; indicadores com fonte, sem ranking.
- Navegação existente preservada.
- Testes de estados vazio, indisponível, desconhecido, erro, conflito, autorização e demonstração versus real.

**Saída:** D08 com evidência.

## B6 — Auditoria e homologação

**Entradas:** B4 e B5; **DA-08 confirmada antes de começar** (duas máquinas, clientes e conectores disponíveis).

**Entregas:**
1. Testes unitários, de integração, regressão, navegador, segurança, mutações, portabilidade, backup, reconciliação e clientes reais (matriz Q58).
2. Auditoria independente da implementação e da eficácia das defesas (fornecedor diferente quando possível, ambiente e testes próprios). Correção e reauditoria.
3. **Portabilidade real em duas máquinas** (D09): letras diferentes, credenciais por máquina, trava, restauração. Escolha e homologação da tecnologia de cifragem de volume (DA-05), consolidada no ADR-V05-005.
4. EXT-01 real nos dois clientes, com página de teste autorizada.
5. REM-004: resolvido ou levado a aceite formal.

**Saída:** D09, D12, D13 e D14 com evidência. **G3.**

## B7 — Piloto Capital SP ERP e release

**Entradas:** G3.

**Entregas:**
1. Vincular somente o repositório, a página ou base Notion formal e o vault operacional autorizados, com categorias de saída registradas (DA-02).
2. Leitura pelos dois clientes; depois, edição de um documento de teste autorizado no Notion e de uma nota operacional no vault; só então, documentação real. Sem migração automática.
3. Atividade real de baixo risco e reversível: sessão, dificuldade, supervisão, evidência, aprovação quando exigida, handoff e continuidade; utilidade medida com fatos.
4. Revisão final de documentação, riscos residuais, relatório de release, checkpoint e handoff (D15).
5. Merge explícito pelo humano; CI na `main`; homologação local pós-merge; tag só com autorização (D16, D17).

Se um critério falhar, a pendência é reportada e a versão não é declarada concluída.

**Saída:** **G4.**

---

## Pendências que dependem do proprietário

As pendências de gate estão na tabela de gates acima e em [[HOMOLOG-V05]]. As demais:

| Quando | Pendência |
|---|---|
| G0 | Revisar e mesclar o PR do B0 (branch `docs/v0.5-especificacao`) |
| Início de cada bloco | Autorização explícita (o B1 é autorizado separadamente) |
| B4 | Aprovar os prazos de retenção propostos |
| B7 | Autorizar categorias de dados além das iniciais, se necessário |

**Backlog:** uma Issue por bloco, redigida em [[BACKLOG-V05]]. As Issues reais no GitHub ainda não foram criadas e dependem de autorização.

## Riscos de execução

| Risco | Mitigação |
|---|---|
| A tabela Default Deny é grande (cerca de 175 entradas de campo mais 60 a 90 de transição, estimadas pelo S3) e as mutações ficam lentas | Gerar casos a partir da tabela; mutações num job de CI separado e obrigatório no gate, não em todo PR |
| Leitura DPAPI lenta (até 4,5 s na primeira chamada) perto do limite de inicialização do Codex (10 s) | Leitura preguiçosa: o `initialize` respondeu em 106 ms no S1 |
| Os clientes mudam a configuração MCP entre versões | O contrato do adaptador é independente; a homologação registra as versões dos clientes |
| BitLocker To Go indisponível na edição Home | Candidato VeraCrypt; decisão só depois de D09 |
| Mesmo fornecedor na auditoria | Codex ou humano para a revisão do G1 e para a auditoria do B6 |
