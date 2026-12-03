---
id: HOMOLOG-V05
title: Situação de viabilidade e homologação da v0.5
type: test-register
status: active
authors: [claude]
created: 2026-12-01
related_documents: [SPIKES-V05, ACCEPT-V05, PLAN-V05, DOC-AUDIT-V05, CP-V05-B0]
---

# Situação de viabilidade e homologação da v0.5

Registro vivo. Atualize uma linha só com evidência nova. Nunca promova um nível sem prova.

## Níveis

| Nível | Significado | Vale para encerrar critério? |
|---|---|---|
| **NI** · Não iniciada | Nenhuma prova | Não |
| **VT** · Viabilidade técnica | Mecanismo comprovado em sandbox, com scripts e dados sintéticos, sem cliente ou ambiente real completo | Não |
| **HP** · Homologação parcial | Exercida em cliente, máquina ou serviço real, mas sem todos os cenários do critério. A parte coberta é indicada | Não |
| **HR** · Homologação real concluída | Todos os cenários do critério executados em ambiente real, com evidência registrada e aceita pelo proprietário | Sim (os critérios D02, D09 e D11 exigem HR) |

## Situação em 2026-12-01 (B0), com a linha da tabela Default Deny atualizada em 2026-12-02

| Item | Gate | Critério | Nível | Evidência | Falta | Ação do proprietário |
|---|---|---|---|---|---|---|
| Homologação local pós-merge da v0.4 | G0 (base) | — | **HR** | RELEASE_REPORT_V04; reexecução na auditoria em `9d497f2`: 303/301/2, navegador 37/37 | — | — |
| Transporte MCP stdio | G2 | D03 | VT | [[SPIKES-V05]] S1, 23/23 | Implementação real (B3) | — |
| Codex como cliente | G2 | D02 | **HP** (protocolo) | `initialize` e listagem reais; chamadas retidas pela política do cliente | Chamadas de leitura e escrita reais; reconexão; erros | Configurar a política de aprovação de ferramentas (recomendado `writes`) |
| Claude Code como cliente | G2 | D02 | **HP** (configuração) | Servidor reconhecido em `claude mcp list` ("Pending approval"); modo não interativo sem autenticação | Conexão, chamadas, reconexão, erros | Autenticar o CLI e aprovar o servidor |
| Fila com o Hermes indisponível | G2 | D10 | VT | S1 (fila, reinício, revogação, autoridade) | Implementação real e clientes reais | — |
| Várias credenciais por agente (DA-04) | G2 | D04 | **VT** (implementada no B2, núcleo, sandbox) | PR-A `08f579f`: `tests/v05-b2-a-credenciais.test.mjs` (revogação individual, segredo nunca persistido) | Bearer e rotas de agente (B3); auditoria do Codex | Revisar o PR-A |
| Credencial protegida por máquina (DPAPI) | G3 | D09 | VT (1 máquina) | S2 | Segunda máquina | Disponibilizar a segunda máquina (DA-08) |
| Portabilidade em duas máquinas | G3 | D09 | NI | — | Duas máquinas físicas, letras diferentes, trava, restauração | Confirmar as máquinas (DA-08) |
| Backup cifrado | G3 | D09 | **VT** (implementado no B2) | PR-B `93c8a8d`: `tests/v05-b2-c-backup-crypto.test.mjs` | Restauração em outra máquina (D09) | Definir a guarda da frase de recuperação |
| Cifragem de volume dos dados reais (DA-05) | G3 | D09, D11 | NI | Restrição identificada: BitLocker To Go fora das edições habilitadas (Home; inferência) | Escolher e homologar a tecnologia (candidato VeraCrypt) | Aprovar a tecnologia após a homologação |
| Conector Notion próprio no Claude Code | G3 | D02, EXT-01 | NI | — | Consulta e edição de página de teste autorizada | Configurar o conector no cliente (DA-08) |
| Conector Notion próprio no Codex | G3 | D02, EXT-01 | NI | — | Idem | Idem |
| Acesso ao vault autorizado pelos clientes | G3 | EXT-02 | NI | — | Leitura e escrita na raiz autorizada; consolidação; reindexação | Indicar a raiz autorizada |
| Tabela Default Deny | G1 | D01 | **VT** (implementada no B1, núcleo); **G1 parcial: núcleo aprovado em 2026-12-02** | [[CLOSE-V05-B1]]: `main` `5bfad90` (árvore = `e8ace83`), 560/560, navegador 37/37, smoke, CI 7/7 no PR e verde pós-merge; parecer independente APTO COM RESSALVAS | G1 integral: itens que dependem de B2/B3 (E4); revalidação com coleções e regras novas | Decidir o B2 ([[PLAN-V05-B2]]) |
| R-10 (segredos e informações não autorizadas) | G3 | D11, D12 | NI | — | Redação, modo estrito e categorias no conteúdo servido (B3) | — |
| R-02 (hardlink) | G3 | EXT-02 | **VT** (B2, teste com hardlink real) | PR-B: `tests/v05-b2-d-hardlink.test.mjs` | Auditoria; EXT-02 real | — |
| REM-004 | G4 | D14 | aberto | Sem recorrência em 37/37 na auditoria (não o resolve) | Causa ou aceite formal | Decidir no D14 |
| Piloto Capital SP ERP | G3/G4 | D11 | NI | — | Todo o B7 | Autorizar as categorias (DA-02) |

## Atualização de 2026-12-02 (B2)

| Item | Nível | Evidência | Falta |
|---|---|---|---|
| AgentRun, seis estados, supervisão (D05) | VT (núcleo, sandbox) | PR-A: `tests/v05-b2-b-agentrun-*.test.mjs`, `tests/v05-b2-a-supervisao.test.mjs` | Rotas de agente (B3), auditoria |
| Modo portátil e trava (D09 parcial) | VT (uma máquina, raiz movida) | PR-B: `tests/v05-b2-c-*.test.mjs` | Duas máquinas físicas (B6) |
| R-11, R-12 | tratados com teste | PR-A: `tests/v05-b2-d-*.test.mjs` | Auditoria |

## Atualização de 2026-12-03 (B2 integrado e encerrado em sandbox)

As linhas acima ficam como estavam; esta seção registra só a mudança de situação. Detalhes em [[CLOSE-V05-B2]].

| Item | Nível | Evidência | Falta |
|---|---|---|---|
| Credenciais por agente, associação, supervisão (D04) | **Implementado em sandbox (núcleo)**, integrado na `main` `2c7aa63` | Pareceres independentes até `163e75a`; `npm test` 762/762 (22.13.0, 24.23.0, 26.14.0); CI 46987393902 10/10 e 47112307532 6/6 | Bearer e rotas `agents/v1` (B3); RB2-R08 antes de credenciais reais (G1 integral) |
| AgentRun, seis estados, presença (D05) | **Implementado em sandbox (núcleo)**, integrado | Idem | Heartbeat e rotas de agente (B3) |
| Modo portátil, trava R1, desligamento seguro, backup cifrado (D09 parcial) | Implementado em uma máquina, integrado | Idem; B2R-01a/b/c encerrados | Duas máquinas, DPAPI, cifragem de volume, resíduos em claro (G3) |
| Default Deny estendido (G1, revalidação parcial) | Revalidado para o B2 (3.202 mutações, nenhuma sobrevivente) | CI 46987393902; campanha local no SHA da `main` | Rotas do B3 (E4); **G1 integral pendente** |
