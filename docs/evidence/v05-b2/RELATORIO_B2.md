# Relatório de implementação do B2 (v0.5) — Agent Core e modo portátil

**Situação:** candidatos implementados, revisados internamente e prontos para a auditoria independente (Codex). **Sem merge na `main`. G1 integral não aprovado. Nenhuma credencial real habilitada:** só sandbox e dados sintéticos. Sem `agents/v1`, sem MCP, sem exposição remota, sem escrita externa.

- Issue: #15. PR documental do B1: #14. Plano: `vault/04 - Development/V05_B2_EXECUTION_PLAN.md`. Contratos: `vault/04 - Development/V05_B2_CONTRACTS.md` (C0–C12).
- **Código candidato do PR-A** (`feature/v0.5-b2-agent-core`): `08f579f`. **Código candidato do PR-B** (`feature/v0.5-b2-portability`): `93c8a8d`. Commits posteriores a esses são só documentais.
- Mescla de verificação PR-A + PR-B (resolução de `server/cli.mjs`): branch `b2/integracao-ab`.

## 1. Etapas

| Etapa | Responsável | Resultado |
|---|---|---|
| T0 Contratos | integrador | `81ec938` |
| T1 Fundação | integrador | `6d8b3a6`; fixtures versionadas em `fd9b273` (estavam ignoradas por `*.db`, apontado pelo Agente D); C0: os 1.336 casos de autorização do B1 idênticos |
| T2/T3 Identidade, credenciais, associação, supervisão | Agente A (Opus) | `b2/a-identidade`, integrada em `1a35583` |
| T4 AgentRun | Agente B (Opus) | `b2/b-agentrun`, integrada em `3a270ba` |
| T5 R-11, R-12 | Agente D (Sonnet) | `b2/d-r11-r12`, integrada em `153f957` |
| T6/T8 Portátil, trava, desligamento, backup cifrado | Agente C (Sonnet) | `b2/c-portatil` (`4eb6b85`) e `b2/c-revisao` (`93c8a8d`) |
| T7 R-02 | Agente D (Sonnet) | `b2/d-r02`, integrada no PR-B |
| Revisão técnica interna | Agente E (Sonnet) | 14 achados (0 bloqueantes; 5 importantes, 9 menores); todos corrigidos ou decididos (C12) |
| T9 Tabela, E1-B2, mutações, regressão | integrador | `3f2b40d`, `08f579f` |
| T10 Homologação, evidências, handoff | integrador | este relatório |

## 2. Critérios de aceite (plano, seção 6)

| AC | Situação | Prova principal |
|---|---|---|
| AC-01 a AC-06 (credenciais) | atendidos | `tests/v05-b2-a-credenciais.test.mjs`, `tests/v05-b2-a-rotas.test.mjs` (segredo varrido no banco, WAL, `security_log`, `changes`, backups e exportação) |
| AC-07 (isolamento) | atendido **no núcleo** | `tests/v05-b2-a-supervisao.test.mjs` (agente de `verify` → 404 igual a inexistente). Pelas rotas de agente: B3 |
| AC-08 a AC-10 (associação, supervisão, autoria) | atendidos | `tests/v05-b2-a-supervisao.test.mjs`, `tests/v05-b2-integrador-rota-contexto.test.mjs` |
| AC-11, AC-12 (matriz 6×6, selo) | atendidos | `tests/v05-b2-b-agentrun-repo.test.mjs` (180 tentativas pelo repositório), `tests/v05-b2-authorization-expectations.test.mjs` |
| AC-13 (presença) | atendido no domínio e no carimbo | `lastSignal` do servidor; `runPresence`. O heartbeat em si é do B3 |
| AC-14, AC-15 (predecessor, N sessões) | atendidos | `tests/v05-b2-b-agentrun-*.test.mjs`, `tests/v05-b2-integrador-retomada.test.mjs` |
| AC-16, AC-17 (migração, catálogo) | atendidos | `tests/v05-b2-t1-foundation.test.mjs`, AC-16 em `…-agentrun-repo` (bancos reais v0.4.0 e B1, sem regravação, rollback) |
| AC-18 (R-11), AC-19 (R-12) | atendidos | `tests/v05-b2-d-reset-password.test.mjs`, `tests/v05-b2-d-deleted-record.test.mjs` |
| AC-20 a AC-24 (portátil, trava, exclusão, ambiente, desligamento) | atendidos em Linux; sinais reais pulados no Windows (limitação documentada) | `tests/v05-b2-c-*.test.mjs`. Duas máquinas físicas: D09/B6 |
| AC-25 (R-02) | atendido | `tests/v05-b2-d-hardlink.test.mjs` (hardlink real e troca na corrida) |
| AC-26 a AC-29 (backup cifrado) | atendidos | `tests/v05-b2-c-backup-crypto.test.mjs`, `tests/v05-b2-c-revisao.test.mjs` |
| AC-30, AC-31 (completude, pares) | atendidos | `tests/v05-default-deny.test.mjs` (todas as coleções, inclusive as novas); fotografia com 1.745 casos |
| AC-32 (mutações) | **local: atendido**; CI integral no PR | 978 mutações novas: 874 mortas, 104 equivalentes justificadas, **0 sobreviventes**, 0 tempo esgotado, 0 inválidas; 19 mutações posteriores (trava `runOfIdentity`, rota, condições): 0 sobreviventes. `integrador/07-mutacoes-locais-978*` |
| AC-33 (sem desvio por origem) | atendido | nenhum caminho novo de autoridade do servidor; rota de alterações provada com o contexto C6 (A-02) |
| AC-34 (testes e CI) | local: atendido; CI integral nos PRs | ver seção 3 |
| AC-35 (documentação) | atendido | contratos, checkpoint, homologação, riscos, handoff |
| AC-36 (revisão independente) | **pendente** | handoff `vault/09 - Handoffs/HANDOFF_AUDIT_V05_B2.md` |

## 3. Testes (Linux, Node 22.23.5, Chrome)

| Alvo | `npm test` | Navegador | Smoke |
|---|---|---|---|
| PR-A (`08f579f`) | 639/639, 0 falhas | 37/37 | aprovado |
| PR-B (`93c8a8d`) | 600 aprovados, 0 falhas | 37/37 | aprovado |
| PR-A + PR-B (`b2/integracao-ab`) | 678 aprovados, 0 falhas | 37/37 | — |

Testes independentes do Codex (`docs/evidence/independent-*`) inalterados e verdes. Windows, Node 22.13/24/26 e a campanha integral de mutações: CI dos PRs.

## 4. Decisões autônomas relevantes

As decisões estão nos contratos (C0–C12). As principais:
- **C0:** nenhuma decisão de autorização do B1 muda; o B2 só acrescenta casos (teste byte a byte).
- **C1:** chaves de estado legadas preservadas; três estados novos; pares legados mantêm a regra do B1.
- **C2:** índices do catálogo não são regravados; texto `usr-…` = identidade. Sessão de identidade não é reatribuída pelo agente (A-01).
- **D-T1-1:** invariantes de fotografia estendidos (não relaxados); direitos relacionais do agente fora da monotonicidade entre papéis.
- **D-T1-2:** `inspect.mjs` passou a ler só as tabelas que existem na versão do banco (defeito real de `verify`/`restore` de cópias antigas).
- **A-06/A-07:** `agent` e `reset-password` não usam a trava; caminhos relativos podem sair da raiz da instância (configuração do proprietário).

## 5. Riscos e limitações

- **Agente sem HTTP:** todo o B2 é provado no núcleo; a superfície de agente (Bearer, `agents/v1`, MCP) e os testes negativos de rota são do B3. **O G1 integral depende disso.**
- **Restaurar backup reverte revogações** feitas depois da cópia; a CLI avisa (A-05).
- **R-12:** o conflito de registro excluído é autorizado sobre o `before` declarado pelo cliente; o efeito máximo é um conflito registrado, sem escrita, e a reaplicação reautoriza contra o registro real.
- **Trava:** PID reaproveitado fica do lado seguro (recusa); em exFAT/FAT o fallback `wx` tem janela mínima de trava vazia, tratada como inválida.
- **Backup cifrado:** arquivo inteiro em memória (limite 512 MiB); não protege o banco vivo nem o WAL (cifragem de volume é D09/G3).
- **Windows:** sinais reais não são testáveis em subprocesso; o desligamento é provado por `gracefulStop` em qualquer plataforma.
- **Portabilidade real** (duas máquinas, letras de unidade): B6/D09.
- **Conflito de merge:** os dois PRs tocam `server/cli.mjs`. Quem for mesclado em segundo precisa da resolução em `b2/integracao-ab`.
- REM-004 segue aberto.

## 6. Pendências reais

1. CI integral dos dois PRs (inclui a campanha completa de mutações no PR-A).
2. Auditoria independente do Codex sobre os SHAs candidatos e reauditoria do que ela encontrar.
3. Decisão do proprietário sobre ordem de merge (recomendado: PR #14, PR-A, PR-B com a resolução de `cli.mjs`).
4. B3 para fechar o G1 integral.
