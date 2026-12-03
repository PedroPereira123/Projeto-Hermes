---
id: PLAN-V05-EOM
title: "Primeira entrega operacional mínima do Hermes (EOM-1): priorização P0/P1/P2"
type: plan
status: proposed
authors: [claude]
created: 2026-12-03
base_commit: e65a82eb45c80a320c38f8bac752f479169c4597
related_documents: [PLAN-V05, PLAN-V05-B3, CONTRACTS-V05-B3, ACCEPT-V05, ACCEPT-V05-B3, BACKLOG-V05, CLOSE-V05-B2, HOMOLOG-V05, RISKS-V05-B3]
---

# Primeira entrega operacional mínima (EOM-1)

> **Situação (2026-12-03):** substituída em parte pela [[PLAN-V05-B3-R1|revisão 1 do B3]] (§0). PG-01, PG-04 e PG-05 foram **retiradas**: valem os gates vigentes, por orientação do proprietário depois da auditoria do Codex (`aa5d61b`). As pendências P2 estão consolidadas em [[PEND-V05]].

**Origem:** diretriz executiva do proprietário (2026-12-03): colocar o Hermes em uso operacional no menor prazo tecnicamente viável, com entrega incremental, classificação P0/P1/P2 e preservação dos gates de segurança, autorização, proteção de dados e integridade.

**Natureza:** proposta de **reordenação e recorte**. Não implementa código, não aprova gate e não altera critério. O que muda gate ou critério obrigatório está separado na §8 e **depende de decisão do proprietário**. Nada aprovado é descartado: o que é postergado vai para o backlog ([[BACKLOG-V05]], seção "Postergado pela EOM-1").

## 1. O que é a EOM-1

O Hermes em uso real, em **uma máquina Windows do proprietário**, no **Capital SP ERP**, com o Claude Code e o Codex conectados por MCP:

- **Leitura:** o agente consulta projeto, atividade, próximas ações, decisões, aprovações, briefing, documentos do vault, handoff e checkpoint.
- **Escrita controlada:** o agente abre e fecha a própria sessão, registra checkpoint, evidência, descoberta, dificuldade, bloqueio e aprendizado, pede revisão e aprovação e faz handoff para outro agente.
- **Humano:** o proprietário emite e revoga credenciais pela CLI, decide aprovações e acompanha tudo na interface Atlas atual.
- **Dados:** só as categorias iniciais já aprovadas (código autorizado, documentação técnica, dados sintéticos), com R-10 tratado e dados num volume cifrado.

A EOM-1 **não é** a conclusão da v0.5. O G4 continua exigindo D01–D17 integralmente. A EOM-1 é uma pré-entrega operacional; o aperfeiçoamento continua em uso.

## 2. Classificação

**Critério.** P0: sem isso, a entrega é insegura, corrompe dados ou não funciona. P1: sem isso, o Hermes não serve ao uso diário mínimo. P2: melhora ou amplia, mas o uso mínimo funciona sem ele.

### 2.1 P0: bloqueadores

| # | Item | Origem | Observação |
|---|---|---|---|
| P0-01 | Fronteira `agents/v1`: só Bearer; cookie, `Origin` de navegador e `Host` estranho recusados; sem `changes` nem estado integral | C-B3-04, G1 itens 2 e 6, R-13 | Núcleo do B3-B |
| P0-02 | Default Deny nas rotas novas: linhas novas da tabela com pares permitido/negado e **uma** campanha de mutação completa | G1 itens 1, 3 a 5 | Só as linhas que a EOM-1 usa (§2.2) |
| P0-03 | Executor de mutações corrigido: timeout não conta como detecção; filtro vazio falha | C-B3-16, reauditoria 4 | Sem isso a campanha não vale como evidência |
| P0-04 | RB2-R08 (credenciais restauradas) | Condição do G1 integral | Versão simplificada proposta (§5, DE-01) |
| P0-05 | Escrita de agente **desligada por padrão**, ligada só por registro do proprietário | C-B3-14 | Inalterado |
| P0-06 | Idempotência da escrita (`opId` × hash × credencial na mesma transação) | C-B3-06 | Evita duplicação em repetição do cliente |
| P0-07 | R-10: redação unificada de todo conteúdo servido, modo `strict` em Git e memória, fonte sem categoria falha fechada | DA-10, G3 item 5 | Pré-requisito de dado real |
| P0-08 | Categorias de saída do Capital SP ERP registradas (só as iniciais) | DA-02, G3 item 3 | Ação do proprietário mais teste de negação |
| P0-09 | Dados e temporários num volume cifrado homologado na máquina de uso; resíduos em claro (RB2-R03, B2-INF-05) contidos nesse volume | DA-05, G3 item 4 | Ver PG-02 (§8) |
| P0-10 | R-02 (hardlink) | G3 item 2 | **Já entregue no B2**; só reconfirmar no gate |
| P0-11 | Credencial do cliente fora de texto claro (DPAPI, com leitura preguiçosa) | ADR-V05-005, S1 | Protótipo S1 reaproveitado |
| P0-12 | Revisão independente (Codex) e aprovação do proprietário antes de credencial real | G1 itens 8 e 9 | Mantido; só o formato muda (PG-03) |

### 2.2 P1: essencial ao uso

| # | Item | Origem | Recorte para a EOM-1 |
|---|---|---|---|
| P1-01 | Descoberta e versões (`discovery`, `whoami`) | D03, C-B3-03 | Erro tipado de incompatibilidade |
| P1-02 | Leitura semântica: projetos, atividade, próximas ações, decisões, aprovações, documento do vault, handoff, checkpoint, sessões próprias | B3-Q15 a Q17 | Sem `branch_comparison` nem `related_runs` |
| P1-03 | Briefing por atividade, composto do que já existe | C-B3-08 | Sem seleção nova (fronteira com o B4) |
| P1-04 | Sessão: `start`, `update`, `transition`, `checkpoint`, `close` | D05 | Sem `heartbeat` |
| P1-05 | Registros: evidência, descoberta, dificuldade, bloqueio, aprendizado (`learningLog` estendido) | B3-Q14, Q30–Q36 | Registro sim; curadoria fica no B4 |
| P1-06 | Pedidos de revisão e de aprovação por agente, sem poder de decisão | C-B3-11, DV-02, B3-Q20 | Linha nova com `agentRequestShape` |
| P1-07 | Handoff entre agentes (`handoffFrom`) | B3-Q38 | Campo único; não transfere permissão |
| P1-08 | Lotes de até 20 operações, resultado por item | B3-Q19 | Inalterado |
| P1-09 | Adaptador MCP stdio com ferramentas de leitura e escrita separadas (`readOnlyHint` verdadeiro) | C-B3-05 | Só as famílias acima |
| P1-10 | Configuração copiável sem segredo para os dois clientes | Plano v0.5, B3 item 6 | — |
| P1-11 | Skill `hermes-workflow` com o roteiro da sessão | B3-Q09 a Q12 | Um `SKILL.md` canônico; empacotamento por cliente só se o formato divergir |
| P1-12 | Projeto informado na configuração do cliente (`HERMES_PROJECT`) | Simplificação de C-B3-08 | A resolução pelo remoto Git vai para P2 |
| P1-13 | RB2-R01 (trava da CLI) e RB2-R02 (abertura em cópias) | Dívidas "antes de uso não descartável" | Correções pequenas, em paralelo |
| P1-14 | Particionamento e retomada da campanha de autorização | RB3-02 | Evita perder a campanha por tempo |

### 2.3 P2: postergado, com registro no backlog

| # | Item | Motivo da postergação | Quando retomar |
|---|---|---|---|
| P2-01 | Fila offline cifrada, área retida e recuperação supervisionada (C-B3-13) e reconciliação completa (D10) | Com o Hermes indisponível, a escrita falha com erro tipado e o cliente repete; a idempotência evita duplicação. Nada se perde no Hermes. | Antes do G2/D10 completo |
| P2-02 | Heartbeat e presença (C-B3-10) | Presença `unknown` já é honesta e nunca encerra a sessão (Q26) | Com o Agent Center (B5) |
| P2-03 | Resolução de projeto pelo remoto Git (`projects.repositories`) | Substituída por P1-12 | Quando houver mais de um projeto em uso |
| P2-04 | Supervisão por agente (escrita de orientação, intervenção, curadoria, validação técnica) | O primeiro uso tem o proprietário como supervisor | B4 |
| P2-05 | Capacidades externas e documentos por referência (C-B3-15) | Notion é lido pelos conectores dos próprios clientes, fora do Hermes | B4 |
| P2-06 | `propose_activity`, `propose_decision`, `request_context_expansion` | O plano oficial é humano (Q05); o agente usa pedido de revisão ou aprovação | Após a EOM-1 |
| P2-07 | Curadoria, promoção institucional, skills aprovadas, retenção, Context Builder adaptativo (B4, D06, D07) | O registro já fica; a curadoria pode ser feita depois sobre ele | B4 |
| P2-08 | Agent Center e Central de Aprovações ampliada (B5, D08) | A CLI emite credenciais; aprovações usam a central atual | B5 |
| P2-09 | Portabilidade em SSD e duas máquinas (D09), DPAPI na segunda máquina | O uso começa numa máquina só | G3-PORT (PG-01) |
| P2-10 | Conectores Notion próprios homologados (EXT-01) | Independentes do Hermes | G3-PORT |
| P2-11 | Campanha de mutação no Windows (RB2-R05; plano do B3 §15.3) | Ressalva de evidência, não de segurança | Antes do G3-PORT |
| P2-12 | Empacotamento versionado da skill, distribuição e homologação ampliada H-01..H-21 | A EOM-1 homologa o roteiro mínimo | Após a EOM-1 |
| P2-13 | `branch_comparison`, `related_runs`, consulta de aprendizados | Conveniência | Após a EOM-1 |
| P2-14 | RB2-R04, R06, R07, R09, R10 | Já classificados como não bloqueantes no encerramento do B2 | Sem prazo |

**Contratos do B3 que continuam válidos.** O plano, os contratos e os critérios do B3 ([[PLAN-V05-B3]]) não são descartados: a EOM-1 implementa o subconjunto acima **conforme esses contratos**. Os critérios AC-B3 que dependem de itens P2 ficam pendentes, não dispensados.

## 3. Caminho crítico

```
[Prop.] integrar PR #19 ──▶ EOM-A servidor (P0-01..07, P1-01..08, P1-13) ──▶ campanha de autorização completa
                                     │                                               │
                                     └──▶ EOM-B adaptador + skill + config ──────────┤
                                          (começa contra o contrato, em paralelo)    ▼
                                                                    revisão do Codex (dirigida) + correções
                                                                                     ▼
[Prop.] aprova G1 integral e G3-OP ──▶ liga a escrita ──▶ homologação real ──▶ USO no Capital SP ERP
```

Elos do caminho crítico, em ordem:
1. Integração do PR #19 pelo proprietário (o CI `47150318965` ainda roda a campanha de autorização).
2. EOM-A: servidor, porque toda a segurança está nele.
3. Campanha completa de autorização sobre a tabela final (cerca de 150 min).
4. Revisão independente do Codex e correções.
5. Aprovação do proprietário: G1 integral mais o gate operacional.
6. Habilitação da escrita e homologação real nos dois clientes.

## 4. Paralelismo

| Frente | Conteúdo | Depende de |
|---|---|---|
| F1 · Servidor (caminho crítico) | P0-01..07, P1-01..08 | #19 integrado |
| F2 · Saneamento | P0-03 (executor), P0-04 (RB2-R08), P1-13 (R01, R02), P1-14 | #19 integrado; arquivos distintos de F1 |
| F3 · Adaptador e skill | P0-11, P1-09..12, contra o contrato C-B3-05 e um servidor falso | Contratos (já escritos) |
| F4 · Proprietário | integrar o #19; decidir as propostas da §8; autenticar o Claude Code e aprovar o servidor; política de aprovação do Codex; criar o volume cifrado; registrar as categorias do Capital SP ERP; criar a Issue | Nada técnico: pode começar já |
| F5 · Revisão | Codex revisa o **delta de segurança** da EOM-1 em vez do plano integral do B3 | Proposta PG-03 |

F1, F2 e F3 podem correr em worktrees separadas, cada uma com um dono por arquivo e um integrador único, como no B2. A tabela de permissões só é alterada em F1, para haver **uma** campanha de mutação.

**Integração:** dois PRs empilhados, em vez de quatro: EOM-A (servidor e saneamento) e EOM-B (adaptador, skill, configuração e documentação), integrados em ordem por fast-forward.

## 5. Decisões de engenharia reversíveis (sem nova entrevista)

| # | Decisão | Fundamento | Reversão |
|---|---|---|---|
| DE-01 | **RB2-R08 simplificado:** a restauração (`restore` e `restore-cifrado`) revoga **todas** as credenciais de agente, encerra as sessões humanas e reaplica as desativações. O proprietário reemite as credenciais depois. A barreira externa (C-B3-02) contra a **cópia manual** do arquivo do banco vai para P2 como risco residual declarado. | Fecha a condição do G1 no caminho suportado, falhando fechado, com uma fração do custo. A cópia manual exige acesso ao sistema de arquivos do proprietário, que já está fora do modelo de ameaça local. | Implementar C-B3-02 depois, sem mudar o contrato da API |
| DE-02 | Projeto por configuração (`HERMES_PROJECT`), não por remoto Git | Evita uma migração, uma coleção nova na tabela e o RB3-14 | P2-03 |
| DE-03 | Sem fila offline: falha tipada e repetição pelo cliente | A idempotência já impede duplicação; elimina C-B3-13, RB3-05 e a campanha Windows da fila | P2-01 |
| DE-04 | Sete ondas reduzidas a três: (1) leitura em sandbox; (2) escrita em sandbox; (3) após o G1 integral e o G3-OP, dados reais com escrita ligada pelo proprietário | As ondas 3 a 6 do plano do B3 eram uma única sequência de gate; a aprovação explícita do proprietário continua antes de qualquer escrita real | Voltar às sete ondas |
| DE-05 | Campanha de mutação só no candidato final da EOM-A e repetida só no delta, se houver correção | Evita repetir campanhas de 150 min | — |

## 6. Riscos residuais da EOM-1

| Risco | Efeito no uso | Tratamento |
|---|---|---|
| Cópia manual de um banco antigo reativa credencial revogada (DE-01) | Só quem tem acesso ao disco do proprietário consegue | Declarado; C-B3-02 em P2; orientação de não copiar o banco à mão |
| Hermes fora do ar durante uma sessão | O agente não registra até o Hermes voltar | Erro tipado; a skill manda repetir; sem perda no Hermes |
| R-10: padrão de segredo desconhecido | Pode vazar para o agente | Categorias e `strict` como defesa principal; limite declarado (inalterado) |
| Uma máquina, sem portabilidade homologada | O SSD portátil não é usado com dados reais | G3-PORT |
| Aprendizados sem curadoria | Acúmulo sem revisão | Registros ficam marcados como candidatos; curadoria no B4 |
| Presença `unknown` | O proprietário não vê o agente "vivo" | Honesto; heartbeat no B5 |
| Sem campanha de mutação no Windows | Ressalva de evidência | Testes regulares no CI Windows; campanha em P2 |
| Credenciais administradas com o servidor parado (RB2-R09) | Atrito operacional | Agent Center no B5 |

Os riscos RB2-R03 e B2-INF-05 ficam contidos pelo volume cifrado (P0-09). Isso não os declara resolvidos: o tratamento de resíduos após interrupção continua sendo condição do G3-PORT.

## 7. Estimativa revisada

**Base:** o ritmo observado nos blocos anteriores. O B1 levou cerca de um dia e meio entre a implementação e a auditoria. O B2 levou cerca de dois dias de implementação e um a dois dias de reauditorias. A variável dominante é o ciclo de auditoria, não a escrita de código.

| Etapa | Estimativa (dias úteis de trabalho efetivo) |
|---|---|
| F4 · decisões, #19, volume cifrado, autenticação dos clientes (em paralelo) | 0,5–1 do proprietário |
| F1 + F2 · EOM-A servidor e saneamento | 3–4 |
| F3 · EOM-B adaptador, skill e configuração (sobreposto a F1) | +1–2 após F1 |
| Campanha completa, revisão do Codex e uma rodada de correção | 2–3 |
| Aprovação, habilitação e homologação real | 0,5–1 |
| **Total até o uso real** | **≈ 7 a 11 dias úteis**, com leitura em sandbox por volta do 5º ou 6º dia |

**Comparação:** pela sequência original (B3 completo → G2 → B4 → B5 → B6 → G3 → B7), o primeiro uso com dados reais ficaria depois do G3. Isso dá uma ordem de **5 a 8 semanas**, mais as dependências físicas (segunda máquina, conectores), que estão fora do controle da engenharia.

**Hipóteses:**
- uma rodada de correção na revisão (o B2 teve quatro);
- o proprietário responde às propostas da §8 em até um dia;
- os limites de uso do ambiente não interrompem as campanhas.

Cada hipótese falha empurra o prazo em um a três dias.

## 8. Propostas que alteram gate ou critério (decisão do proprietário)

Nenhuma é adotada sem a sua decisão. Em todas, **D01–D17 e o G4 continuam integrais**.

| # | Proposta | O que muda | O que **não** muda |
|---|---|---|---|
| PG-01 | Dividir o G3 em **G3-OP**: uma máquina, volume cifrado homologado, categorias iniciais, R-10, R-02, RB2-R01 e R02 tratados; e **G3-PORT**: duas máquinas, SSD, conectores Notion, RB2-R03 e B2-INF-05 após interrupção, D09 | Permite dados reais do Capital SP ERP numa máquina antes da portabilidade | Os itens do G3 original continuam exigidos para o G4 |
| PG-02 | Escolher e homologar a cifragem **antes do D09**, na máquina de uso (candidato: volume VeraCrypt com dados e temporários dentro dele; alternativa: criptografia de dispositivo do Windows, se disponível) | Antecipa a DA-05, que previa a escolha depois do D09 | A homologação em duas máquinas continua no G3-PORT |
| PG-03 | Substituir a revisão integral do plano do B3 por uma revisão **dirigida** do Codex sobre o delta de segurança da EOM-1 (fronteira, tabela, idempotência, R-10, DE-01), mais a auditoria de implementação antes do G1 integral | Reduz uma rodada de auditoria documental | A revisão independente do G1 (item 8) continua obrigatória |
| PG-04 | Antecipar a escrita controlada real para depois do G1 integral e do G3-OP, sem esperar o B4–B6 | Muda a sequência do plano v0.5 | O G2 continua com sua definição; o que dele faltar (fila, D10 completo) fica registrado como pendente |
| PG-05 | Aceitar DE-01 (RB2-R08 simplificado) como tratamento suficiente para o G1 integral, com o resíduo da cópia manual declarado | Troca a barreira C-B3-02 por revogação total na restauração | O tratamento continua testado e auditado |

**Questões do B3 que continuam abertas e estão no caminho crítico:** Q-B3-07 (pedidos de aprovação por agentes) e Q-B3-11 (Issue e destino da #15). As demais passam a padrão de engenharia, como no plano do B3, ou ficam sem efeito pelo recorte. Q-B3-02, Q-B3-05 e Q-B3-06 são absorvidas por PG-01 e PG-05 e por DE-03.

## 9. Próximos passos (só com autorização)

1. O proprietário decide PG-01 a PG-05 e responde Q-B3-07 e Q-B3-11.
2. O proprietário integra o PR #19 quando o CI terminar.
3. Com autorização explícita: abrir as frentes F1 a F3 a partir da `main` reconciliada.

Até lá: **nenhuma implementação funcional, nenhuma credencial ou dado real e nenhum gate aprovado.**
