# Autorização Executiva T2 — Registro formal de decisões e D1 (2026-12-25)

- **Data:** 2026-12-25
- **Autoridade:** Pedro — proprietário do Projeto Hermes
- **Destinatário:** Gemini Neon — coordenador de execução
- **Estado de entrada:** `T1 HOMOLOGADA · T1-GOV CONCLUÍDA`
- **Estado autorizado:** `T2 AUTORIZADA COM GATE DE PERSISTÊNCIA PENDENTE`
- **Modo operacional:** `REMOTE-FIRST, HUMAN-ON-EXCEPTION` até `05/01/2027`
- **Governança Notion:** `instructions_version=0.0.6`
- **Placeholders:** `<HOME>`, `<WORKSPACE_ROOT>`, `<HERMES_T13_ROOT>`, `<LOCAL_HOST>`

> **Consequência operacional vinculante:** D3 foi concedida com condição suspensiva. As Ondas 1–4 permanecem bloqueadas até a ratificação humana expressa do `ADR-HC-003`. Não há promoção condicional automática, mesmo com 10/10 `PASS` nos ensaios e zero bloqueantes na auditoria.

## 1. Matriz de decisões formais

| Decisão | Resultado | Alcance e limites |
| --- | --- | --- |
| `D1` — ADRs e definições arquiteturais | `AUTORIZADO` | Aceite formal de `ADR-HC-001`, `ADR-HC-002` (com confirmação nominal de `DA-01`), `ADR-HC-004` e `ADR-HC-005`, mais definições complementares abaixo |
| `D2a` — Ensaios `HC3-E1..E10` | `AUTORIZADO` | Parte A (`hc3-trials-harness.mjs --run`) e Parte B (protótipo descartável de integração real contra `b7bcf3bfe4`), Ubuntu e Windows 2025, com auditoria adversarial independente |
| `D2b` — Push da branch descartável de ensaios | `AUTORIZADO` | Exclusivamente `github/t2-stage0/hc3-trials` no fork `PedroPereira123/hermes-code`. Sem force-push, PR, merge, tag ou release |
| `D3` — Início da T2 e branch de implementação | `AUTORIZADO`, sujeito ao gate | Branch `t2/hermes-core`, `pnpm install` apenas em CI remoto e push exclusivo para `github` tornam-se executáveis **somente após** ratificação humana expressa do `ADR-HC-003` |
| `EARLY` — Antecipação da Onda 1 | `NÃO AUTORIZADO` | Zero código funcional da Onda 1 ou antecipação do núcleo puro antes da ratificação |
| `D4` — Integração do PR #19 e Issue #15 | `NÃO AUTORIZADO` | Não integrar PR #19, não aplicar patch RS-1..RS-5 remotamente, não fechar nem alterar Issue #15 |
| `D5` — Publicação do dossiê sanitizado T1 | `NÃO AUTORIZADO` | Não publicar pacote sanitizado, não fazer push de branch documental, não alterar os 6 documentos históricos v0.5 no remoto, não reescrever histórico Git |
| `ADR-HC-003` — Ratificação | **Alternativa (a): PAUSAR APÓS ETAPA 0** | Permanece `status: proposed` e `ratification: blocked-until-trials`; sem promoção condicional automática |

## 2. Baseline e verificação inicial das worktrees

| Item | Esperado | Verificado em 2026-12-25 |
| --- | --- | --- |
| Código homologado (`t1/remediation/t1-candidate`) | `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2` | `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2`, limpo (CI Run `51794547435`, 11/11 `success`) |
| Baseline original | `40c2f88e9d3b7fdb0d60d64d1825a09b99f99009` | preservada (remote `origin` local proibido para push) |
| Aceite T1 (`t1/remediation/t1-homologation-dossier`) | `38a5eff5b07f7bcb814a58d28287013e4eb61a2c` | congelada |
| Fechamento T1-GOV (`t1-gov/transition-readiness`) | `833ddc0268f95abe283cd91f21683e3ae83e1d70` | `833ddc0268f95abe283cd91f21683e3ae83e1d70`, limpo (auditoria Grok 4.7: `APTO COM RESSALVAS`, 0 bloqueantes) |
| Worktree T2 (`<HERMES_T13_ROOT>/t2-worktree`) | `t2/hermes-core` = `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2` | limpa, sem alterações funcionais de T2 e sem `node_modules` |
| Harness `scripts/t1-gov/hc3-trials-harness.mjs` (Git blob) | `840050563f9d0afc5877725a4903174a3ff5fa52` | `840050563f9d0afc5877725a4903174a3ff5fa52` |
| Harness `scripts/t1-gov/hc3-trials-harness.mjs` (SHA-256 binário via `git cat-file blob`) | `ff94c284218599bc573bda419f116e10a6350b9b772d895258f5f1d7c92f7202` | `ff94c284218599bc573bda419f116e10a6350b9b772d895258f5f1d7c92f7202` |
| `msiexec.exe` preservado | não encerrar | preservado |
| Node local | `<HOME>/hermes-t1/node/node.exe` | `v26.15.1` |

## 3. Definições vinculantes de D1

### 3.1 ADRs aceitos e ADR retido

- **`ADR-HC-001` — `accepted`:** `packages/hermes-core` puro e independente, `packages/contracts` com contratos explícitos, `apps/server/src/hermes` para integração e adaptadores, continuidade do standalone, separação entre gestão de projetos e orquestração de agentes (o Hermes não é um novo orquestrador concorrente).
- **`ADR-HC-002` — `accepted`, com confirmação nominal de `DA-01`:** no Hermes Code, a confidencialidade por projeto é substituída por integridade por projeto, **exclusivamente dentro do modelo de instalação local de confiança previsto para esta fase**. Sessões autorizadas podem alcançar projetos diferentes, sujeitas às regras de integridade, autorização e validação aplicáveis. **Limitação obrigatória:** esta decisão não autoriza disponibilizar a mesma política de acesso irrestrito entre projetos em instalações multiusuário, compartilhadas, expostas publicamente ou com usuários de diferentes níveis de confiança; nesses cenários, será exigida nova decisão arquitetural de isolamento e confidencialidade antes da disponibilização. Autenticação, autorização, Default Deny, auditoria e integridade permanecem ativos. No standalone, a `DA-01` original permanece preservada.
- **`ADR-HC-004` — `accepted`, com definições vinculantes completas:** JSON canônico RFC 8785 com ordenação de chaves por unidades de código UTF-16 (`Array.prototype.sort`, não por ponto de código Unicode); `trim` e normalização para LF nos campos textuais definidos pelo contrato; sem normalização NFC; exclusão de campos voláteis; vetores de teste obrigatórios para Unicode, espaços, quebras de linha, campos ausentes e valores nulos; `deliveryContentHash` (SHA-256 do conteúdo material canônico) e `deliveryRevision` (SHA-256 da representação canônica de `{projectId, nodeId, sequence, deliveryContentHash}`); regras de mudança material para folhas e grupos; exceções para `weight` e `dependencies`; regras de aceite (`criterion.met: false → true` não invalida; `true → false` invalida e reinicia; grupo não concluído não satisfaz dependências nem conclui ancestrais; mudança material em filha após aprovação do grupo invalida aprovação do grupo; nova revisão reinicia revisão técnica e aprovação por `resetAcceptance`).
- **`ADR-HC-005` — `accepted`:** continuidade com T3 Code, fronteiras modulares, paridade verificável, isolamento de alterações e ausência de modificações indiscriminadas em componentes upstream.
- **`ADR-HC-003` — `proposed` (`ratification: blocked-until-trials`):** **não alterado.** Aguarda conclusão da Etapa 0, auditoria adversarial independente e decisão humana formal de Pedro.

### 3.2 Definições complementares confirmadas em D1

1. **`DigestPort`** confirmada como quarta porta pura, ao lado de `ClockPort`, `IdPort` e `HermesRepositoryPort`.
2. **CRUD humano na T2** exclusivamente por RPC autenticado, sem interface gráfica.
3. **Alerta analítico em `HC3-E9`:** quando o `p95` de escrita ultrapassar `50 ms`, emitir alerta analítico sem reprovação automática apenas por esse indicador.
4. **Responsáveis nominais por `BY-01..BY-12`** confirmados conforme [by-bypass-map.md](by-bypass-map.md), sem inventar novos responsáveis.
5. **Decisor único de autorização, Default Deny e controles de integridade** mantidos integralmente (inclusive bloqueio de sessões `mcp-client` pelo `subject`).

### 3.3 Notas de substituição parcial aplicadas (exclusivamente no Hermes Code)

Aplicadas como notas datadas sem apagar o histórico original, preservando integralmente a vigência no standalone:

- `ADR-V05-002` (por `ADR-HC-001` e `ADR-HC-002` item 4)
- `ADR-V05-003` (por `ADR-HC-002`, incluindo limitação obrigatória de `DA-01`)
- `ADR-V05-004` (por `ADR-HC-004`, item 4 sessões)
- `ADR-V04-002` (por `ADR-HC-002`)
- `ADR-V04-007` (por `ADR-HC-002`)

**Não alterado:** `ADR-V05-005` (suas substituições parciais dependem da ratificação do `ADR-HC-003`).

## 4. Restrições de execução e push

- Branch de governança (`t1-gov/transition-readiness`): **estritamente local** (sem push).
- Único destino remoto autorizado nesta fase: `github` → `refs/heads/t2-stage0/hc3-trials` em `PedroPereira123/hermes-code`, sem force-push, sem PR, sem merge e sem release.
- Proibidos: `origin` local (baseline `40c2f88e9d`), `upstream`, `main`, `t1/remediation/t1-candidate`, `t2/hermes-core` (até ratificação de `ADR-HC-003`), `t1-gov/transition-readiness`.
- Notebook 4 GiB RAM: comandos locais em série, um agente de escrita por vez, sem `pnpm install`/typecheck/lint geral/suítes pesadas locais.
- Meta de custo adicional: US$ 0 (somente runners públicos gratuitos padrão no GitHub Actions).

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
