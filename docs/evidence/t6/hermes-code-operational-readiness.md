# Hermes Code — Matriz de prontidão operacional

- **Data:** 2026-12-27
- **Retrato de:** `881f7225e6b7374a3c8d0df272fb0c024be5a6ad`, T5 homologada, T6 não iniciada
- **Regra:** concluir a T6 não autoriza produção. Cada linha abaixo é uma decisão diferente.

## 1. As dimensões, separadas

| Dimensão | Hoje | Falta | Quem decide |
| --- | --- | --- | --- |
| **Conclusão técnica do roteiro** | T0–T5 homologadas | T6 de ponta a ponta e homologação | Pedro, `T6-D1` e homologação |
| **Conclusão do escopo funcional autorizado** | Completa para T1–T5. Itens do Plano v0.2 ficaram sem etapa | Decidir a lacuna (`T6-D7`) | Pedro |
| **Uso pessoal com dado sintético** | Possível pelo código-fonte, em perfil isolado. O aplicativo empacotado **não** está pronto: ainda se identifica como T3 Code e usa a pasta padrão dele | `T6-1` | Pedro, `T6-D2` |
| **Uso com dado real** | **Não pronto e proibido** | As sete condições da [matriz](t6-readiness-and-acceptance-matrix.md), seção 5.1: entre elas `DA-05` na máquina-alvo, frase guardada fora dela, sistema operacional com correções e prova de que não há acesso remoto | Pedro, `T6-D3` e `T6-D4` |
| **Distribuição a terceiros** | **Não pronto e proibido** | Marca própria, licenças, assinatura, canal de atualização, suporte | Pedro, decisão própria de release |
| **Produção** (rede, várias pessoas, operação contínua) | **Não pronto e fora do roteiro** | Nova arquitetura de isolamento (`DA-01`), operação, monitoramento, resposta a incidente | Pedro, novo roteiro |

## 2. Capacidades

| Capacidade | Estado | Limite |
| --- | --- | --- |
| Roteiro, atividades, dependências, progresso | Homologada | Web |
| Revisão, aprovação, decisões, evidências | Homologada | Uma pessoa decide |
| Briefing com prévia, consentimento e hash | Homologada | Só o canal do briefing é governado |
| Vínculo com conversas, continuidade e handoff | Homologada | Um ambiente. Relação entre ambientes depende de `R8` |
| Observação de Git, CI e terminal | Homologada | Somente leitura |
| Fontes externas por referência | Homologada | Só cofre sintético |
| Backup e restauração | Homologada | Em claro sem frase; banco inteiro |
| Painel no desktop | **Não provado** | Mesmo cliente web, sem teste no Electron |
| Aplicativo empacotado | **Não pronto** | `T6-1` |
| Supervisão e aprendizagem | **Só o modelo** | Escrita negada no servidor, sem tela |
| Mobile | **Não existe** | Fora do escopo |

## 3. Funcionalidades adiadas ou recusadas

| Item | Decisão | Para reativar |
| --- | --- | --- |
| `R8`, projeto entre ambientes | Adiada (`T5-D2`) | Nova decisão e segundo ambiente |
| Sync com GitHub ou rede | Adiada (`T5-D3`) | Nova decisão; redação antes de `applyImport` (`T5-A8`) |
| Escrita externa | Recusada (`T5-D5`) | Nova decisão e controles próprios |
| Importador do standalone | Sem decisão | `T6-D5` |
| Duas máquinas físicas, aprendizagem, OpenCode (T5 do Plano v0.2) e supervisão (matriz de paridade do mesmo plano) | Sem decisão | `T6-D7` |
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
