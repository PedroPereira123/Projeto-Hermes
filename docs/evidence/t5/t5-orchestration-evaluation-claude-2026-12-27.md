# Avaliação da orquestração T5 — Claude

- **Data:** 2026-12-27
- **Orquestrador:** Claude Opus 5.6 (Claude Code, no T3 Code)
- **Fontes:** lista de threads filhas do T3 Code, horários das chamadas e das respostas, runs da CI
- **Regra:** nenhuma métrica indisponível foi inventada

## 1. Provedores e modelos

| Papel | Provedor | Modelo | Delegações |
| --- | --- | --- | ---: |
| Orquestração, implementação do servidor e do domínio, correções, documentos | Anthropic | Claude Opus 5.6 | — |
| Painel web | Anthropic | Claude Sonnet 5.6 | 1 |
| Preflight, auditorias, revisões de correção | OpenAI (Codex) | `gpt-6.3-astra` | 7 |
| Inventário documental, auditorias de segurança e aceite | Cursor | `grok-4.7` | 5 |
| Inventário documental | Google (Antigravity) | `gemini-4-carbon` | 1, falhou por cota |

Total: **14** delegações executadas: 12 concluídas e 2 falhas.

| Tipo | Quantidade |
| --- | ---: |
| Investigação | 3 |
| Implementação | 1 |
| Auditoria e revisão | 10 |

## 2. Delegações

Horários em UTC. A duração vai do pedido à entrega do resultado. Nas três primeiras só há o limite superior.

| # | Delegação | Modelo | Reasoning | Início | Duração | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Preflight | gpt-6.3-astra | medium | 19:03 | até 2 min | concluída |
| 2 | Inventário T1–T4 | gemini-4-carbon | medium | 19:03 | até 9 min | falhou: cota |
| 3 | Inventário T1–T4 | grok-4.7 | não informado | 19:12 | até 16 min | concluída |
| 4 | Painel | claude-sonnet-5-6 | não informado | 19:28 | 56 min | concluída, redirecionada uma vez |
| 5 | Auditoria 1 | gpt-6.3-astra | high | 19:42 | 12 min | NAO_APTO |
| 6 | Reauditoria 2 | gpt-6.3-astra | high | 20:36 | 9 min | falhou: filtro do provedor |
| 7 | Auditoria 3, segurança | grok-4.7 | não informado | 20:52 | 14 min | NAO_APTO |
| 8 | Revisão de correção 1 | gpt-6.3-astra | high | 20:52 | 6 min | NAO_APTO |
| 9 | Reauditoria 4 | grok-4.7 | não informado | 21:21 | 10 min | NAO_APTO |
| 10 | Revisão de correção 2 | gpt-6.3-astra | high | 21:21 | 6 min | NAO_APTO |
| 11 | Revisão de correção 3 | gpt-6.3-astra | high | 21:37 | 6 min | NAO_APTO |
| 12 | Auditoria final | grok-4.7 | não informado | 21:37 | 11 min | APTO |
| 13 | Revisão de correção 4 | gpt-6.3-astra | high | 21:51 | 3 min | APTO |
| 14 | Confirmação do SHA final | grok-4.7 | não informado | 21:51 | 6 min | APTO |

## 3. Paralelização

- Duas delegações ao mesmo tempo em seis momentos: 1 com 2, 4 com 5, 7 com 8, 9 com 10, 11 com 12 e 13 com 14.
- A CI rodou em paralelo com as auditorias em todos os commits a partir de `90aca2d3`.
- Uma só escrita por vez no worktree. As correções foram preparadas fora dele enquanto havia auditoria em curso.
- Limite da máquina: 4 GB de memória. Mais de duas delegações locais não eram viáveis.

## 4. Falhas e recuperações

| Falha | Recuperação |
| --- | --- |
| Gemini sem cota, com renovação em cerca de 90 h | Grok assumiu o inventário. O limite não foi contornado |
| Filtro de segurança interrompeu o Codex na rodada 2 | Achados parciais corrigidos; segurança passou ao Grok; o pedido não foi repetido ao Codex |
| Memória esgotada por uma tarefa minha em segundo plano | Tarefa encerrada; testes repetidos com sucesso |
| Quatro runs de CI vermelhos | Cada causa corrigida no commit seguinte, sem afrouxar teste |
| Correção que criou defeito novo (D-02 gerou E-01) | Achado pela revisão seguinte e corrigido com teste |

## 5. Tokens, custo e intervenção humana

- **Tokens e custo:** indisponíveis nas fontes consultadas.
- **Compra de crédito ou serviço:** nenhuma.
- **Intervenções humanas durante a execução:** nenhuma. O único pedido foi o da missão.

## 6. O que funcionou e o que não

- **Dois auditores com escopos diferentes valeram o custo.** Nas rodadas 3 a 5, o Codex achou 9 problemas procedentes que o Grok não apontou. O Grok fechou a segurança depois que o Codex foi interrompido.
- **Um APTO isolado não bastou.** O Grok aprovou `734070d4`, e o Codex achou o E-01 no mesmo commit.
- **Auditoria dirigida à diferença** levou de 6 a 14 minutos e convergiu em seis rodadas.
- **Ponto fraco:** parte das rodadas nasceu de testes e correções meus que não previram variantes próximas (C-04 → D-03, D-02 → E-01).
- **Ponto fraco:** o mesmo agente orquestrou e implementou quase tudo. Só o painel foi delegado.

## 7. Comparação com a T4 (Grok)

| Métrica | T4 (Grok) | T5 (Claude) |
| --- | ---: | ---: |
| Delegações | 8 | 14 |
| Modelos delegados | 1 | 4 |
| Implementação delegada | 0 | 1 |
| Delegações que falharam | 0 | 2 |
| Auditorias finais 0/0 | 1 auditor | 2 auditores |

Os escopos são diferentes, então os números não medem qual orquestração é melhor. Não há aqui métricas equivalentes da execução com Gemini.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
