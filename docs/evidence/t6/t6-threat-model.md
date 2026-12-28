# T6 — Modelo de ameaças

- **Data:** 2026-12-27
- **Base:** `881f7225e6b7374a3c8d0df272fb0c024be5a6ad`
- **Continua:** [modelo da T2](../t2/threat-model-t2.md) e [mapa BY](../t1-gov/by-bypass-map.md). Só trata do que a T6 acrescenta: aplicativo empacotado, dado em repouso, recuperação e, se autorizado, dado real.
- **Ambiente:** uma pessoa, uma máquina de confiança, sem exposição em rede (`DA-01`).
- **Forma:** descreve propriedades a provar e limites já públicos. Não traz passo a passo de ataque.

## 1. O que se protege

| Ativo | Propriedade |
| --- | --- |
| Decisão de aprovação | Só uma pessoa decide. Automação não aprova pela interface |
| `hermes.sqlite`, WAL e temporários | Integridade hoje; confidencialidade em repouso só depois de `DA-05` |
| Backups e cópias de restauração | Integridade hoje; confidencialidade só com frase válida |
| Frase de recuperação | Fora do banco, dos backups, dos logs e do Git. Perder a frase é perder o backup |
| Dados do T3 Code oficial instalado na mesma máquina | O Hermes Code não lê nem altera |
| Histórico de eventos | Não se apaga. Por isso, o que entra nele importa |
| Instalador | Origem e integridade verificáveis |

## 2. Quem pode causar dano

| Agente | Tratamento |
| --- | --- |
| Agente de IA em sessão autorizada | Não é confiável para aprovar. Principal adversário do modelo |
| Página aberta no navegador interno | Conteúdo hostil |
| Arquivo de cofre ou backup adulterado | Conteúdo hostil |
| Quem obtém o disco, o notebook desligado ou uma cópia do backup | Coberto só por `T6-2` |
| Processo malicioso com a conta de Pedro já aberta | **Fora do alcance.** Um volume montado fica legível para ele |
| Outra pessoa usando a mesma instalação | **Fora do alcance** (`DA-01`) |

## 3. Ameaças da T6

| ID | Ameaça | Controle exigido | Aceite |
| --- | --- | --- | --- |
| `T6-T01` | O pacote abre, por padrão, os dados do T3 Code oficial, ou lê o perfil do Electron dele | Pasta e perfil próprios por padrão; recusa se pertencerem a outro produto; nenhuma leitura de perfis antigos | `T6-A3` |
| `T6-T02` | O instalador substitui o produto oficial, ou é confundido com ele | Identificador, nome e ícones próprios; aviso de não oficial | `T6-A2` |
| `T6-T03` | Atualização automática troca o aplicativo por outro | Atualização desligada sem canal próprio | `T6-A4` |
| `T6-T04` | Automação do navegador interno alcança o servidor e aprova | Barreira do plano de controle provada no pacote, para páginas, janelas novas e redirecionamentos | `T6-A5` |
| `T6-T05` | O empacotamento abre ferramenta MCP ou canal que não existia | Revalidar `BY-05` e `BY-07` no pacote | `T6-A5` |
| `T6-T06` | Instalador adulterado | Checksum publicado; assinatura se `T6-D2` pedir | `T6-A13` |
| `T6-T07` | Disco ou notebook perdido expõe banco e WAL | Volume cifrado, com verificação de que os dados estão nele | `T6-A8` |
| `T6-T08` | Backup, temporário ou cópia de restauração fica em claro | Recusar sem frase; cifrar ou remover; limpar após queda | `T6-A7` |
| `T6-T09` | Frase perdida, fraca ou exposta em ambiente, log ou histórico | Procedimento de guarda; ensaio de perda; varredura de logs | `T6-A8` |
| `T6-T10` | Banco antigo ou mais novo corrompe dado ou reabre aceite | Migração e recusa testadas; pedido antigo sem linhagem é rejeitado | `T6-A9` |
| `T6-T11` | Rollback do aplicativo deixa o banco inacessível | Backup obrigatório antes de migrar; roteiro de volta ensaiado | `T6-A9` |
| `T6-T12` | Caminho de cofre real revela informação pessoal no histórico, que não se apaga | Decidir antes de dado real: rótulo no lugar do caminho, ou aceite escrito | `T6-A10` |
| `T6-T13` | Segredo com formato desconhecido passa pelo detector | Revalidar padrões, declarar o limite, aviso antes do envio | `T6-A10` |
| `T6-T14` | Conteúdo sai por canal fora do briefing (`BY-06`, `BY-08`) | Aviso ativo; categorias de dado autorizadas antes do piloto; aceite escrito do residual | `T6-A10`, `T6-A14` |
| `T6-T15` | Falha conhecida do upstream continua no fork | Triagem das correções de segurança | `T6-A11` |
| `T6-T16` | Conteúdo do navegador interno alcança funções reservadas à janela principal, inclusive a credencial local | Preload e IPC da janela principal ausentes no conteúdo não confiável, com prova no pacote | `T6-A15` |
| `T6-T17` | Link do sistema abre o produto errado, ou leva entrada externa a uma ação sensível | Esquema próprio; entrada tratada como não confiável; nenhuma aprovação por link | `T6-A15` |

## 4. Limites que a T6 não promete resolver

- Processo malicioso na mesma conta do sistema, e volume montado durante o uso.
- Uso por várias pessoas, em rede ou exposto (`DA-01`).
- Prova de que o provedor leu o briefing (`R11`).
- Ausência total de segredo em texto livre.
- Garantia de que o Service Worker barra WebSocket: a proteção é a origem no servidor.
- Prova de presença humana contra um agente com acesso total à conta do sistema.

## 5. Condições antes do primeiro dado real

São as sete da [matriz](t6-readiness-and-acceptance-matrix.md), seção 5.1. Nenhum critério técnico isolado, nem `T6-A10`, libera dado real.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
