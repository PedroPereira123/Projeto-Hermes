# T6 — Auditorias independentes da transição

- **Data:** 2026-12-27 e 2026-12-28 (UTC)
- **Objeto:** pacote de transição T6, só documentos. Nenhum código foi alterado.
- **Implementador dos documentos:** Claude Opus 5.6. Os auditores são de outros provedores e trabalharam só em leitura.
- **Forma:** resumo fiel dos achados, com o que foi feito. Os pareceres integrais ficam nas conversas locais de Pedro.

## Quadro

| Rodada | Auditor | Escopo | Veredito |
| --- | --- | --- | --- |
| 1 | Codex `gpt-6.3-astra` high | Alocação, coerência, critérios, afirmações sobre o código | `NÃO_APTO`: 5 bloqueantes, 4 não bloqueantes |
| 1 | Grok 4.7 high | Segurança, ameaças, dado real, restrições | `NÃO_APTO`: 4 bloqueantes, 3 não bloqueantes |
| 1 | Grok 4.7 high | Privacidade e fidelidade das cópias publicáveis | `NÃO_APTO`: 3 bloqueantes, 4 não bloqueantes. Nenhum identificador vazado |
| 2 | Codex `gpt-6.3-astra` high | Rodada 1 e defeitos novos | `NÃO_APTO`: 8 de 9 resolvidos; 3 bloqueantes e 2 não bloqueantes novos |
| 2 | Grok 4.7 high | Segurança e aceite | `NÃO_APTO`: 7 de 7 resolvidos; 2 bloqueantes e 2 não bloqueantes novos |
| 2 | Grok 4.7 high | Privacidade da publicação, 63 arquivos | **`APTO`**: bloqueios resolvidos; 2 não bloqueantes de contagem |
| 3 | Codex `gpt-6.3-astra` high | Dirigida às correções | `NÃO_APTO`: 1 bloqueante e 2 não bloqueantes novos |
| 3 | Grok 4.7 high | Segurança, aceite e publicação | **`APTO`** nas duas partes; 2 não bloqueantes |
| 4 | Codex `gpt-6.3-astra` high | Confirmação final | **`APTO`**: tudo resolvido; 1 não bloqueante |

**Resultado:** `APTO` pelos dois provedores, 0 bloqueantes abertos. Depois do último parecer entraram só a exceção de teste pedida em R4-NB01, o estado final do dossiê e este registro.

## Rodada 1 — Codex

| ID | Achado | Tratamento |
| --- | --- | --- |
| C-B01 | O handoff dependia de uma publicação que ainda não existia, e cópias locais dos ADRs ainda diziam `proposed` | Aceito. O handoff aponta os ADRs aceitos e avisa das cópias antigas. A publicação e o índice são conferidos depois do envio |
| C-B02 | `T6-D1` não citava push, CI e delegação, e o workflow modelo compara com a T4 | Aceito. Matriz, seção 8.1; handoff, seção 5 |
| C-B03 | Condições para dado real espalhadas; faltava provar que não há acesso remoto (`ADR-HC-002` item 10) | Aceito. Lista única de sete condições na matriz, seção 5.1; prova em `T6-A10` |
| C-B04 | Controles do modelo de ameaças sem evidência em A5, A7, A8, A9, A12 e A13, e importador sem critério | Aceito. Critérios completados; `T6-A16` criado para o importador condicional |
| C-B05 | `T3CODE_HOME` não isola o perfil do Electron, que pode ler um perfil antigo do T3 Code | Aceito e conferido no código (`DesktopUserData.ts`). Exigido perfil de sistema ou runner descartável; `T6-A3` cobre leitura |
| C-NB01 | Supervisão e OpenCode com origem imprecisa | Aceito |
| C-NB02 | Dependências das ondas e das decisões desalinhadas | Aceito |
| C-NB03 | Triagem do upstream não cumpre a atualização controlada; contagem sem SHA | Aceito. Medição refeita com SHA e hora |
| C-NB04 | `D5`, `T5-D5` e `T6-D5` confundíveis | Aceito. Nota na matriz, seção 7 |

## Rodada 1 — Grok, segurança

| ID | Achado | Tratamento |
| --- | --- | --- |
| G-B01 | Faltavam preload, IPC, esquema próprio e links do sistema | Aceito. `T6-T16`, `T6-T17` e `T6-A15` |
| G-B02 | `T6-T05` apontava para um critério que não testava `BY-05` e `BY-07` | Aceito. `T6-A5` ampliado |
| G-B03 | `T6-R2` não listava `D5`, compartilhamento e branches históricas | Aceito |
| G-B04 | `T6-D1` sem lista fechada de caminhos | Aceito. Matriz, seção 8.1 |
| G-NB01 | Frase fraca ou exposta sem prova | Aceito. `T6-A8` |
| G-NB02 | `T6-A10` mais estreito que as condições de dado real | Aceito. Seção 5.1 |
| G-NB03 | O piloto não exigia `T6-A9` | Aceito. Seção 5.1 |

## Rodada 1 — Grok, privacidade da publicação

O revisor leu as 59 cópias por inteiro e comparou os corpos com os originais. Não encontrou nome de usuário, nome da máquina, e-mail, token nem endereço privado, e considerou as falhas descritas já corrigidas ou limites de desenho declarados.

| ID | Achado | Tratamento |
| --- | --- | --- |
| P-B01 | O índice citado ainda não existia | Aceito. Índice incluído na branch |
| P-B02 | O relatório citava este arquivo antes de ele existir | Aceito |
| P-B03 | A mesma máscara em duas compilações diferentes apagava o sentido de um achado antigo | Aceito. Marcadores distintos, A e B |
| P-NB01 | Prefixos de checksum de outros originais continuam no inventário | Mantido. Esses arquivos não tinham nome de usuário nem de máquina, então o prefixo não confirma um palpite sobre eles |
| P-NB02 | Restam apelidos de conversas locais sem o identificador do ambiente | Mantido. Não abrem nada e ajudam a ligar rodadas |
| P-NB03 | Atalhos `[[…]]` do cofre não navegam no GitHub | Mantido. É o formato do cofre; o índice dá os links |
| P-NB04 | Um texto diz que uma captura mostra o nome de um plano | Mantido. O nome não aparece e a captura não é publicada |

## Rodada 2

| ID | Origem | Achado | Tratamento |
| --- | --- | --- | --- |
| C-NB02 | Codex | `T6-D2` ainda aparecia como necessária para começar e dispensável para `T6-0` | Aceito. `T6-D1` e `T6-D6` liberam `T6-0`; `T6-D2` é exigida antes de `T6-1` |
| R2-B01 | Codex | O handoff mandava editar o verificador de caminhos da T5, do qual um teste da T5 depende | Aceito e conferido no código. A T6 cria um verificador próprio |
| R2-B02 | Codex | A lista de caminhos não incluía quem usa o esquema de links fora do desktop | Aceito e conferido. Quatro arquivos nominais, só para o nome do esquema |
| R2-B03, N-A01 | Codex e Grok | `T6-A15` não testava entrada não confiável nem aprovação por link | Aceito |
| R2-NB01, N-A02 | Codex e Grok | Termos vagos na lista; barreira `BY-11` fora de `T6-1` | Aceito. Caminhos explícitos, com exclusões que prevalecem |
| R2-NB02 | Codex | `T6-A5` proibia mais que a barreira homologada, que permite ler PDF assinado | Aceito. Exceção preservada |
| N-A03 | Grok | `T6-A3` não testava a recusa de pasta alheia | Aceito |
| N-A04 | Grok | O dossiê omitia três proibições no resumo | Aceito |
| N-B01, N-B02 | Grok | Contagens do relatório de publicação | A de conversas locais estava errada, por contar três trocas duas vezes, e foi corrigida. A de links (43) foi reconferida e estava certa |

## Rodada 3

| ID | Origem | Achado | Tratamento |
| --- | --- | --- | --- |
| R3-B01 | Codex | Trocar o esquema quebra um teste de `auth` que a lista não deixava tocar | Aceito. Levantamento completo no código achou dois testes nessa situação; ambos viraram exceção nominal, só para a origem |
| R3-NB01, R3-A01 | Codex e Grok | Links de prompt também usam o esquema | Aceito. `promptLinks.ts` entrou na lista, só para o nome |
| R3-NB02 | Codex | A exceção para migração nova citava o catálogo errado | Aceito. Subir a versão do banco passa a exigir volta a Pedro |
| R3-B01 (Grok) | Grok | O total bruto de "não publicado)" nas cópias é 45, e não 43 | Mantido. 43 é o número de links convertidos. As outras duas ocorrências são do próprio relatório e da ficha |

## Rodada 4

| ID | Origem | Achado | Tratamento |
| --- | --- | --- | --- |
| R4-NB01 | Codex | Um teste de navegador do desktop também fixa o esquema de pareamento | Aceito. Exceção nominal na lista 8.1 |

## Limites destas auditorias

- Foram estáticas. Ninguém abriu o aplicativo empacotado nem executou testes.
- O Codex leu os planos v0.1 e v0.2 no Notion. O Grok não os leu.
- O trabalho do Codex foi de correção e coerência. A segurança ficou com o Grok, por causa da interrupção registrada na T5.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
