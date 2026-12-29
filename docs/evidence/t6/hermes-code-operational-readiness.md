# Hermes Code — Matriz de prontidão operacional

- **Data:** 2026-12-29
- **Retrato de:** `d91066fa20a031a53e290e2101750c0c35d7e907`, T6 homologada em 29/12/2026 para uso pessoal com dados sintéticos
- **Regra:** concluir a T6 não autoriza produção. Cada linha abaixo é uma decisão diferente.

## 1. As dimensões, separadas

| Dimensão | Hoje | Falta | Quem decide |
| --- | --- | --- | --- |
| **Conclusão técnica do roteiro** | T0–T6 homologadas. [Decisão da T6](t6-homologation-decision-2026-12-29.md) | Nada. Não há T7 autorizada | Pedro |
| **Conclusão do escopo funcional autorizado** | Completa para T1–T6. Itens do Plano v0.2 sem etapa foram adiados por `T6-D7` | Nada nesta etapa | Pedro |
| **Uso pessoal com dado sintético** | Aplicativo próprio provado em Windows descartável, com perfil separado do T3 Code. Instalado na máquina de Pedro, com a [etapa A do ensaio](t6-local-installation-and-rehearsal-2026-12-29.md) parcial | Decisões de Pedro no ensaio e a etapa B | Pedro |
| **Uso com dado real** | **Não pronto e proibido**. [Proposta de piloto](t6-d4-pilot-proposal.md) escrita, não autorizada | As sete condições da [matriz](t6-readiness-and-acceptance-matrix.md), seção 5.1: entre elas `DA-05` na máquina-alvo, frase guardada fora dela, sistema operacional com correções e prova de que não há acesso remoto | Pedro, `T6-D3` e `T6-D4` |
| **Distribuição a terceiros** | **Não pronto e proibido** | Marca própria, licenças, assinatura, canal de atualização, suporte | Pedro, decisão própria de release |
| **Produção** (rede, várias pessoas, operação contínua) | **Não pronto e fora do roteiro** | Nova arquitetura de isolamento (`DA-01`), operação, monitoramento, resposta a incidente | Pedro, novo roteiro |

## 2. Capacidades

| Capacidade | Estado | Limite |
| --- | --- | --- |
| Roteiro, atividades, dependências, progresso | Homologada | Web |
| Revisão, aprovação, decisões, evidências | Homologada | Uma pessoa decide |
| Briefing com prévia, consentimento e hash | Homologada | Só o canal do briefing é governado. O envio direto a uma conversa de Claude ou Codex é recusado (`ENS-01`): exporte e cole |
| Vínculo com conversas, continuidade e handoff | Homologada | Um ambiente. Relação entre ambientes depende de `R8` |
| Observação de Git, CI e terminal | Homologada | Somente leitura |
| Fontes externas por referência | Homologada | Só cofre sintético |
| Backup e restauração | Concluída na T6 | No pacote, recusa sem frase válida. Banco inteiro |
| Volume cifrado obrigatório (VeraCrypt) | Concluída na T6 | `NOT_RUN` na máquina de uso (`T6-A8`) |
| Painel no desktop | Provado no aplicativo instalado | Só na janela do próprio aplicativo |
| Aplicativo empacotado | Provado na CI | Uso pessoal, sem assinatura (`RR-04`), sem atualização automática |
| Supervisão e aprendizagem | **Só o modelo** | Escrita negada no servidor, sem tela |
| Mobile | **Não existe** | Fora do escopo |

## 3. Funcionalidades adiadas ou recusadas

| Item | Decisão | Para reativar |
| --- | --- | --- |
| `R8`, projeto entre ambientes | Adiada (`T5-D2`) | Nova decisão e segundo ambiente |
| Sync com GitHub ou rede | Adiada (`T5-D3`) | Nova decisão; redação antes de `applyImport` (`T5-A8`) |
| Escrita externa | Recusada (`T5-D5`) | Nova decisão e controles próprios |
| Versão pública do produto | Não autorizada | Nova decisão e, antes dela, a correção do `R99`, limite do detector aceito só para uso pessoal |
| Importador do standalone | Adiado (`T6-D5`) | Nova decisão |
| Duas máquinas físicas, aprendizagem, OpenCode (T5 do Plano v0.2) e supervisão (matriz de paridade do mesmo plano) | Adiados (`T6-D7`) | Nova decisão |
| Mobile e acesso remoto | Fora | ADR que trate `DA-01` |

## 4. Restrições permanentes

1. Agente não aprova. Fim de sessão não conclui atividade.
2. O Hermes não copia conteúdo de cofre, não escreve nele e não tem cliente Notion.
3. Nenhuma ferramenta MCP do Hermes sem ADR.
4. Instalação local de confiança, uma pessoa.
5. Nenhum dado ou credencial real antes de `DA-05` e de autorização.
6. O nome e a marca do T3 Code não identificam o produto distribuído.
7. As migrações publicadas não mudam.

## 5. Integração, merge e release

| Ato | Situação |
| --- | --- |
| Merge das branches T1–T5 na `main` de `hermes-code` | Nenhum foi feito. A cadeia T2 a T5 está em branches próprias. Exige decisão, de preferência depois da T6 |
| PR, tag, release | Nenhum. Exigem decisão |
| Merge da branch documental em `Projeto-Hermes` | Não autorizado. A branch basta para consulta |
| Atualização controlada do upstream (`ADR-HC-005` critério 2) | Nunca feita. A triagem de `T6-D6` não a substitui |
| Standalone: PR #19 e Issue #15 (`D4`) | Pendentes, fora da T6 |
| Nome de usuário local já exposto em seis documentos v0.5 na `main` do `Projeto-Hermes` (parte de `D5`) | Anterior a estas etapas. Corrigir exige mudança na `main`, não autorizada. O histórico continuaria a contê-lo |
| Proteção da `main` (`RB2-R14`) | Pendente de Pedro |

## 6. O que cada resultado da T6 vai significar

| Se a T6 for homologada… | Então |
| --- | --- |
| …sem piloto | Roteiro técnico concluído, aplicativo pronto para uso pessoal nos limites aprovados. Dado real continua proibido |
| …com piloto aprovado depois | Dado real autorizado **só** nas categorias e no projeto do piloto |
| Em qualquer caso | Distribuição e produção continuam exigindo decisão própria |

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
