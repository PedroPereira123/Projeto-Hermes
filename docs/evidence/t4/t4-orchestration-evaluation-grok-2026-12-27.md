# Avaliação da orquestração T4 — Grok

- **Data:** `2026-12-27`
- **Orquestrador da execução T4:** Grok 4.7 (`cursor` / Grok Build)
- **Thread principal:** `<ID_LOCAL>`
- **Fontes:** lista de threads T3 Code do projeto, transcript da thread principal, pareceres das auditorias
- **Regra:** nenhuma métrica indisponível foi inventada

## 1. Provedores e modelos efetivamente utilizados

| Papel | Provedor | Modelo | Uso observado |
| --- | --- | --- | --- |
| Orquestração e implementação | `cursor` | `grok-4.7` | Thread principal da T4 |
| Preflight e auditorias independentes | `codex` | `gpt-6.3-astra` | Todas as delegações da execução T4 |

Não há evidência, nesta thread de execução, de delegação a Gemini, Claude ou outro modelo durante a implementação T4.

A preparação documental da transição T4 (rodadas de auditoria da transição, thread pai `<ID_LOCAL>`) é anterior e distinta desta execução. Não entra na contagem abaixo.

## 2. Delegações por modelo

Contagem verificável na lista de threads filhas da execução T4 (`includeSubagents`):

| # | Título | Modelo | Reasoning | Estado |
| --- | --- | --- | --- | --- |
| 1 | T4 preflight read-only SHA check | `gpt-6.3-astra` | `medium` | completed |
| 2 | T4-0 independent audit | `gpt-6.3-astra` | `high` | completed |
| 3 | T4-1/T4-2/T4-3 independent read-only audit | `gpt-6.3-astra` | `high` | completed |
| 4 | T4 independent re-audit after B-01..B-09 | `gpt-6.3-astra` | `high` | completed |
| 5 | T4 independent re-audit after remaining blockers | `gpt-6.3-astra` | `high` | completed |
| 6 | T4 independent re-audit after B-03 B-04 B-06 B-08 | `gpt-6.3-astra` | `high` | completed |
| 7 | T4 focused re-audit of terminal identity and BY-11 | `gpt-6.3-astra` | `high` | completed |
| 8 | T4 focused re-audit after BY-11 timeout fix | `gpt-6.3-astra` | `high` | completed |

- **Total de delegações da execução T4:** `8`
- **Por modelo:** `gpt-6.3-astra` = `8`; outros modelos = `0`
- **Reasoning:** `medium` = `1` (preflight); `high` = `7` (auditorias)

## 3. Distribuição por complexidade

| Classe | Quem executou | Exemplos |
| --- | --- | --- |
| Preflight somente leitura | Codex `medium` | SHA, branch, schema V4 |
| Implementação, CI, remediação | Grok 4.7 na thread principal | Ondas T4-0..T4-3 e correções pós-auditoria |
| Auditoria independente | Codex `high` | T4-0, T4 completa, reauditorias, auditorias focadas |

A implementação não foi delegada. As auditorias foram sempre cross-provider.

## 4. Paralelização efetiva

- A thread principal implementou e corrigiu em série no worktree `t4-worktree`.
- As auditorias rodaram em modo `async`; a thread principal aguardou o parecer antes de declarar conclusão.
- Não houve duas escritas simultâneas no mesmo worktree.
- CI remoto e builds locais ocorreram em sequência com a implementação, não em paralelo com outra escrita.

## 5. Falhas de delegação, recuperações e substituições

| Evento | Evidência | Efeito |
| --- | --- | --- |
| Interrupções da thread principal | Transcript: "cut short", context handoff, timeout do worker SDK | A execução foi retomada no mesmo mandato; nenhum parecer foi inventado |
| Typecheck local `effect-tsgo` | OOM / processo local sem progresso útil | A verificação ficou a cargo da CI remota |
| `PATH` sem Node 26 | Node do sistema ausente; usado `<USER_HOME>\hermes-t1\node` | Recuperação local, sem troca de provedor |
| Falha de delegação Codex | Nenhuma falha de `delegate_task` registrada nas 8 threads filhas | Sem substituição de provedor |
| Substituição de modelo | Não ocorreu | Auditorias permaneceram em `gpt-6.3-astra` |

## 6. Tokens e custos

- Consumo de tokens: **indisponível** nas fontes consultadas.
- Custo monetário incremental: o regime exigia `US$ 0`; **não há fatura ou medição de custo** nesta avaliação.
- CI: runs GitHub Actions do repositório `PedroPereira123/hermes-code`; custo unitário **não medido** aqui.

## 7. Limitações da orquestração

1. Um único modelo auditor (`gpt-6.3-astra`) em todas as rodadas da execução T4. A independência foi de provedor em relação ao Grok, não de diversidade de auditores.
2. A implementação ficou concentrada no orquestrador; não houve paralelização de ondas.
3. Métricas de tokens, custo e tempo por delegação não estão disponíveis para comparação quantitativa.
4. Interrupções da thread principal exigiram retomada manual pelo ambiente; a continuidade dependeu do transcript e do worktree.
5. Verificações pesadas locais (typecheck completo, build web) foram lentas ou inviáveis no notebook.

## 8. Recomendações para a T5

1. Manter auditoria cross-provider obrigatória, com Codex `gpt-6.3-astra` `high` como padrão já comprovado.
2. Se houver segundo auditor disponível sem custo incremental, usá-lo só na rodada final, para comparação com a metodologia Gemini.
3. Delegar à auditoria apenas leitura; manter uma única escrita no worktree de implementação.
4. Registrar, em cada onda, SHA, CI run, veredito e contagem de delegações, para a comparação posterior.
5. Não iniciar T5 sem `T5-D1`. Não introduzir rede, credencial ou vault real sem decisão humana explícita.
6. Preferir CI remoto a typecheck local completo no notebook.
7. Tratar `BY-09` com fixtures sintéticas; não copiar conteúdo canônico do vault (`ADR-V05-004`).

## 9. Base para comparação com Gemini

Comparar depois, com a mesma grelha: provedor orquestrador, modelo auditor, número de delegações, reasoning, paralelização, falhas, substituições, tokens/custo se existirem, e se a auditoria final chegou a `0B/0NB` sem dispensar limites. Não há, neste registro, métricas Gemini da execução T4.

---

> **Cópia publicada e sanitizada.** 3 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
