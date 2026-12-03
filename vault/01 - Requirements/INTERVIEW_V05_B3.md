---
id: INTERVIEW-V05-B3
title: Entrevista executiva B3 — API de agentes e adaptador MCP
status: entrevista consolidada; 38 decisões aprovadas; planejamento executivo pendente
created: 2026-12-03
related_documents: [INTERVIEW_V05, PRD-V05, AGENT-INT-ARCH, PLAN-V05, ACCEPT-V05, HANDOFF-PLAN-V05-B3]
---

# Hermes v0.5 — Entrevista executiva do B3

Consolidação das cinco rodadas GrillMe e da questão complementar B3-Q38, com respostas expressas do proprietário. Este registro complementa Q01–Q66 e DA-01–DA-10; não revoga decisões anteriores nem autoriza implementação, integração, uso de credenciais reais ou dados reais. A base funcional auditada e integrada do B2 é `2c7aa63a7fa3697c60e9c9ad4c654300f21ac982`. O encerramento documental do B2 foi preparado em `b303f08`; a campanha adicional de autorização ainda não teve conclusão confirmada nesta conversa.

## Rodada 1 — Diretrizes executivas

| ID | Decisão aprovada |
|---|---|
| B3-Q01 | Identificar projeto e atividade de forma assistida por associação do repositório; pedir confirmação em caso de ambiguidade. O proprietário abre a sessão, adiciona o repo e ativa uma skill detalhada do Hermes que ensina caminhos, funcionamento e funcionalidades. Não escolher unilateralmente nova atribuição. |
| B3-Q02 | Padronizar inicialização na skill e no protocolo: conexão, identidade, capacidades, projeto/atividade, permissões, dependências, pendências, contexto autorizado, execução anterior e AgentRun quando habilitado. Segurança aplicada pelo núcleo, não pela skill. |
| B3-Q03 | Invalidar credenciais de agentes anteriores à restauração e exigir reemissão pelo proprietário. Tratar RB2-R08 antes do G1 integral; comprovar que tokens revogados ou antigos não ressurgem. |
| B3-Q04 | Corrigir RB2-R01 (trava CLI), RB2-R02 (abertura SQLite de cópias) e RB2-R08 no B3. RB2-R03 permanece obrigatório antes do G3; RB2-R06 adiado salvo dependência direta. Sem remediação ampla não justificada. |
| B3-Q05 | Uma Issue por bloco; entregas cumulativas, PRs sequenciais ou empilhados, sem alterações concorrentes incompatíveis. Divisão preliminar: contratos/saneamento, API, MCP, homologação/auditoria. |
| B3-Q06 | Claude implementa; Codex revisa independentemente, com revisões dirigidas de contratos críticos e parecer conclusivo. |
| B3-Q07 | Campanha de mutações dirigida ao Windows para defesas específicas do SO, processos, arquivos, DPAPI e stdio, sem duplicação desnecessária das mutações independentes de plataforma. |

## Rodada 2 — Experiência operacional

| ID | Decisão aprovada |
|---|---|
| B3-Q08 | Skill canônica, versionada no repo Hermes, com empacotamento compatível com Claude e Codex; não manter regras divergentes. Nome provisório sugerido: `hermes-workflow`. |
| B3-Q09 | Skill universal; documentação formal e memória de projeto continuam no Notion e Obsidian conforme ADR-V05-004 (exceção do próprio Hermes mantida). Hermes conserva síntese operacional da sessão e referências. Dificuldades, investigações e conversas específicas relevantes viram notas Markdown no vault autorizado; material com relevância formal é consolidado no Notion conforme curadoria/classificação, não replicado integralmente. |
| B3-Q10 | Identificar projeto por identidade Git normalizada e associação previamente registrada, não por nome da pasta ou inferência livre. Confirmar ambiguidades. |
| B3-Q11 | Abrir AgentRun com solicitação explícita de trabalho, projeto/atividade inequívocos e autorização válida, sem confirmação redundante. Pergunta informativa não cria execução de implementação automaticamente. |
| B3-Q12 | Antes de prosseguir, consultar checkpoint, handoff e outros documentos atualizados relevantes; reconciliar divergências com o repo. Nova sessão vinculada à anterior, preservando autoria. A semântica do vínculo entre agentes distintos segue B3-Q38. |
| B3-Q13 | Registrar acontecimentos relevantes e encerramento da sessão, não cada comando. Heartbeat é independente. |
| B3-Q14 | Verificar versões e capacidades na inicialização; bloquear operações incompatíveis, orientar atualização e jamais contornar API/banco. |

## Rodada 3 — Ferramentas MCP

| ID | Decisão aprovada |
|---|---|
| B3-Q15 | Catálogo híbrido: famílias de responsabilidade com operações explícitas e tipadas; autorização por operação no núcleo; sem executor genérico de comandos ou `changes`. |
| B3-Q16 | Descoberta de ferramentas compatíveis com autoridade/capacidades quando suportado, com revalidação por chamada; ocultação não é controle de segurança. |
| B3-Q17 | Briefing consolidado por atividade: objetivo, quatro eixos, critérios, dependências, bloqueios, decisões, handoff/checkpoint, referências, permissões e manifesto autorizado. Composição do que já existe, sem antecipar Context Builder completo do B4. |
| B3-Q18 | Evidência estruturada por referência, síntese, metadados e proveniência; inicialmente declarada pelo agente, sem promoção automática a verificada ou aceite. |
| B3-Q19 | Pequenos lotes de comandos semânticos; cada operação com ID, autorização, validação e resultado próprio. Falha parcial explícita, sem operação genérica de estado. |
| B3-Q20 | Solicitações humanas estruturadas: problema, alternativas, recomendação, consequências, evidências. API no B3; interface ampliada no B5. |
| B3-Q21 | Encerramento proporcional ao tipo de sessão: resumo, resultado/evidências, pendências, referências de documentos, próxima ação, aprendizados, estratégias, dificuldades e erros. Encerrar sessão não conclui atividade. |

## Rodada 4 — Segurança, continuidade e reconciliação

| ID | Decisão aprovada |
|---|---|
| B3-Q22 | Se Hermes indisponível antes da autenticação, trabalho externo apenas em escopo explicitamente autorizado pelo humano; registro local e estado honesto, sem presumir permissões atuais nem prometer aplicação posterior. |
| B3-Q23 | Fila persistente de operações previamente autorizadas: atualização da própria sessão, evidências declaradas, descobertas/dificuldades, checkpoints/handoffs. Bloquear novas autorizações, ampliação, aceite de riscos e atos dependentes de aprovação nova. Limite 100 itens ou 1 MiB por credencial; registros provisórios até confirmação. |
| B3-Q24 | Proteger fila em repouso por mecanismo compatível com proteção local do SO, sem dependência paga; engenharia propõe contrato e provas. |
| B3-Q25 | Credencial revogada: rejeitar aplicação automática de pendentes, preservar de forma protegida para recuperação supervisionada; nunca reenviar automaticamente sob outra credencial. Recuperação autorizada como nova operação com autoria/proveniência. |
| B3-Q26 | Rejeitar conflitos de versão explicitamente, sem último escritor vencer; registros independentes não devem conflitar desnecessariamente. |
| B3-Q27 | Repetir lote com opIds originais, vinculados ao conteúdo e à autoridade original, sem duplicar efeitos. Informar individualmente aceito, rejeitado, conflitante ou pendente. |
| B3-Q28 | Ao retomar, procurar sessões não encerradas relacionadas à atividade; distinguir nova execução vinculada, solicitação de interrupção/encerramento à autoridade competente e execução independente justificada. Ausência de heartbeat não encerra sessão nem comprova abandono. |
| B3-Q29 | Aprendizado declarado é candidato; validação/curadoria e aprovação humana quando exigida antes de promoção a procedimento/skill versionada. Preservar proveniência no B3; ciclo completo no B4. |

## Rodada 5 — Implementação, homologação e aceite

| ID | Decisão aprovada |
|---|---|
| B3-Q30 | Homologar skill em sessões novas sem histórico anterior, com repo, skill, ferramentas e atividade sintética autorizada; testar continuidade por outro agente. Segurança independente da obediência do modelo. Escrita operacional só após G1. |
| B3-Q31 | Avaliar aprendizagem por execuções comparáveis, erros recorrentes, retrabalho, intervenção humana e aproveitamento de conhecimento; não por volume de notas, julgamento isolado ou ranking. Disponibilizar registros no B3; avaliação ampla no B4/piloto. |
| B3-Q32 | Matriz comum de homologação real em sandbox de Claude Code e Codex, com testes específicos da configuração/aprovação de cada cliente. |
| B3-Q33 | Validação escalonada: testes dirigidos durante desenvolvimento, suítes e mutações pertinentes nos checkpoints, campanha integral no gate, homologação pós-integração. Reuso somente por identidade do candidato, regras, ambiente e análise de impacto; não contar timeout. |
| B3-Q34 | Ativação de escrita exige aprovação explícita do proprietário após parecer técnico favorável do G1 integral. G1 não substitui G3. |
| B3-Q35 | Reaproveitar o ambiente de homologação e ampliar cenários específicos do B3 em instâncias isoladas: múltiplas identidades e supervisão, dependências, bloqueios, concorrência, interrupção, documentos restritos, categorias negadas, expiração, revogação e aprendizados conflitantes. |
| B3-Q36 | Registrar no vault as estratégias, erros, dificuldades, aprendizados e evidências do desenvolvimento do Hermes, incluindo lições do B2. Skill incorpora conhecimento consolidado após revisão/aprovação. |
| B3-Q37 | Matriz complementar: API versionada; MCP stdio; skill homologada; Default Deny na API; restauração segura das credenciais; redação/categorias; continuidade/reconciliação; mutações Windows dirigidas; clientes reais em sandbox; auditoria independente; G1 integral e G2 aprovados pelo proprietário; documentação, riscos e handoff. Preservar os 17 critérios originais; G3 permanece pendente. |

## Questão complementar — Continuidade entre identidades

| ID | Decisão aprovada |
|---|---|
| B3-Q38 | Distinguir retomada da própria execução de continuidade entre agentes diferentes. Preservar `predecessor` para um novo AgentRun da mesma identidade e projeto, conforme AC-14 do B2. Para outra identidade, usar vínculo explícito de handoff/continuidade, preservando autoria, histórico, associação e isolamento. O vínculo não transfere permissões nem autoriza editar a sessão alheia. A engenharia deve verificar se o modelo existente comporta esse vínculo antes de propor nova estrutura. |

**Justificativa:** conciliar a continuidade entre agentes prevista no PRD-V05 §3 com a restrição do `predecessor` no AC-14. Exemplo: Claude implementa, Codex audita e Claude remedia; cada execução conserva identidade e evidências próprias e se relaciona à anterior por handoff. A aprovação do proprietário em 2026-12-03 resolve a decisão de produto, não comprova a implementação nem autoriza alteração funcional.

## Propósito transversal: aprendizagem retroativa

O proprietário esclareceu que a melhora retroativa não é nova funcionalidade, mas finalidade já implícita nas decisões originais de memória, Learning Log, curadoria e skills (Q14, Q30–Q36, DA-06). O Hermes deve fornecer feedback e memória persistente para reduzir repetição de erros e melhorar estratégias futuras. Não implica treinamento de pesos, fine-tuning, execução de modelos ou promoção automática de instruções. O B3 fornece registros e referências; B4 realiza curadoria, consolidação, promoção e evolução supervisionada.

## Verificação de consistência e condições de engenharia

- ADR-V05-001: Default Deny prevalece; nenhum comando, lote, fila, skill ou conteúdo externo concede autoridade. Testes isolados dos caminhos de escrita antes do G1; escrita operacional somente após aceite explícito. G2 exige homologação de leitura real em sandbox; G3 continua necessário antes de dados reais.
- ADR-V05-002: stdio fino, loopback, Bearer, sem acesso direto do adaptador a banco/arquivos protegidos; distinguir ferramentas de leitura e escrita para `readOnlyHint`, inclusive em catálogo híbrido. Fila protegida na máquina, não presumir portabilidade entre usuários/máquinas. Não configurar clientes automaticamente.
- ADR-V05-003: mesma identidade pode ter credenciais independentes; revogação ordinária individual. Invalidação pós-restore é evento excepcional e deve preservar bloqueios e autoria. Definir barreira que não retrocede com o backup, testar falha parcial; não assumir que apenas limpar a tabela basta.
- ADR-V05-004: skill canônica inicial, aprovada pelo proprietário, não antecipa o sistema de curadoria B4. Sem escrita externa pelo Hermes; notas e documentos são referências com proveniência.
- ADR-V05-005: DPAPI por usuário/máquina; duas máquinas e tecnologia de cifragem de volume continuam condicionadas à homologação G3. A fila não deve gravar segredos em claro.
- **Divergência resolvida por B3-Q38:** PRD-V05 §3 prevê continuidade por outro agente; AC-14 do B2 restringe `predecessor` ao mesmo projeto e agente. Preservar ambos mediante a distinção aprovada acima. Verificar o contrato implementado e reaproveitar relações existentes quando possível; testar vínculos autorizados, isolamento e autoria. Não ampliar permissões nem modificar AC-14 implicitamente.

## Fontes de referência

- [Entrevista original Q01–Q66 e DA-01–DA-10](https://github.com/PedroPereira123/Projeto-Hermes/blob/2c7aa63/vault/01%20-%20Requirements/INTERVIEW_V05.md)
- [PRD](https://github.com/PedroPereira123/Projeto-Hermes/blob/2c7aa63/vault/01%20-%20Requirements/PRD_V05.md)
- [Arquitetura](https://github.com/PedroPereira123/Projeto-Hermes/blob/2c7aa63/vault/02%20-%20Architecture/AGENT_INTEGRATION_ARCHITECTURE.md)
- [ADRs vigentes](https://github.com/PedroPereira123/Projeto-Hermes/tree/2c7aa63/vault/03%20-%20Decisions)
- [Critérios de aceite](https://github.com/PedroPereira123/Projeto-Hermes/blob/2c7aa63/vault/01%20-%20Requirements/V05_ACCEPTANCE_CRITERIA.md)
- [Plano global](https://github.com/PedroPereira123/Projeto-Hermes/blob/2c7aa63/vault/04%20-%20Development/V05_IMPLEMENTATION_PLAN.md)
- [Plano B2](https://github.com/PedroPereira123/Projeto-Hermes/blob/2c7aa63/vault/04%20-%20Development/V05_B2_EXECUTION_PLAN.md)
- [Protocolo operacional](https://github.com/PedroPereira123/Projeto-Hermes/blob/2c7aa63/PROJECT_MANAGEMENT.md)
- [Handoff B3](https://github.com/PedroPereira123/Projeto-Hermes/blob/b303f08/vault/09%20-%20Handoffs/HANDOFF_B3_PLANEJAMENTO_V05.md)
- Respostas do proprietário às cinco rodadas GrillMe e à questão complementar B3-Q38 nesta conversa, 2026-12-03.
