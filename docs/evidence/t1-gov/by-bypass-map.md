# T1-GOV — Mapa de contornos BY-01..BY-12

- **Data:** 2026-12-26 (atualizado após homologação formal da T3 em `29b1bd6f54`, Run `51993550575`, e preparação da transição T4)
- **Fonte dos textos:** Plano de Transição v0.2 (página privada do Notion), §8.
- **Estado:** responsáveis nominais de `BY-01..BY-12` **confirmados por Pedro em 2026-12-25** (Ordem Executiva T2, `D1`, [t2-executive-authorization-2026-12-25.md](t2-executive-authorization-2026-12-25.md)). Os controles exigidos na T2 (`BY-05`, `BY-08` sem modelos, `BY-10` escopo sintético e `BY-12`) e na T3 (`BY-03`, `BY-04`, `BY-06`, `BY-07`, `BY-08`, `BY-10` sintético, `BY-11` e `BY-12`) estão **verificados e homologados na T3** (`29b1bd6f54`, Run `51993550575`, auditoria `gpt-6.3-astra` `APTO` `0B/0NB`, decisão [t3-homologation-decision-2026-12-26.md](../t3/t3-homologation-decision-2026-12-26.md)). `BY-01`, `BY-02` e `BY-09` seguem `PLANEJADO` para `T4`/`T5` ([t4-readiness-and-acceptance-matrix.md](../t4/t4-readiness-and-acceptance-matrix.md)).

## 1. Como ler

- **Tratamento:** `bloquear`, `observar` ou `aceitar explicitamente`.
- **Estado atual:** `PLANEJADO` (controle descrito, sem código) ou `ABERTO` (falta decisão ou verificação).
- **Aplicabilidade:** fases em que o controle ou o negativo é exigido.
- Regra do plano: cada P0/P1 precisa de responsável, teste ou aceitação expressa; antes de escrita real, P0 críticos abertos bloqueiam.

## 2. Mapa

| ID | Contorno/Vetor | Prioridade | Dono designado (proposto) | Aplicabilidade | Tratamento | Controle técnico concreto | Gancho de teste negativo/auditoria | Estado atual |
|---|---|---|---|---|---|---|---|---|
| `BY-01` | terminal — "correlacionar run/worktree/branch e evidências; limitar operações sensíveis por política efetiva" | `P0` | Implementador da T4 (adaptador observacional) | `T3`, `T4` | observar; bloquear operação sensível | Vínculo run/worktree/branch na evidência; modo restrito da thread em atividade com gate; capacidade não homologada impede a operação | Comando no terminal que altera a worktree não conclui nem aprova nada; evidência sem run correlacionado fica marcada como não verificada | `PLANEJADO` |
| `BY-02` | Git nativo — "correlacionar run/worktree/branch e evidências; limitar operações sensíveis por política efetiva" | `P0` | Implementador da T4 (adaptador Git) | `T3`, `T4` | observar; bloquear operação sensível | Leitura de branch, SHA e worktree anexada à evidência; nenhuma escrita Git pelo Hermes | Commit ou push feito por fora não avança estado; SHA divergente do vínculo é sinalizado | `PLANEJADO` |
| `BY-03` | subagentes — "vínculos child-run e ambientes; detectar trabalho externo/órfão" | `P0` | Implementador da T3/T4 (vínculos) | `T3`, `T4` | observar | Vínculo pai–filho de run com ambiente e proveniência; relatório de órfãos | Run filho sem vínculo aparece como externo; run removido vira órfão sem concluir a atividade | `VERIFICADO_T3_3` (`29b1bd6f54`, Run `51993550575`: `isLinked` exclusivo para `child_run` ativo exato, isolamento de erro `NB-09` e mutantes `t3-b05-*` eliminados); T4 `PLANEJADO` |
| `BY-04` | worktrees — "vínculos child-run e ambientes; detectar trabalho externo/órfão" | `P0` | Implementador da T3/T4 (vínculos) | `T3`, `T4` | observar | Referência `(ambiente, identificador, proveniência)` por worktree; distinguir órfão de indisponível | Worktree apagada ou inacessível: órfão ou indisponível, sem rebaixar nem apagar dados | `VERIFICADO_T3_3` (`29b1bd6f54`, Run `51993550575`: `isLocalPath` por plataforma `B-01`, recusa de UNC misto/dispositivos/NUL e distinção `orphan` vs `unavailable`); T4 `PLANEJADO` |
| `BY-05` | MCP externo — "capacidades e proveniência, escopos mínimos; não presumir que todas chamadas passam no gateway" | `P1` | Implementador da T2 (limite de escopo); auditor independente | `T2`, `T4`, `T5` | bloquear na T2; observar depois | Nenhuma ferramenta MCP do Hermes; sessão `mcp-client` não chama método Hermes; proveniência registrada | Sessão `mcp-client` chamando método Hermes é recusada; inventário de ferramentas sem entrada Hermes | `VERIFICADO_T2` (Run `51900932205`); T4/T5 `PLANEJADO` |
| `BY-06` | composer/anexos — "preview/consentimento e redação antes da saída; outros canais permanecem risco; bloquear transmissão sensível se controle ausente" | `P0` | Implementador da T3 (Context Builder) | `T3` | bloquear | Prévia, consentimento explícito, redação e manifesto com hash antes do envio | Envio sem consentimento ou com segredo sintético é bloqueado; hash do manifesto igual ao enviado | `VERIFICADO_T3_2` (`6927a24051`, Run `51972749554`: prévia obrigatória, consentimento com SHA-256, redação `O(n)`, isolamento em `2.048` combinações e manifesto persistido; risco residual dos outros canais explicitado e `ABERTO`) |
| `BY-07` | handoff nativo — "checkpoints e proveniência; sinalizar handoff não governado" | `P1` | Implementador da T3 (handoff) | `T3`, `T5` | observar | Checkpoint Hermes com proveniência; marca de handoff sem manifesto | Handoff feito só pelo T3 aparece como não governado e não concede aceite | `VERIFICADO_T3_3` (`29b1bd6f54`, Run `51993550575`: `observedHandoffId` server-only, vínculo não retroativo, dedup pré-matching `NB-10` e SHA-256 imutável); T5 `PLANEJADO` |
| `BY-08` | provedor direto — "preview/consentimento e redação antes da saída; outros canais permanecem risco; bloquear transmissão sensível se controle ausente" | `P0` | Implementador da T2 (sem modelos) e da T3 (saída) | `T2`, `T3` | bloquear na T2; bloquear transmissão sensível depois; outros canais: aceitar explicitamente | T2 sem integração de modelos (núcleo sem rede nem driver); na T3, envio só pelo caminho com prévia | Teste de arquitetura: `hermes-core` não importa drivers nem rede; envio sensível sem controle é recusado | T2 `VERIFICADO_T2` (`boundary-rule` `22/22`); saída T3 `VERIFICADO_T3_2` (`6927a24051`, Run `51972749554`: envio governado só com prévia/consentimento e bloqueio de credenciais residuais); risco dos outros canais `ABERTO` |
| `BY-09` | vault externo — "checkpoints e proveniência; sinalizar handoff não governado" | `P1` | Implementador da T5 (memória) | `T5` | observar | Fonte, escopo, hash e data por leitura autorizada; omissão declarada | Fonte não autorizada não é servida; fonte indisponível vira omissão explícita | `PLANEJADO` |
| `BY-10` | env/segredos — "não logar segredos, declarar escopo" | `P2` original do Grok, elevar conforme dados e autorização | Implementador de cada fase; auditor independente | `T2`, `T3`, `T4`, `T5` | bloquear dados reais; observar logs | T2 só com dados sintéticos, sem segredos reais; redação em logs; escopo declarado | Segredo sintético não aparece em log, evidência, exportação nem erro; varredura no CI | T2/T3 sintético `VERIFICADO_T3_2` (`6927a24051`, Run `51972749554`: redação profunda `O(n)`, `4` formatos de cookie, `\p{Cf}` e `0` PII hits); `DA-05` obrigatória antes de dados reais |
| `BY-11` | browser/preview — "não logar segredos, declarar escopo" | `P2` original do Grok, elevar conforme dados e autorização | Auditor independente (verificação) e implementador da T3 | `T3`, `T4` | bloquear na origem de controle | Barreira `previewOriginGuard.ts` + `ServerBrowser.ts` (CDP `Fetch`, `routeWebSocket`, `Network.setBlockedURLs`, `framenavigated`, checagens síncronas); exceção restrita a `GET`/`HEAD` `/api/assets/*.pdf` | Agente com automação tenta aprovar pela própria interface; provado com servidor real + UI web real autenticada + Chromium real em Ubuntu e Windows 2025 (`401` origem estrangeira vs `101` origem própria) | `VERIFICADO_T3_3` (`ded171fcdb` Run `51941186241` + `29b1bd6f54` Run `51993550575`; `NB-A03` e `NB-14` fechados com popups `6b`/`6c` determinísticos; limites declarados para Electron/`keepalive`/ServiceWorker) |
| `BY-12` | RPC não chamada — "servidor Hermes é fonte de verdade gerencial, reconciliação; nunca inferir aceite" | `P1` | Implementador da T2 (serviços de domínio) | `T2`, `T3`, `T4` | bloquear inferência de aceite | Aceite só por operação explícita no servidor; reconciliação idempotente | Trabalho concluído sem RPC não muda execução formal, revisão nem aprovação; repetição não duplica evento | `VERIFICADO_T3_3` (`29b1bd6f54`, Run `51993550575`: reconciliação idempotente `linksReconcile` sem alterar nós/aceites e `R-01` fechado); T4 `PLANEJADO` |

## 3. O que vale já na T2

Controle e teste negativo obrigatórios na T2 (verificados no Run `51900932205`, `a53bbfca77`):

| ID | Exigência na T2 |
|---|---|
| `BY-12` | Servidor como fonte de verdade; nenhum aceite inferido |
| `BY-05` | Limite de escopo: sem ferramenta MCP do Hermes |
| `BY-08` | Limite de escopo: sem integração de modelos |
| `BY-10` | Limite de escopo: sem segredos reais |

## 4. O que bloqueia escrita real e T3/T4

| Fase ou ato | Precisa estar resolvido | Estado atual (2026-12-26) |
|---|---|---|
| Entrada da T3 | `BY-11` verificado; controles de `BY-06` e `BY-08` desenhados com negativos | **Satisfeito** na T3 homologada (`29b1bd6f54`, Run `51993550575`) |
| Saída da T3 | `BY-06`, `BY-08`, `BY-07` demonstrados | **Satisfeito** na T3 homologada (`BY-06`/`BY-08` na `T3-2`, `BY-07` na `T3-3`; riscos residuais fora do briefing e `DA-05` mantidos) |
| Saída da T4 | `BY-01` (correlação de metadados do terminal, `runtimeMode` em aprovações/decisões, modo restrito e zero transcrições), `BY-02` (leitura Git/CI `ADR-GIT-001`, zero escritas Git), conclusão da correlação `BY-03`/`BY-04` (run ↔ child-run ↔ worktree ↔ branch/SHA ↔ terminal) e verificação observacional `BY-05` (zero ferramentas MCP Hermes e recusa `mcp-client`), além de endurecimento `BY-11` (`keepalive`/`sendBeacon`/ServiceWorker) | **`PLANEJADO`** (detalhado em [t4-readiness-and-acceptance-matrix.md](../t4/t4-readiness-and-acceptance-matrix.md), aguardando `T4-D1`) |
| Escrita real (agente, dados, segredos, remoto) | Todos os P0 tratados ou bloqueando; gates próprios (inclusive G1/G3 e R2-A–D) e autorização específica | **`BLOQUEADO`** (`DA-05` e decisões de fase futura pendentes) |
| T5 | `BY-09`; reavaliar `BY-05`, `BY-07`, `BY-10` | **`PLANEJADO`** |

Aceitação explícita é ato de Pedro, por item, com o risco escrito. Nenhuma está registrada.

---

> **Cópia publicada e sanitizada.** 1 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
