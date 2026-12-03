---
id: RISKS-V05-B3
title: "Registro de riscos e dependências do B3"
type: risk-register
status: proposed
authors: [claude]
created: 2026-12-03
related_documents: [PLAN-V05-B3, RISKS-V04, CLOSE-V05-B2, HOMOLOG-V05, CONTRACTS-V05-B3]
---

# Registro de riscos e dependências do B3

Complementa [[RISKS-V04]] e o registro RB2-R01 a R10 de [[CLOSE-V05-B2]], sem alterá-los. **Nenhum risco é declarado resolvido aqui:** a resolução depende de teste, auditoria e, quando aplicável, aceite humano.

## 1. Riscos herdados que o B3 toca

| Risco | Classe atual | Ação no B3 | Classe esperada depois do B3 (sujeita a auditoria) |
|---|---|---|---|
| RB2-R08 credenciais restauradas | Condição do G1 integral | Barreira C-B3-02 | Tratado com teste; condição do G1 cumprida se auditada |
| RB2-R01 trava da CLI | Dívida (G3) | C-B3-01 | Tratado com teste |
| RB2-R02 aberturas em cópias | Dívida (G3) | C-B3-01 | Tratado com teste |
| RB2-R03 resíduos em claro | Condição do G3 | O B3 não cria resíduo em claro novo (AC-B3-34) | **Inalterado: condição do G3** |
| RB2-R05 mutações sem Windows | Ressalva de evidência | Campanha Windows dirigida aos componentes novos | Reduzida para os componentes do B3; inalterada para os do B2 |
| RB2-R06 diagnóstico da ponte | Ressalva não bloqueante | Nenhuma (sem dependência técnica) | Inalterado |
| R-10 | Bloqueia o piloto (DA-10) | C-B3-07 | Tratado com teste e limite residual declarado; o aceite não substitui |
| R-13 | Bloqueia o G1 | Propriedade por credencial no Bearer (AC-B3-60) | Comprovação E4 completa |
| R-04 a R-06 (ponte) | Bloqueiam a exposição remota | O adaptador não usa a ponte | Inalterados |

## 2. Riscos de execução do B3

| # | Risco | Probabilidade / impacto | Mitigação | Gatilho de revisão |
|---|---|---|---|---|
| RB3-01 | A barreira de restauração falha de forma **aberta** numa falha parcial (por exemplo, a cópia é instalada antes de a barreira avançar) | média / **alto** (credencial revogada volta a valer) | A barreira avança antes; testes de falha injetada por passo; mutação de cada passo; revisão dirigida do Codex no fim de A | Qualquer sobrevivente nas mutações da barreira |
| RB3-02 | A campanha de autorização ultrapassa 150 min com as linhas novas | alta / médio | Partição e retomada (§15.4); só nas fatias que mudam a tabela; `workflow_dispatch` | Execução acima de 120 min |
| RB3-03 | Latência do DPAPI (até 4,5 s) somada à `discovery` excede o limite de 10 s do Codex | baixa / médio | Leitura preguiçosa; `initialize` sem credencial; medida em H-20 | `initialize` acima de 1 s |
| RB3-04 | Formato e local de skill diferentes entre Claude Code e Codex | média / médio | Fonte única e empacotamento por cliente; confirmação na homologação; nada presumido | Falha de H-01 em um cliente |
| RB3-05 | `EPERM`/`EBUSY` na renomeação atômica da fila no Windows (antivírus, indexador) | média / médio | Repetição limitada; item preservado; mutações Windows | Falha intermitente no CI Windows |
| RB3-06 | Aparência de "pronto para escrita" antes da onda 6 (ferramentas visíveis, documentação) | média / alto | Escrita desligada por padrão; `tools/list` filtrado; HOMOLOG-V05 sem promoção; a skill diz o estado | Qualquer escrita de agente antes do registro do proprietário |
| RB3-07 | PRs empilhados divergem quando uma fatia congelada recebe correção | média / médio | Merge para frente; reauditoria dirigida do delta; registro da identidade auditada | Commit numa fatia já auditada |
| RB3-08 | Crescimento do briefing antecipa o Context Builder do B4 | média / baixo | Composição sem nova lógica de seleção (C-B3-08); revisão de escopo no checkpoint B | Código novo de ranqueamento ou seleção |
| RB3-09 | Redação de R-10 com falso negativo em formato não previsto | alta / alto (no piloto) | Variações testadas; limite declarado; categorias e modo `strict` como defesa principal | Segredo de teste servido sem ocultação |
| RB3-10 | Heartbeat em memória perdido em reinício é lido como abandono | baixa / baixo | Presença `unknown` nunca encerra (Q26); a skill explica | — |
| RB3-11 | Falta de mecanismo de fila fora do Windows bloqueia a homologação em outra plataforma | baixa / baixo | Uso oficial é Windows (S2); declarado como limite | Pedido de uso em outra plataforma |
| RB3-12 | Limites de uso do ambiente interrompem frentes ou campanhas (ocorreu no B2) | alta / médio | Checkpoints frequentes; partições retomáveis; worktrees descartáveis | Interrupção |
| RB3-13 | Agente cria pedidos em excesso em `approvals` (ruído) | média / baixo | Limites por lote; agrupamento no B5; sem efeito de autorização | Volume anômalo na homologação |
| RB3-14 | A identidade Git normalizada falha com remotos incomuns (porta, subcaminho, espelho) | média / baixo | Teste de tabela; ambiguidade sempre devolvida ao humano | Falha de H-02 |

## 3. Dependências

| Dependência | Tipo | Necessária para | Situação |
|---|---|---|---|
| Integração autorizada do PR #19 | Proprietário | Reconciliar a base deste plano e iniciar B3-A | Pendente (CI `47150318965` em andamento) |
| Revisão independente deste plano (Codex) | Revisor | Autorização do B3 | Pendente ([[HANDOFF-REVIEW-PLAN-V05-B3]]) |
| Autorização do B3 e respostas Q-B3-01 a 13 | Proprietário | T-A0 | Pendente |
| Issue do B3 | Proprietário | Rastreio do bloco | Pendente (Q-B3-11) |
| Autenticação do Claude Code CLI e aprovação do servidor; política de aprovação do Codex | Proprietário | Onda 1 real (AC-B3-62), G2 | Pendente (registrado desde o B0) |
| Máquina Windows para DPAPI e fila | Ambiente | AC-B3-34, 36, 40, 61 | Runner do CI e máquina do proprietário; duas máquinas só no G3 |
| Minutos de Actions no Windows | Proprietário | Campanha Windows (Q-B3-09) | Pendente |
| Parecer do Codex do G1 integral e aprovação do proprietário | Revisor e proprietário | Ondas 5 e 6 | Futuro |
| Duas máquinas, cifragem de volume, RB2-R03, B2-INF-05, conectores Notion | Proprietário e ambiente | G3 (fora do B3) | Inalterado |
