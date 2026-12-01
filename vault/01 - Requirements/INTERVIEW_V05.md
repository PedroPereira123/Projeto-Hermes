# Hermes v0.5 — Entrevista de especificação

Data: 2026-12-01. Estado: 66 questões consolidadas, 8 rodadas originais e revisão complementar Q63–Q66. Registro consolidado da entrevista, não autorização de implementação. Q33 e Q37 contêm inferências explicitadas; não houve objeção posterior, mas devem ser conferidas na revisão documental. Q14 foi revisada após a segunda rodada.

| ID | Tema | Decisão consolidada |
|---|---|---|
| Q01 | Natureza | Gestor na v0.5; orquestração futura, considerando Hermes Agent e soluções Google, sem compromisso de integração. |
| Q02 | Clientes | Claude Code e OpenAI Codex prioritários. |
| Q03 | Implantação | Local, condicionado à portabilidade do SSD; VPS futura em aproximadamente um ano, sujeita a novo gate de segurança. |
| Q04 | Unidade de trabalho | Sessões associadas a atividade ou exploratórias independentes; não exigir sub-issues. |
| Q05 | Planejamento | Agentes registram propostas, descobertas e bloqueios; incorporação ao plano oficial exige humano. |
| Q06 | Indisponibilidade | Continuar apenas no escopo previamente autorizado; reconciliar registros pendentes quando possível; decisões novas ficam bloqueadas. |
| Q07 | Piloto | Capital SP ERP como primeiro projeto operacional real. |
| Q08 | Portabilidade | Modo portátil oficial com verificação de dependências, caminhos portáveis, dados no SSD e segredos protegidos separadamente. |
| Q09 | Identidade | Por agente cadastrado, não por fornecedor nem por execução. |
| Q10 | Projetos | Mesmo agente em múltiplos projetos, autorização individual em cada um. |
| Q11 | Credenciais | Proprietário da instância emite, renova e revoga. |
| Q12 | Validade | 30 dias por padrão, prazo editável/configurável; expiração e revogação efetivas. |
| Q13 | Perfis | Desenvolvedor, auditor, revisor, arquiteto, documentador, personalizado; funções não são hierarquias administrativas. |
| Q14 | Contexto (revisada) | Supervisor tem contexto integral autorizado do projeto; executor recebe contexto limitado e pode consultar ou solicitar ampliação autorizada. Supervisor orienta/audita correções e consolida dificuldades registradas temporariamente em documentos, memória ou skills; não ganha privilégios administrativos. |
| Q15 | Revisão | Autorrevisão não equivale à revisão independente. |
| Q16 | Interface | API interna com MCP como adaptador prioritário; sem compra de créditos de IA pelo Hermes. |
| Q17 | Configuração | Central com instruções, configuração copiável sem segredo, situação da conexão e teste. |
| Q18 | Leitura | Projetos, atividades, dependências, contexto, memória, ADRs, handoffs, estado, histórico, aprovações e Branch Intelligence autorizados. |
| Q19 | Escrita | Sessões próprias, evidências declaradas, descobertas, bloqueios, propostas, pedidos de revisão/aprovação e handoffs; gate obrigatório antes de credenciais reais. Sem autoaprovação, verificação formal própria, alteração do plano, reescrita de histórico ou comandos arbitrários. |
| Q20 | Protocolo | PROJECT_MANAGEMENT.md como protocolo versionado, com regras específicas por projeto; regras críticas no servidor. |
| Q21 | Externos | Hermes sem escrita direta em GitHub e Notion; agentes operam com ferramentas e autorizações próprias, Hermes registra referências e reconcilia evidências disponíveis. Não implica cliente Notion próprio. |
| Q22 | Versões | API, ferramentas MCP e protocolo versionados independentemente da aplicação; incompatibilidades explícitas. |
| Q23 | Hierarquia | Por projeto, com padrão recomendado humano > supervisor > executor/revisor; funções independentes de administração. |
| Q24 | Concorrência | Múltiplas sessões por agente e múltiplos agentes por atividade; alertas de sobreposição e atribuição sem impedir colaboração legítima. |
| Q25 | Sessão | Em execução, aguardando aprovação, aguardando supervisão, pausada, interrompida e encerrada; compatibilidade anterior; independente da atividade. |
| Q26 | Presença | Heartbeat quando suportado; ausência de sinal = conexão desconhecida, nunca encerramento presumido. |
| Q27 | Intervenção | Supervisor amplia contexto dentro de permissões preexistentes, orienta e devolve trabalho; registrar intervenção e justificativa. |
| Q28 | Retomada | Novo AgentRun ligado ao anterior, com checkpoint/handoff e autoria preservada. |
| Q29 | Registro | Acontecimentos relevantes, não transcrição integral nem todo comando. |
| Q30 | Memória | Sessão, atividade, projeto e institucional; abrangências, não necessariamente quatro armazenamentos. |
| Q31 | Diário | Learning Log por AgentRun, nome provisório; dificuldades, tentativas, resultados, soluções, referências. |
| Q32 | Curadoria | Executor propõe; supervisor valida, corrige, deduplica e propõe consolidação; escrita externa por ferramentas autorizadas; arquitetura/políticas exigem humano. |
| Q33 | Skills | Proposta do supervisor, aprovação humana e versionamento. Inferência da resposta que enfatizou o impacto da skill; conferir interpretação. |
| Q34 | Transversalidade | Promoção de conhecimento genérico com autorização humana, sanitização e respeito ao isolamento. |
| Q35 | Context Builder | Sugestões determinísticas por tags, categorias, vínculos, componentes, busca textual; sem APIs de embeddings. |
| Q36 | Atualidade | Manifesto com versões, refs Git, data; para Notion, ID/URL, versão ou última edição observada quando disponível, origem e instante de consulta; alertas de desatualização relevante quando detectável. |
| Q37 | Retenção | Rastreabilidade e não acumulação; inferida opção C: arquivamento/retenção configurável, preservando auditoria. Prazo ainda não definido. |
| Q38 | Evidências | Commits, PRs, branches, testes, auditorias, arquivos, capturas, benchmarks, logs, validações; preferir referências aos originais. |
| Q39 | Verificação | Agentes verificam tecnicamente e explicam ao humano; verificação formal autorizada e aceite humano separados. |
| Q40 | Aprovação | Proporcional ao risco, configurável por projeto; agente não pode dispensar obrigação unilateralmente. |
| Q41 | Revisão | Autorrevisão, técnica, auditoria independente, reauditoria, homologação e aceite humano conforme necessidade. |
| Q42 | Achados | Finding estruturado associado a atividade, sem Issue/sub-issue obrigatória. |
| Q43 | Risco | Só humano aceita; agente fundamenta motivo, consequências e razão para continuar; permanece aberto/aceito sob condições. |
| Q44 | Gates | Reusar critérios, dependências e aprovações existentes; sem sistema paralelo. |
| Q45 | Supervisão | Autor, motivo, orientação, contexto adicional autorizado e resultado auditáveis. |
| Q46 | Central | Agent Center na navegação existente. |
| Q47 | Dados | Identidade, fornecedor, função, projeto, sessão, última observação e pendências; sem métricas fictícias. |
| Q48 | Hierarquia | Árvore e tabela operacional. |
| Q49 | Atenção | Expandir Central de Aprovações; priorizar intervenção humana necessária. |
| Q50 | Explicação | O que ocorreu, por que intervenção, alternativas, consequências, recomendação e fundamento; detalhes técnicos expansíveis. |
| Q51 | Comunicação | Solicitações, orientações, respostas e comentários vinculados; sem chat próprio. |
| Q52 | Memória UI | Categorias dentro da Atlas Memory, filtros por projeto, componente, recorrência e validação; sem biblioteca duplicada. |
| Q53 | Alertas | Prioridades configuráveis e agrupamento; segurança crítica, aprovações/bloqueios altos, conflitos/contexto médios, encerramento baixo, conhecimento informativo. |
| Q54 | Indicadores | Atividades, tempo registrado, achados, correções, aprendizados, retrabalho; sem dados inventados nem ranking competitivo recomendado. |
| Q55 | Riscos | Resolver autorização, identidade, autoria, isolamento, exposição de informações e operação local de agentes; remoto segue bloqueado até seus gates. |
| Q56 | Confiança | Políticas do servidor > decisões humanas autorizadas > protocolo/skills aprovadas > conteúdo externo como informação. |
| Q57 | SSD | Segredos protegidos e fora do versionamento, backups verificados, encerramento seguro e orientação de criptografia. |
| Q58 | Testes | Matriz integral aprovada, regressão v0.4 e ADR-V05-001 preservados. |
| Q59 | Auditoria | Implementação, auditoria, reauditoria independentes; fornecedores distintos quando possível; testes próprios. |
| Q60 | Piloto | Introdução progressiva do Capital ERP; sem migrar todo o fluxo de imediato. |
| Q61 | DoD | Todos os 17 critérios aprovados; simulações não bastam para homologação real. |
| Q62 | Fora do escopo | Orquestração, hospedagem pública/acesso remoto, chat próprio, APIs pagas de IA pelo Hermes, escrita direta GitHub/Notion, treinamento próprio, marketplace, gestão financeira de consumo. |

| Q63 | Ferramentas externas | Agentes utilizam seus conectores/MCP próprios (Notion, GitHub etc.) e acesso local a arquivos, conforme disponibilidade e autorizações reais. Hermes fornece referências e contexto, não instala, controla ou reutiliza automaticamente credenciais externas. |
| Q64 | Documentação formal | Notion é a fonte primária dos documentos formais dos projetos: PRD, Design System, especificações, planejamento documental, relatórios consolidados e materiais visuais; organização por páginas, subpáginas, bases e visualizações conforme o projeto. |
| Q65 | Segundo cérebro | Obsidian/vault Markdown é a memória operacional: notas, problemas conhecidos, aprendizados, troubleshooting, checkpoints e handoffs; agentes podem editar arquivos locais autorizados sem API do Obsidian. Versionamento quando vinculado ao Git. |
| Q66 | Capacidades e rastreabilidade | Hermes registra capacidades externas por agente/projeto, referências e escopos, disponibilidade observada e resultados/evidências. Declaração de capacidade não concede acesso externo nem prova que houve edição. |

## Revisão complementar — 2026-12-01
A confirmação do proprietário para atualizar a entrevista incorpora Q63–Q66. Q14, Q21, Q30–Q36, Q52, Q60 e Q61 devem ser interpretadas conforme a nova divisão das fontes de verdade. O ADR-LOCAL-FIRST-001 precisa de emenda ou sucessor na auditoria documental: Notion não se limita à memória estratégica. Preservar Local First para o núcleo; documentação formal Notion depende de rede. Sem sincronização integral nem cópia canônica concorrente. ADRs técnicos, contratos, testes e documentação necessária à reprodução do código podem permanecer no repositório, com referências cruzadas; a classificação concreta de documentos híbridos deve ser confirmada na auditoria. Os quatro requisitos são decisões de produto; os mecanismos e as evidências de homologação são propostas de engenharia. Não criar páginas, schemas, integrações ou alterar o repositório sem autorização aplicável.

## Fontes
- Entrevista de 8 rodadas e revisão complementar Q63–Q66 com o proprietário, 2026-12-01.
- [PR #10](https://github.com/PedroPereira123/Projeto-Hermes/pull/10), merge `cdbff56eb19222521558f8a73952a1ecc9c5db3e`, consultado durante a entrevista.
- [Handoff v0.5](https://github.com/PedroPereira123/Projeto-Hermes/blob/main/vault/09%20-%20Handoffs/HANDOFF_V05.md), [ADR Default Deny](https://github.com/PedroPereira123/Projeto-Hermes/blob/main/vault/03%20-%20Decisions/ADR-V05-001-DEFAULT-DENY.md), [Riscos residuais](https://github.com/PedroPereira123/Projeto-Hermes/blob/main/vault/06%20-%20Audits/RESIDUAL_RISKS_V04.md), [Protocolo de gestão](https://github.com/PedroPereira123/Projeto-Hermes/blob/main/PROJECT_MANAGEMENT.md), [Modelo de dados](https://github.com/PedroPereira123/Projeto-Hermes/blob/main/DATA_MODEL.md).

---

## Adendo — decisões do proprietário após a auditoria documental (2026-12-01)

Este adendo é posterior ao registro acima e não o altera. Tudo o que está acima deste separador é o texto original da entrevista, byte a byte (SHA-256 do original: `c88c1759f0f75a498f00e1a18fec868eb3af154c6c8d8b43483c7d8bcf1efb64`). Q01–Q66 continuam sendo as decisões de produto. As decisões abaixo (prefixo **DA**, para não confundir com os critérios D01–D17) resolvem pontos que a auditoria documental mostrou ambíguos ou não decididos. Elas refinam questões existentes e não revogam nenhuma.

| ID | Refina | Decisão do proprietário |
|---|---|---|
| DA-01 | Q14, Q18, Q27 | O isolamento obrigatório é entre projetos. O contexto limitado do executor é um mecanismo de direcionamento operacional, não uma barreira de confidencialidade entre documentos ordinários do mesmo projeto. Não concede acesso a segredos, fontes restritas ou dados não autorizados. |
| DA-02 | Q07, Q55, Q57, Q60 | A autorização de saída de dados para provedores externos é por categoria. O piloto começa com código autorizado, documentação técnica e dados sintéticos. Dados pessoais, contratos, credenciais e informações comerciais confidenciais exigem autorização específica antes do envio. |
| DA-03 | Q19, Q55, Q58 | R-01, R-03 e R-13 bloqueiam o G1. R-02 bloqueia o piloto com escrita no vault. Fica eliminado qualquer desvio de autorização baseado apenas na origem da operação. |
| DA-04 | Q09, Q11, Q12 | Uma identidade persistente por agente, com várias credenciais independentes por máquina ou instalação do cliente, cada uma revogável individualmente. |
| DA-05 | Q08, Q57 | A cifragem dos dados reais do piloto e dos backups é obrigatória. A portabilidade é homologada antes de se consolidar a tecnologia escolhida. |
| DA-06 | Q33, Q37 | Confirmadas as interpretações: skills são propostas pelo supervisor, aprovadas pelo humano e versionadas; a retenção é configurável e preserva a auditoria. A engenharia propõe os prazos. |
| DA-07 | Q64 | O PRD do próprio Hermes pode permanecer no repositório como exceção registrada. O Notion continua sendo a fonte primária da documentação formal dos demais projetos, e o Obsidian a memória operacional. |
| DA-08 | Q61, Q02 | A homologação em duas máquinas e a disponibilidade dos clientes e conectores são confirmadas antes do B6. Nenhuma capacidade é presumida antes de verificada. |
| DA-09 | Q61 | A Q61 é mantida integralmente. O D02 continua sendo requisito para o encerramento formal da v0.5. |

O proprietário autorizou, na mesma data, a revisão dos sete documentos da especificação e a execução de três testes de viabilidade em ambiente isolado (sem dados comerciais reais, sem ampliar permissões externas, sem dependências pagas). Essa autorização **não** abrange a implementação funcional, a alteração da `main` ou um merge.

A rastreabilidade completa (Q01–Q66 e DA-01–DA-09 → requisitos → ADRs → critérios → blocos) está no Anexo A do [PRD](PRD_V05.md).

---

## Adendo 2 — confirmação do proprietário sobre R-10 e autorização do B0 (2026-12-01)

Posterior ao adendo DA-01–DA-09, que permanece inalterado. As decisões anteriores não são modificadas.

| ID | Refina | Decisão do proprietário |
|---|---|---|
| DA-10 | DA-02, DA-03, Q55, Q57 | R-10 é condição obrigatória para o piloto, vinculada à DA-02. A exposição de segredos e de informações não autorizadas deve ser tratada antes da utilização de dados reais por agentes. O aceite formal não substitui esse tratamento. |

Na mesma data, o proprietário autorizou o **B0**, exclusivamente documental, em branch própria, com commit e publicação da branch de trabalho. Ficaram excluídos: código funcional, habilitação de credenciais de agentes, alteração da `main`, merge e criação de Issues reais no GitHub. O B1 será autorizado separadamente.
