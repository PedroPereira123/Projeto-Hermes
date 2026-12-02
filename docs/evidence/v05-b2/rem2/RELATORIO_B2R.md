# Remediação dirigida B2R-01 e B2R-02 (após a reauditoria do Codex `11bb7ac`)

**Escopo autorizado:** só os dois achados novos e a homologação. **PR-A congelado em `813dac7`** (APTO COM RESSALVAS, sujeito a CI). Sem merge, sem B3, sem credenciais ou dados reais; G1 integral não aprovado.

## B2R-01 · ciclo de vida do servidor (média, bloqueava R1 no PR-B e no combinado)

- **Causa:** `server/index.mjs` tratava o erro de escuta (e a falha do `createApp`) liberando a trava sem fechar a persistência. Revisão dos demais caminhos excepcionais achou o mesmo defeito de ordem em mais dois pontos: (a) `createHermes` podia falhar depois de abrir o banco (a ponte executa SQL ao ser criada) e deixar o SQLite aberto; (b) `gracefulStop` usava `try { shutdownStorage } finally { release }` e liberava a trava mesmo com o fechamento falho. Além disso, `repo.close()` engole o erro de `db.close()`, então o fechamento não era confirmado.
- **Correção:** `abort()` no `index.mjs`: diagnóstico original primeiro, depois `closeStorageThenRelease` (fecha a persistência, **confirma** com `confirmClosed` e só então libera); se a limpeza falhar ou o erro vier marcado `storageStillOpen`, a trava é **mantida** e o processo sai com 1 (recuperação com `--recuperar-trava`). `shutdownStorage` confirma o fechamento e relata a falha a cada chamada; o evento `close` não lança. `createHermes` fecha o banco se falhar depois de abri-lo. `gracefulStop` não libera a trava se o fechamento falhar.
- **Testes:** teste independente do Codex `docs/evidence/independent-reaudit-v05-b2/ordem-falha-listen.test.mjs`, **sem edição** (vermelho em `6de39ed`, verde agora); `tests/v05-b2-rem2-ciclo-vida.test.mjs` (5 testes: escuta com fechamento que falha mantém a trava; falha depois de abrir o banco fecha antes de liberar; o mesmo com fechamento que falha mantém a trava; `gracefulStop`; `confirmClosed`).
- **Evidências:** `01-vermelho-B2R-01-codex.txt` (`["trava-liberada"]`, sem fechamento), `01-vermelho-B2R-01-proprios.txt`, `01-vermelho-B2R-01-gracefulStop-6de39ed.txt` (trava liberada apesar da falha), `02-verde-B2R-01.txt`.

## B2R-02 · estabilidade do teste de SIGTERM (baixa)

- **Causa:** `startServer` declarava prontidão na linha "Dados em"; o teste AC-24 exige em seguida a linha do código de configuração, e o processo filho só era encerrado se as asserções passassem.
- **Correção:** `startServer` aceita o sinal específico (`ready`, conferido em linha completa) e registra o processo para limpeza logo após o `spawn` (`track`); AC-24 espera a linha do código e registra a limpeza antes das asserções. Nenhuma expectativa relaxada, nenhum timeout aumentado.
- **Reprodução determinística:** preload de teste que atrasa só a linha do código (`tests/helpers/v05-b2-rem2-atrasar-codigo.mjs`). Com o auxiliar de `6de39ed`, o código não existe no momento da prontidão (`01-vermelho-B2R-02-helper-6de39ed.txt`); com o novo, sim (`tests/v05-b2-rem2-prontidao.test.mjs`, `02-verde-B2R-02.txt`).
- **Estabilidade:** AC-24 (SIGTERM e SIGINT) **25/25** no PR-B e **15/15** no combinado; ciclo de vida + ordem (Codex) + prontidão **10/10**; nenhum processo de servidor órfão.

## Homologação (Linux, Node 22.23.5)

| Candidato | SHA | `npm test` | `CI=1`, concorrência 2 | Contratos independentes | Navegador | Smoke |
|---|---|---|---|---|---|---|
| PR-A #16 | `813dac7` (congelado) | 659/659 (rodada anterior) | — | 7/7 (rodada anterior) | 37/37 | aprovado |
| PR-B #17 | head desta rodada (código `48c7d08`) | 647/647 | 647/647 | 6/6 (`infra` das duas rodadas + `ordem-falha-listen`) | 37/37 | aprovado |
| Combinado | head de `b2/integracao-ab` | 747/747 | 747/747 | 19/19 (todos os contratos das duas rodadas) | 37/37 | aprovado |

## CI ausente para `813dac7` e `6de39ed` — causa comprovada

Os PRs estavam `mergeable: true`, `clean`, não rascunho, e o workflow CI estava `active`; nenhum run nem check suite foi criado para os dois heads. O GitHub registrou o incidente **"Incident with Webhooks and Actions"** (aberto 2026-12-02 16:26 UTC; ainda "investigating" às 18:13 UTC, componentes Webhooks, Issues, Pull Requests, Actions): *"Some Actions workflow runs may be delayed or fail to start"* e *"Some background work has been temporarily paused to prevent loss and will be processed once service recovers"*. Os pushes de 17:36 UTC caíram nessa janela. Nenhum commit artificial foi feito; nenhum critério do CI foi alterado. A rota de permissões de Actions é bloqueada pelo proxy desta sessão (não foi necessária para o diagnóstico).

## Aceites operacionais registrados (decisão do proprietário, 2026-12-02)

- **E2-05:** não bloqueante.
- **E2-06:** aceito **somente** dentro da precondição do auditor: caminho padrão da instância sob trava, ou cópia autocontida fora de uso. A ausência de WAL não prova que um banco ativo está parado; `verify` por alias não certifica consistência para restore.
- **B2-S01:** a integridade vale para **gravações incrementais** de AgentRuns. **Não** é saneamento automático de linhagens legadas presentes em backups ou importações administrativas.
- **G1 integral** (credenciais restauradas) e **G3** (volume, backups, temporários e resíduos em claro) continuam condições abertas.
