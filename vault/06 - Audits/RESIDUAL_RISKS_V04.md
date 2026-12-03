---
id: RISKS-V04
title: Riscos residuais da v0.4 a tratar antes de qualquer exposição remota
type: risk-register
status: open
authors: [claude-independent-review]
created: 2026-12-01
related_documents: [IND-AUDIT-V04, SEC-REVIEW-V04, REAUDIT-V04, ADR-V05-001, HANDOFF-V05]
---

# Riscos residuais da v0.4

**Regra:** a v0.4 é para uso **local** (loopback). Nenhuma exposição remota (rede, túnel, proxy, ponte fora da máquina) antes de tratar todos os itens marcados **bloqueia exposição**. Itens aceitos para uso local continuam abertos aqui até serem resolvidos com teste.

| ID | Risco | Origem | Uso local | Exposição remota | Tratamento esperado |
|---|---|---|---|---|---|
| R-01 | Autorização "permitir para quem escreve" por coleção | IND-V04-001/002/003, REM-009/010 | aceito (corrigido onde encontrado) | **bloqueia**; bloqueia credenciais de agente | [[ADR-V05-001]] Default Deny |
| R-02 | **Hardlink** dentro da raiz autorizada expõe arquivo de fora dela | IND-V04-008 | aceito (exige escrita local) | **bloqueia** | recusar `nlink > 1` no modo `local`, com teste |
| R-03 | **Autoria de eventos e históricos** é texto do cliente (`by`, `approver`, eventos `sync`/`external_change` criáveis pela interface) | IND-V04-010, SEC-REVIEW-V04 risco 5 | aceito (`changes` guarda conta e origem reais) | **bloqueia** | autor e natureza definidos pelo servidor ([[ADR-V05-001]] item 3) |
| R-04 | **Replay na ponte após reinício**: nonces do núcleo e jobs vistos do executor só em memória; janela de 60 s | REAUDIT-V04, IND-AUDIT-V04 | aceito (exige captura de tráfego local) | **bloqueia** | registro persistente de nonces e jobs até expirar |
| R-05 | Chaves da ponte em claro (`keys` no banco e nos backups; `identity.json`) | REAUDIT-V04 | aceito | **bloqueia** | chave do núcleo fora do banco/backups; proteção do arquivo do dispositivo |
| R-06 | Sem limite de taxa próprio em `poll`/`result`; bloqueio global de pareamento permite negação | IND-AUDIT-V04 | aceito | **bloqueia** | limite por dispositivo e por origem |
| R-07 | Sem TLS, cookie `Secure`, segundo fator | SEC-REVIEW-V04 | aceito (loopback, Host/Origin conferidos) | **bloqueia** | TLS e 2º fator |
| R-08 | Banco e backups sem cifragem | SEC-REVIEW-V04 | aceito | **bloqueia** | cifragem em repouso |
| R-09 | Limites de tentativa de login só em memória | SEC-REVIEW-V04 | aceito | **bloqueia** | persistir limites |
| R-10 | Filtros Git com janela residual no modo `local`; padrões de segredo desconhecidos passam | CLA-AUD-002/003 parciais | aceito | **bloqueia** | modo estrito para fontes remotas; ocultação além das exportações |
| R-11 | `reset-password` reativa conta desativada sem aviso | IND-V04-009 | aceito (exige terminal) | revisar | confirmação explícita |
| R-12 | Alterar registro excluído em paralelo devolve 403 em vez de conflito | IND-V04-011 | aceito | revisar | tratar como conflito antes da autorização |
| R-13 | Agente sem credencial HTTP; resíduo de REM-010 (agente altera sessão em andamento de outro) | IND-V04-005 | sem efeito hoje | **bloqueia credenciais de agente** | [[ADR-V05-001]] item 4 |
| R-14 | Item arquivado indistinguível de removido | REM-013 | aceito | aceito | — |
| R-15 | Cobertura GitHub não homologada: responsáveis > 20, campos > 50, iteração, Project de organização, fine-grained em privado | REM-005 | aceito | revisar | homologar antes de uso com esses dados |
| R-16 | **REM-001** CI do Windows (travamento/`EBUSY`) | REAUDIT-V04, IND-V04-012 | corrigido com causa confirmada; CI 6/6 em três execuções de `631874e` | — | acompanhar o CI; `rmSync` do Node 22.13 não repete em `EBUSY` |
| R-17 | **REM-004** falha intermitente do primeiro acesso no navegador | REAUDIT-V04 | **aberto** | — | analisar a próxima ocorrência instrumentada |

REM-001 e REM-004 **não** são declarados resolvidos pela ausência de recorrência; ver [[CP-IND-AUDIT-V04]] para as execuções observadas.

## Classificação para agentes (v0.5)

Acrescentada em 2026-12-01 pelas decisões DA-03 e DA-10 do proprietário ([[ACCEPT-V05]]). Complementa a tabela acima, que permanece inalterada. Nenhum risco é declarado resolvido aqui.

| Risco | G1 (credenciais reais de agentes) | Piloto com dados reais | Tratamento na v0.5 |
|---|---|---|---|
| R-01 | **bloqueia** | bloqueia (via G1) | B1, Default Deny |
| R-02 | — | **bloqueia** a escrita de agentes no vault | B2, `nlink > 1` recusado |
| R-03 | **bloqueia** | bloqueia (via G1) | B1, autor do servidor |
| R-04, R-05, R-06 | ponte fora do fluxo de agentes (adaptador stdio) | idem | Continuam bloqueando a exposição remota; chave da ponte fora do banco antes de qualquer uso por agentes |
| R-07, R-09 | — | — | Continuam bloqueando a exposição remota |
| R-08 | — | **condição** (DA-05: cifragem obrigatória) | B2 (backup) e B6 (volume) |
| R-10 | — | **bloqueia** (DA-10) | B3: redação, modo estrito e categorias no conteúdo servido; tratamento obrigatório, aceite formal não substitui |
| R-11, R-12 | — | — | B2 |
| R-13 | **bloqueia** | bloqueia (via G1) | B1, propriedade de AgentRun |
| R-14 | — | — | aceito |
| R-15 | — | condição, se o piloto usar os casos não homologados | B7 |
| R-16 | — | — | acompanhar o CI |
| R-17 (REM-004) | — | — | aberto; D14 exige resolução ou aceite formal |

## Situação após o B1 (2026-12-01, branch `feature/v0.5-agent-integration`)

Tratamentos implementados no núcleo. **Nenhum risco é declarado resolvido antes do parecer do Codex ([[G1-REVIEW-V05]]) e das comprovações que dependem do B3.** Evidência em [[CP-V05-B1]].

| Risco | Tratamento no B1 | Evidência | Falta |
|---|---|---|---|
| R-01 | Default Deny: tabela única, esquema declarado, transições par a par, nenhuma dispensa por origem | `tests/v05-*`, mutações em `docs/evidence/v05-b1/mutations` | Revisão do Codex; rotas `agents/v1` (B3) |
| R-03 | Autoria, conta e hora dos atos definidas pelo servidor; naturezas de servidor recusadas a clientes | E1 (matriz e HTTP) | Revisão do Codex |
| R-13 | `ownerAccount` gravado pelo servidor; agente só altera a própria sessão; selo na sessão encerrada | E1 | Revisão do Codex; credencial real de agente (B2/B3) |
| R-12 | Não tratado no B1 | — | B2 |

## Nota do B2 (2026-12-02, sem alterar as linhas acima)

R-02, R-11 e R-12 receberam tratamento com teste no B2 (R-02 no PR-B; R-11 e R-12 no PR-A), ainda **não auditado** de forma independente e **sem merge**. A resolução formal fica para depois da auditoria do Codex. Ver `docs/evidence/v05-b2/RELATORIO_B2.md`.

## Encerramento do B2 (2026-12-03, sem alterar as linhas acima)

O registro consolidado dos riscos e dívidas do B2 (RB2-R01 a RB2-R10) está em [[CLOSE-V05-B2]], seção 5. Condicionam o **G1 integral**: RB2-R08 (credenciais restauradas). Condicionam o **G3**: RB2-R01 (trava da CLI), RB2-R02 (aberturas automáticas em cópias) e RB2-R03 (resíduos em claro), além de B2-INF-05.
