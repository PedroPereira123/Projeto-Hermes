# Remediação do B2 após a auditoria independente (Codex `9e5bb33`, NÃO APTO)

**Situação:** os 13 achados foram corrigidos ou registrados como condição de gate; revisão interna concluída; candidatos homologados localmente. **Sem merge. G1 integral não aprovado. Nenhuma credencial real; nenhum dado real.** B3 não iniciado. Próximo passo: CI integral nos SHAs finais e reauditoria dirigida do Codex (`vault/09 - Handoffs/HANDOFF_REAUDIT_V05_B2.md`).

Contratos: `vault/04 - Development/V05_B2_REMEDIATION_CONTRACTS.md` (R0–R7). Evidências do Codex incorporadas sem edição em `docs/evidence/independent-audit-v05-b2/` (56 arquivos, conferidos byte a byte com `9e5bb33`).

## Candidatos

| Candidato | Branch | SHA do código (remediação) | Base anterior auditada |
|---|---|---|---|
| PR-A (#16) | `feature/v0.5-b2-agent-core` | `966e9e7` (o commit deste relatório só acrescenta documentação) | `7fc63dc` |
| PR-B (#17) | `feature/v0.5-b2-portability` | `6de39ed` (inclui a correção Windows `566307a`) | `93c8a8d` |
| Combinado | `b2/integracao-ab` | merge dos dois heads finais; `server/cli.mjs` resolvido pelo integrador | `abf8f48` / `4d35923` |

## Matriz dos 13 achados

| ID | Gravidade | Frente | Causa | Correção ou justificativa | Testes | Evidências | Commit | Situação |
|---|---|---|---|---|---|---|---|---|
| B2-INF-01 | Alta, bloqueante | C | `exclusive` rodava sem trava com a pasta de dados ausente | R1: `withInstanceLock({createIfMissing})` cria a pasta, trava e segue; remove só pastas que criou e ficaram vazias | `tests/v05-b2-c-exclusao.test.mjs` (processos reais pausados antes da instalação) | `rem-c/01-vermelho-INF-01-INF-02.txt`, `02-verde-…` | `4b26d23` | corrigido |
| B2-INF-02 | Alta, bloqueante | C (PR-B), integrador (combinado) | `reset-password` e `agent` escreviam sem a trava da restauração | R1: todo escritor da CLI sob a trava única; servidor parado (substitui A-06) | `v05-b2-c-exclusao.test.mjs`; `v05-b2-integrador-combinado-agent.test.mjs` | `rem-c/01-vermelho-…`; `integrador/11-vermelho-inf02-agent-combinado-4d35923.txt`, `12-verde-…` | `4b26d23`; combinado `863fb23` | corrigido |
| B2-INF-03 | Alta, bloqueante | C | comparar e remover a trava obsoleta eram passos separados | recuperação serializada por `hermes.lock.recuperacao` (`link`); recuperação obsoleta → recusa com procedimento manual; trava vazia = ocupada; liberação não engole falha | `v05-b2-c-recuperacao.test.mjs` (ganchos e processos reais); `v05-b2-integrador-sem-hardlink.test.mjs` | `rem-c/01-vermelho-INF-03.txt` ("2 !== 1 donos"), `02-verde-…`; `integrador/14-…`, `15-…` | `4b26d23`, `6de39ed` | corrigido |
| B2-S01 | Média, bloqueante (AC-14) | A | validador sem verificação de ciclos indiretos | ciclos de qualquer comprimento por projeto (`predecessor-cycle`); no máximo uma sucessora direta (R2) | `v05-b2-rem-a-integridade.test.mjs`; Codex `sessions/integridade-sessoes.test.mjs` | `rem-a/01-vermelho-S01.txt`, `01-vermelho-codex-sessoes.txt`, `02-verde-…` | `fc686b8` | corrigido |
| B2-ID-01 | Média | B | `restore` do PR-A sem aviso de reversão | aviso só em sucesso; **aceito só em sandbox descartável**; condição do G1 registrada | `v05-b2-rem-b-restore-aviso.test.mjs` | `rem-b/01-vermelho-B2-ID-01.txt`, `02-verde-…`; `rem-b/CONDICAO_G1_CREDENCIAIS_RESTAURADAS.md` | `116edcb` | corrigido; política definitiva = condição do G1 |
| B2-INF-04 | Média | D | checagem do destino antes de cifrar; publicação por `rename`; temporário de nome fixo | temporário exclusivo; publicação por `link`; fallback `wx` sem sobrescrever; só remove o que criou | `v05-b2-d-backup-crypto-publicacao.test.mjs`; `v05-b2-integrador-sem-hardlink.test.mjs` | `rem-d/01-vermelho-backup-crypto-publicacao.txt`, `02-verde-…` | `2a16c08`, `6de39ed` | corrigido |
| B2-INF-05 | Média, condição | D | arquivos em claro em disco temporário | documentado (locais, interrupção, remoção) | — | `rem-d/RESIDUOS_TEMPORARIOS.md` | `2a16c08`, `6de39ed` | **condição para dados reais (G3)** |
| B2-INF-06 | Média | D | `wal_checkpoint(TRUNCATE)` sem avaliar `busy` | avalia o retorno, novas tentativas limitadas, aviso no stderr, nada apagado | `v05-b2-d-desligamento-checkpoint.test.mjs` (leitor SQLite real concorrente) | `rem-d/01-vermelho-desligamento-busy-codigo-antigo.txt` (`busy:1` sem aviso), `02-verde-…` | `2a16c08` | corrigido |
| B2-S04 | Média | A | invariância do predecessor via campo de apresentação `agent` | dono = `ownerAccount` (carimbo imutável), sempre (R2); subcaso humano do teste AC-14 do B2 atualizado por mudança de contrato | `v05-b2-rem-a-integridade.test.mjs` | `rem-a/01-vermelho-S04.txt`, `02-verde-…` | `fc686b8`, `67ec971` | corrigido |
| B2-A01 | Média | B | decisão de reativação antes do `await hash`, escrita sem revalidar | decisão e escrita na mesma transação, `UPDATE … AND disabled_at IS ?`, auditoria da transição efetiva | `v05-b2-rem-b-reset-password-corrida.test.mjs` | `rem-b/01-vermelho-B2-A01.txt`, `02-verde-…` | `116edcb` | corrigido |
| B2-S02 | Baixa | A | `ATLAS_PRESENCE_MINUTES` sem consumidor | servidor valida (1–1440) → `/api/hermes/status` → interface → `runPresence` | `v05-b2-rem-a-integridade.test.mjs`, `v05-b2-rem-a-presenca-ui.test.mjs` | `rem-a/01-vermelho-S02*.txt`, `02-verde-S02.txt` | `7de9ceb` | corrigido |
| B2-S03 | Baixa | integrador + A | criação sem `curation` persistia indefinido | servidor carimba `candidate` (`AUTHORSHIP.defaults`); domínio recusa ausente | `v05-b2-integrador-curadoria.test.mjs`, `v05-b2-rem-a-integridade.test.mjs` | `integrador/09-vermelho-…`, `10-verde-…`; `rem-a/01-vermelho-S03.txt` | `6c10aaf`, `fc686b8` | corrigido |
| B2-INF-07 | Baixa | C | raiz relativa ancorada no diretório de trabalho | `path.resolve(REPOSITORY, ATLAS_INSTANCE_ROOT)` | `v05-b2-c-raiz.test.mjs` | `rem-c/01-vermelho-INF-07.txt`, `02-verde-…` | `ca6bc95` | corrigido |
| Windows (CI 46875198043) | — | integrador | limpeza apagava a pasta antes de encerrar o servidor (`EBUSY`) | encerrar e aguardar a saída antes de remover | testes `v05-b2-c-*` | diagnóstico na Issue #15 | `566307a` | corrigido; prova depende do CI Windows |

## Revisão interna (Agente E, onda da remediação)

Sem bloqueante. E2-01 (importante, inferido para FAT/exFAT no Windows: `EISDIR`/`EINVAL` não caíam no fallback sem hard link) **corrigido** com teste vermelho/verde (`6de39ed`). E2-02 (PID fixo como "morto" nos testes) e E2-03 (documento de resíduos) **corrigidos** (`6de39ed`). E2-04 (C12/A-06 sem nota de substituição) **corrigido** (`966e9e7`). E2-05 e E2-06 **resíduos aceitos** (R7, sem efeito de segurança). Observação sobre R2 e predecessores legados: **intencional**, registrada em R7. Estresse do revisor: 8 processos × 400 iterações sobre a trava, 0 violações de exclusão; 7 mutantes manuais nos módulos novos, todos detectados.

## Homologação local (Linux, Node 22.23.5, Chrome)

| Candidato | `npm test` | Contratos independentes do Codex | Navegador | Smoke |
|---|---|---|---|---|
| PR-A (`b81ac52`, antes dos commits só documentais) | 659/659 | `sessions` + `identity`: 7/7 | 37/37 | aprovado |
| PR-B (`91f532a`; revalidado em `6de39ed` nos arquivos afetados) | 636/636 | `infra`: 3/3 | 37/37 | aprovado |
| Combinado (`26fdbbc`) | 740/740 | `sessions` + `identity` + `infra` + `combinado`: 11/11 | 37/37 | aprovado |

O CI integral (Linux e Windows, Node 22.13/24/26, navegador, smoke e a campanha completa de mutações) roda nos PRs com os SHAs finais.

## Mutações

- **Decisões do B1:** as 6.680 decisões (1.336 casos) seguem idênticas (teste C0 em todos os candidatos).
- **Inventário por ID:** o PR-A tinha **3.201** IDs em `7fc63dc` (CI 46875193208: 3.005 detectados, 196 equivalentes, 0 sobreviventes) e tem **3.202** depois da remediação: os 3.201 anteriores, todos presentes, mais `autoria:learningLog.defaults`. Inventários em `integrador/17-*.ids`.
- **Correção de descrição:** o lote local de 978 do T9 **não** era composto de 978 mutações inéditas; como o Codex mostrou (`reconciliacao-mutacoes.txt`), ele incluía 574 IDs já existentes no B1. Os IDs novos do B2 em relação à base eram 413.
- **Campanha dirigida da remediação** (cópia isolada em `b81ac52`): 307 mutações (Learning Log, `runOfIdentity`, estados e predecessor do AgentRun, condições e carimbos do B2): **284 detectadas, 23 equivalentes, 0 sobreviventes, 0 tempo esgotado, 0 inválidas**; a nova `autoria:learningLog.defaults` foi detectada. `integrador/16-*`.
- A campanha integral roda no CI do PR #16 no SHA final.

## Condições registradas para gates futuros

- **G1 integral, antes de credenciais reais:** política segura de invalidação de credenciais restauradas, ou fonte de revogação independente do snapshot, validada para restauração clara e cifrada, desativações, sessões e o transporte do B3 (`rem-b/CONDICAO_G1_CREDENCIAIS_RESTAURADAS.md`). O aviso de reversão vale só em sandbox descartável.
- **G3, antes de dados reais:** volume cifrado aprovado e tratamento de resíduos temporários em claro (B2-INF-05).
- Windows físico, exFAT/FAT físico, duas máquinas (D09) e DPAPI seguem fora da evidência desta rodada.
