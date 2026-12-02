# Project Atlas (Projeto Hermes)

Gestão de projetos para trabalho conduzido por agentes de IA: o humano dirige, supervisiona e decide. A interface é em português brasileiro. O objetivo do repositório continua sendo rastrear e documentar outros projetos.

Versão 0.4.0 (tag `v0.4.0`, `cdbff56`), **apta para uso local com ressalvas**: persistência central, contas, controle de concorrência e ponte local. Veja o [relatório da 0.4](vault/11%20-%20Releases/RELEASE_REPORT_V04.md) e a [auditoria independente](vault/06%20-%20Audits/INDEPENDENT_AUDIT_V04.md). **Não é um sistema pronto para produção pública nem para ser exposto na internet:** servidor e ponte só no ambiente local. Os quatro projetos iniciais (Atlas ERP, Orion, Alexandria e Horizon) são **fictícios**. Nenhum agente real está conectado.

## Executar

Requer Node.js 22.13 ou superior ([por quê](vault/03%20-%20Decisions/ADR-V04-009-NODE.md)); o CI testa 22.13.0, 24 e 26 no Linux, e 22.13.0 e 24 no Windows. No Node 22 o SQLite embutido emite um aviso de recurso experimental. Instale as dependências com `npm ci`; o Playwright é só de desenvolvimento.

```sh
npm start        # http://127.0.0.1:8000, com persistência central em ~/.hermes
npm test
```

No primeiro acesso, informe o **código de configuração** impresso no terminal e crie a conta proprietária. Depois escolha entre migrar os dados deste navegador, importar um backup ou carregar a demonstração. Os dados antigos do navegador não são apagados.

Para o modo anterior, só no navegador, defina `ATLAS_PERSISTENCE=off`. Manutenção (`backup`, `verify` do banco da instância, `restore`, `reset-password`, o comando `agent` e os comandos cifrados seguram a trava da instância e recusam se o servidor estiver ativo; veja a trava abaixo. Com o servidor ativo, contas e credenciais são geridas pelas rotas do proprietário): `npm run hermes -- backup | verify [arquivo] | restore <arquivo> | reset-password <usuário>`. `verify` e `restore` só aceitam banco parado ou cópia autocontida (a de `backup`): fonte com `-wal`/`-journal` com conteúdo é recusada, sem alterar nada; o Hermes não consegue verificar que o servidor está parado, e essa precondição é sua (DA-V05-B1-02). Para ler repositórios pela ponte local: gere um código em Infraestrutura e use `npm run bridge -- pair <url> <código>` e `npm run bridge -- run` (veja a [arquitetura da ponte](vault/02%20-%20Architecture/LOCAL_BRIDGE_ARCHITECTURE.md)).

Agentes (B2, só sandbox e dados sintéticos; sem acesso HTTP de agente até o B3): o proprietário cria a conta e emite credenciais por máquina com `npm run hermes -- agent create <usuário> [nome]`, `agent credential issue <usuário> <rótulo> [--dias N]` (o segredo aparece uma única vez; só o hash é guardado), `agent credential list <usuário>`, `agent credential renew <id> [--dias N]` e `agent credential revoke <id>`. Perfil e supervisor do agente no projeto vão pela rota de membros. `reset-password` em conta desativada exige `--reativar` (R-11). `reset-password` e `agent …` escrevem no banco e **exigem o servidor parado** (R1 substitui a decisão A-06; com o servidor ativo, as credenciais são geridas pelas rotas do proprietário). Aqui a trava única de instância (R1) garante isso: com o servidor ativo, esses comandos são recusados. `restore` termina com o aviso de que revogações de credenciais e desativações de contas feitas depois da cópia são revertidas (a revogação mora no banco restaurado): essa mitigação é **aceita só em sandbox descartável**; antes de credenciais reais, veja `docs/evidence/v05-b2/rem-b/CONDICAO_G1_CREDENCIAIS_RESTAURADAS.md`.

O CI do GitHub Actions roda em Pull Requests e na `main`, sem credenciais. Para os testes de navegador: `npm install` e `npm run test:browser` (usa o Edge instalado; `ATLAS_BROWSER=chrome` troca). `npm run bench` mede com dados sintéticos.

Só para a demonstração, um servidor estático também funciona: `python -m http.server 8000 --directory dist`. Sem o servidor Node não há conexão com o GitHub.

Para ler Projects reais, siga [GITHUB_INTEGRATION.md](GITHUB_INTEGRATION.md) e use `npm run start:env`.

## O que há

- **Navegação:** minimapa hierárquico, anterior/próxima/pai, roadmap segmentado, árvore, dependências, mapa geral e modo Focus.
- **Operações:** execução, revisão, aprovação e bloqueio independentes; próximas ações explicadas; evidências declaradas, importadas ou verificadas; central de aprovações.
- **Memória:** 96 documentos fictícios, biblioteca com filtros, modo de leitura, linhagem de decisões, linha do tempo e checkpoints.
- **Registros locais:** solicitações, decisões, vínculos, critérios e evidências, sem escrever em sistemas externos.
- **Contexto:** Context Builder com quatro perfis e exportação em Markdown, JSON, manifesto e ZIP.
- **Atlas Memory e Branch Intelligence:** vault Markdown local autorizado por projeto, comparação entre referências Git e contexto de revisão com proveniência. Veja a seção abaixo.
- **Integrações:** importação do GitHub em somente leitura, com modo demonstrativo e resultados de CI como evidência importada. Notion apenas simulado.
- **Infraestrutura (v0.4):** estado em SQLite, contas e papéis por projeto, sessões revogáveis, versão por registro com conflitos explícitos, migração com prévia, backup verificado e Hermes Local Bridge somente leitura.

## Percurso de demonstração

1. Atlas ERP → Roadmap → Planejamento → PRD → Entrevista de requisitos → Rodada 01 → Q01. Acompanhe os níveis no minimapa.
2. Em Design → Biblioteca de componentes, abra o modo Focus.
3. Em Aprovações, decida com justificativa e confira a Linha do tempo.
4. No Context Builder, troque de perfil e reduza o limite para ver o que é omitido.
5. Em Integrações, abra o assistente, use a demonstração e importe. Repita: nada é duplicado.

## Estratégia de memória: Local First, Cloud Optional

**A partir da v0.5 (especificação de 2026-12-01, [ADR-V05-004](vault/03%20-%20Decisions/ADR-V05-004-SOURCES-OF-TRUTH.md)):**
- o Notion é a fonte primária da **documentação formal** dos projetos, acessada pelas ferramentas dos agentes;
- o vault Markdown (compatível com o Obsidian) é a **memória operacional**;
- o repositório guarda código, contratos e ADRs técnicos;
- o Hermes guarda estado, permissões, evidências e referências.

Nada é copiado nem sincronizado com o Notion, e nenhum serviço em nuvem é necessário para o núcleo.

Até a v0.4, o Markdown versionado era a memória técnica primária, e o Notion a memória estratégica ([decisão original](vault/03%20-%20Decisions/ADR-LOCAL-FIRST-001.md), hoje substituída em parte).

## Vault local e comparação Git

Veja [Atlas Memory e Branch Intelligence](vault/00%20-%20Overview/ATLAS_MEMORY_V03.md) para autorizar o vault e consultar revisões.

## Modo portátil, trava e backup cifrado (v0.5 B2)

- **Raiz da instância:** `ATLAS_DATA_DIR` relativo é resolvido contra `ATLAS_INSTANCE_ROOT` (padrão: a pasta do repositório), nunca contra o diretório de trabalho; caminhos absolutos seguem valendo. `ATLAS_INSTANCE_ROOT` relativo é resolvido contra a pasta do repositório (B2-INF-07). Para alternar de máquina com um SSD, use `ATLAS_INSTANCE_ROOT` e dados relativos.
- **Perfis de máquina:** `ATLAS_MACHINE_PROFILE=<perfil>` escolhe a entrada de `<dados>/machines.json`, no formato `{"notebook": {"memoryBindings": {"vault": {"directory": "repos/projeto", "roots": ["vault"], "projects": ["atlas"]}}}}`. `directory` relativo é resolvido contra a raiz da instância. `ATLAS_MEMORY_BINDINGS` continua aceito (só caminhos absolutos) e tem precedência sobre o perfil.
- **Trava de instância:** o servidor com persistência cria `<dados>/hermes.lock` (`{host, pid, startedAt, kind}`); uma segunda instância é recusada com host, PID e início. Toda operação da CLI que escreve no banco da instância ou o substitui segura a mesma trava (`kind: "cli"`) durante a operação: `backup`, `verify` do banco da instância, `restore`, `reset-password`, `agent …` (na combinação com o PR-A) e os comandos cifrados; com o servidor ativo, recusam (R1). `verify <arquivo>` de outra cópia e `verify-cifrado` não usam a trava. Pasta de dados inexistente: `restore`, `restore-cifrado` e `verify` criam a pasta, adquirem a trava e só então seguem; se a operação falhar, liberam a trava e removem a pasta criada, só se vazia. Trava obsoleta (mesmo host, PID inexistente) só é recuperada com `--recuperar-trava` (ou `ATLAS_RECUPERAR_TRAVA=1`); trava de outro host nunca é recuperada, e se o PID foi reaproveitado por outro processo a trava parece viva (lado seguro). A recuperação é serializada por `<dados>/hermes.lock.recuperacao`: uma segunda recuperação simultânea é recusada ("em andamento") e a trava principal só é removida por quem detém a de recuperação, depois de relê-la. A liberação remove só a trava cujo conteúdo é o do dono e relata falhas.
- **Desligamento seguro:** SIGINT/SIGTERM param de aceitar requisições, fazem `PRAGMA wal_checkpoint(TRUNCATE)`, fecham o banco e removem a trava. No Windows, `SIGTERM` enviado de fora encerra o processo à força (sem desligamento limpo): feche com Ctrl+C no terminal do servidor; se sobrar trava, use `--recuperar-trava`.
- **Restauração e revogações (A-05):** restaurar uma cópia anterior pode **reverter revogações de credenciais de agente e desativações de contas** feitas depois da cópia. Depois de `restore` ou `restore-cifrado`, a CLI imprime esse aviso: revise as contas e credenciais (`npm run hermes -- agent credential list <usuário>`) e revogue o que for devido.
- **Caminhos fora da raiz (A-07):** caminhos relativos de `ATLAS_DATA_DIR` e de `machines.json` podem sair da raiz da instância de propósito (por exemplo `../hermes-dados` no mesmo SSD). São configuração confiável do proprietário; não são validados contra a raiz.
- **Trava atômica (A-08):** a trava é gravada num temporário exclusivo (`hermes.lock.<pid>.<aleatório>`) e publicada com `link()`, que falha se já existe; nunca há trava vazia. Em sistemas de arquivos sem hard link (exFAT/FAT), há fallback para criação exclusiva direta, com uma janela mínima em que um leitor vê a trava vazia e a trata como **ocupada** (recusa; tente de novo em instantes).
- **Trava travada (procedimento manual):** se a recusa persistir com trava vazia ou ilegível, com trava de outro host, ou com `hermes.lock.recuperacao` deixada por uma recuperação interrompida (não há recuperação automática dela): (1) confirme em todos os computadores que usam a pasta que nenhum servidor nem comando da CLI do Hermes está rodando; (2) remova `<dados>/hermes.lock.recuperacao`, se existir; (3) remova `<dados>/hermes.lock` se ainda houver trava e você tiver certeza do passo 1 (ou repita o comando com `--recuperar-trava` se a mensagem indicar trava obsoleta do mesmo host); (4) repita o comando.
- **Ambiente:** Node 22.13 ou superior é exigido (mensagem clara e saída com erro). A CLI faz a mesma verificação antes de carregar `node:sqlite`. Sem Git, o servidor avisa e a memória Git fica indisponível.
- **Backup cifrado (`HERMES-ENC1`):** `npm run hermes -- backup-cifrado [destino.enc]`, `verify-cifrado <arquivo.enc>` e `restore-cifrado <arquivo.enc>`. AES-256-GCM com chave por scrypt (N=2^17, r=8, p=1, salt de 16 B, nonce de 12 B), cabeçalho autenticado. A frase (mínimo de 12 caracteres) vem só de `HERMES_BACKUP_PASSPHRASE` ou da entrada padrão, nunca de argumento; perdê-la é perder o backup. O arquivo inteiro cabe em memória: limite de 512 MiB de banco em claro. A restauração decifra para uma pasta temporária e usa a restauração validada do B1. A cifragem não protege o banco vivo nem o WAL (isso depende de cifragem de volume).

## Limitações

O servidor só atende em endereço local: **celular e outros computadores não acessam** o Hermes, e a ponte foi testada apenas em conexão local. Não há TLS, segundo fator, cifragem em repouso nem adaptador PostgreSQL. No modo do navegador continua valendo a última gravação. A leitura real do GitHub foi homologada numa sandbox com 20 cenários, com limites declarados. Os riscos que impedem qualquer exposição remota estão em [riscos residuais](vault/06%20-%20Audits/RESIDUAL_RISKS_V04.md); credenciais reais de agentes dependem do [Default Deny](vault/03%20-%20Decisions/ADR-V05-001-DEFAULT-DENY.md). Os arquivos [IMPLEMENTATION_REPORT.md](IMPLEMENTATION_REPORT.md) e [TEST_REPORT.md](TEST_REPORT.md) são registros históricos.
