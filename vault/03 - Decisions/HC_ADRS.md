---
id: ADRS-HC
title: "Decisões do Hermes Code: índice, precedência e substituições"
type: index
status: active
related_documents: [ADR-HC-001, ADR-HC-002, ADR-HC-003, ADR-HC-004, ADR-HC-005, AUDIT-ARCH-HERMES-T3]
authors: [claude]
created: 2026-12-24
---

# Decisões do Hermes Code

Fontes: Plano de Transição v0.2 (página privada do Notion) (direção aprovada por Pedro em 2026-12-24) e `vault/06 - Audits/AUDITORIA_ARQUITETURA_HERMES_T3.md`.

## Índice

| ADR | Tema | Estado | Ratificação |
| --- | --- | --- | --- |
| [[ADR-HC-001]] | pivot, modularidade, standalone | accepted (2026-12-25, D1) | aceito por Pedro (Ordem Executiva T2) |
| [[ADR-HC-002]] | identidade, autorização, Default Deny | accepted (2026-12-25, D1) | aceito por Pedro com confirmação nominal de `DA-01` (escopo local de confiança) |
| [[ADR-HC-003]] | persistência e recuperação | accepted (2026-12-25, ratificado) | **ratificado por Pedro (Estratégia C)** com base no Run `51824856308` e auditoria Grok 4.7 (`0` bloqueantes); ressalvas `NB-01..NB-04`, `NB-07` obrigatórias na Onda 3 |
| [[ADR-HC-004]] | sessões, contexto, evidência, aprovação | accepted (2026-12-25, D1) | aceito por Pedro com definições vinculantes (RFC 8785 UTF-16, `DigestPort`, regras de grupo e aceite) |
| [[ADR-HC-005]] | upstream e continuidade | accepted (2026-12-25, D1) | aceito por Pedro (Ordem Executiva T2) |

Aprovação de direção não é aceite de ADR. Nenhum destes documentos autoriza T2, merge ou alteração funcional.

## Precedência

1. Decisões expressas do proprietário prevalecem sobre a redação dos ADRs.
2. Enquanto `proposed`, os ADRs HC não revogam nada.
3. Os ADRs da v0.4 e v0.5 continuam vigentes **no standalone**, inclusive depois do aceite dos ADRs HC.
4. ADR-V05-001 (Default Deny) continua prevalecendo em conflito de autorização.

## Notas de substituição parcial a aplicar no aceite

Os documentos abaixo **não foram alterados**. No aceite, cada um recebe uma nota datada, sem apagar texto, como foi feito com o ADR-LOCAL-FIRST-001. O alcance é sempre o Hermes Code.

| Documento | Trecho | Situação proposta | Por |
| --- | --- | --- | --- |
| ADR-V05-002 | item 1 | substituído — aplicada no Hermes Code (2026-12-25); standalone preservado | HC-001 |
| ADR-V05-002 | itens 2 a 6 | não implementados no MVP (item 4 tratado em HC-002) — aplicada no Hermes Code (2026-12-25); standalone preservado | HC-001 |
| ADR-V05-003 | item 1 e parte de autorização do item 2 | substituídos ou adiados — aplicada no Hermes Code (2026-12-25); standalone preservado | HC-002 |
| ADR-V05-003 | item 3 (DA-01) | confidencialidade por projeto substituída por integridade (exclusivo instalação local de confiança) — aplicada no Hermes Code (2026-12-25); standalone preservado | HC-002 |
| ADR-V05-004 | item 4 (sessões) | refinado — aplicada no Hermes Code (2026-12-25); standalone preservado | HC-004 |
| ADR-V05-005 | item 1 | substituído — aplicada no Hermes Code (2026-12-25); standalone preservado | HC-003 |
| ADR-V05-005 | itens 2 e 4 | sem objeto no MVP — aplicada no Hermes Code (2026-12-25); standalone preservado | HC-003 |
| ADR-V04-002 | autenticação local | substituída — aplicada no Hermes Code (2026-12-25); standalone preservado | HC-002 |
| ADR-V04-007 | filtro por associação | não se aplica (chaves compostas mantidas) — aplicada no Hermes Code (2026-12-25); standalone preservado | HC-002 |

## Pendências

1. Aceite dos ADRs HC-001, 002, 004 e 005.
2. Confirmar o efeito sobre DA-01.
3. Autorizar e executar os ensaios do HC-003; ratificar ou rever.
4. Fechar os pontos abertos de revisão da entrega (HC-004).
5. Versionar o relatório de auditoria junto com estes ADRs, que o citam.

## Nota de reconciliação T1-GOV (2026-12-25)

Os cinco ADRs HC e o `AUDIT-ARCH-HERMES-T3` foram versionados na branch isolada `t1-gov/transition-readiness` (pendência 5 acima). Todos os ADRs permanecem `proposed`; a ratificação do `ADR-HC-003` continua bloqueada até os ensaios `HC3-E1..E10`. Ver `docs/evidence/t1-gov/governance-inventory-and-reconciliation.md` e `docs/evidence/t1-gov/by-bypass-map.md`.

No frontmatter do `AUDIT-ARCH-HERMES-T3`, a referência `INDEPENDENT_REAUDIT4_V05_B2` saiu de `related_documents` e passou a `external_branch_references`, porque o arquivo só existe fora desta branch e não tem `id:`. O corpo do relatório não mudou.

## Nota de aceite D1 (2026-12-25)

Na Ordem Executiva T2 (`docs/evidence/t1-gov/t2-executive-authorization-2026-12-25.md`), Pedro aceitou formalmente `ADR-HC-001`, `ADR-HC-002` (com confirmação nominal de `DA-01`, limitada ao modelo de instalação local de confiança desta fase), `ADR-HC-004` (com definições vinculantes completas) e `ADR-HC-005`, resolvendo as pendências 1, 2 e 4 acima. As notas datadas de substituição parcial foram aplicadas em `ADR-V05-002`, `ADR-V05-003`, `ADR-V05-004`, `ADR-V04-002` e `ADR-V04-007` (alcance exclusivo do Hermes Code; standalone integralmente preservado).

O `ADR-HC-003` permanece `proposed` (`ratification: blocked-until-trials`) e `ADR-V05-005` **não** foi alterado. A decisão para `ADR-HC-003` é a Alternativa (a): pausar após a Etapa 0 (`HC3-E1..E10` e auditoria adversarial independente) para ratificação humana.

> **Esclarecimento de histórico (2026-12-25, NB-06):** A frase original "Nenhum destes documentos autoriza T2..." e a lista `## Pendências` acima são preservadas como histórico anterior ao aceite `D1`. As pendências 1, 2, 4 e 5 estão concluídas; resta exclusivamente a pendência 3 (decisão humana de ratificação do `ADR-HC-003` após os ensaios concluídos no Run `51824856308` e auditados por Grok 4.7 com `0` bloqueantes — ver `docs/evidence/t1-gov/t2-stage0-hc3-decision-dossier.md`).

## Nota de ratificação ADR-HC-003 e liberação D3 (2026-12-25)

Na Ordem Executiva T2 de Implementação Autônoma (2026-12-25), Pedro ratificou formalmente a **Estratégia C** do `ADR-HC-003` (`status: accepted`, `ratification: ratified`), concluindo a pendência 3 e satisfazendo a condição suspensiva de `D3`. As notas datadas de substituição parcial foram aplicadas em `ADR-V05-005` (alcance exclusivo do Hermes Code; item 3 `DA-05` mantido; standalone integralmente preservado).

A execução autônoma das Ondas 1–4 está autorizada em `t2/hermes-core` (push exclusivo para `github/t2/hermes-core`), sujeita aos gates documentados e às ressalvas `NB-01..NB-04`, `NB-07` (Onda 3) e `NB-05` (CI). `D4`, `D5`, merge, release, publicação e homologação final da T2 permanecem **não autorizados** / pendentes de nova decisão humana.

## Nota de homologação T2 e T3 e transição T4 (2026-12-26)

Esta nota registra, sem alterar nenhuma seção ou nota histórica acima:

- **T2 = `HOMOLOGADA` (2026-12-26):** decisão formal de Pedro vinculando `github/t2/hermes-core` @ `a53bbfca77f2790d2afc75dfaa71a4a1087cc5a9`, CI Run `51900932205` (`13/13` `success`) e parecer final `codex` / `gpt-6.3-astra` `APTO COM RESSALVAS` (`0` bloqueantes, `4` não bloqueantes `NB-07..NB-10` diferidos sem dispensa à T3). Ver [[DOSSIE-HOMOLOGACAO-T2]].
- **T3 = `HOMOLOGADA` (2026-12-26):** autorização executiva `T3-D1..T3-D3` (`docs/evidence/t3/t3-executive-authorization-2026-12-26.md`) executada integralmente nas Ondas `T3-0..T3-3` (incluindo fechamento sem dispensa de `NB-07..NB-10`, `NB-A03`, `NB-02`/`NB-07`/`NB-08` da T3-1, `R-01` e `B-01..B-06`/`NB-09..NB-14`). Decisão formal de Pedro (`docs/evidence/t3/t3-homologation-decision-2026-12-26.md`) vinculando `github/t3/hermes-ui-context` @ `29b1bd6f544958485f1417a8aad0f1638c9c7054`, CI Run `51993550575` (`14/14` `success`, `22/22` + `49/49` mutações `killed`, `22/22` SHA-256 OK) e parecer final `codex` / `gpt-6.3-astra` **`APTO`** (`0` bloqueantes, `0` não bloqueantes). Ver [[DOSSIE-HOMOLOGACAO-T3]].
- **Limites residuais e transição T4 (`PREPARADA — BLOQUEADA`):** todos os limites arquiteturais residuais (`DA-01`, `DA-05`, canais externos ao briefing, `BY-11` Electron/`keepalive`/`sendBeacon`/ServiceWorker, `VACUUM INTO` físico, `NB-04` da T3-2 e `BY-01`/`BY-02`/`BY-09`) seguem reconhecidos **sem dispensa**. A transição documental e técnica para a T4 foi consolidada em [[DOSSIE-TRANSICAO-T4]] e `docs/evidence/t4/t4-readiness-and-acceptance-matrix.md`, **sem iniciar implementação da T4**. `D4`, `D5`, merge, PR, tag, release, deploy, standalone Hermes e uso de dados/credenciais reais permanecem **não autorizados**.

---

> **Cópia publicada e sanitizada.** 1 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
