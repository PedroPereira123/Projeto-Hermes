---
id: HANDOFF-REAUDIT4-V05-B2
title: "Quarta reauditoria dirigida: B2R-01a (abertura SQLite que falha no Node 22.13.0)"
type: handoff
status: active
authors: [claude]
created: 2026-12-02
related_documents: [HANDOFF-REAUDIT3-V05-B2]
---

# Quarta reauditoria dirigida: B2R-01a

Prompt para o auditor independente. Copie a partir da linha horizontal.

---

Você é o auditor independente do B2. Esta rodada se limita a **B2R-01a** conforme a sua terceira reauditoria (`audit/v0.5-b2-reaudit3`, `3de36a5`). Preserve as conclusões de `3de36a5`, `fa68c01` e `11bb7ac`: B2R-01b, B2R-01c e B2R-02 resolvidos; AC-20, INF-07 e A-08 aceitos; EPERM transitório no Windows e perda do diagnóstico da ponte como ressalvas não bloqueantes. O PR-A segue congelado em `813dac7`. Sem merge, sem dados ou credenciais reais. G1 integral e G3 continuam pendentes.

## Alvos

| Candidato | Onde | Delta |
|---|---|---|
| PR-B #17 | head de `feature/v0.5-b2-portability` (SHA e workflow no comentário de evidências do PR) | `b0907c5..head` |
| Combinado | SHA e workflow no comentário de evidências | merge do PR-B remediado sobre `630aa95` |
| PR-A #16 | `813dac7` | nenhum |

## Delta

- `server/persistence/repository.mjs` (`openRepository`): `new DatabaseSync(file, {open: false})` no bloco `not-opened`; `db.open()` como primeira instrução do bloco cujo `catch` confirma o fechamento (`closeNow`) e anexa `closeError`.
- `server/persistence/closing.mjs`: só o comentário que define `not-opened`.
- Testes: `tests/v05-b2-rem4-abertura-sqlite.test.mjs`, `tests/helpers/v05-b2-rem4-abertura.mjs`; caso "abertura que falha" de `tests/v05-b2-rem2-ciclo-vida.test.mjs`.
- Mutações: `scripts/meta-audit/mutations-b2r01a.json`, `scripts/meta-audit/b2r01a-mutations.mjs`; job `lifecycle-mutations` no CI (22.13.0, 24, 26).
- Incorporação sem edição da sua reauditoria 3 no PR-B (`docs/evidence/independent-reaudit3-v05-b2/`, parecer e checkpoint).

## O que verificar

1. No Node 22.13.0, 24.23.0 e 26.14.0: depois de uma abertura que falha, nenhum handle nativo existe quando `hermes.lock` é removido; `not-opened` só ocorre sem chamada a `DatabaseSync#open`.
2. Que a confirmação continue sendo só `close()` concluído ou `database is not open` (e `isOpen === false` onde existe); que falha de escrita não confirme nada.
3. A contenção: `close-failed` na abertura mantém a trava, preserva os dois diagnósticos, sai com 1, recusa aquisição concorrente e é recuperável por `--recuperar-trava` com o processo encerrado.
4. **Decisão pedida:** dois testes seus falham por desenho e não foram editados (nenhum roda no `npm test`/CI): `independent-reaudit2-v05-b2/fechamento-falhas.test.mjs` › `falha sem conexão SQLite aberta ...` (só 22.13.0: a trilha passa a conter o `close()` bem-sucedido que confirma a liberação do handle retido) e `independent-reaudit3-v05-b2/contrato-complementar.test.mjs` › `caracterização: estado do handle nativo ...` (o estado passa de `not-opened` a `closed`). Avalie se a premissa deles está superada pelo contrato da reauditoria 3.
5. Riscos residuais da seção 10 do relatório, em especial as aberturas automáticas restantes em `verifyFile` e `inspect.mjs` (sobre cópias, fora da trava).
6. CI no SHA exato de cada candidato (unit Linux/Windows, navegador e smoke, mutações da autorização e do ciclo de vida).

Relatório: `docs/evidence/v05-b2/rem4/RELATORIO_B2R01A.md`.
