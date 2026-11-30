# Integração com o GitHub (somente leitura)

**Estado:** implementada, testada com respostas simuladas e **homologada só em parte** com conta real (ver TEST_REPORT.md). A interface em modo `readonly` ainda não teve verificação observada.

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
| `ATLAS_HOST`, `ATLAS_PORT` | em `readonly`, o host precisa ser local |

### 5. Iniciar e verificar

Rode `npm run start:env`, abra `http://127.0.0.1:8000`, vá em Integrações → Abrir assistente → Testar servidor local e informe a chave de acesso local (a do terminal ou a sua `ATLAS_ACCESS_KEY`). O assistente mostra a conta e os escopos. Tokens fine-grained não informam escopos.

### 6. Importar um Project

Informe o proprietário e o tipo, escolha o Project, revise a prévia (repositórios, hierarquia, integridade), ajuste o mapeamento de status e confirme. A importação é só local. Para atualizar, use "Sincronizar agora".

Com `ATLAS_GITHUB_ALLOWED_OWNERS` definido, informe sempre o proprietário. A lista de repositórios é filtrada por ela.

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

`GET /api/integrations/github/status`, `capabilities`, `repositories`, `projects?owner=&type=user|organization` e `projects/:id`; `POST /api/integrations/github/sync`; `POST /api/session`.

## APIs usadas

- GraphQL: Projects V2, campos e itens, com paginação por cursor.
- REST, versão `2026-03-10`: `/user`, `/user/repos`, `issues/{n}/sub_issues`, `issues/{n}/dependencies/blocked_by`, `milestones`, `commits`, `issues/{n}`.

Em 30/11/2026 foram consultadas páginas de docs.github.com sobre Projects via API, sub-issues, dependências, versões da API, limites REST e GraphQL, tokens pessoais e referência GraphQL. **Não confirmados no texto lido:** os campos GraphQL `url`, `state`, `stateReason`, `updatedAt` e `repository` de Issue (vieram só em resumo) e a permissão de App para Projects de usuário. Os endpoints `/user`, `/user/repos`, milestones, commits e Issue individual não foram revisados nessa consulta. Valide tudo na homologação.

## Mapeamento

| GitHub | Atlas |
|---|---|
| Project V2 | Project |
| Issue / Draft Issue | WorkNode / WorkNode preliminar |
| Sub-issue | hierarquia |
| `blocked_by` | Dependency (externa se estiver fora do Project) |
| Milestone | marco com membros; **nunca** pai |
| Assignees e campos | metadados |
| PR mesclado que fecha a Issue | evidência **importada** |

Issue fechada como concluída vira "executada". Fechada como não planejada ou duplicada vira "cancelada". Nenhuma vira revisada nem aprovada: itens importados exigem revisão. O fechamento prevalece sobre o campo Status. Status sem correspondência fica com progresso desconhecido. Execução, progresso e bloqueio são editados na origem. Peso, prioridade, prazo, revisão, aprovação e critérios são do Atlas.

## Reconciliação

- Importar de novo não duplica e preserva IDs internos.
- Só uma consulta completa e sem itens ocultos marca ausentes como "não encontrados". Nada é apagado.
- Arquivados são marcados. Falha de acesso marca os dados como desatualizados.
- Consulta parcial não atualiza o "último sucesso".

## Limitações conhecidas

- São duas chamadas REST por Issue (sub-issues e dependências): Projects grandes consomem o limite.
- Campos lidos: texto, data e seleção única, até 30 valores por item. Não há leitura de número, iteração nem progresso percentual.
- Até 20 assignees e 10 PRs relacionados por Issue, sem paginação dessas listas.
- Commits são consultáveis pelo provedor, mas não são importados.
- Só são importados os milestones dos itens do Project.
- Não há fila de conflitos.

## Webhooks (preparação; não implementados nem registrados)

Um receptor futuro `POST /api/webhooks/github` deve: validar `X-Hub-Signature-256` sobre o corpo bruto com comparação em tempo constante; aceitar `issues`, `sub_issues`, `milestone`, `pull_request` e `projects_v2_item` (conferir a disponibilidade por tipo de instalação); deduplicar por `X-GitHub-Delivery`; descartar atualizações com `updated_at` anterior; responder rápido e processar em fila, com retentativas; e reconciliar periodicamente por consulta. Nenhum webhook pode ser registrado sem autorização.

## Escrita futura (desabilitada)

`createIssue`, `updateIssue`, `addSubIssue`, `setProjectField`, `closeIssue`, `reopenIssue`, `setAssignee`, `addComment` e `updateDependency` existem no contrato e rejeitam com `write_disabled`. Antes de habilitar são necessários: validação de permissões, identificação do ator, auditoria, verificação de conflitos e aprovação humana.
