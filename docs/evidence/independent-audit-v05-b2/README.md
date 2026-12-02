# Evidências da auditoria independente B2

Linux x64, Node 24.22.3, npm 11.19.1 e Chromium do sistema. Testes usaram SQLite sintético, diretórios temporários e loopback. A branch de auditoria parte de `abf8f48`.

| Sufixo | Origem efetivamente executada |
|---|---|
| A | `7fc63dc6b839796ace86924884967398ba01efaa` |
| B | `93c8a8d22223f315a577fd228aac93c3d6f25100` |
| experimental | `abf8f482d74d393d00134ebee91f7441db2d413d`, como publicado |
| combinado | Arquivo de `abf8f48` mais o delta `git diff --binary eb175b5 7fc63dc`, aplicado com `git apply` em pasta temporária. Nenhum merge criado. |

Cada suíte Node e E2E usou sua própria exportação via `git archive`, com `npm ci --cache /tmp/hermes-npm-cache`. Playwright usou a configuração auxiliar Chromium já versionada em `docs/evidence/independent-audit-v05-b1/playwright.chromium.config.mjs`. O smoke usou clones locais separados para preservar o histórico Git, a mesma composição de arquivo para o combinado e `ATLAS_BROWSER_EXECUTABLE=/usr/bin/chromium node scripts/v03-browser-smoke.mjs`. O HEAD Git nessa cópia combinada permanece no commit experimental. O delta aplicado afeta testes, ferramenta de mutações e documentos, sem alterar o código executado pelo smoke.

`identity/`, `sessions/` e `infra/` contêm os testes próprios da respectiva frente e instruções de reprodução. `combinado.test.mjs` deve ser copiado no mesmo caminho relativo da árvore em avaliação e rodado diretamente com `node --test`. Os dois testes vermelhos dos contratos de sessões são evidência de defeitos confirmados e não entram na suíte normal do produto.

O lote `lote-mutacoes-A/` usou exportação exclusiva de `7fc63dc` e `mutacoes-dirigidas.ids` unidos por vírgulas como filtro do executor. O registro de restauração compara `server/` e `dist/` com a exportação original. `equivalencias-medidas.ids` foi extraído das 93 equivalências de tabela e dos nove sobreviventes do lote autoral posteriormente classificados, e medido em memória com `MUTATION_EQUIV=1`. Os dois mutantes de código do lote autoral não entram nesse modo.
