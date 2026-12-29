# T6 — Instalação local e ensaio sintético, etapa A

- **Data:** 29/12/2026
- **Versão:** `hermes-code` @ `d91066fa20a031a53e290e2101750c0c35d7e907`
- **Autorização:** [decisão de homologação](t6-homologation-decision-2026-12-29.md), itens 3 e 5
- **Resultado:** **etapa A parcial.** O que podia ser feito sem Pedro passou. Faltam as decisões humanas (passos 9, 10 e 12) e a etapa B, com o volume cifrado
- **Quem executou:** Claude Opus 5.6. Parte do roteiro foi feita pela mesma interface de comandos que a tela usa, não clicando em cada formulário

## 1. Instalação

| Condição | Resultado |
| --- | --- |
| SHA-256 do instalador | Igual ao [anotado](t6-operational-kit.md), conferido de novo no instante da instalação |
| Rastreabilidade | O pacote instalado traz o commit `d91066fa20a0`. Os 1.739 arquivos compilados do aplicativo e do servidor são idênticos aos da compilação feita desse commit |
| Integridade interna | 4.832 arquivos conferidos contra os hashes do próprio pacote, 0 divergentes |
| Antivírus | Verificação dedicada, com proteção em tempo real ligada: nenhuma ameaça. Não prova ausência de defeito |
| Assinatura | Nenhuma, como previsto em `RR-04` |
| Proteções do Windows | Nenhuma desligada. Instalado para um só usuário, sem administrador |
| Atualização automática | Desligada. Nenhum arquivo de canal de atualização no pacote |
| T3 Code | Idêntico antes, depois da instalação e depois do ensaio: programa, registro, atalhos, preferências e associações do sistema. Continuou aberto o tempo todo |
| Reversão | Desinstalador próprio presente. A remoção foi provada na CI e **não** foi executada nesta máquina |

## 2. Roteiro do [ensaio](t6-synthetic-rehearsal.md)

| # | Passo | Resultado |
| --- | --- | --- |
| 1 a 3 | Projeto, atividades e critérios | Passou |
| 4 e 5 | Dependências e marco | Passou. A direção certa é do pré-requisito para quem espera |
| 6 | Fontes de memória | Passou: dois arquivos com SHA-256 |
| 7 | Executar não é aprovar | Passou: execução 75%, conclusão 0% |
| 8 | Evidência declarada | Passou |
| 9 e 10 | Aprovar e rejeitar | **Aguarda Pedro.** Os pedidos estão prontos na tela. Nenhuma decisão foi tomada por agente |
| 11 | Registrar decisão | Passou, como proposta |
| 12 | Aprovação cai quando o critério muda | **Aguarda** o passo 9 |
| 13 | Senha fictícia oculta | Passou na prévia, na tela e no texto entregue a outro agente |
| 14 | Nota alterada muda o SHA-256 | Passou |
| 15 | Backup sem frase recusado | Passou |
| 16 | Fechar e abrir | Passou: mesma revisão e mesmo resumo do projeto |
| 17 | T3 Code intacto | Passou nas conferências automáticas. Falta Pedro olhar conversas e login |

## 3. Provas além do roteiro

| Capacidade | Resultado |
| --- | --- |
| Dois provedores no mesmo projeto | Claude e Codex responderam em conversas próprias, com acesso limitado |
| Delegação | O Claude delegou uma leitura ao Codex. A resposta voltou sozinha à conversa de origem |
| Continuidade na conversa | Uma palavra combinada no início foi lembrada depois, inclusive após fechar à força |
| Continuidade entre provedores | O Codex continuou a partir do briefing exportado, sem ver a senha fictícia |
| Queda no meio de uma resposta | Projeto intacto e nenhum processo órfão |
| Rede | Só a própria máquina. Telemetria desligada |

Os agentes usaram as contas já conectadas nos programas deles. Nenhuma credencial foi usada como dado de teste, e nenhum projeto real foi importado.

## 4. O que o ensaio mostrou de novo

| ID | Achado | Efeito no uso | Tratamento |
| --- | --- | --- | --- |
| `ENS-01` | O envio direto de um briefing a uma conversa é recusado (`capability_not_homologated`). O projeto nasce com essa capacidade só para o provedor `local`, e as conversas reais são de Claude ou Codex | Falha fechada: nada sai. O caminho é exportar o briefing e colar | Conviver. Corrigir exige decisão, porque amplia um canal de saída |
| `ENS-02` | O padrão herdado para conversas novas é acesso total. O Hermes recusa aprovar um projeto vinculado a uma conversa assim | É preciso escolher um acesso limitado ao abrir a conversa | Orientação de uso |
| `ENS-03` | Depois de uma queda, a resposta interrompida fica na fila e só recomeça quando chega outra mensagem, depois dela | Nada se perde, mas a ordem muda | Conviver |
| `ENS-04` | O atalho do menu Iniciar usa a pasta padrão, não a do ensaio | Abrir pelo atalho mostra um aplicativo vazio | Usar o atalho próprio do ensaio |

Nenhum deles contraria um critério da T6 homologada. Não houve mudança de código.

## 5. O que falta

1. Pedro aprovar EX-01 e rejeitar EX-02 na tela. Depois, o passo 12.
2. Etapa B, com o VeraCrypt: os itens "Ensaio obrigatório nesta máquina" do manual. O instalador oficial 1.26.31 está baixado, com hash e assinatura conferidos, e **não foi instalado**.

Até lá, `T6-A8` continua `NOT_RUN` nesta máquina, e dado real continua proibido.
