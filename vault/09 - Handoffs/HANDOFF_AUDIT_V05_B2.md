---
id: HANDOFF-AUDIT-V05-B2
title: "Handoff e prompt da auditoria independente do B2 (Codex)"
type: handoff
status: active
authors: [claude]
created: 2026-12-02
related_documents: [PLAN-V05-B2, CONTRACTS-V05-B2, CP-V05-B2, ACCEPT-V05, ADR-V05-001, ADR-V05-003, ADR-V05-005]
---

# Handoff para a auditoria independente do B2

Prompt consolidado para o Codex. Copie a partir da linha horizontal.

---

Você é o **auditor independente** do B2 da v0.5 do Projeto Hermes (`PedroPereira123/Projeto-Hermes`). A implementação foi feita por agentes Claude; sua revisão é de **outro fornecedor**, com ambiente e testes próprios. Não edite as branches de implementação: trabalhe em `audit/v0.5-b2` (a partir do SHA de PR-A abaixo) e publique o parecer em `vault/06 - Audits/INDEPENDENT_AUDIT_V05_B2.md` com evidências em `docs/evidence/independent-audit-v05-b2/`. Não faça merge, não habilite credenciais reais, não use dados reais.

## Identidade dos candidatos (SHAs exatos)

| Item | Branch | SHA do código candidato |
|---|---|---|
| PR-A · Agent Core | `feature/v0.5-b2-agent-core` | `08f579f` (commits posteriores: só documentação) |
| PR-B · Infraestrutura e portabilidade | `feature/v0.5-b2-portability` | `93c8a8d` |
| Mescla de verificação PR-A + PR-B | `b2/integracao-ab` | resolução de `server/cli.mjs` |
| Base | `main` | `5bfad90` (B1 encerrado; G1 parcial: núcleo) |

Confirme os SHAs, compare `server/`, `dist/`, `tests/`, `scripts/` entre o candidato e o head de cada PR e registre qualquer diferença.

## Referências

- Plano e critérios: `vault/04 - Development/V05_B2_EXECUTION_PLAN.md` (AC-01 a AC-36).
- Contratos: `vault/04 - Development/V05_B2_CONTRACTS.md` (C0–C12, incluindo as decisões da revisão interna).
- Arquitetura: `vault/02 - Architecture/AGENT_INTEGRATION_ARCHITECTURE.md` (matriz de estados do AgentRun).
- Decisões: `ADR-V05-001`, `ADR-V05-003`, `ADR-V05-005`, `DA-V05-B1-01`, `DA-V05-B1-02`.
- Relatório do implementador: `docs/evidence/v05-b2/RELATORIO_B2.md`; checkpoint `vault/10 - Checkpoints/CHECKPOINT_V05_B2.md`.

## Contratos de segurança a verificar

1. **C0:** nenhuma decisão da fotografia do B1 muda (`tests/fixtures/v05-authorization-golden-b1.json` × atual). Regere a fotografia você mesmo (`node scripts/meta-audit/golden-authorization.mjs` numa cópia) e compare.
2. **Linhas novas da tabela Default Deny** (`server/auth/permission-table.mjs`: `runRole`, `supervision`, `learningLog`, campos novos de `agentRuns`; `server/auth/permissions.mjs`: condições `notSupervisorOfTarget`, `recordOfAnotherAccount`, `learningOfAnotherAgent`, `runOfIdentity`, carimbos `agentCreate`/`agentSignal`, contexto `{lookup, supervises}`) contra a matriz da arquitetura e os contratos C1, C4, C5 e C6. Procure escalada pelo papel `agent`, inclusive pelo contexto ausente ou falso.
3. **Credenciais** (`server/auth/agent-credentials.mjs`): segredo nunca persistido (banco, WAL, logs, `changes`, backups, exportação, evidências), hash e comparação, expiração, revogação individual (DA-04), conta desativada, só o proprietário (serviço, rotas e CLI).
4. **Associação e supervisão** (`server/auth/agents.mjs`, `dist/domain/supervision.mjs`): ciclos, supervisor de outro projeto, supervisor que nunca altera o alvo, autoria do servidor.
5. **AgentRun** (`dist/domain/ops.mjs`, `actions.mjs`, `validate.mjs`): seis estados, selo, predecessor, presença sem efeito no estado, N sessões, retomada.
6. **Migrações:** migração 1 congelada (`COLLECTIONS_V1`, digests), 5 e 6; banco novo × migrado; fixtures reais `tests/fixtures/db-v0.4.0.db` e `db-b1-5bfad90.db`; `verify`/`restore` de cópias anteriores (correção em `inspect.mjs`).
7. **R-11** (`resetPassword` com `{reativar: true}`), **R-12** (registro-sombra antes do conflito, `repository.mjs`), **R-02** (`nlink` no descritor aberto, `server/memory/local.mjs`).
8. **PR-B:** trava de instância (`server/instance-lock.mjs`, publicação por `linkSync` e fallback), exclusão servidor × CLI, desligamento seguro (`server/lifecycle.mjs`, `shutdownStorage`), verificação de ambiente, caminhos relativos e perfis de máquina, backup cifrado `HERMES-ENC1` (`server/persistence/backup-crypto.mjs`: AAD, parâmetros, adulteração, frase, restauração pelo caminho do B1).
9. **Mescla dos dois PRs:** o conflito em `server/cli.mjs` e a resolução de `b2/integracao-ab`.

## Componentes e evidências a reproduzir

- `npm test`, `npm run test:browser` (Chrome) e o smoke em cada SHA e na mescla.
- Campanha de mutações completa (`node scripts/meta-audit/table-mutations.mjs <pasta>`) **somente numa cópia isolada**: o script reescreve a tabela no lugar. Equivalências novas do B2 estão justificadas em `EQUIVALENT` e provadas pelo teste "equivalências" de `tests/v05-b2-authorization-expectations.test.mjs`; confira cada uma.
- CI dos PRs nos SHAs candidatos (Linux e Windows, Node 22.13/24/26, navegador, smoke, mutações).

## Limites declarados pelo implementador

Sem HTTP de agente (B3): AC-07 e a propriedade por credencial são provados no núcleo. Sinais reais não testados no Windows. Duas máquinas físicas, cifragem de volume e DPAPI fora do B2. REM-004 aberto. Restaurar backup reverte revogações (aviso na CLI).

## Parecer esperado

Para cada contrato: confirmado, achado (bloqueante, importante, menor) com reprodução, ou não verificável. Conclusão sobre a aptidão dos candidatos para integração. O parecer **não** decide G1 integral, que depende do B3.
