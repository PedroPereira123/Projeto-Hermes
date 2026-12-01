---
id: REVIEW-CODEX-V032
title: Revisão do trabalho recuperado do Codex
type: audit
status: recorded
authors: [claude]
created: 2026-11-30
base_commit: b40472a25a02516c698c380b188c2e8b65cc4ae1
recovery_commit: 929000eeb0a0cb3367520c86e89069d6b114152e
related_documents: [REPORT-V032, REPORT-V031, COD-AUDIT-V030]
---

# Revisão do trabalho recuperado do Codex

## Preservação

- Branch `recovery/codex-audit-v030`, commit `929000e`, pai `ab647eb`, publicada no GitHub (repositório **público**).
- 11 arquivos: 7 modificados e 4 novos, 285 inserções e 11 remoções.
- Montado com um índice temporário. Os hashes dos 11 arquivos, o índice e o `HEAD` do worktree original foram conferidos antes e depois: sem mudança.
- Conteúdo conferido arquivo por arquivo, ignorando diferença de fim de linha. Antes da publicação, uma busca por padrões de token, chave privada, endereço de e-mail e caminho pessoal no diff não retornou nada.
- Autoria do conteúdo: Codex. O commit foi montado pelo Claude. **A branch não é destinada a merge.**
- A pasta ignorada `.audit/` (7 logs da execução do Codex) **não** foi publicada: não faz parte dos 11 arquivos e logs podem conter caminhos locais. Continua apenas nesta máquina.

Os IDs `COD-AUD-###` dos testes dele não correspondem aos do relatório da Frente A.

## Decisões por proposta

| Item | Proposta do Codex | Decisão | Motivo |
|---|---|---|---|
| Segredos no manifesto | devolver os campos já sanitizados | já aplicada na 0.3.1 (HOM-031-001) | — |
| Diagnósticos com filtro | aviso genérico | já aplicada na 0.3.1 (HOM-031-002) | — |
| HOM-031-003 | consulta parcial quando há corte | aproveitada e ampliada | sem o campo Status, o item era rebaixado para "não iniciada" |
| HOM-031-004 | preservar marco em resposta parcial | adaptada | usa o critério de item completo do restante da reconciliação, em vez de `conclusive` |
| HOM-031-005 | todo `not_started` sem número é desconhecido; itens sem dados vão para "Aguardando dependências" | adaptada | a regra de desconhecido vale só para itens do GitHub, para não afetar tarefas locais; grupo próprio, "Aguardando dados da origem"; dependência não atendida continua visível |
| HOM-031-006 | preservar bloqueio manual | já corrigido na `main` pelo PR #6 | — |
| HOM-031-007 | limpar o percentual quando o campo está mapeado | ampliada | limpa também quando o mapeamento é desfeito |
| HOM-031-008 | comparar origem e Project | aproveitada, com complemento | o motivo das próximas ações não repete o item |
| HOM-031-009 | capturar a falha da cópia | **insuficiente**, refeita | a gravação seguinte sobrescrevia o único original; agora a gravação é suspensa |
| HOM-031-010 (teste de navegador) | — | satisfeito pela correção da `main` | os 2 testes dele passam sem alteração |
| Mudança em `tests/sync-v021.test.mjs` | usar "Todo" para isolar a dependência | aproveitada | necessária pela regra do HOM-031-005 |

Os cenários dele foram reescritos em `tests/hom-031-estabilizacao.test.mjs`, com casos adicionais. Os arquivos `codex-*` não foram incorporados.

## Testes originais como oráculo independente

| Código avaliado | Unitários (18) | Navegador (2) |
|---|---|---|
| `f52b9bc` (homologação da 0.3.1) | 1 passa | 0 passam |
| `b40472a` (`main` antes desta branch) | 5 passam | 2 passam |
| após as correções desta branch | 16 passam | 2 passam |

Esse resultado foi obtido sobre uma exportação de `5aa0d4e`; os commits posteriores tratam de CI, do runner de testes e de `tests/server.test.mjs`, sem tocar o código do produto. As 2 falhas restantes são divergências deliberadas:

- reconciliação COD-AUD-006 espera o item no grupo `waiting_deps`; esta versão usa `needs_data`;
- segurança COD-AUD-003 espera o aviso de cópia não salva dentro do texto de `error`; esta versão o informa em `backupSaved`.
