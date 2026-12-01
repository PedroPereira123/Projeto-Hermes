---
id: REPORT-V04
title: Relatório da v0.4 · Infrastructure, Persistence & Connectivity
type: release-report
status: published
authors: [claude]
created: 2026-11-30
base_commit: 9e12b6c1f6457e5ec421bd9621f477561fa2370a
branch: feature/v0.4-infrastructure
related_documents: [CP-HERMES-V04, TEST-V04, SEC-REVIEW-V04, HANDOFF-V05, ATLAS-INFRA-V04, REAUDIT-V04, IND-AUDIT-V04, RISKS-V04, ADR-V05-001]
---

# Relatório da v0.4

## Publicação (2026-12-01)

**Publicada: tag `v0.4.0` no commit de merge `cdbff56` (PR #10). Apta para uso local com ressalvas; não pronta para produção pública.**

| Verificação | Resultado |
|---|---|
| Merge do PR #10 | feito pelo responsável; `cdbff56` integra `3889fd5`, árvore idêntica à homologada |
| CI pós-merge na `main` | [46689071472](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46689071472): 6/6 (Ubuntu 22.13/24/26, Windows 22.13/24, Chrome e smoke) |
| CI do PR antes do merge | `631874e`: três execuções 6/6; `3889fd5`: 6/6 |
| Homologação local (Windows, Node 26.13.1) | `npm ci`; `npm test` 303: 301 aprovados, 2 pulados, 0 falhas; navegador 37/37; smoke aprovado |
| Versão | `package.json` 0.4.0 |

Parecer: [[IND-AUDIT-V04]]. Riscos: [[RISKS-V04]]. **REM-001: corrigido** (causa confirmada, IND-V04-012). **REM-004: risco aberto.** Requisito antes de credenciais reais de agentes: [[ADR-V05-001]]. Servidor e ponte só no ambiente local.

## Histórico deste relatório

Estado anterior: preparada para revisão, não integrada.

> **Reauditoria (2026-12-01):** este relatório descreve a v0.4 até `4424c6d`. O CI desse commit **falhou** no Windows (não estava aprovado como a seção abaixo previa) e a reauditoria encontrou um defeito no Node 22.13 do Windows e duas brechas de autorização, já corrigidos. O parecer vigente é o de [[REAUDIT-V04]]: **não integrar** enquanto os GATES 4 e 6 estiverem abertos. A integração com o GitHub foi depois homologada com dados reais (leitura e sandbox, [[GH-HOMOLOG-V04]]); ficou aberto um defeito de gravação na ressincronização (REM-014).

## Parecer de integração

**Apta para revisão; integrar somente com as condições abaixo.** Recomendo, antes do merge:

1. **Validar a leitura real do GitHub** (exige autorização para usar a credencial). As consultas mudaram para a paginação. Durante o desenvolvimento a principal ficou quebrada sem que as fixtures percebessem; foi corrigida e hoje, fora o `endCursor`, é idêntica à homologada. As de continuação, check-runs e PR nunca falaram com a API real.
2. **Revisão independente da autorização e da ponte.** A revisão registrada é do próprio autor e encontrou quatro brechas, já corrigidas.
3. **CI do Pull Request aprovado**, incluindo Node 22.13.0 no Linux e no Windows, que não foi executado localmente.

Todo o trabalho (implementação, testes e revisão) foi feito pelo Claude.

## Entregas

| Área | Entrega |
|---|---|
| Persistência | SQLite com esquema versionado, integridade por projeto, transações, registro de alterações, backup e restauração |
| Migração | prévia, quarentena, idempotência, substituição explícita, v0.1 a v0.3.2, sem apagar a origem |
| Concorrência | versão por registro, mesclagem por campo, grupos acoplados, conflitos resolvíveis, `epoch`, `opId` |
| Identidade | contas, sessões revogáveis, cinco papéis, isolamento, autoridade do GitHub no servidor |
| Ponte local | funcional e testada em conexão local; remota apenas preparada ([[BRIDGE-ARCH]]) |
| Memória e Git | leitura em lote, orçamento e cancelamento, modo estrito, redaction unificada, proveniência, ancestralidade, paginação |
| GitHub | sincronização no servidor, paginação, CI como evidência, transferência (parcial), bloqueio legado |
| Interface | entrada, primeiro uso, Infraestrutura, indicador de sincronização |

## Decisões arquiteturais

[[ADR-V04-001]] a [[ADR-V04-009]]. As de maior efeito: **SQLite embutido** em vez de PostgreSQL (opção preferida para uma implantação central que ainda não existe); **Node mínimo 22.13**; persistência **ligada por padrão** no `npm start`; ponte por **consulta longa assinada**.

## Dependências e custos

Nenhuma dependência nova (execução: `yaml`; desenvolvimento: `@playwright/test`). **Custo: zero.** Nenhuma contratação, infraestrutura externa, credencial real, publicação na internet, dado privado ou escrita externa.

## Migrações

Estado do domínio: continua na versão 2, com campos opcionais novos. Banco: três migrações (estado; identidade; ponte e sincronização).

## Testes e medições

259 testes Node aprovados e 2 pulados no Windows; 37 de navegador no Edge; smoke da v0.3 aprovado. Detalhes, defeitos achados no caminho e medições em [[TEST-V04]]. Destaque: índice de 1.000 documentos de 46,5 s para 0,39 s; uma edição com 1.000 nós importados, 60 ms.

## Definition of Done

| # | Critério | Situação |
|---|---|---|
| 1 | v0.3.2 homologada e preservada | atendido; a tag `v0.3.2` segue só local, sem autorização de publicação |
| 2–4 | persistência, migração testada, concorrência tratada | atendidos no modo central |
| 5–6 | autenticação, autorização e isolamento | atendidos, sem revisão independente |
| 7–8 | ponte funcional e acesso restrito | atendidos **em conexão local no Windows**; CI cobre Linux se aprovado |
| 9 | Memory e Branch Intelligence operacionais | atendido |
| 10–11 | lote medido e ancestralidade exata | atendidos |
| 12 | proteção do exportado | aprimorada; detecção por padrões, sem garantia |
| 13 | GitHub somente leitura | atendido |
| 14 | riscos corrigidos ou documentados | atendido ([[SEC-REVIEW-V04]]) |
| 15 | CI aprovado | atendido: PR e `main` 6/6 |
| 16 | testes anteriores passando | atendido, com duas asserções atualizadas de propósito ([[TEST-V04]]) |
| 17–19 | documentação, checkpoints e recuperação | atendidos; os checkpoints foram escritos ao final, não a cada bloco |
| 20 | limites de acesso remoto documentados | atendido |
| 21 | `main` preservada | atendido |

## Riscos residuais

Os de [[SEC-REVIEW-V04]] e mais:

- ~~API real do GitHub não exercitada~~ exercitada na reauditoria, com 20 cenários em sandbox real ([[GH-HOMOLOG-V04]]). REM-014 (ressincronização regravava todos os nós) corrigido e verificado na sandbox. Em aberto: REM-013 (arquivado aparece como não encontrado).
- **Uma falha intermitente em aberto** no teste de primeiro acesso: 1 em 10 execuções completas, não reproduzida e sem causa identificada ([[TEST-V04]]).
- Autorização por regras de bloqueio: campo novo nasce permitido a quem escreve.
- Estado transferido inteiro ao navegador; validação relê o projeto a cada envio.
- Pendências sem conexão ficam só na memória da aba.
- No modo do navegador, as limitações de concorrência e de armazenamento continuam.
- CLA-AUD-002 e 003, COD-AUD-006 e transferência de Issue estão **parciais**.

## Limitações

Sem acesso por outros aparelhos; ponte remota não implantada nem testada; sem TLS, segundo fator, credencial de agente, PostgreSQL, GitHub App, webhooks ou escrita externa. A interface não cadastra fontes documentais: elas são autorizadas por configuração. Os commits exclusivos além dos 200 primeiros não são paginados na interface. Aparelhos físicos, leitor de tela, Firefox e Safari não avaliados.

## Execução

Veja o README e [[ATLAS-INFRA-V04]]. Resumo: `npm ci`, `npm start`, criar a conta com o código do terminal.

**Atenção:** quem já usava o Atlas passa a ver a tela de conta ao rodar `npm start`. Os dados do navegador continuam lá e podem ser migrados no primeiro acesso, no mesmo navegador e endereço. `ATLAS_PERSISTENCE=off` volta ao comportamento anterior.

## Próximas etapas

[[HANDOFF-V05]].
