---
id: DOSSIE-TRANSICAO-T6
title: "Dossiê Executivo de Transição para a T6 — Hermes Code"
type: audit
status: final-reviewed
gate_status: T5_HOMOLOGADA_T6_PREPARADA
created: 2026-12-27
updated: 2026-12-27
t5_homologated_sha: 881f7225e6b7374a3c8d0df272fb0c024be5a6ad
t5_ci_run_id: "52176799717"
related_documents: [DOSSIE-HOMOLOGACAO-T5, DOSSIE-TRANSICAO-T5, DOSSIE-HOMOLOGACAO-T4, ADR-HC-001, ADR-HC-002, ADR-HC-003, ADR-HC-005, ADR-V05-005]
authors: [claude-opus-5-6]
---

# Dossiê Executivo de Transição para a T6 — Hermes Code

27/12/2026 · **`T5 = HOMOLOGADA`** · **`T6 = PREPARADA — AGUARDANDO AUTORIZAÇÃO HUMANA`**

Documento só preparatório. **Nenhum código ou branch da T6 foi iniciado.** A T6 é a última etapa do roteiro atual, e concluí-la não autoriza produção.

## 1. Base

| Item | Valor |
| --- | --- |
| Código | [`t5/hermes-memory-sources`](https://github.com/PedroPereira123/hermes-code/tree/t5/hermes-memory-sources) @ `881f7225e6b7374a3c8d0df272fb0c024be5a6ad` |
| CI | [`52176799717`](https://github.com/PedroPereira123/hermes-code/actions/runs/52176799717), mutações 140/140 |
| Banco | V1–V6. V6 `166e766cd52e87b8bdfea4115c67c79cf7bd210cb573b78c70c84b4e3695ec29` |
| Decisão T5 | [t5-homologation-decision-2026-12-27.md](../../docs/evidence/t5/t5-homologation-decision-2026-12-27.md) |

## 2. Escopo

O plano original pedia: reauditoria, correções, backup, importação, rollback, marca própria e um piloto de baixo risco com o Capital SP ERP. As transições homologadas acrescentaram o Electron empacotado, a assinatura (`RR-04`) e a cifragem integral (`DA-05`).

**Entra na T6**

1. Aplicativo desktop empacotado, com identidade e pasta próprias, provado contra `BY-11`.
2. Nenhum backup em claro no modo protegido, e banco vivo e WAL em local cifrado.
3. Migração, recuperação e volta à versão anterior ensaiadas.
4. Condições para dado real decididas e documentadas.
5. Regressão, mutações e auditoria final.

**Só entra com decisão:** piloto, importador, exportação por projeto, assinatura paga, mobile, atualização do upstream.

**Fica fora:** `R8`, sync, escrita externa, uso remoto ou por várias pessoas, `D4`, `D5`, mudança de compartilhamento e envio das branches históricas.

A alocação de cada tema, com a fonte, está na [matriz](../../docs/evidence/t6/t6-readiness-and-acceptance-matrix.md), seção 2.

## 3. O que a preparação descobriu

| Achado | Consequência |
| --- | --- |
| O aplicativo empacotado usa hoje o identificador, o nome e a pasta de dados padrão do T3 Code | Não abrir o pacote numa máquina com o T3 Code em uso antes de `T6-1`. `T3CODE_HOME` sozinho não isola: o perfil do Electron fica em outro lugar |
| A barreira `BY-11` existe para as páginas do desktop que o servidor controla, mas nunca foi provada no pacote | Núcleo de `T6-1` |
| O upstream está mais de mil commits à frente da base (medição com SHA na matriz, seção 2), e a atualização controlada pedida pelo `ADR-HC-005` nunca foi feita | `T6-D6`. A triagem não encerra essa obrigação |
| O plano de retorno ao standalone, pedido pelo `ADR-HC-001`, não foi encontrado | Documento em `T6-3` |
| Duas máquinas, aprendizagem e OpenCode estavam na T5 do Plano v0.2, e supervisão na matriz de paridade. Nenhuma matriz posterior os recolheu | `T6-D7`. A homologação da T5 não muda, porque valeu para o escopo de `T5-D1` |

## 4. Pacote

| Documento | Conteúdo |
| --- | --- |
| [Matriz de prontidão e aceite](../../docs/evidence/t6/t6-readiness-and-acceptance-matrix.md) | Alocação, prontidão, 16 critérios, ondas, validação, restrições, decisões |
| [Modelo de ameaças](../../docs/evidence/t6/t6-threat-model.md) | 17 ameaças e limites |
| [Prontidão operacional](../../docs/evidence/t6/hermes-code-operational-readiness.md) | Uso pessoal, dado real, distribuição e produção, separados |
| [Handoff para o Codex](../../docs/evidence/t6/HANDOFF_T6_CODEX.md) | Ponto de partida do próximo orquestrador |
| [Auditorias da transição](../../docs/evidence/t6/t6-transition-audits.md) | Pareceres independentes deste pacote: quatro rodadas, `APTO` do Codex (correção) e do Grok (segurança e publicação) |

## 5. Decisões

**Para começar `T6-0`:** `T6-D1` (autorizar as ondas `T6-0` a `T6-5`) e `T6-D6` (upstream).
**Antes de `T6-1`:** `T6-D2` (uso pessoal ou distribuição, e assinatura). É melhor responder junto com as duas primeiras.
**Durante a etapa:** `T6-D3` (cifragem e guarda da frase), `T6-D5` (importador) e `T6-D7` (lacuna da T5 original).
**Depois da homologação técnica:** `T6-D4` (piloto).

Recomendação: autorizar `T6-D1` para uso pessoal sem distribuição, fazer a triagem de segurança do upstream em `T6-0` e adiar o piloto. As opções estão na matriz, seção 8.

## 6. Rollback da etapa

Abandonar a branch T6. A T5 não muda. Se a T6 criar migração nova, um banco migrado só volta à T5 por um backup anterior, e `T6-A9` exige provar esse caminho.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
