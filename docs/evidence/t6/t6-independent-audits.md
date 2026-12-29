# T6 · Auditorias independentes

29/12/2026 · Registro das auditorias da T6 do Hermes Code. Conteúdo resumido e sanitizado. O resultado final está no [dossiê](../../../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T6.md).

## Regras

- Auditor não implementou o que auditou. GPT-6.3 Astra (Codex, OpenAI) escreveu a T6-0 até `a5f65c6a` e pode ter iniciado `860441ee`. Claude Opus 5.6 (Anthropic) escreveu o restante. Auditaram Grok (xAI), Composer (Cursor), GPT-6.2 Sol (Codex, OpenAI), outro modelo em sessões próprias, e Gemini 4 Neon (Google), que não escreveu código da T6.
- Trabalho somente em leitura, em cópia destacada no SHA informado. Achado exige cenário concreto confirmado no código ou no log.
- Um parecer só vale para o SHA lido.

## Limites de provedor e diferença de escopo

| Provedor | Situação |
| --- | --- |
| Gemini, dois acessos | Em 27/12, um sem cota e o outro exigia compra de créditos, que não foi feita. A assinatura voltou em 29/12/2026, sem custo adicional, e o Gemini passou a auditar a partir da rodada 28 |
| Codex | As três primeiras tarefas não começaram e foram canceladas. O acesso voltou no mesmo dia. A cota acabou de novo na rodada 28 e a auditoria foi retomada na renovação |
| Grok e Composer | Limite semanal atingido em 28/12/2026, com volta em 2 dias. O parecer de segurança final passou ao GPT-6.2 Sol |

## Rodada 1

| Auditor | SHA | Escopo | Veredito | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| Grok 4.7 | `aa144941` | correção | NÃO APTO | 3 / 0 |
| Grok 4.6 | `aa144941` | segurança | NÃO APTO | 1 / 3 |
| Composer 2.5 | `b44ec472` | segunda opinião, escopo fechado | APTO | 0 / 0 |

O escopo fechado cobre volume e perfil, barreira do navegador interno, recusa de outras sessões, recuperação do banco e formatos novos do detector.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| C1 e C2: frases entre aspas depois de "senha" ou "password" passavam pelo detector | bloqueante | Corrigido em `efba660c`, com testes e mutações |
| C3: erro de lint na CI | bloqueante | Corrigido em `efba660c` |
| S-01: um nome público que aponta para a própria máquina alcançava a porta do servidor | bloqueante | Corrigido em `d37854eb`. A porta do servidor é recusada com qualquer nome |
| S-02: sessão do navegador com túnel ficava sem a barreira | não bloqueante | Corrigido em `d37854eb` |
| S-03: outro disco montado em uma pasta do volume era aceito | não bloqueante | Corrigido em `d37854eb` |
| S-04: o manual não declarava valores curtos e espaços reservados | não bloqueante | Declarado no manual em `d37854eb` |

## Rodada 2

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| Grok 4.7 | `d1a70421` | correção, escopo inteiro | sem achados | 0 / 0 |
| GPT-6.2 Sol | `f60222c0` | segurança, escopo inteiro | NÃO APTO | 3 / 2 |

O Grok condicionou o APTO ao fim da CI, que naquele SHA falhou em uma prova do aplicativo instalado. A causa era do próprio roteiro de teste, corrigida em `03d9f38b`.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-03: um disco montado em uma subpasta, como a dos backups, ainda era aceito | bloqueante | Corrigido em `03d9f38b`: todos os destinos de escrita são conferidos |
| S-05: uma queda durante o backup deixava uma cópia em claro até a próxima abertura | bloqueante | Corrigido em `03d9f38b`: a cópia aberta fica só em memória |
| S-06: uma senha entre aspas que contém "frase" dentro de outra palavra passava pelo detector | bloqueante | Corrigido em `03d9f38b` |
| S-07: a frase guardada pelo Windows não era notada quando o aplicativo não a recebia | não bloqueante | Corrigido em `03d9f38b` |
| S-08: o manual não dizia que o manifesto do backup é legível | não bloqueante | Declarado no manual em `03d9f38b` |

## Rodada 3

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `03d9f38b` | segurança, reauditoria | NÃO APTO | 4 / 0 |
| GPT-6.2 Sol, outra sessão | `03d9f38b` | correção, escopo inteiro | NÃO APTO | 6 / 3 |

O parecer de segurança confirmou S-05 a S-08 como resolvidos. Todos os achados abaixo foram corrigidos em `1a828356`, com teste ou prova própria.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-03: pastas de dados mais fundas não eram conferidas | bloqueante | A árvore inteira dos dados é conferida |
| S-09: a conferência listava o destino de um elo antes de recusá-lo | bloqueante | O elo é julgado e nunca aberto |
| S-10 e B5: a prova do manifesto procurava um texto posterior ao backup | bloqueante | As marcas existem antes do backup |
| S-11 e B6: um mutante histórico da T4 falhava por erro, e não por asserção | bloqueante | O código foi ajustado e o catálogo da T4 ficou intacto |
| B1: a segunda prova de BY-07 podia ler o aviso anterior | bloqueante | O roteiro exige zero avisos antes de reconciliar |
| B2: a recuperação aceitava uma pasta em disco comum | bloqueante | O comando exige volume cifrado, com dispensa explícita |
| B3: uma cópia de retorno sem o registro podia parecer completa | bloqueante | O arquivo principal é gravado por último |
| B4: a restauração lia o backup de novo depois de conferir | bloqueante | A imagem aplicada é a conferida |
| NB1 e NB2: o detector apagava texto comum em dois casos | não bloqueante | Corrigidos |
| NB3: o manual atribuía à T4 um backup feito pelo código atual | não bloqueante | Texto corrigido, e a CI passou a criar também um backup com o código da T4 |

## Rodada 4

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `1a828356` | segurança, reauditoria | NÃO APTO | 2 / 1 |
| GPT-6.2 Sol, outra sessão | `1a828356` | correção, reauditoria | NÃO APTO | 3 / 1 |

As duas sessões apontaram, cada uma por si, o elo (S-03, R1) e a ordem do teste (S-13, R3). Tudo foi corrigido em `0fd21588`.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-03 e R1: um elo para outra pasta do volume escondia um disco montado abaixo dela | bloqueante | Entre os dados, um elo só é aceito se levar a uma pasta que já é conferida |
| S-13 e R3: um teste novo dependia da ordem de identificadores aleatórios e parou o catálogo de mutações | bloqueante | O teste compara as listas ordenadas |
| R2: um backup em claro trocado duas vezes durante a restauração passava pela conferência | bloqueante | A restauração usa a imagem conferida, lida uma única vez |
| S-12: a lista de recuperação oferecia um arquivo que uma queda deixou pela metade | não bloqueante | A lista e o retorno usam o mesmo validador |
| R4: o detector apagava uma instrução com "SENHA" em maiúsculas | não bloqueante | Corrigido para qualquer combinação |

## Rodada 5

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `0fd21588` | segurança, reauditoria | NÃO APTO | 2 / 0 |
| GPT-6.2 Sol, outra sessão | `0fd21588` | correção, reauditoria | NÃO APTO | 1 / 0 |

| Achado | Classe | Tratamento |
| --- | --- | --- |
| R5 e S-14: a exceção do detector para instruções passava da aspa final e deixava uma senha à mostra | bloqueante | Corrigido em `6bedbc70`, com testes, mutante e uma busca aleatória |
| S-03: a pasta de dados com outra grafia, que o Windows trata como a mesma, recebia uma conferência mais rasa | bloqueante | Corrigido em `6bedbc70` |

## Rodada 6

As duas sessões fizeram uma varredura completa do que mudou desde `03d9f38b`.

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `6058a7fa` | segurança, varredura | NÃO APTO | 3 / 0 |
| GPT-6.2 Sol, outra sessão | `6058a7fa` | correção, varredura | NÃO APTO | 1 / 1 |

Tudo foi corrigido em `4f5c84a5`, com teste e mutante próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| R6 e S-15: uma pasta de dados que não podia ser listada passava por conferida | bloqueante | A abertura é recusada |
| S-16: uma cópia de retorno que perdeu o registro voltava sem as últimas mudanças | bloqueante | O nome diz se há registro, e a cópia incompleta é recusada |
| S-17: o detector não via frases com espaço inicial, barra invertida ou mais de 256 caracteres | bloqueante | O valor é lido até a aspa que o fecha |
| R7: fora do modo protegido, uma cópia recebia o nome final antes de terminar | não bloqueante | Ela recebe o nome depois de inteira |

## Rodada 7

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `4f5c84a5` | segurança, reauditoria | NÃO APTO | 2 / 0 |
| GPT-6.2 Sol, outra sessão | `4f5c84a5` | correção, reauditoria | NÃO APTO | 2 / 1 |

A CI desse SHA passou inteira ([52246735930](https://github.com/PedroPereira123/hermes-code/actions/runs/52246735930)). Tudo foi corrigido em `12f6797b`, com teste e mutante próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| R8 e S-16: uma cópia de retorno com o registro vazio ou trocado era aceita | bloqueante | O nome traz a soma de verificação do banco com o registro, conferida antes da troca |
| R9 e S-18: uma frase terminada em barra invertida passava em JSON escapado | bloqueante | O detector decodifica as camadas de escape, em até quatro níveis |
| R10: duas crases antes da aspa final apagavam a atribuição seguinte | não bloqueante | Só um número ímpar de crases escapa a aspa |

O implementador achou da mesma família, sem apontamento dos auditores, valores entre aspas em variáveis de ambiente, VeraCrypt, curl, cadeias de conexão e cabeçalhos dentro de JSON. Foram corrigidos no mesmo commit.

## Rodada 8

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `12f6797b` | segurança, varredura | NÃO APTO | 2 / 1 |
| GPT-6.2 Sol, outra sessão | `12f6797b` | correção, varredura | NÃO APTO | 2 / 3 |

A CI desse SHA ([52250774776](https://github.com/PedroPereira123/hermes-code/actions/runs/52250774776)) passou em tudo, menos nos mutantes da T6: um mutante antigo derrubava um teste novo por erro, não por asserção. Ele foi trocado por outro que representa o mesmo defeito. Os dois bloqueantes eram regressões da correção da rodada 7. Tudo foi corrigido em `4f0fb9a5`.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| R11 e S-19: com um comando dentro da senha, o fim dela voltava ao texto | bloqueante | As marcações sobrepostas são unidas |
| R12 e S-20: uma linha com muitas aspas escapadas era relida a cada ocorrência | bloqueante | A leitura guarda onde cada valor termina. O teste de tempo cobre esses casos |
| R13: uma variável depois de um espaço era apagada | não bloqueante | Ela é reconhecida e fica |
| R14: um espaço antes da vírgula fazia o detector estragar o JSON | não bloqueante | O separador é procurado depois dos espaços |
| R15 e S-21: uma cópia ilegível escondia as outras | não bloqueante | Só ela sai da lista |

Duas buscas aleatórias complementam os testes: segredos que contêm outros comandos (188 mil textos, nenhuma falha) e fragmentos repetidos em uma linha (5.372, nenhum com tempo não linear). No código anterior, a segunda busca aponta 15 casos.

## Rodada 9

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `4f0fb9a5` | segurança, varredura | NÃO APTO | 1 / 0 |
| GPT-6.2 Sol, outra sessão | `4f0fb9a5` | correção, varredura | APTO | 0 / 1 |

Tudo foi corrigido em `ee190151`, com teste e mutante próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-22: uma frase entre aspas com quebra de linha passava intacta | bloqueante | O valor é lido até a aspa que o fecha no mesmo parágrafo. Sem ela, sai até o fim da linha |
| Uma tabulação escapada antes de uma variável fazia o detector apagá-la | não bloqueante | O espaço é reconhecido no nível de escape do texto |

Para medir texto comum apagado sem motivo, o detector anterior e o novo leram 6.660 arquivos do repositório. O resultado mudou em 2, ambos com código que termina um texto em `password=`.

## Entre as rodadas 9 e 10

A rodada 10 foi pedida sobre `ee190151` e as duas sessões pararam no limite de uso do provedor antes de analisar o código. A CI desse SHA passou inteira ([52256898611](https://github.com/PedroPereira123/hermes-code/actions/runs/52256898611)). Durante a espera, o implementador testou outras formas de escrever uma senha e ampliou o detector em `f2a931dd`: aspas curvas, comandos que recebem uma senha, pares de nome e valor e até quatro palavras entre o nome e o sinal. O manual passou a dizer o que é reconhecido e o que não é.

## Rodada 10

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `f2a931dd` | segurança, varredura | NÃO APTO | 3 / 0 |
| GPT-6.2 Sol, outra sessão | `f2a931dd` | correção, varredura | NÃO APTO | 4 / 2 |

A CI desse SHA passou inteira ([52259502146](https://github.com/PedroPereira123/hermes-code/actions/runs/52259502146)). Todos os achados são do detector e vários vieram da ampliação feita entre as rodadas. Em vez de um remendo para cada caso, as regras das aspas foram reescritas em `4f3ef62b`, com teste e mutante próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-22 (resto) e R16: uma aspa escapada na primeira linha parava a leitura | bloqueante | Só vale como fim uma aspa que nada escapa. Na dúvida, sai até o fim da linha |
| S-23: um valor sem a aspa final tomava a do valor seguinte e o expunha | bloqueante | Uma aspa depois de espaço ou sinal e antes de palavra abre outro valor |
| S-24 e R19: comandos em maiúsculas, opções em outra ordem, valor com barra invertida | bloqueante | Os comandos não diferenciam maiúsculas nem a ordem das opções |
| R17: uma aspa reta dentro de aspas curvas encerrava o valor | bloqueante | As aspas curvas se fecham aos pares |
| R18: um apóstrofo encerrava um bloco `@'…'@` do PowerShell | bloqueante | O bloco só termina em `'@` no começo de uma linha |
| R20: o texto de uma pergunta (`read -p "Senha: " NOME`) apagava o resto | não bloqueante | A aspa que fecha um texto não abre um valor |
| R21: um ajuste chamado `requirePassword` era apagado | não bloqueante | Só um nome de credencial inteiro forma par com `value` |

## Rodada 11

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `4f3ef62b` | segurança, varredura | NÃO APTO | 4 / 0 |
| GPT-6.2 Sol, outra sessão | `4f3ef62b` | correção, varredura | NÃO APTO | 3 / 1 |

A CI desse SHA passou inteira ([52289006809](https://github.com/PedroPereira123/hermes-code/actions/runs/52289006809)). A partir desta rodada, o pedido aos auditores traz uma sugestão do implementador sobre o que é bloqueante no detector: um formato que o manual ou os testes prometem e que passa, uma regressão ou um tempo não linear. O pedido diz que a sugestão não obriga o auditor. Tudo foi corrigido em `13a354b8`.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-23 (resto): o valor seguinte aparecia quando começava com pontuação | bloqueante | O nome e o sinal antes da aspa dizem que ela abre um valor. Os detectores leem o texto original, e uma marcação não esconde o nome da próxima |
| S-25 e R23: um bloco do YAML perdia o que vinha depois de uma aspa ou de uma linha vazia, ou apagava o campo vizinho | bloqueante | O bloco é lido linha a linha, pelo recuo |
| S-26: um `\n` literal encerrava um bloco do PowerShell | bloqueante | A quebra de linha precisa estar na mesma camada de escape |
| S-27: `Set-Item` com os parâmetros em outra ordem passava | bloqueante | Os argumentos valem em qualquer ordem |
| R22: uma senha com espaço inicial era tomada pelo fim de uma pergunta | bloqueante | A decisão usa os pares de aspas da linha |
| R24: um bloco `@'…'@` passado direto ao comando não era lido | bloqueante | A mesma leitura vale para argumentos |
| R25: uma pergunta com espaço inicial perdia parte do comando | não bloqueante | Mesma correção de R22 |

Uma busca aleatória nova gera documentos inteiros, com aspas que faltam e até três camadas de JSON. Ela achou um defeito que ninguém tinha apontado: em texto escapado, um comando no começo de uma linha não era reconhecido. Depois da correção, 134 mil documentos não deixaram passar nenhum segredo.

## Rodada 12

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `13a354b8` | segurança, varredura | NÃO APTO | 2 / 0 |
| GPT-6.2 Sol, outra sessão | `13a354b8` | correção, varredura | NÃO APTO | 4 / 2 |

A CI desse SHA falhou em um ponto ([52294892970](https://github.com/PedroPereira123/hermes-code/actions/runs/52294892970)): dos 105 mutantes da T6, 104 foram mortos, nenhum sobreviveu e um passou do tempo limite. O portão conta isso como falha. O teste de tempo ganhou um tamanho intermediário, e o mesmo mutante agora falha por asserção. Tudo foi corrigido em `0b32a034`, com teste e mutante próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-28: uma frase enviada a `ConvertTo-SecureString` passava quando tinha uma aspa escapada ou mais de 200 caracteres | bloqueante | A frase é lida como qualquer outro valor entre aspas |
| S-29 e R26: muitos blocos do PowerShell sem fim levavam tempo quadrático | bloqueante | Cada bloco é lido uma vez, e o teste de tempo cobre o caso |
| R27: a união de dois trechos apagava o campo vizinho e quebrava o JSON | bloqueante | O que começa dentro de um valor com fim certo não passa desse fim |
| R28: em `-ErrorAction "Stop"`, saía a palavra e ficava a senha de `-String` | bloqueante | O valor de outra opção não é tomado como a senha |
| R29: um comando que continuava na linha seguinte logo depois do nome não era lido | bloqueante | A continuação vale em qualquer posição |
| R30: uma variável citada dentro de um valor fazia o valor sair | não bloqueante | Só vale o alvo do comando |
| R31: um `\n` literal em uma pergunta apagava o resto do comando | não bloqueante | O `\n` faz parte da pergunta |

## Rodada 13

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `0b32a034` | segurança, varredura | NÃO APTO | 1 / 0 |
| GPT-6.2 Sol, outra sessão | `0b32a034` | correção, varredura | NÃO APTO | 5 / 1 |

A CI desse SHA passou inteira ([52299616864](https://github.com/PedroPereira123/hermes-code/actions/runs/52299616864)). Os achados tinham uma causa comum: o detector procurava a senha pela posição no comando. Em `258b41f0`, ele lê os argumentos um a um e usa a regra de aspas do próprio PowerShell, com teste e mutante próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-28 (resto) e R33: no PowerShell, uma barra invertida antes da aspa final fazia a frase passar | bloqueante | O valor do PowerShell termina pela regra dele: só aspa dobrada ou com crase fica dentro |
| S-28 (resto): uma quebra de linha depois do `\|` fazia a frase passar | bloqueante | O `\|` aceita as quebras de linha que o PowerShell aceita |
| R32: dois blocos seguidos do PowerShell levavam tempo quadrático | bloqueante | Todos os blocos lidos ficam guardados |
| R34: o valor de uma opção desconhecida encerrava a leitura antes da senha | bloqueante | A leitura segue até o fim dos argumentos |
| R35: um valor parecido com o alvo, ou um alvo entre parênteses, deixava a senha visível | bloqueante | Só um caminho conta como alvo, e os parênteses são lidos |
| R36: só a primeira senha de um `curl` saía, e um texto entre aspas podia escondê-la | bloqueante | Cada opção de senha é tratada, no `curl` e no VeraCrypt |
| R37: um `;` colado ao comando seguinte apagava esse comando | não bloqueante | O separador encerra a leitura |

Duas buscas aleatórias novas, uma com a sintaxe do PowerShell e outra com argumentos em qualquer ordem e iscas entre aspas, acharam mais três defeitos antes do envio, também corrigidos.

## Entre as rodadas 13 e 14

A rodada 14 foi pedida sobre `258b41f0`, e as duas sessões pararam no limite de uso do provedor antes de analisar o código. A CI desse SHA falhou em um teste ([52308014953](https://github.com/PedroPereira123/hermes-code/actions/runs/52308014953)): o que confere as 2.048 combinações de categorias do briefing. O resumo publicado traz só o nome do teste. A causa provável é o tempo limite de 5 s: na máquina do implementador, o teste leva de 6 a 9 s e passa quando o limite é maior. O detector tinha ficado cerca de 40% mais lento em textos curtos desde a rodada 10. Em vez de aumentar o limite, `cbad04e6` devolve a velocidade anterior com o mesmo resultado em 300 mil textos.

Não bastou: na CI de `cbad04e6` ([52310724726](https://github.com/PedroPereira123/hermes-code/actions/runs/52310724726)), o mesmo teste passou no Ubuntu e falhou no Windows, e um mutante sobreviveu, porque a leitura nova do VeraCrypt cobria o que ele quebrava. Em `46bb29fe`, cada busca do detector declara o que o texto precisa ter, e uma única verificação dispensa a maioria dos textos. Na máquina do implementador, o teste caiu para 3,6 s. O resultado é igual ao de antes em 244 mil textos gerados e nos 2.246 textos reais do teste. As duas leituras do VeraCrypt passaram a usar a mesma constante, e o mutante morre.

Durante a espera, o implementador testou outras 192 formas de escrever uma senha. As plausíveis que passavam foram corrigidas em `cbad04e6`: opção entre aspas ou em lista, `cfg["password"] = "…"`, `${env:SENHA} = "…"`, `set SENHA = …`, marcadores do YAML e usuário do curl com espaço. As demais estão no manual como não reconhecidas.

## Rodada 14

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `46bb29fe` | segurança, varredura | NÃO APTO | 3 / 1 |
| GPT-6.2 Sol, outra sessão | `46bb29fe` | correção, varredura | NÃO APTO | 6 / 1 |

A CI desse SHA passou inteira ([52315497126](https://github.com/PedroPereira123/hermes-code/actions/runs/52315497126)). Os achados eram cruzamentos de formas que já funcionavam uma a uma. As correções estão em `4c325c53`, com teste e mutante próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-30 e R38: um comentário curto depois do `\|` levava tempo exponencial | bloqueante | Um comentário vai até o fim da linha e só é lido de um jeito |
| S-31 e R40: o destino do `\|` era procurado no texto da linha, e não nos argumentos | bloqueante | O mesmo leitor de argumentos acha o destino, em qualquer linha |
| S-32: um valor em aspas curvas entre parênteses passava | bloqueante | Todas as aspas valem dentro dos parênteses |
| R39: blocos lidos fora de ordem deslocavam a lista | bloqueante | Cada bloco fica guardado por trecho do texto, sem deslocar nada |
| R41: um comentário depois do valor cortava a senha no meio | bloqueante | Comentário e redirecionamento também encerram o valor |
| R42: um argumento entre aspas que começa com espaço escondia a senha do `curl` | bloqueante | O argumento é lido desde a aspa |
| R43: uma tag e uma âncora juntas no YAML deixavam a senha visível | bloqueante | As duas propriedades são aceitas |
| S-33: a verificação prévia do `set` era mais estreita que a busca | não bloqueante | As duas usam a mesma definição de espaço |
| R44: as opções do `curl` eram procuradas no comando seguinte | não bloqueante | Um separador ou um comentário encerra o comando |

O implementador passou a sortear todos os cruzamentos de aspas, parênteses, separadores, posições, comandos e níveis de JSON que o manual cita, a procurar textos curtos que demoram, e a comparar o detector com uma cópia sem as verificações prévias. Isso achou outros oito defeitos, corrigidos no mesmo commit: `senha = ( "…"`, tabulação escapada em JSON (dois casos), `setx` com `^` no fim da linha, bloco entre parênteses antes do `\|`, `-passout "pass:…"`, um valor entre parênteses que termina em barra invertida e a palavra apagada depois de `;`.

## Rodada 15

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `4c325c53` | segurança, varredura | NÃO APTO | 3 / 0 |
| GPT-6.2 Sol, outra sessão | `4c325c53` | correção, varredura | NÃO APTO | 3 / 2 |

As correções estão em `0fb11ff9`, com teste e mutante próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-34 e R45: `\t` literal em um valor deixava parte da senha visível (regressão de `4c325c53`) | bloqueante | Um valor sem aspas sempre sai inteiro |
| S-35 e R46: um comentário de bloco ou `&` escondia o comando que recebe a senha pelo `\|` | bloqueante | As duas formas são lidas, e também o nome entre aspas e o prefixo de módulo |
| S-36: um valor sem aspas com mais de 128 caracteres passava | bloqueante | O valor não tem mais limite, e a leitura continua linear |
| R47: um argumento do `curl` entre aspas que começa com `;` escondia a senha seguinte | bloqueante | O argumento é lido desde a aspa, com qualquer início |
| R48: um valor entre aspas curvas parecido com o alvo apagava texto comum | não bloqueante | O fim das aspas curvas é certo, e o valor não conta como alvo |
| R49: depois de um separador colado à senha, as opções do comando seguinte eram lidas como do `curl` | não bloqueante | O separador fica visível e encerra a leitura das opções. A palavra colada depois dele continua a ser removida de propósito, porque pode ser o resto de uma senha colada sem aspas |

## Rodada 16

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `0fb11ff9` | segurança, varredura | NÃO APTO | 4 / 0 |
| GPT-6.2 Sol, outra sessão | `0fb11ff9` | correção, varredura | NÃO APTO | 4 / 1 |

A CI desse SHA passou em todas as suítes e falhou nas mutações: dois mutantes sobreviveram ([52340005632](https://github.com/PedroPereira123/hermes-code/actions/runs/52340005632)). Na máquina do implementador, eles tinham sido contados como mortos por causa de testes de tempo que falharam com a máquina carregada. Os dois ganharam testes de resultado exato, e a execução local passou a separar as mortes que vêm só de testes de tempo.

As correções estão em `1141a348`, com teste e mutante próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-37 e R50: vários `curl` colados por tabulações escapadas levavam tempo quadrático | bloqueante | Cada trecho já oculto não é dividido de novo |
| S-38 e R52: um comentário entre `&` e o comando, ou com mais de 200 caracteres, escondia o comando que recebe a senha | bloqueante | Um leitor de separadores aceita comentários de qualquer tamanho e lê cada um uma vez |
| S-39: o valor sem aspas parava em um escape do PowerShell | bloqueante | Os escapes fazem parte do valor, e também o espaço escapado de outros shells |
| S-40: `ConvertTo-SecureString` sem `-String` só via valores com algarismo | bloqueante | Com `-AsPlainText`, a palavra na posição do valor conta |
| R51: uma tabulação escapada depois da primeira senha escondia a segunda (regressão de `0fb11ff9`) | bloqueante | A leitura das opções continua depois da tabulação |
| R53: aspas coladas a uma opção do `curl` interrompiam a leitura | bloqueante | O argumento é lido desde a aspa, colada ou não |
| R54: o teste da senha longa tinha o algarismo na primeira posição | não bloqueante | Outro teste tem o primeiro algarismo depois de 300 letras |

O implementador ampliou o sorteio com essas formas, o que achou mais dois defeitos, e revisou à mão cerca de cem comandos. Os formatos que continuam de fora entraram no manual e nos testes de limites: uma palavra sem aspas e sem algarismos depois de `senha:` ou de `--password`, um valor emendado no shell, um valor entre parênteses em outros comandos e `New-Item Env: -Name`.

## Rodada 17

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `1141a348` | segurança, varredura | NÃO APTO | 3 / 0 |
| GPT-6.2 Sol, outra sessão | `1141a348` | correção, varredura | NÃO APTO | 3 / 2 |

A CI desse SHA ainda rodava as mutações e a prova do pacote quando o envio seguinte a cancelou, sem falha até ali ([52346993278](https://github.com/PedroPereira123/hermes-code/actions/runs/52346993278)). As correções estão em `007e30da`, com teste e mutante próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-41: uma senha que termina em barra invertida, antes de um comentário, escondia o destino (regressão de `1141a348`) | bloqueante | Nos comandos do PowerShell, a barra não escapa nada |
| S-42 e R57: a senha posicional passava quando as tabulações do comando vinham escapadas | bloqueante | A leitura das opções continua depois da tabulação, e as opções conhecidas encerram o valor |
| S-43: o nome do comando entre aspas curvas não era reconhecido | bloqueante | Nomes e destinos aceitam as aspas que o PowerShell aceita, e também os travessões que um editor põe no lugar do hífen |
| R55: continuações de linha antes do `\|` levavam tempo quadrático | bloqueante | Cada separador fica guardado, em qualquer ponto de partida |
| R56: um espaço escapado antes de `/` ou `-` cortava a senha | bloqueante | O caractere seguinte não importa mais, e as opções que vierem depois são lidas |
| R58: duas barras antes do espaço apagavam a URL | não bloqueante | A paridade das barras decide. Quando o comando pode estar em uma string, a dúvida favorece ocultar |
| R59: duas tabulações escapadas deixavam uma aspa sem par | não bloqueante | Uma aspa depois da tabulação encerra o valor anterior |

O implementador passou também a medir o crescimento do tempo em milhares de sequências longas sorteadas.

## Rodada 18

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `007e30da` | segurança, varredura | NÃO APTO | 2 / 0 |
| GPT-6.2 Sol, outra sessão | `007e30da` | correção, varredura | NÃO APTO | 4 / 0 |

A CI desse SHA falhou nas mutações: um mutante sobreviveu ([52351816911](https://github.com/PedroPereira123/hermes-code/actions/runs/52351816911)). A regra que ele alterava foi trocada pela correção de S-44, e ele morre com ela. As correções estão em `7880a345`, com teste e mutante próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-44 e R60: uma barra e um `t` literais antes de uma opção cortavam a senha (regressão de `007e30da`) | bloqueante | A palavra é sempre ocultada inteira. As opções depois da tabulação são lidas, mas dentro de um JSON somem junto com ela |
| S-45 e R62: aspa curva direita como abertura, aspas curvas misturadas e blocos `@’…’@` passavam por um pipe | bloqueante | Abrem e fecham um valor todas as aspas que o PowerShell trata como iguais |
| R61: a paridade das barras só contava oito | bloqueante | A sequência inteira conta |
| R63: a consulta de paridade custava n log n | bloqueante | O contexto é calculado em uma passagem |

O implementador também reescreveu o trecho do manual sobre segredos em textos. Ele agora diz que o detector é uma segunda conferência, que só as formas usuais estão cobertas por teste e que combinações incomuns de escapes, comentários, aspas e tabulações podem passar. Esse limite faz parte do aceite escrito pedido ao operador em T6-A10.

## Rodada 19

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `7880a345` | segurança, varredura | NÃO APTO | 2 / 0 |
| GPT-6.2 Sol, outra sessão | `7880a345` | correção, varredura | NÃO APTO | 2 / 1 |

A CI desse SHA falhou nas mutações: dos 220 mutantes, 219 morreram e um entrou em laço infinito, o que o executor conta como falha e não como morte ([52359402492](https://github.com/PedroPereira123/hermes-code/actions/runs/52359402492)). O mutante foi reescrito e morre por asserção.

As correções estão em `19ddbbc2`, com teste e mutante próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-46: um apóstrofo no nome de usuário fazia o `curl` deixar a senha inteira | bloqueante | O nome vai até os dois-pontos, com qualquer aspa que não feche o argumento |
| S-47: `Set-Item Env:API_KEY` e `setx API_KEY` passavam, embora `API_KEY=` fosse reconhecido | bloqueante | Variáveis, opções e pares `name`/`value` usam os mesmos nomes de credencial da atribuição direta |
| R64: uma regra feita para JSON descartava uma senha entre aspas retas que começa com aspa curva e termina em barra (regressão de `7880a345`) | bloqueante | A regra só vale para duas aspas duplas seguidas, que no PowerShell não abrem um valor |
| R65: um comentário antes de um pipe na linha seguinte escondia a senha | bloqueante | O leitor aceita comentários de linha antes do pipe |
| R66: em um JSON, a senha levava junto a abertura do argumento seguinte | não bloqueante | A tabulação e a aspa, com as barras que o JSON exige, encerram a palavra |

Como os achados passaram a ser de uso comum, o implementador conferiu uma lista de 1.081 comandos usuais. Passavam 340, quase todos por um motivo que nenhuma rodada tinha achado: no `curl`, um usuário em variável (`"$USER:senha"`) ou entre `<>`, `[]` ou `{}`. Isso foi corrigido, junto com `${env:NOME} = "…"`, `process.env["NOME"] = "…"` e `--token="frase"`. Só continuam de fora comandos que o manual cita como não reconhecidos.

A CI de `19ddbbc2` não terminou: o job das mutações da T6 foi cancelado no limite de 40 minutos, com 239 dos 245 mutantes mortos e nenhuma falha ([52367975493](https://github.com/PedroPereira123/hermes-code/actions/runs/52367975493)). A máquina sorteada era mais lenta. O limite passou a 60 minutos em `e6394827`, sem mudar código, testes ou catálogo.

## Rodada 20

O limite de uso do Codex interrompeu os dois auditores no meio da rodada. Eles a concluíram quando a cota voltou, já sobre `e6394827`. A CI desse SHA terminou verde, com 26 jobs e 245 de 245 mutantes mortos ([52375269326](https://github.com/PedroPereira123/hermes-code/actions/runs/52375269326)).

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `e6394827` | segurança, escopo inteiro | NÃO APTO | 2 / 0 |
| GPT-6.2 Sol, outra sessão | `e6394827` | correção, escopo inteiro | NÃO APTO | 2 / 1 |

Todos os achados são do detector. Nos demais controles, nenhum dos dois encontrou problema: o auditor de correção deu como atendidos os critérios da matriz que não dependem do operador, menos T6-A10 e T6-A12, por causa desses achados.

As correções estão em `4ee83df3`, com teste e mutante próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-48: a correção de R66 deixava visível o resto de uma senha com `\t\"` literais (regressão de `19ddbbc2`) | bloqueante | A palavra some inteira. Dentro de uma string, só o separador fica, e o que vem dos dois lados some |
| S-49: `--api-key palavra` passa, e o manual só citava essa exceção para `--password` e `--token` | bloqueante | O manual declara a exceção para todas as opções e nomes. `--secret-key`, que não era reconhecido, passou a ser |
| R67: `API_KEY="frase com espaços"` passava | bloqueante | A frase entre aspas some em qualquer variável em maiúsculas com nome de credencial |
| R68: espaços e quebras dentro de `[ "API_KEY" ]` e `( "API_KEY", …)` | bloqueante | Aceitos nas duas formas |
| R69: `TOKEN_COUNT`, `TOKEN_LIMIT` e `TOKEN_TYPE` ocultados sem motivo | não bloqueante | Nomes de configuração ficam de fora |

O implementador cruzou 79 formas de dar valor a uma variável, em várias linguagens, com cinco nomes de credencial. Corrigiu também `API_KEY: str = "…"`, `process.env.API_KEY || "…"`, `os.environ.get("API_KEY", "…")`, `Deno.env.set`, `System.setProperty`, `:=` e `?=`. As cinco que continuam de fora estão no manual.

## Rodada 21

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `4ee83df3` | segurança, escopo inteiro | NÃO APTO | 2 / 0 |
| GPT-6.2 Sol, outra sessão | `4ee83df3` | correção, escopo inteiro | NÃO APTO | 2 / 3 |

A CI desse SHA falhou nas mutações: 268 de 269 mutantes morreram ([52389310547](https://github.com/PedroPereira123/hermes-code/actions/runs/52389310547)). O sobrevivente alterava uma regra que ganhou cobertura dupla para nomes em maiúsculas, e faltava um teste em minúsculas.

As correções estão em `c4919bae` e `6b8b25f3`, com teste e mutante próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-50: a correção de R69 deixou de ocultar `API_KEY_HEADER` e `WEBHOOK_SECRET_URL` (regressão de `4ee83df3`) | bloqueante | Só nomes de medida (`COUNT`, `LIMIT`, `TYPE` e afins) ficam de fora |
| S-51: `ERROR` no nome excluía `ERROR_TRACKING_CLIENT_SECRET` | bloqueante | A exceção vale para nomes de mensagem: `INVALID_TOKEN`, `TOKEN_EXPIRED`, `TOKEN_LABEL` |
| R70: uma aspa dentro da senha fazia a ocultação passar do fim da string e quebrar o JSON | bloqueante | Na dúvida, a ocultação para onde o JSON continua, em até três níveis. Já ocorria com `SENHA=` |
| R71: tipos com espaços ou união (`string \| undefined`) | bloqueante | Aceitos, assim como tipos com colchetes |
| R72: `TOKEN_COUNT=40960000` ainda era ocultado | não bloqueante | A atribuição direta usa a mesma exceção |
| R73: `API_KEY: "Digite a senha do sistema"` é ocultado | não bloqueante | Mantido e declarado: em maiúsculas, o nome é de variável, como já valia para `SENHA:` |
| R74: o mínimo de oito caracteres não vale para opções | não bloqueante | O manual distingue os dois casos |

O implementador comparou com `e6394827` 226.800 textos, feitos de 5.040 nomes em 15 formas. Só os nomes de medida deixaram de ser ocultados. Ele também achou a causa da repetição de achados. `SENHA` e `API_KEY` eram lidas por regras diferentes, e em 25 de 48 sintaxes comuns só a primeira era reconhecida. As duas passaram a usar a mesma gramática, e um teste percorre 21 sintaxes com cinco nomes. Por fim, uma varredura mostrou que `--password="abc1234"` ficava visível e que o manual não citava `API_KEY: palavra`. A frase longa do manual virou uma tabela, e um teste confere cada linha dela.

## Rodada 22

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `6b8b25f3` | segurança, escopo inteiro | NÃO APTO | 1 / 1 |
| GPT-6.2 Sol, outra sessão | `6b8b25f3` | correção, escopo inteiro | NÃO APTO | 1 / 2 |

As correções estão em `c082afdd`, com teste e mutante próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-52: `DB_PASSWORD_PROD: ventoazul47`, com sufixo, dois-pontos e sem aspas, ficava visível | bloqueante | O nome em maiúsculas é lido do mesmo modo com `:` e com `=` |
| S-53: `password="abc1234"` some por ser também uma string de conexão, e o manual não dizia | não bloqueante | Declarado no manual, com teste |
| R75: a correção de R70 valia só para JSON compacto, e o indentado ainda quebrava | bloqueante | O fim da string é reconhecido em JSON indentado, em listas e com aspas simples |
| R76: `TOKEN_MODES = ["disabled", …]` perdia o primeiro item | não bloqueante | Uma lista de palavras sem algarismo fica como está |
| R77: um valor curto some quando a aspa vem logo antes do nome, e o manual não dizia | não bloqueante | Declarado no manual. A tabela é testada também dentro de JSON |

O implementador comparou a tabela do manual com o detector em 423.648 combinações de nome, sinal e valor. A varredura mostrou mais uma lacuna: `**Senha:** ventoazul47`, `Senha do cofre: ventoazul47` e `API_KEY ?= ventoazul47` só eram reconhecidas com aspas. Foram corrigidas, e a única diferença que resta é a string de conexão declarada no manual.

## Rodada 23

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `59c0b333` | segurança, escopo inteiro | NÃO APTO | 2 / 0 |
| GPT-6.2 Sol, outra sessão | `59c0b333` | correção, escopo inteiro | NÃO APTO | 1 / 1 |

Os quatro achados vieram de exceções criadas na rodada 22. As correções estão em `6ead030a`, com teste e mutante próprios. Antes delas, o catálogo de mutações do detector foi dividido em dois jobs, sem mudar nenhum dos 312 mutantes.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| R78: `Senha do cofre: 2026-12-28#vento47` ficava visível, e uma data com horário era ocultada | bloqueante | A exceção só vale quando o valor inteiro é uma data, com ou sem horário |
| R79: `TOKEN_ENV: T3_MCP_BEARER_ENV` perdia o valor | não bloqueante | A exceção passou a depender do nome, que termina em `_ENV` |
| S-54: `DB_PASSWORD_PROD: HQ9SECRET_2026` ficava visível por parecer nome de variável | bloqueante | Mesma correção de R79: fora de um nome terminado em `_ENV`, o valor some |
| S-55: em uma linha cortada, `", {` dentro da senha era lido como o fim de um texto JSON (regressão de `c082afdd`) | bloqueante | O limite só vale quando a posição está dentro de uma string aberta, contada pelas aspas da linha em cada nível |

## Rodada 24

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `6ead030a` | segurança, escopo inteiro | NÃO APTO | 1 / 1 |
| GPT-6.2 Sol, outra sessão | `6ead030a` | correção, escopo inteiro | NÃO APTO | 1 / 2 |

As correções estão em `351b21c6`, com teste e mutante próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-56 e R80: uma sequência longa de barras depois de uma senha era relida a cada posição, com custo quadrático (regressão de `6ead030a`) | bloqueante | Cada sequência é lida uma vez. Um teste de tempo repete 15 caracteres e trechos curtos depois de uma senha |
| S-57: o manual citava só `_ENV`, e a exceção vale também para `_ENV_VAR` e `_ENV_NAME` | não bloqueante | Declarado no manual |
| R81: `Regras de senha da empresa: HTTPS://…` e um endereço IPv6 eram escondidos, apesar da exceção para endereços | não bloqueante | A exceção vale em maiúsculas e para endereço entre colchetes |
| R82: em um texto JSON, `TOKEN_ENV: APP_2_BEARER` antes de uma quebra de linha era escondido junto com o rótulo seguinte | não bloqueante | A quebra ou a tabulação escrita no nível certo da string também encerra o nome |
| Verificação interna: em um JSON dentro de outro, um texto de duas linhas terminado em `senha: ` quebrava a estrutura e apagava o campo seguinte. Já ocorria em `4ee83df3` | corrupção de texto | As aspas do JSON interno continuam abertas depois de uma quebra de linha escrita |

## Rodada 25

A partir daqui valem os critérios fixados por Pedro em 28/12/2026: a cobertura do detector está congelada, e bloqueiam só a regressão da cobertura obrigatória, a corrupção de texto, o custo inadequado e a violação demonstrável de segurança.

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `351b21c6` | segurança, escopo inteiro | NÃO APTO | 1 / 0 |
| GPT-6.2 Sol, outra sessão | `351b21c6` | correção, escopo inteiro | NÃO APTO | 1 / 0 |

As correções estão em `c1c12f7c`, com teste e mutantes próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-58: uma aspa solta em outro campo do JSON fazia `TOKEN_ENV: HQ9_VENTO_2026\nfoo`, com a barra literal, ficar visível (regressão de `351b21c6`) | bloqueante | Mesma causa de R83 |
| R83: a mesma aspa fazia sumir o rótulo da linha seguinte a `TOKEN_ENV: APP_2_BEARER` | bloqueante | Uma string de JSON só abre depois de um sinal ou no início, dentro das que a envolvem, e ao fechar encerra o que ficou aberto dentro dela |

## Rodada 26

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `c1c12f7c` | segurança, escopo inteiro | NÃO APTO | 1 / 0 |
| GPT-6.2 Sol, outra sessão | `c1c12f7c` | correção, escopo inteiro | NÃO APTO | 3 / 0 |

As correções estão em `02b0548a`, com teste e mutantes próprios. As três correções anteriores contavam aspas para saber se um `\n` escrito é uma quebra de linha, e cada uma trocava um erro por outro. A contagem voltou à forma de `351b21c6` e as exceções deixaram de usá-la: agora valem só onde o JSON é lido e confirmado. Sem confirmação, o valor é ocultado.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-59: duas aspas no próprio campo deixavam `TOKEN_ENV: HQ9_VENTO_2026\nfoo`, com a barra literal, visível (regressão de `c1c12f7c`) | bloqueante | A exceção exige que a string, e cada JSON dentro dela, possa ser lida |
| R84: em um arquivo com uma string JSON por linha, o rótulo seguinte à referência sumia (regressão de `c1c12f7c`) | bloqueante | Uma linha formada só por uma string conta como confirmada |
| R85: uma string JSON formada só por outra string perdia as aspas externas quando o valor não tinha fim claro. Já ocorria em `351b21c6` | bloqueante | O fim da string interna é reconhecido quando a externa termina logo depois |
| R86: um texto iniciado por aspa solta perdia o rótulo seguinte. Era um limite declarado pelo projeto | bloqueante | Mesma correção de S-59 |

## Rodada 27

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `02b0548a` | segurança, escopo inteiro | NÃO APTO | 2 / 0 |
| GPT-6.2 Sol, outra sessão | `02b0548a` | correção, escopo inteiro | NÃO APTO | 3 / 0 |

As correções estão em `51336fe3`, com teste e mutantes próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-60 e R88: em uma lista, uma string depois de um número, `null`, `false`, lista ou objeto não era confirmada, e o rótulo seguinte sumia (regressão de `02b0548a`) | bloqueante | O texto é lido pela gramática do JSON desde a chave ou o colchete, com qualquer tipo de valor |
| S-61 e R87: uma sequência longa de barras dentro de um JSON interno tinha custo quadrático (regressão de `02b0548a`) | bloqueante | Cada nível é decodificado uma vez, com a posição de origem de cada caractere. O teste de crescimento passou a cobrir JSON interno |
| R89: um `\u0022` em outro campo interrompia a leitura do JSON interno, e o rótulo seguinte sumia (regressão de `02b0548a`) | bloqueante | A interrupção foi retirada, porque a leitura não conta mais barras |
| Verificação interna: uma aspa solta em um campo vizinho fazia uma senha sem fim claro consumir as aspas do JSON. Já ocorria em `351b21c6`, e não na T5 | corrupção de texto | O valor em dúvida termina onde a string confirmada termina |

Os achados mostraram que os gabaritos locais usavam documentos parecidos demais. O gerador passou a criar JSON com qualquer tipo, posição, espaço e escape, até três níveis.

## Rodada 28

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `51336fe3` | segurança, escopo inteiro | APTO | 0 / 0 |
| GPT-6.2 Sol, outra sessão | `51336fe3` | correção, escopo inteiro | NÃO APTO | 1 / 0 |
| Gemini 4 Neon | `51336fe3` | segurança, escopo inteiro | APTO | 0 / 1 |
| Gemini 4 Neon, outra sessão | `51336fe3` | correção, escopo inteiro | NÃO APTO | 4 / 1 |

Os cinco bloqueantes têm a mesma causa: uma leitura do detector passava do fim de um texto JSON e entrava no campo seguinte. As correções estão em `81b28800`, com teste e mutantes próprios.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| R90: um campo que termina em `senha: ` apagava o campo seguinte de outro nível | bloqueante | A aspa que fecha um texto JSON confirmado nunca abre um valor |
| G-R01: `senha: 'texto cortado` apagava campos até o próximo apóstrofo | bloqueante | Nenhuma leitura de aspas passa do fim do texto JSON em que o valor começa |
| G-R02: o mesmo com aspas curvas, até o fim da linha | bloqueante | Mesmo limite |
| G-R03: `Cookie:` com aspa sem fechamento consumia a aspa do campo (regressão da T6) | bloqueante | Mesmo limite |
| G-R04: um valor antes de `\| ConvertTo-SecureString` era lido desde outro campo | bloqueante | Mesmo limite |
| G-R05: uma chave privada sem a linha `END` apaga o resto do JSON | não bloqueante | Igual na T5. Mantido, porque uma chave cortada não tem fim conhecido. Declarado no manual |
| G-S01: limite na conferência final de segredos em objetos. O detalhe fica fora do texto público enquanto não for corrigido | não bloqueante | Igual na T5. Os objetos conferidos hoje não chegam a esse caso. Registrado como residual |
| Verificação interna: um corte no meio de um escape, uma barra no fim do campo, comentários e parênteses atravessavam campos | corrupção de texto | Mesmo limite, e nenhum corte divide um escape |

Uma conferência nova compara cada campo de um JSON com o mesmo campo sozinho. Em `51336fe3`, 38% dos documentos gerados falhavam. Depois da correção, foram 9 em 70.846, nenhum com JSON quebrado ou campo apagado.

## Rodada 29

Diferença desde `51336fe3`.

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `81b28800` | segurança | NÃO APTO | 2 / 0 |
| GPT-6.2 Sol, outra sessão | `81b28800` | correção | NÃO APTO | 1 / 0 |
| Gemini 4 Neon | `81b28800` | segurança | NÃO APTO | 1 / 1 |
| Gemini 4 Neon, outra sessão | `81b28800` | correção | NÃO APTO | 2 / 0 |

Os quatro confirmaram R90 e G-R01 a G-R04 como resolvidos. As correções dos achados novos estão em `3b4f5c84`.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| R91: uma senha que termina com `\` no fim de um campo JSON ficava visível por ter o tamanho contado sem a barra | bloqueante, regressão da T6 | A barra conta no tamanho do valor |
| S-62: em PowerShell, uma senha em duas linhas com `` `" `` no fim da primeira ficava visível na segunda | bloqueante, regressão de `81b28800` | Uma linha cuja aspa final vem depois de uma crase não prova JSON. Em 57.024 textos dessa família, 4.470 perdiam cobertura e agora nenhum perde |
| S-63: um documento denso de JSON levava cerca do dobro do tempo de `51336fe3` | bloqueante, desempenho | A leitura das camadas foi reescrita e o trabalho repetido, retirado. O tempo voltou ao nível de `51336fe3` nesse documento |
| G-R06 e G-S02, o mesmo defeito: `curl` ou `veracrypt` em muitos campos de JSON tinha custo quadrático | bloqueante, regressão de `81b28800` | A leitura de um argumento para no fim do campo. Em 1.800 combinações de campo e formato, nenhuma cresce fora da proporção |
| G-R07: um campo que termina em `--password` fazia o nome do campo seguinte sumir | bloqueante, regressão da T6 | O que vem antes de `:` depois da vírgula é um nome, não um valor. Em 157.248 objetos, nenhum nome muda |
| G-S01 | não bloqueante | Mantido como residual |

A CI de `81b28800` (run 52465765299) falhou em um teste da barreira do navegador interno no aplicativo instalado: o Windows do runner respondeu `ERR_NO_BUFFER_SPACE` antes de a página abrir. A barreira não deixou nada passar, e o teste não foi alterado.

## Rodada 30

Diferença desde `81b28800`.

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `3b4f5c84` | segurança | NÃO APTO | 2 / 0 |
| GPT-6.2 Sol, outra sessão | `3b4f5c84` | correção | NÃO APTO | 2 / 0 |
| Gemini 4 Neon | `3b4f5c84` | segurança | APTO | 0 / 2 |
| Gemini 4 Neon, outra sessão | `3b4f5c84` | correção | APTO | 0 / 1 |

Os quatro confirmaram os achados da rodada 29 como resolvidos no formato usual. Os dois auditores GPT chegaram aos mesmos dois defeitos. As correções estão em `e67df604`.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| R93 e S-65, o mesmo defeito: as barras que o JSON usa para escrever uma aspa contavam no tamanho do valor, e um valor de sete caracteres sumia | bloqueante, regressão de `3b4f5c84` | O tamanho é o do valor como a pessoa o lê. Uma barra que pertence ao valor continua contando |
| R92, S-64, G-S03 e G-R08, o mesmo defeito: com quebra de linha antes de `:`, o nome do campo depois de `--password` ainda sumia | bloqueante para os auditores GPT, não bloqueante para os Gemini | Qualquer espaço que o JSON aceita é reconhecido, também escrito como escape |
| G-S01 | não bloqueante | Mantido como residual |

A comparação de 122.400 textos em cinco formatos com a T5 e `51336fe3` não achou valor curto que passe a sumir nem valor longo que passe a aparecer.

A CI de `3b4f5c84` (run 52478219367) falhou em `Checks` por um comentário de lint sem uso, retirado em seguida. A execução foi cancelada, porque o SHA ia mudar.

## Rodada 31

Diferença desde `3b4f5c84`.

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `e67df604` | segurança | NÃO APTO | 2 / 0 |
| GPT-6.2 Sol, outra sessão | `e67df604` | correção | NÃO APTO | 3 / 0 |
| Gemini 4 Neon | `e67df604` | segurança | APTO | 0 / 1 |
| Gemini 4 Neon, outra sessão | `e67df604` | correção | APTO | 0 / 0 |

Os quatro confirmaram os achados da rodada 30 como resolvidos. Os dois auditores GPT chegaram a dois defeitos iguais. As correções estão em `5c917f07`.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-66 e R94, o mesmo defeito: em um texto entre aspas no meio de código, duas barras no fim do valor contavam como uma, e uma senha de oito caracteres aparecia | bloqueante, regressão de `e67df604` | As barras antes do que não é aspa contam todas, como na T5. Antes de uma aspa, contam as que são do valor, pelas aspas que estão abertas |
| S-67 e R96, o mesmo defeito: em JSON, um escape no meio do valor contava como mais de um caractere, e um valor de sete caracteres sumia | bloqueante, já em `51336fe3` | Uma única medida, em caracteres lidos, substitui as cinco comparações de tamanho do detector. A tabulação antes do valor também deixa de contar |
| R95: com uma tabulação escrita como `\u0009` antes de `:`, o nome do campo depois de `--password` sumia | bloqueante, já em `51336fe3` | O leitor de JSON diz qual texto é nome de campo |
| G-S01 | não bloqueante | Mantido como residual |

Duas comparações novas procuram a classe inteira, e não só os exemplos: o mesmo texto fora e dentro de JSON, e o mesmo JSON com caracteres escritos como `\u00XX`. A rodada 32 mostrou que o sorteio das duas repetia amostras, e ele foi corrigido.

A CI de `e67df604` (run 52487631165) terminou verde nos 28 jobs.

## Rodada 32

Diferença desde `e67df604`.

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `5c917f07` | segurança | NÃO APTO | 2 / 0 |
| GPT-6.2 Sol, outra sessão | `5c917f07` | correção | NÃO APTO | 2 / 0 |
| Gemini 4 Neon | `5c917f07` | segurança | NÃO APTO | 1 / 1 |
| Gemini 4 Neon, outra sessão | `5c917f07` | correção | NÃO APTO | 2 / 1 |

Os quatro confirmaram os achados da rodada 31 como resolvidos e chegaram aos mesmos defeitos, os dois criados por `5c917f07`. As correções estão em `8fdd63b9`.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| S-68, R97, G-S04 e G-R09, o mesmo defeito: a busca pela aspa anterior relia o texto a cada valor, e o tempo crescia com o quadrado do tamanho | bloqueante, regressão de `5c917f07` | A posição da última aspa avança com a leitura, e cada aspa é lida uma vez |
| S-69, R98 e G-R10, o mesmo defeito: uma tabulação no começo de um valor entre aspas em JSON deixava de contar, e uma senha de oito caracteres aparecia | bloqueante, regressão de `5c917f07` | Só o espaço antes do valor não conta. Vale para aspas retas e curvas |
| G-R11: em código, um espaço antes de `:` fazia um valor de sete caracteres sumir | não bloqueante | Corrigido junto |
| G-S01 | não bloqueante | Mantido como residual |

Três medidas novas procuram as mesmas classes: valores repetidos dentro de um mesmo texto aberto, unidades sorteadas repetidas em textos de tamanhos diferentes, e valores de oito ou mais caracteres que alguma versão anterior ocultava.

A CI de `5c917f07` (run 52504597905) terminou verde nos 28 jobs.

## Rodada 33

Diferença desde `5c917f07`.

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| GPT-6.2 Sol | `8fdd63b9` | segurança | APTO | 0 / 0 |
| GPT-6.2 Sol, outra sessão | `8fdd63b9` | correção | NÃO APTO | 1 / 0 |
| Gemini 4 Neon | `8fdd63b9` | segurança | APTO | 0 / 1 |
| Gemini 4 Neon, outra sessão | `8fdd63b9` | correção | NÃO APTO | 1 / 0 |

Os achados da rodada 32 foram confirmados como resolvidos.

| Achado | Classe | Tratamento |
| --- | --- | --- |
| R99: um valor no limite de oito caracteres, terminado em barras e dentro de código, pode ficar visível. A T5 o ocultava | bloqueante | **Não corrigido.** Limite aceito por Pedro em 29/12/2026 para uso pessoal. Pendência obrigatória antes de uma versão pública. Descrito no manual |
| G-R12: o lint do repositório recusou uma linha de um teste novo, e o job `Checks` falhou | bloqueante | Linha reescrita em `d91066fa`, com os mesmos casos |
| G-S01 | não bloqueante | Mantido como residual |

Ao reproduzir o R99, o orquestrador achou outra forma da mesma família, que entrou no mesmo limite. Uma correção das duas formas foi escrita e passou nos testes do detector, mas não na verificação completa, e ficou fora do repositório.

A CI de `8fdd63b9` (run 52516089214) falhou em `Checks`. Os dois jobs de mutação do detector não tinham terminado quando o commit seguinte foi publicado.

## Rodada 34

Diferença desde `8fdd63b9`: a linha do teste e a frase do manual. O código de produção é o mesmo. Os auditores receberam o texto da decisão sobre o R99.

| Auditor | SHA | Escopo | Veredito sobre o código | Bloqueantes / não |
| --- | --- | --- | --- | --- |
| Gemini 4 Neon | `d91066fa` | segurança | APTO | 0 / 1 |
| Gemini 4 Neon, outra sessão | `d91066fa` | correção | APTO | 0 / 0 |
| GPT-6.2 Sol | `d91066fa` | segurança | APTO | 0 / 0 |
| GPT-6.2 Sol, outra sessão | `d91066fa` | correção | APTO, para uso pessoal | 0 / 1 |

Os não bloqueantes são o G-S01, residual que já existia na T5, e o R99, aceito só para uso pessoal. Os quatro conferiram o alcance do R99 e não acharam efeito além do descrito. Nenhum rodou as suítes completas nem abriu o aplicativo: isso é da CI. Os pareceres foram dados com a CI em andamento.

## Resultado

No SHA `d91066fa20a031a53e290e2101750c0c35d7e907`, os quatro pareceres são APTO, sem bloqueantes, e a CI (run 52520732612) terminou verde nos 28 jobs, com um job repetido por limite de tempo.
