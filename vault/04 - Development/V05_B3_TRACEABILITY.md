---
id: TRACE-V05-B3
title: "Matriz de rastreabilidade das 38 decisões do B3"
type: traceability
status: proposed
authors: [claude]
created: 2026-12-03
related_documents: [INTERVIEW-V05-B3, PRD-V05, PLAN-V05-B3, CONTRACTS-V05-B3, ACCEPT-V05-B3]
---

# Matriz de rastreabilidade · B3-Q01 a B3-Q38

Cada decisão de [[INTERVIEW-V05-B3]] é ligada a quatro coisas:
- as decisões anteriores que ela complementa (Q01–Q66, DA-01–DA-10) e os requisitos e ADRs;
- o contrato proposto ([[CONTRACTS-V05-B3]]);
- os critérios executáveis ([[ACCEPT-V05-B3]]);
- a fatia e a onda de [[PLAN-V05-B3]].

**Sem órfãos:** as 38 decisões têm contrato ou seção do plano, critério e fatia. **Nenhuma** revoga ou relaxa decisão anterior. Onde houve tensão, a coluna "Observação" registra como foi conciliada.

**Legenda:**
- **Fatia:** A = fundamentos e saneamento; B = API; C = MCP, skill e continuidade; D = homologação e gates.
- **Onda:** 1 = leitura em sandbox; 2 = escrita testada isoladamente; 3 = revalidação do G1; 4 = auditoria; 5 = aprovação; 6 = habilitação da escrita; 7 = homologação com escrita e G2.

| ID | Decisão (resumo) | Complementa | Requisito / ADR | Contrato / plano | Critérios | Fatia | Onda | Observação |
|---|---|---|---|---|---|---|---|---|
| B3-Q01 | Projeto e atividade identificados de forma assistida pelo repositório; confirmar ambiguidade; skill ativada pelo proprietário; sem nova atribuição unilateral | Q04, Q05, Q20 | RF-03, RF-04; ADR-002 | C-B3-08; plano §9.2 itens 4–5 | AC-B3-32, AC-B3-62 (H-02, H-03) | B, C | 1 | A atribuição continua humana (Q05) |
| B3-Q02 | Inicialização padronizada (conexão, identidade, capacidades, projeto, atividade, permissões, dependências, pendências, contexto, execução anterior, AgentRun); segurança no núcleo | Q20, Q56 | RF-03; ADR-001, 002 | plano §9.2 item 4; C-B3-03, C-B3-04 | AC-B3-31, AC-B3-50, AC-B3-62 (H-01) | C | 1 | A skill orienta; o servidor decide |
| B3-Q03 | Invalidar credenciais anteriores ao restore; reemissão pelo proprietário; RB2-R08 antes do G1 integral; provar que nada ressurge | Q11, DA-04 | RF-02; ADR-003, 005; G1 | C-B3-02 | AC-B3-01 a 08 | A | 1 | Escopo inclui desativações e sessões, conforme a condição anterior do G1 (DV-11, Q-B3-02) |
| B3-Q04 | RB2-R01, R02 e R08 no B3; RB2-R03 antes do G3; RB2-R06 adiado | — (registro do B2) | CLOSE-V05-B2 §5 | C-B3-01, C-B3-02; plano §11 | AC-B3-09 a 12 | A | — | Antecipação de R01 e R02 (DV-06); R03 e R06 inalterados |
| B3-Q05 | Uma Issue por bloco; entregas cumulativas; PRs sequenciais ou empilhados; divisão preliminar | regra do PLAN-V05 | — | plano §13 | AC-B3-64 | A–D | — | Divisão ajustada e justificada (§13.1) |
| B3-Q06 | Claude implementa; Codex revisa de forma independente, com revisões dirigidas de contratos críticos | Q15, Q59 | D13 | plano §14 (onda 4), [[HANDOFF-REVIEW-PLAN-V05-B3]] | AC-B3-64 | A–D | 4 | Revisões dirigidas no fim de A (contratos e barreira) e de B (fronteira e autorização) |
| B3-Q07 | Mutações dirigidas ao Windows (SO, processos, arquivos, DPAPI, stdio) sem duplicar as independentes de plataforma | Q58; RB2-R05 | D12 | C-B3-16; plano §15.3 | AC-B3-36, AC-B3-61 | C, D | — | RB2-R05 tratado para os componentes novos |
| B3-Q08 | Skill canônica versionada no repositório, compatível com Claude e Codex; sem regras divergentes; nome `hermes-workflow` | Q20, Q33, DA-06 | RF-03, RF-08; ADR-004 item 8 | C-B3-17; plano §9.3 | AC-B3-49, AC-B3-52 | C | — | O suporte do Codex é confirmado na homologação (DA-08) |
| B3-Q09 | Skill universal; formal no Notion e memória no Obsidian (ADR-004, exceção do Hermes); Hermes com síntese e referências; notas no vault; consolidação formal por curadoria | Q21, Q63–Q65, DA-07 | RF-16; ADR-004 | plano §9.1, §10; C-B3-12, C-B3-15 | AC-B3-51, AC-B3-63 (H-09) | C | 7 | O Hermes não escreve no vault nem no Notion |
| B3-Q10 | Projeto pela identidade Git normalizada e por associação registrada; nunca pelo nome da pasta | Q10, DA-01 | RF-04 | C-B3-08 | AC-B3-32 | A (campo), B | 1 | Campo `projects.repositories` (DV-08, Q-B3-03) |
| B3-Q11 | AgentRun com pedido explícito, projeto e atividade inequívocos e autorização válida; pergunta informativa não abre execução | Q04, Q25 | RF-06 | C-B3-08; plano §9.2 | AC-B3-62 (H-03), AC-B3-30 | B, C | 1/7 | A abertura também exige escrita habilitada (C-B3-14) |
| B3-Q12 | Consultar checkpoint, handoff e documentos; reconciliar com o repo; nova sessão vinculada com autoria; entre agentes, B3-Q38 | Q28, Q36 | RF-06, RF-09 | C-B3-08 (briefing), C-B3-09 | AC-B3-44, AC-B3-45, AC-B3-63 (H-10, H-11) | B, C | 7 | — |
| B3-Q13 | Registrar acontecimentos relevantes e o encerramento, não cada comando; heartbeat independente | Q26, Q29 | RF-06 | C-B3-10, C-B3-12 | AC-B3-43, AC-B3-55 | C | 1 | Heartbeat em memória, sem `changes` (DV-04) |
| B3-Q14 | Verificar versões e capacidades; bloquear incompatíveis; orientar atualização; jamais contornar API ou banco | Q22 | RF-03; ADR-002 item 8 | C-B3-03; plano §7 | AC-B3-31, AC-B3-62 (H-06) | B, C | 1 | — |
| B3-Q15 | Catálogo híbrido por famílias com operações explícitas e tipadas; autorização por operação; sem executor genérico nem `changes` | Q19, Q16 | RF-05; ADR-002 itens 2 e 6 | C-B3-05; plano §8 | AC-B3-18, AC-B3-41 | B, C | 1 | Leitura e escrita em ferramentas separadas por `readOnlyHint` (DV-05) |
| B3-Q16 | Descoberta compatível com a autoridade; revalidação por chamada; ocultar não é controle | ADR-001 | ADR-002 | C-B3-05 | AC-B3-42 | C | 1 | — |
| B3-Q17 | Briefing consolidado por atividade (objetivo, eixos, critérios, dependências, bloqueios, decisões, handoff, referências, permissões, manifesto), sem antecipar o Context Builder do B4 | Q14, Q18, Q35, Q36, DA-01 | RF-04, RF-09 | C-B3-08 | AC-B3-54, AC-B3-62 (H-04) | B | 1 | Composição do existente |
| B3-Q18 | Evidência por referência, síntese, metadados e proveniência; declarada, sem promoção automática | Q38, Q39 | RF-10 | C-B3-12 | AC-B3-17, AC-B3-63 (H-07) | B | 2/7 | `verification = declared` fixo para agentes |
| B3-Q19 | Pequenos lotes de comandos; ID, autorização, validação e resultado por operação; falha parcial explícita | Q19 | RF-05 | C-B3-06 | AC-B3-21 | B | 2 | — |
| B3-Q20 | Solicitações humanas estruturadas (problema, alternativas, recomendação, consequências, evidências); API no B3, interface no B5 | Q19, Q49, Q50 | RF-05, RF-12 | C-B3-11 | AC-B3-63 (H-08) | A (tabela), B | 2/7 | Agentes passam a criar pedidos sem decidir (DV-02, Q-B3-07) |
| B3-Q21 | Encerramento proporcional (resumo, resultado, evidências, pendências, referências, próxima ação, aprendizados, estratégias, dificuldades, erros); encerrar sessão ≠ concluir atividade | Q25, Q29, Q31 | RF-06, RF-08 | C-B3-12 | AC-B3-55 | A, B | 2/7 | — |
| B3-Q22 | Hermes indisponível antes da autenticação: só escopo autorizado pelo humano; registro local e estado honesto | Q06 | RF-07; ADR-002 item 5 | C-B3-13; plano §9.2 item 10 | AC-B3-47 | C | 7 | — |
| B3-Q23 | Fila de operações previamente autorizadas (lista fechada); bloqueios; 100 itens ou 1 MiB por credencial; registros provisórios | Q06 | RF-07 | C-B3-13 | AC-B3-33, AC-B3-35 | C | 7 | — |
| B3-Q24 | Fila protegida em repouso por mecanismo local do SO, sem dependência paga; engenharia propõe contrato e provas | Q57, DA-05 | ADR-005 | C-B3-13 | AC-B3-34, AC-B3-61 | C | 7 | Fora do Windows, sem fila (Q-B3-05) |
| B3-Q25 | Credencial revogada: nunca aplicar automaticamente; preservar protegido; nunca reenviar com outra credencial; recuperação como nova operação | Q06, DA-04 | RF-07; ADR-002 | C-B3-13 | AC-B3-37 a 39 | C | 7 | Guarda da área retida: Q-B3-10 |
| B3-Q26 | Conflito explícito, sem último escritor; registros independentes sem conflito desnecessário | Q24 | RF-06, RF-07 | C-B3-06 | AC-B3-20 | B | 2 | — |
| B3-Q27 | Repetir o lote com `opId` original vinculado a conteúdo e autoridade; sem duplicar; resultado individual | Q06 | RF-07 | C-B3-06 | AC-B3-19, AC-B3-46 | B, C | 2/7 | Migração 8 (`agent_operations`) |
| B3-Q28 | Na retomada, procurar sessões não encerradas da atividade; distinguir nova execução, pedido de encerramento e execução independente; ausência de heartbeat ≠ abandono | Q24, Q26, Q28 | RF-06 | C-B3-08 (`related_runs`), C-B3-10 | AC-B3-43, AC-B3-63 (H-15) | B, C | 7 | O pedido de encerramento usa `approvals` ou `supervision`, nunca a edição da sessão alheia |
| B3-Q29 | Aprendizado declarado é candidato; validação, curadoria e aprovação antes de promoção; proveniência no B3, ciclo no B4 | Q31–Q34, DA-06 | RF-08 | C-B3-12; plano §10 | AC-B3-53, AC-B3-54 | A, B | 2 | `curation` só `candidate` |
| B3-Q30 | Homologar a skill em sessões novas sem histórico; continuidade por outro agente; segurança independente da obediência; escrita só após G1 | Q58, Q61 | D02 | plano §16 | AC-B3-50, AC-B3-62, AC-B3-63 | D | 1/7 | — |
| B3-Q31 | Avaliar aprendizagem por execuções comparáveis, erros recorrentes, retrabalho, intervenção e aproveitamento; não por volume nem ranking; registros no B3 e avaliação no B4 e no piloto | Q54 | RF-13 | plano §10 | AC-B3-53 | A, B | — | Sem métrica nova no B3 |
| B3-Q32 | Matriz comum de homologação real em sandbox para os dois clientes, com testes específicos de configuração e aprovação | Q02, Q17 | D02 | plano §16 (H-19, H-20) | AC-B3-62, AC-B3-63 | D | 1/7 | — |
| B3-Q33 | Validação escalonada; reuso só por identidade do candidato, regras, ambiente e análise de impacto; timeout não conta | Q58 | D12; G1 item 5 | plano §15; C-B3-16 | AC-B3-13, AC-B3-59 | A–D | — | Corrige o executor (DV-07) |
| B3-Q34 | Escrita só com aprovação explícita do proprietário depois de parecer favorável do G1 integral; G1 ≠ G3 | Q19, DA-03 | G1, G3 | C-B3-14; plano §14 | AC-B3-30 | B, D | 5/6 | Bloqueio extra de sandbox até o G3 (Q-B3-06) |
| B3-Q35 | Reaproveitar o ambiente de homologação; cenários do B3 em instâncias isoladas | Q58 | — | plano §16 (H-12 a H-18) | AC-B3-62, AC-B3-63 | D | 1/7 | — |
| B3-Q36 | Registrar no vault estratégias, erros, dificuldades, aprendizados e evidências do desenvolvimento do Hermes, inclusive do B2; a skill incorpora só o consolidado e aprovado | Q31, Q65, DA-06 | RF-08 | plano §10 (`LESSONS_V05.md`) | AC-B3-56 | A–D | — | — |
| B3-Q37 | Matriz complementar (API versionada, MCP, skill, Default Deny na API, restore seguro, redação e categorias, continuidade, mutações Windows, clientes reais, auditoria, G1 integral e G2 pelo proprietário, documentação); 17 critérios preservados; G3 pendente | Q61, DA-09 | D01–D17 | [[ACCEPT-V05-B3]] | AC-B3-01 a 64 | A–D | — | Correspondência no fim de ACCEPT-V05-B3 |
| B3-Q38 | Retomada própria (`predecessor`, AC-14) × continuidade entre identidades (vínculo explícito de handoff); sem transferir permissão nem editar a sessão alheia; verificar o modelo antes | Q28, PRD §3 | RF-06; ADR-003 item 4 | C-B3-09; plano §12 | AC-B3-44, AC-B3-45, AC-B3-63 (H-10) | A (campo), C | 7 | Campo único `handoffFrom`; nenhuma estrutura nova (Q-B3-04) |

## Requisitos transversais da entrevista e onde estão

| Tema da entrevista | Onde |
|---|---|
| Aprendizagem retroativa como finalidade original (Q14, Q30–Q36, DA-06) | plano §10; C-B3-12; AC-B3-53 a 56 |
| Consistência com ADR-V05-001 a 005 | plano §3 e §11; C-B3-00 |
| Divergência PRD §3 × AC-14 | plano §3 (DV-01) e §12; C-B3-09 |
