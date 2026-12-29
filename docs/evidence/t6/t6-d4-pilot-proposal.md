# T6-D4 — Proposta de autorização do piloto real

- **Data:** 29/12/2026
- **Versão:** 2, posterior à homologação
- **Situação:** **PROPOSTA. NÃO AUTORIZADA.** Nenhum dado real entra no Hermes antes da decisão de Pedro.
- **Piloto proposto:** o laboratório de imagem de um jogo autoral de Pedro, chamado aqui de laboratório.
- **Muda em relação ao plano original:** a matriz previa o Capital SP ERP. Este piloto o substitui, porque não envolve clientes, dados de terceiros nem operação de negócio.

## 1. Pedido

Autorizar **um** projeto real no Hermes Code, nesta máquina, por **14 dias**, com uma pessoa. Ao fim, Pedro decide entre encerrar, prorrogar ou ampliar.

**Objetivo:** conduzir a etapa de base do laboratório (inventário das máquinas, escolha e versão das ferramentas, critérios de avaliação) e os primeiros experimentos de imagem, até um portão decidido por Pedro.

### Onde cada coisa fica

| Fonte | Guarda | Papel do Hermes |
| --- | --- | --- |
| Repositório Git próprio e **privado** | Código, cenas, configurações, capturas e registros curtos em Markdown | Aponta para commits. Nunca é a única cópia |
| Notion | Direção autoral e planejamento | Nenhum acesso pelo produto |
| Hermes | Andamento, critérios, evidências por SHA-256 e decisões | Apoio. Sem ele, o projeto continua |

Criar o repositório privado faz parte do pedido. Ele não se mistura com os do Hermes. Os agentes trabalham em uma branch própria, só nessa pasta, com acesso limitado. Integrar na principal cabe a Pedro.

### Duas máquinas, um só Hermes

| Máquina | Faz | Não faz |
| --- | --- | --- |
| Notebook | Hermes, coordenação, documentos, revisão, testes sem imagem | Medir desempenho gráfico nem aprovar imagem |
| Computador de mesa | Motor gráfico, modelagem, capturas, vídeos e medições | Ter uma segunda cópia do Hermes |

As duas se encontram só pelo Git: o computador de mesa envia capturas e medições em commits, e o Hermes registra os hashes. O uso do Hermes em duas máquinas continua adiado por `T6-D7`. A divisão será confirmada pelo inventário, porque a capacidade do computador de mesa ainda não foi medida.

## 2. Dados

| Pode entrar | Não pode entrar |
| --- | --- |
| Títulos de atividades, critérios e marcos do laboratório | Senhas, chaves, tokens e contas |
| Decisões técnicas de imagem, câmera e desempenho | Dados de clientes, de imóveis ou do Capital SP |
| SHA-256, nome de arquivo e data das capturas | Dados pessoais de qualquer pessoa |
| Referências a commits do repositório do laboratório | Narrativa, personagens e textos inéditos do jogo |

A leitura de cofres reais continua bloqueada no código, e este piloto **não pede** para mudar isso. As notas do jogo ficam onde estão.

A narrativa fica fora porque o histórico do Hermes não é apagado com o projeto, e porque um briefing enviado a um agente vai para o provedor dele. Incluí-la é uma decisão separada.

## 3. Condições de entrada

São as sete da [matriz](t6-readiness-and-acceptance-matrix.md), seção 5.1. Todas são obrigatórias.

| # | Condição | Hoje |
| --- | --- | --- |
| 1 | T6 homologada, com `A7`, `A8`, `A9` e `A10` aprovados | Homologada. **Falta** o ensaio `A8` nesta máquina |
| 2 | Hermes sem exposição fora da instalação local | Provado na CI. Na máquina, o servidor escuta só o endereço local |
| 3 | Frase guardada fora da máquina, com recuperação ensaiada | **Falta** |
| 4 | Windows ainda com correções de segurança, conferido na máquina | **Falta** conferir |
| 5 | Categorias de dado autorizadas por escrito | **Falta.** A proposta é a seção 2 |
| 6 | Residuais aceitos por escrito | **Em parte.** Pedro aceitou em 28/12/2026 os limites do detector (`BY-10`), os nomes de pastas no histórico e as pastas acima da raiz, e em 29/12/2026 o limite `R99`, só para uso pessoal. **Faltam** `BY-06`, `BY-08` e `R11`: colar à mão, anexar arquivo, terminal e ferramentas dos agentes não passam pela aprovação |
| 7 | `T6-D4` concedida | **Falta** |

Além das sete, o [ensaio sintético](t6-synthetic-rehearsal.md) precisa ter sido aprovado.

## 4. Durante o piloto

1. Trabalhar só com o volume cifrado aberto e desmontá-lo ao terminar.
2. Um backup por dia de uso e uma cópia do contêiner por semana em outro disco.
3. Restaurar um backup no terceiro dia e conferir o projeto.
4. Ler a prévia inteira antes de aprovar cada briefing. O envio direto à conversa é recusado (`ENS-01`): exportar e colar.
5. Manter fora do Hermes um registro simples do andamento, para voltar atrás sem depender dele.
6. Abrir as conversas com acesso limitado, nunca com acesso total.
7. Uma entrega gráfica só é aprovada com captura real feita no computador de mesa. Compilar não basta.

## 5. Parar na hora

- um dado proibido entrou no projeto;
- uma aprovação ou conclusão surgiu sem decisão de Pedro;
- um backup não restaurou;
- o aplicativo abriu fora do volume;
- o T3 Code oficial foi afetado;
- o Windows deixou de receber correções.

## 6. Voltar atrás

Exportar o andamento para o registro simples, fechar o aplicativo, desmontar o volume e desinstalar. Os dados reais ficam só no contêiner e nas cópias dele, que Pedro guarda ou apaga.

## 7. Encerramento

O piloto passa se os 14 dias terminarem sem nenhum dos itens da seção 5, com uma restauração real conferida e um portão do laboratório levado do início à aprovação dentro do Hermes. O critério `T6-A14` só fecha com esse resultado e com o aceite escrito do risco residual.

## 8. Decisão

- [ ] Autorizo o piloto nas condições acima.
- [ ] Autorizo com mudanças: ______
- [ ] Não autorizo.

A autorização só vale depois que as seis primeiras condições da seção 3 estiverem cumpridas.
