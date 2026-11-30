# Implementação da v0.3

Base: `62598fd31ed89f66ff236a5ebf7ce9c1561dfad0`.

1. Índice reconstruível de arquivos Markdown e provedor Git de leitura, com teste em repositório sintético.
2. Configuração de repositórios pelo operador e vínculo de fontes por projeto. Rotas de memória protegidas pela sessão local.
3. Biblioteca e comparação no Atlas, com referências Git imutáveis, pesquisa e navegação entre documentos.
4. Contexto com proveniência e exportação, integração com Issues, documentação do vault e verificação da v0.2.1.

Os pontos de integração previstos são o roteamento em `server/app.mjs`, o menu e o roteador em `dist/app.mjs`, além do manifesto de dependências. A equipe pode integrar os módulos novos separadamente.
