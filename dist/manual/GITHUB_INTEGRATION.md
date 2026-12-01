# Integração com o GitHub (somente leitura)

**Estado:** implementada e testada com fixtures. Servidor e interface foram verificados com um Project real de teste, **só nos casos que ele contém** (ver docs/V021_RELEASE_REPORT.md e o [relatório da 0.3.1](vault/11%20-%20Releases/RELEASE_REPORT_V031.md)).

## Modos

| Modo | Como ativar | Efeito |
|---|---|---|
| Demo | padrão | Dados fictícios, sem rede |
| Conectado · somente leitura | `ATLAS_GITHUB_MODE=readonly` | Consulta o que o token permite |
| Leitura e escrita | indisponível | O servidor recusa iniciar |

## Passo a passo

### 1. Escolha da autenticação

| Credencial | Projects de usuário | Projects de organização |
|---|---|---|
| PAT clássico com `read:project` | Sim | Sim |
| PAT fine-grained | **Não** (limitação documentada pelo GitHub) | Sim, com a permissão de Projects da organização em leitura |
| Token de instalação de GitHub App | Não confirmado | A documentação cita suporte |

Para Project de organização, prefira um PAT fine-grained. Para Project pessoal, é preciso um PAT clássico com `read:project`. Issues de repositórios **privados** exigem, no PAT clássico, o escopo `repo`, que também concede escrita. Nesse caso, prefira testar com repositórios públicos ou com um Project de organização e token fine-grained. Use expiração curta.

### 2. Registro de GitHub App (arquitetura futura)

O Atlas ainda **não** implementa o fluxo de GitHub App (JWT, token de instalação, renovação). Quando for implementar: em Settings → Developer settings → GitHub Apps, registre a App com permissões somente de leitura (Projects da organização, Issues, Pull requests, Metadata), instale apenas nos repositórios necessários e guarde a chave privada no servidor. Confirme cada permissão na documentação atual.

### 3. Permissões mínimas para o PAT fine-grained

Organização como proprietária do recurso; repositórios selecionados; Metadata, Issues e Pull requests em leitura; Projects da organização em leitura. Confirme os nomes na tela do GitHub; não foram homologados.

### 4. Variáveis de ambiente

Copie `.env.example` para `.env`, que está no `.gitignore`, e edite no seu editor. **Não cole o token em conversa com IA.**

| Variável | Uso |
|---|---|
| `ATLAS_GITHUB_MODE` | `demo` ou `readonly` |
| `GITHUB_TOKEN` | token, somente no servidor |
| `ATLAS_ACCESS_KEY` | chave do Atlas local, 16 caracteres ou mais; opcional |
| `ATLAS_GITHUB_ALLOWED_OWNERS` | proprietários permitidos |
| `ATLAS_GITHUB_ALLOWED_REPOS` | opcional: repositórios `dono/nome` cujo conteúdo pode chegar ao navegador |
| `ATLAS_HOST`, `ATLAS_PORT` | em `readonly`, o host precisa ser local |

### 5. Iniciar e verificar

Rode `npm run start:env`, abra `http://127.0.0.1:8000`, vá em Integrações → Abrir assistente → Testar servidor local e informe a chave de acesso local (a do terminal ou a sua `ATLAS_ACCESS_KEY`). O assistente mostra a conta e os escopos. Tokens fine-grained não informam escopos.

### 6. Importar um Project

Informe o proprietário e o tipo, escolha o Project, revise a prévia (repositórios, hierarquia, integridade), ajuste o mapeamento de status e confirme. A importação é só local. Para atualizar, use "Sincronizar agora".

Com `ATLAS_GITHUB_ALLOWED_OWNERS` definido, informe sempre o proprietário. A lista de repositórios é filtrada por ela.

## Modo central (v0.4)

Com a persistência central, a importação e a sincronização são feitas **pelo servidor** (`POST /api/hermes/sync`): uma consulta por Project por vez, cancelável, com última tentativa, sucesso e falha guardados, e descartada se o estado for substituído durante a consulta. A entrada é por conta do Hermes, não pela chave local. Descobrir e importar um Project novo é reservado ao proprietário; quem opera o projeto pode sincronizá-lo.

### Resultados de CI como evidência

No item importado, é possível ler os check-runs de um **commit ou Pull Request que o GitHub já vinculou** a ele (`POST /api/hermes/ci`; REST `pulls/{n}` e `commits/{sha}/check-runs`). A permissão de leitura de Checks pode ser exigida em repositórios privados; **isso não foi homologado**. Quatro coisas diferentes não se confundem:

| | Como é registrado |
|---|---|
| Teste declarado por agente | evidência `declared` |
| Resultado importado do CI | evidência `imported`, origem "GitHub Actions" (ou "GitHub" para outros apps), com repositório, commit e PR |
| Evidência validada | ato de verificação de administrador ou proprietário (`verified`) |
| Aprovação humana | solicitação decidida |

Um CI aprovado não verifica critérios nem aprova a entrega.

### Contratos preparados, não implementados

- **GitHub App:** o cliente recebe o token por uma única entrada (`GitHubClient({token})`); um emissor de token de instalação substituiria essa origem, sem mudar o provedor.
- **Webhooks:** deverão acionar a mesma sincronização do servidor (nunca aplicar o corpo recebido como estado), com as validações da seção Webhooks.
- **Escrita controlada:** operação externa deverá ser um registro próprio, com alvo, ator, versão lida na origem, aprovação do tipo "Autorização de operação externa" e resultado; nenhuma rota existe.
- **Importação de CI automática:** reutilizaria `importCiResults`, que é idempotente por URL da execução.

## Diagnóstico

| Código | Significado | O que fazer |
|---|---|---|
| `auth` | token inválido, expirado ou revogado | gerar outro e reiniciar |
| `permission` | escopo ou proprietário não autorizado | revisar permissões, SSO da organização e a lista de proprietários |
| `not_found` | inexistente ou fora do escopo | conferir proprietário e acesso |
| `rate_limit` | limite atingido | esperar; o Atlas só repete quando o GitHub pede espera de até 5 s |
| `timeout`, `unavailable` | rede ou GitHub | tentar mais tarde |
| `unauthenticated` | sessão local ausente | informar a chave de acesso local |

## Revogar

Exclua o token no GitHub (Settings → Developer settings), apague-o do `.env` e reinicie o servidor. Os dados já importados continuam no navegador. Para removê-los, use Integrações → Restaurar demonstração (isso descarta todo o estado local) e apague os backups exportados.

## Rotas do Atlas (não são do GitHub)

`GET /api/integrations/github/status`, `capabilities`, `repositories`, `projects?owner=&type=user|organization` e `projects/:id`; `POST /api/integrations/github/sync`; `POST /api/session` e `DELETE /api/session` (encerra a sessão local).

## APIs usadas

- **GraphQL:** Projects, campos e itens, com paginação por cursor. Por item: corpo, datas, labels, responsáveis, marco, pai, total de sub-issues, `blockedBy` com estado, PRs que encerram a Issue e eventos de referência e encerramento por commit. Os nomes foram confirmados por introspecção do esquema com leitura real.
- **REST, versão `2026-03-10`:** `/user`, `/user/repos` e `dependencies/blocked_by` (só acima de 20 bloqueadores). O contrato do provedor também expõe sub-issues, milestones, commits e Issue individual, que a sincronização não usa.

Páginas de docs.github.com consultadas na v0.2: Projects via API, sub-issues, dependências, versões, limites, tokens e referência GraphQL.

## Mapeamento

| GitHub | Atlas |
|---|---|
| Project | Project |
| Issue / Draft Issue | WorkNode / item preliminar |
| Pull Request no Project | referência, fora do progresso |
| Sub-issue (`parent`) | hierarquia; pai fora do Project vira aviso |
| `blockedBy` | dependência interna, ou externa resolvida, pendente ou desconhecida |
| Milestone | marco com membros; **nunca** pai |
| Campos | metadados; mapeamento opcional de prioridade, prazo, estimativa e percentual |
| PR que encerra e commit vinculado | evidência **importada**, nunca verificada |

Issue fechada como concluída vira "executada"; como não planejada ou duplicada, "cancelada". Pull Request mesclado vira "executada"; fechado sem merge, "cancelada"; aberto segue o Status. PRs continuam fora do progresso. Nenhuma vira revisada ou aprovada. O fechamento prevalece sobre o Status. Status sem correspondência fica com progresso desconhecido, a cada leitura. Itens assim, ou desatualizados, aparecem em "Aguardando dados da origem" e não são recomendados; bloqueio, dependência não atendida e decisão pendente têm precedência. Depois de uma falha de sincronização, nada do Project é recomendado até uma leitura bem-sucedida. Um número só vira percentual se você mapear o campo e a escala. Uma dependência externa só é "resolvida" quando a Issue foi fechada sem ser descartada. Dependência interna continua exigindo conclusão efetiva no Atlas (inclusive revisão).

## Reconciliação e atualização

- Repetir não duplica e preserva IDs internos.
- Resposta incompleta não remove marco, e a falta do Status por corte de campos não muda o estado. Em leitura completa, um percentual que sumiu, ficou fora da escala ou foi desmapeado volta a desconhecido.
- O Status "Blocked" cria um bloqueio com origem no GitHub, e só ele é removido quando o Status muda. Um bloqueio que já exista sem essa origem é mantido.
- A resposta de uma sincronização pedida antes de "Restaurar demonstração" ou de importar um backup é descartada.
- Um item consultado por inteiro atualiza suas próprias relações. Itens ausentes só viram "não encontrados" em consulta completa e sem itens ocultos; em consulta parcial ficam desatualizados. Nada é apagado.
- Marco sem itens fica como "sem vínculo" ou "indisponível": isso não prova que foi excluído.
- Atualização automática: desligada por padrão, intervalo mínimo de 1 minuto, uma consulta por vez, recuo após falha temporária e parada após falha de credencial ou acesso. A falha de um Project não impede os demais no mesmo ciclo; a falha mais grave decide o próximo passo.
- Pai em repositório fora de `ATLAS_GITHUB_ALLOWED_REPOS`: o item vira raiz e o painel avisa que a hierarquia é parcial, sem identificar o pai. Só funciona com a página aberta e o servidor rodando.

## Limitações conhecidas

- Desde a 0.4, as listas que passam da primeira página (30 labels, 20 responsáveis, 20 PRs, 30 eventos, 50 valores de campo) são paginadas, com teto de 20 páginas de 100 por lista e 200 páginas extras por sincronização; o que não for completado continua sinalizado. **As consultas de continuação não foram validadas na API real.** Acima de 20 bloqueadores, usa-se o REST.
- PRs que apenas citam a Issue não são importados, só os que a encerram. Commits só quando há evento registrado na Issue.
- Descrições são cortadas em 20.000 caracteres. Imagens não são exibidas.
- Campos de outros tipos (usuários, repositório, revisores) não são lidos como valor.
- Issue transferida entre repositórios é reconhecida pelo mesmo item do Project, com as identidades anteriores preservadas. A premissa não foi verificada no GitHub.
- `ATLAS_GITHUB_ALLOWED_REPOS` filtra no servidor **depois** da consulta; para restringir o acesso em si, restrinja o token. Com o filtro ativo, os diagnósticos viram um aviso genérico. Rascunhos não são filtrados.
- Uma única lista que continue truncada torna a sincronização parcial: enquanto o limite for excedido, o último sucesso não avança e itens ausentes não são dados como removidos, só como desatualizados.

## Webhooks (preparação; não implementados nem registrados)

Um receptor futuro `POST /api/webhooks/github` deve: validar `X-Hub-Signature-256` sobre o corpo bruto com comparação em tempo constante; aceitar `issues`, `sub_issues`, `milestone`, `pull_request` e `projects_v2_item` (conferir a disponibilidade por tipo de instalação); deduplicar por `X-GitHub-Delivery`; descartar atualizações com `updated_at` anterior; responder rápido e processar em fila, com retentativas; e reconciliar periodicamente por consulta. Nenhum webhook pode ser registrado sem autorização.

## Escrita futura (desabilitada)

`createIssue`, `updateIssue`, `addSubIssue`, `setProjectField`, `closeIssue`, `reopenIssue`, `setAssignee`, `addComment` e `updateDependency` existem no contrato e rejeitam com `write_disabled`. Antes de habilitar são necessários: validação de permissões, identificação do ator, auditoria, verificação de conflitos e aprovação humana.
