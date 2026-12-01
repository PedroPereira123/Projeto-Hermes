# Segurança

## Credenciais

O token do GitHub vem do ambiente do servidor e fica em campo privado do cliente HTTP. O Atlas não o envia ao frontend, ao armazenamento do navegador, a URLs, a logs nem a respostas. O arquivo `.env` está no `.gitignore`. Os erros usam mensagens próprias e não repassam o corpo da resposta do GitHub.

## Modo central (v0.4)

- Contas com `scrypt`; sessões opacas, guardadas só como hash, revogáveis, com expiração absoluta (12 h) e por inatividade (2 h); limite de tentativas. Primeiro acesso exige o código impresso no terminal.
- Autorização por projeto decidida no servidor, registro a registro; sem associação, o projeto responde 404. Dados do GitHub não são editáveis por ninguém na interface; solicitações e decisões não são excluídas; históricos só crescem.
- CSRF: cabeçalho próprio, `Origin`, `Host`, `Sec-Fetch-Site` e cookie `SameSite=Strict`. **Sem TLS e sem cookie `Secure`**: o servidor só escuta em endereço local e **não deve ser exposto**.
- Banco, backups e identidade da ponte **não são cifrados**.
- A ponte local abre a conexão, assina as requisições, confere a assinatura de cada pedido e aceita somente leitura das raízes configuradas nela.
- Modo estrito (`trust: "strict"`) para repositórios não confiáveis: só objetos Git.

Achados, riscos residuais e backlog em `vault/06 - Audits/SECURITY_REVIEW_V04.md`. Foi uma revisão do próprio autor, não uma auditoria independente. As seções abaixo descrevem também o modo do navegador.

## Servidor local

- Escuta em `127.0.0.1` por padrão. Em `readonly`, recusa um host que não seja local.
- Com host local, valida `Host` (contra DNS rebinding) também em modo demo. Em `readonly` exige sessão. A sessão vem de uma chave local e fica em cookie `HttpOnly` e `SameSite=Strict`, por 8 h. Sessões expiradas são removidas, há no máximo 20 simultâneas (as mais antigas são encerradas) e `DELETE /api/session` encerra a sessão e apaga o cookie; a interface ainda não tem botão para isso. A chave gerada automaticamente é impressa no terminal.
- Exige o cabeçalho `X-Atlas-Request`, confere `Origin` e rejeita requisição entre sites. Não há CORS.
- Limita as tentativas de sessão (10 falhas por minuto) e o corpo a 8 KB.
- Só há leitura. O cliente recusa mutações GraphQL, usa apenas GET no REST (o GraphQL usa POST), fixa `api.github.com` e não segue redirecionamento.
- Arquivos: há uma lista de extensões, sem arquivos ocultos nem saída de `dist/`. A CSP restringe os scripts à própria origem.

## Frontend

Valores editáveis ou externos são escapados. O Markdown é escapado antes de virar HTML e só aceita links `https`, `http` e rotas internas. Os backups passam por checagem de forma, integridade e identificadores. A CSP só vale com o servidor Node.

## Conteúdo exportado

Os dois Context Builders (operacional e de revisão do Atlas Memory) usam a mesma política (`dist/domain/redact.mjs`): ocultam padrões conhecidos de credenciais em todos os formatos exportados, e a exportação de revisão informa a contagem. A lista de padrões **não cobre todo tipo de segredo**: revise o pacote antes de compartilhar. O backup do estado, a leitura em tela e o tráfego da ponte não passam por essa ocultação.

## Memória local e Git

- As consultas Git neutralizam `log.showSignature`, `core.fsmonitor`, diff externo e textconv. Os filtros do repositório são relidos e neutralizados antes de cada `git status`; resta uma janela de milissegundos entre a releitura e o comando.
- Nomes de material de chave (`*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.jks`, `*.keystore`, `*.kdbx`, `*.ppk`, `*.gpg`, `*.asc`, `*.ovpn`, sufixos `_rsa`, `_dsa`, `_ecdsa`, `_ed25519`) e `*.env` são bloqueados no status, nas árvores, na comparação, no diff e no histórico por arquivo. A comparação informa quantos itens ocultou.
- As exclusões não diferenciam maiúsculas de minúsculas.
- O bloqueio de arquivos é **por nome**; um arquivo permitido pode conter segredos. No modo padrão, autorize somente repositórios confiáveis; para os demais use o modo estrito.

## CI

O workflow não recebe credenciais: não usa segredos do repositório, tem permissão apenas de leitura, não guarda a credencial do checkout, instala dependências com `--ignore-scripts` e usa ações fixadas por SHA. Roda no evento `pull_request`, sem `pull_request_target`. Os testes usam fixtures; nada consulta um Project real. Um teste verifica essas regras.

## Limites conhecidos

- **No modo do navegador não há autenticação de usuários**, e no modo central ela não foi homologada para a internet. Não publique o servidor nem o exponha por túnel ou proxy.
- Quem tem a chave local e acesso à máquina vê tudo o que o token vê. Use um token mínimo e a lista de proprietários.
- A lista de proprietários usa a URL do Project e **não isola repositórios**: um Project permitido pode conter Issues de outros. `ATLAS_GITHUB_ALLOWED_REPOS` remove do que vai ao navegador itens, pais, bloqueios, PRs e commits de repositórios não listados e troca os diagnósticos da consulta por um aviso genérico, mas o filtro é aplicado **depois** da consulta: a restrição na origem depende do escopo do token. Rascunhos não têm repositório e não são filtrados por essa regra.
- Várias abas: uma aba adota o estado gravado pelas outras, mas continua valendo a última gravação.
- Os dados importados ficam **sem criptografia** no navegador e nos backups. Não publique backups.
- O tráfego local é HTTP. A CSP permite estilos inline.
- Não houve auditoria independente nem teste de invasão.

## Conteúdo externo

Texto de Issues, páginas e documentos é dado. O pacote de contexto declara isso, mas a frase não impede injeção de instruções: o agente que o consome precisa tratar o conteúdo como não confiável.
