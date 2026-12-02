---
id: CONTRACTS-V05-B2-REM
title: "Contratos da remediação do B2 (após a auditoria independente 9e5bb33)"
type: plan
status: active
related_documents: [CONTRACTS-V05-B2, PLAN-V05-B2]
authors: [claude]
created: 2026-12-02
---

# Contratos da remediação do B2

Origem: parecer **NÃO APTO** do Codex (`audit/v0.5-b2`, `9e5bb33`, `vault/06 - Audits/INDEPENDENT_AUDIT_V05_B2.md`). Autorização do proprietário (2026-12-02): remediar os achados do escopo do B2 e aplicar a correção Windows `566307a`. Continuam valendo os contratos C0–C12 ([[CONTRACTS-V05-B2]]), salvo onde este documento os substitui expressamente.

## R0 · Regras

1. As 6.680 decisões de autorização do B1 não mudam (C0). Nenhum teste independente do Codex é editado; as evidências de `docs/evidence/independent-audit-v05-b2/` são cópia byte a byte de `9e5bb33`.
2. Para cada achado: causa, reprodução, teste vermelho registrado, correção, teste verde, regressão. Achado estático é confirmado ou refutado com evidência.
3. Concorrência testada de modo determinístico (ganchos de injeção ou processos reais com sincronização explícita), inclusive falhas de aquisição, instalação, publicação e encerramento. Windows considerado desde o início.
4. O executor de mutações só roda em cópia isolada.

## R1 · Coordenação única das operações sobre a instância (INF-01, INF-02, INF-03) — substitui C8 (trava) e a decisão A-06 de C12

**Princípio:** toda operação que **escreve** no banco da instância, ou **substitui** o arquivo dele, segura a mesma trava exclusiva `<dataDir>/hermes.lock` durante toda a operação. Não há sequência de verificações separadas fazendo papel de operação atômica.

| Operação | Trava | Observação |
|---|---|---|
| Servidor com persistência | `server`, durante toda a vida | como antes |
| CLI `backup`, `verify` do banco padrão, `restore`, `backup-cifrado`, `restore-cifrado` | `cli`, durante a operação | como antes |
| CLI `reset-password` e `agent …` (escritores de autenticação e credenciais) | `cli`, durante a operação | **muda a decisão A-06**: exigem o servidor parado. Com o servidor ativo, as credenciais são geridas pelas rotas do proprietário |
| CLI `verify <arquivo>` de outra cópia, `verify-cifrado` | nenhuma | não tocam a instância |

**Pasta de dados inexistente (INF-01):** a operação cria a pasta, adquire a trava e só então segue. Se ela criou a pasta e a operação falhar, ao final libera a trava e remove a pasta **somente se estiver vazia** (`rmdir` não recursivo; `ENOTEMPTY` é ignorado). Isso cobre a corrida com uma inicialização concorrente e elimina também o resíduo "pasta vazia" aceito no B1.

**Aquisição:** publicação atômica por `link` de um temporário com conteúdo completo (como em `93c8a8d`); fallback `wx` só onde não há hard link, com a janela de trava vazia tratada como **ocupada** (recusa, nunca "remova manualmente").

**Recuperação de trava obsoleta (INF-03):** continua exigindo confirmação explícita (`--recuperar-trava`), mesmo host e PID inexistente. Passa a ser serializada por uma segunda trava exclusiva, `hermes.lock.recuperacao`, adquirida também por `link`. Só quem a detém relê, compara e remove a trava principal; outra recuperação simultânea é recusada ("recuperação em andamento"). A trava principal nunca é removida por quem não a detém nem pela recuperação de outra operação. Se a própria trava de recuperação ficar obsoleta, a resposta é **recusa conservadora com procedimento manual documentado**; não há recuperação automática dela.

**Liberação:** remove só a trava cujo conteúdo é exatamente o do dono; falha de liberação é relatada, não engolida.

**Interface (dono: Agente C, PR-B):** `server/instance-lock.mjs` exporta `acquireInstanceLock(dir, {kind, recover})` e `withInstanceLock(dir, {kind, recover, createIfMissing}, work)`; toda a CLI escritora usa `withInstanceLock`.

## R2 · Integridade do Agent Core (PR-A)

- **S01:** o domínio recusa ciclo de predecessores de qualquer comprimento, por projeto. Uma sessão pode ter **no máximo uma** sucessora direta (a retomada é linear); uma segunda sucessora do mesmo predecessor é recusada. *(Decisão do integrador, conservadora: evita ramificações que a projeção de sessões abertas não sabe tratar.)*
- **S04:** a propriedade da sessão para fins de invariância é `ownerAccount` (carimbo do servidor, imutável), nunca o campo de apresentação `agent`. Sempre que a sessão nova tem `ownerAccount`, o predecessor precisa ter o mesmo.
- **S03:** criação de `learningLog` sem `curation` recebe `candidate` do servidor (padrão carimbado no verificador); o domínio recusa registro sem `curation`.
- **S02:** o limite de presença é configurável de ponta a ponta (servidor → estado entregue → interface), ou o contrato é ajustado formalmente; decisão do Agente A com justificativa.

## R3 · Identidade e autenticação (PR-A)

- **A01:** a decisão "exige confirmação de reativação" é tomada **na mesma transação** da escrita, depois do `hash`; a escrita é condicionada ao estado lido; a auditoria registra a transição efetiva.
- **ID-01:** todo caminho de restauração do PR-A (CLI `restore`) avisa que revogações e desativações posteriores à cópia são revertidas. **Aceito só em sandbox descartável.**
- **Condição obrigatória do G1 integral (registrada, não implementada aqui):** antes de qualquer credencial real, política segura de invalidação de credenciais restauradas ou fonte de revogação independente do snapshot, validada para restauração clara e cifrada, desativações, sessões e o transporte do B3.
- Registro da condição (B2R/B, sem acréscimo de requisito): a nota `docs/evidence/v05-b2/rem-b/CONDICAO_G1_CREDENCIAIS_RESTAURADAS.md` descreve o risco e os requisitos mínimos acima. Nada além disso é exigido ou implementado aqui.

## R4 · Backup, restauração e desligamento (PR-B)

- **INF-04:** a publicação do backup cifrado é exclusiva no destino (sem verificar-e-depois-renomear): temporário exclusivo e publicação por `link` (falha se o destino existe), sem remover arquivos de outra operação.
- **INF-06:** o desligamento avalia o resultado do `wal_checkpoint(TRUNCATE)`; `busy` gera novas tentativas limitadas e, persistindo, aviso explícito no stderr. Nada é apagado.
- **INF-05:** resíduos temporários em claro após interrupção ficam documentados; volume cifrado aprovado e tratamento de resíduos são **condição para dados reais (G3)**.
- **INF-07:** `ATLAS_INSTANCE_ROOT` relativo é resolvido contra a raiz do repositório, nunca contra o diretório de trabalho.

## R5 · Arquivos e responsáveis

| Arquivo | PR-A | PR-B | Combinado |
|---|---|---|---|
| `server/cli.mjs` | Agente B | Agente C | integrador |
| `server/instance-lock.mjs` | — | Agente C | — |
| `server/data-dir.mjs`, `server/index.mjs`, `server/environment.mjs` | — | Agente C | — |
| `server/persistence/backup-crypto.mjs`, `server/lifecycle.mjs`, `server/app.mjs`, `server/persistence/repository.mjs` | integrador (sem mudança prevista) | Agente D | — |
| `server/auth/auth.mjs`, `agent-credentials.mjs`, `agents.mjs` | Agente B | — | — |
| `dist/domain/validate.mjs`, `ops.mjs`, `actions.mjs`, `dist/ui/*` | Agente A | — | — |
| `server/auth/permissions.mjs`, `permission-table.mjs`, esquemas, `scripts/meta-audit/*`, fixtures | integrador | integrador | integrador |
| `server/hermes/api.mjs` | Agente A (só para S02, se necessário) | — | — |

## R6 · Branches

- PR-A `feature/v0.5-b2-agent-core` ← `b2r/a-core` (Agente A), `b2r/b-identidade` (Agente B).
- PR-B `feature/v0.5-b2-portability` (com `566307a`) ← `b2r/c-exclusao` (Agente C), `b2r/d-backup` (Agente D).
- `b2/integracao-ab` refeita por merge dos dois heads finais. Publicação dos PRs em um único push cada, depois da revisão interna.

## R7 · Decisões tomadas durante a remediação

- **R2 substitui a redação de C1** "mesmo `ownerAccount` quando o dono é agente": a retomada exige o **mesmo `ownerAccount` sempre** que a sessão nova o tem. O subcaso humano do teste `AC-14` do B2 (escrito pela equipe, não pelo Codex) passou a esperar recusa em commit próprio (`67ec971`), com caso positivo equivalente acrescentado. Os testes independentes do Codex continuam verdes.
- **S01:** código novo `predecessor-cycle` (não fatal no carregamento); com duas sucessoras, todas são marcadas.
- **S02:** `ATLAS_PRESENCE_MINUTES` aceita inteiros de 1 a 1440 (padrão 5); valor inválido recusa a inicialização. O valor chega à interface por `/api/hermes/status` (`presenceLimitMs`; linha em `dist/features/hermes/index.mjs`, fora da tabela R5, aceita pelo integrador). No modo só navegador vale o padrão. A leitura fica em `createHermes` (não em `readConfig`), para não abrir conflito com o PR-B em `server/app.mjs`.
- **S03:** domínio recusa `learningLog` sem `curation` (`invalid-state`), além do padrão carimbado pelo servidor.
- **Consequência de R2 confirmada pelo integrador (revisão interna, observação S04):** uma sessão nova com `ownerAccount` não retoma sessão legada, demonstrativa ou importada sem `ownerAccount`. É intencional: a retomada exige dono comprovado; sem ele, abre-se sessão nova sem predecessor. A interface não cria `predecessor`; o efeito é só por API.
- **Resíduos aceitos da revisão interna (menores):** E2-05 (o comando `agent` adquire a trava antes de validar os argumentos; com o servidor ativo, a mensagem é a da trava, não a do uso) e E2-06 (`verify <arquivo>` só usa a trava quando o caminho é textualmente o do banco da instância; link ou variação de caixa fora do Windows passam sem trava). Ambos sem efeito de segurança: `verify` é somente leitura e recusa fonte com WAL (B1).
