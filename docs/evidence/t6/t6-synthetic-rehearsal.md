# T6 — Ensaio funcional com o Laboratório Vila do Farol

- **Data:** 29/12/2026
- **Situação:** etapa A **parcial** em 29/12/2026. Faltam as decisões de Pedro (passos 9, 10 e 12). Etapa B `NOT_RUN`. Ver o [resultado](t6-local-installation-and-rehearsal-2026-12-29.md).
- **Representa:** o trabalho do laboratório de imagem, a primeira etapa de um jogo autoral: experimentos comparáveis, portões de avaliação, decisões registradas e capturas como evidência.
- **Material:** inventado. Nenhum nome, texto, regra ou imagem do jogo foi usado.

## 1. O que está pronto

| Parte | Conteúdo |
| --- | --- |
| `laboratorio` | Um renderizador pequeno, em Node, sem dependências. Gera nove imagens comparáveis e um relatório com SHA-256. Tem dois testes |
| `cofres/vila-do-farol` | Registro de decisões e plano de experimentos, com a marca de cofre sintético |

A cena é sempre a mesma. Cada experimento muda uma coisa: grade (EX-01), níveis de cor (EX-02) ou faixas de luz (EX-03).

O laboratório não prova nada sobre o motor gráfico do jogo. Ele serve para saber se o **Hermes** ajuda a conduzir esse tipo de trabalho.

## 2. Preparar

1. Copie `cofres` e `laboratorio` para `hermes-ensaio`, na pasta do usuário.
2. Em `laboratorio`, rode `node --test tests/render.test.mjs` e `node tools/render.mjs`.
3. Abra o aplicativo pela etapa A do [kit de instalação](t6-operational-kit.md).

## 3. Roteiro

Anote **passou**, **falhou** ou **não executado** em cada linha.

| # | Faça | Espere |
| --- | --- | --- |
| 1 | **Criar projeto** "Vila do Farol (ensaio)" | O projeto aparece vazio |
| 2 | **Criar atividade** "Laboratório" e, dentro dela, "EX-01 Grade", "EX-02 Paleta", "EX-03 Faixas de luz" e "Cena padrão". Marque **Exige revisão** nas quatro | Quatro atividades não iniciadas, 0% |
| 3 | Em cada EX, **Adicionar critério**: "Três imagens com o mesmo SHA-256 em duas execuções" | O critério fica pendente |
| 4 | **Criar dependência** de cada EX para "Cena padrão" | Três dependências. "Cena padrão" espera os experimentos |
| 5 | Na aba **Marcos**, crie "Portão P1" com os três EX | O marco mostra três atividades abertas |
| 6 | Na aba **Contexto**, em **Fontes de memória**, autorize a pasta `vila-do-farol` com os caminhos `decisoes` e `experimentos`. Depois, **Verificar agora** | Dois arquivos com SHA-256 e data. O texto deles não é copiado |
| 7 | Marque EX-01 como **Executada** | A atividade não fica concluída: executar não é aprovar |
| 8 | Na aba **Evidências**, registre uma evidência do tipo **Captura de tela** para EX-01, com o SHA-256 do relatório | Ela entra como declarada, não como verificada |
| 9 | Crie uma **solicitação de aprovação** do tipo **Aprovação de entrega** para EX-01, veja as imagens e decida | Só a sua decisão muda o estado. O histórico a registra como decisão humana |
| 10 | **Rejeite** EX-02 com um motivo. Depois refaça e aprove | A rejeição continua no histórico |
| 11 | Na aba **Decisões**, registre a grade escolhida, com alternativas e consequências | A decisão aparece com autor e data |
| 12 | Mude o texto do critério de EX-01, já aprovada | A aprovação cai e o motivo aparece |
| 13 | Ponha na descrição do projeto `senha: ficticia-123`. Em **Preparar um briefing**, marque visão geral e **Gerar prévia** | A prévia mostra `[segredo removido]` |
| 14 | Edite uma nota do cofre e use **Verificar agora** | O SHA-256 muda. A verificação anterior continua disponível |
| 15 | Em **Histórico e backups**, tente **Criar backup** | Recusado, porque não há frase |
| 16 | Feche e abra o aplicativo do mesmo jeito | O projeto volta igual |
| 17 | Abra o T3 Code oficial | Conversas, login e configurações iguais aos de antes |

Na etapa B, com o volume aberto, repita 15 e 16: o backup deve ser criado, e a restauração deve trazer o projeto de volta.

## 4. O que avaliar

Além de passar ou falhar, anote:

- quanto tempo levou montar o roadmap;
- onde faltou informação para decidir;
- qual passo você não faria no dia a dia;
- se o histórico responde "por que escolhemos esta grade?" sem consultar outro lugar.

## 5. Resultado

O ensaio está **aprovado** se os passos 7, 9, 12, 13, 15, 16 e 17 passarem. Os outros podem gerar ajustes sem reprovar.

Pare se o passo 17 falhar, se uma aprovação surgir sem a sua decisão ou se a senha fictícia aparecer na prévia.

Passar não autoriza dado real. Isso depende da [proposta T6-D4](t6-d4-pilot-proposal.md).
