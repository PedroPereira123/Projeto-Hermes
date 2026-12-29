---
id: DOSSIE-HOMOLOGACAO-T6
title: "Dossiê de Homologação T6 — Hermes Code"
type: audit
status: final-reviewed
gate_status: HOMOLOGADA
created: 2026-12-28
updated: 2026-12-29
baseline_sha: 881f7225e6b7374a3c8d0df272fb0c024be5a6ad
t6_candidate_sha: d91066fa20a031a53e290e2101750c0c35d7e907
ci_run_id: "52520732612"
audit_verdict: APTO, com o limite R99 aceito para uso pessoal
related_documents: [DOSSIE-TRANSICAO-T6, DOSSIE-HOMOLOGACAO-T5]
authors: [gpt-6.3-astra, claude-opus-5-6]
---

# Dossiê de Homologação T6 — Hermes Code

29/12/2026 · **`T6 = HOMOLOGADA`** por Pedro, só para uso pessoal com dados sintéticos. Ver a [decisão formal](../../docs/evidence/t6/t6-homologation-decision-2026-12-29.md)

> As seções 1 a 8 preservam o texto apresentado para a decisão, anterior à homologação e à instalação local. O que veio depois está no [registro da instalação e do ensaio](../../docs/evidence/t6/t6-local-installation-and-rehearsal-2026-12-29.md).

A conclusão vale para as ondas T6-0 a T6-5, com dados sintéticos. Ela **não** libera dado real, piloto, distribuição nem produção. Só Pedro homologa.

## 1. Candidato

| Campo | Valor |
| --- | --- |
| Repositório | `PedroPereira123/hermes-code` (público) |
| Branch | `t6/hermes-operational-readiness` |
| SHA | `d91066fa20a031a53e290e2101750c0c35d7e907` |
| Base (T5 homologada, intocada) | `881f7225e6b7374a3c8d0df272fb0c024be5a6ad` |
| Diferença | 55 commits, 133 arquivos, +15.827 e −1.497 linhas |
| Migração | nenhuma. V1–V6 literais |
| Caminhos protegidos | `PASS`: 133 arquivos conferidos contra a lista da seção 8.1, 0 recusados |
| PR, merge, tag, release | nenhum |

Os 55 commits estão na [comparação com a T5](https://github.com/PedroPereira123/hermes-code/compare/881f7225e6b7374a3c8d0df272fb0c024be5a6ad...d91066fa20a031a53e290e2101750c0c35d7e907).

## 2. O que foi entregue

- **Aplicativo próprio.** O Hermes Code instala ao lado do T3 Code com nome, ícones, identificador e links próprios. Não lê nem grava nada dele. A atualização automática está desligada.
- **Barreira no navegador interno.** Páginas e janelas abertas por elas não alcançam o painel de aprovação. Gravação e resposta a diálogos estão recusadas no pacote.
- **Dados em repouso.** No modo protegido, o aplicativo só abre em um volume VeraCrypt conhecido e recusa backup sem frase válida.
- **Recuperação.** Há cópia cifrada antes de cada migração ou restauração, e um comando para voltar com o aplicativo fechado, que também exige o volume cifrado.
- **Uso local.** No pacote, só a janela do próprio aplicativo responde pelo Hermes. Navegadores e celulares pareados são recusados.
- **Detector de segredos ampliado** com novos formatos, e um [manual de operação pessoal](https://github.com/PedroPereira123/hermes-code/blob/d91066fa20a031a53e290e2101750c0c35d7e907/docs/internals/22_hermes-manual-pessoal.md).

## 3. Matriz de aceite

| ID | Resultado | Evidência |
| --- | --- | --- |
| `T6-A1` base preservada | **PASS** | `boundaries`; checksums V1–V6; regressão T1–T5; catálogos T2–T5 intactos |
| `T6-A2` identidade própria | **PASS** | app instalado: `silent-install`, `official-still-running`, `uninstall`, `official-registry-unchanged` |
| `T6-A3` perfil isolado | **PASS** | `official-files-unchanged`, `official-folders-never-read`, com controle positivo da auditoria de leitura |
| `T6-A4` atualização desligada | **PASS** | `no-update-feed`, `updates-off-even-by-hand` |
| `T6-A5` `BY-11` no pacote | **PASS** | provas `barrier-*`, inclusive `barrier-public-name`, `signed-pdf-still-opens`, `dialog-answers-refused`, `person-still-approves`, `no-hermes-tool-for-agents` (`BY-05`) e `native-handoff-is-ungoverned` (`BY-07`) |
| `T6-A6` painel no desktop | **PASS** | `roadmap-and-approval`, `briefing-in-the-panel`, `sources-in-the-panel`, `restart-keeps-the-project` |
| `T6-A7` sem backup em claro | **PASS** | `no-backup-without-passphrase`, `backup-and-restore-encrypted`; quedas a cada passo em teste, sem backup em claro no disco |
| `T6-A8` banco vivo e WAL cifrados | **PASS** no mecanismo; **`NOT_RUN`** na máquina de Pedro, com ressalva formal dele em 28/12/2026 | 14 provas com VeraCrypt real em Windows descartável. O ensaio local continua obrigatório antes de qualquer dado real |
| `T6-A9` recuperação e rollback | **PASS** | `HermesRecovery`; restauração Windows↔Linux nos dois sentidos, com backup atual e da T4 |
| `T6-A10` condições técnicas para dado real | **PASS** | `HermesLocalOnly`; detector; avisos no pacote; residuais aceitos por escrito em 28/12/2026 (seção 8). Não libera dado real |
| `T6-A11` upstream | **PASS** | triagem registrada; incorporação adiada por `T6-D6`, com [proposta separada](../../docs/evidence/t6/t6-upstream-integration-proposal.md) |
| `T6-A12` paridade, CI, mutações, auditoria, dossiê | **PASS**, com o limite `R99` aceito (seções 5 e 8) | [paridade](https://github.com/PedroPereira123/hermes-code/blob/d91066fa20a031a53e290e2101750c0c35d7e907/docs/internals/23_hermes-paridade-web-desktop.md); seções 4 e 5 |
| `T6-A13` assinatura | **PASS** pela alternativa pessoal | `installer-checksum`; `RR-04` aceito por escrito |
| `T6-A14` piloto | **Não executado** | `T6-D4` adiado |
| `T6-A15` fronteira do desktop | **PASS** | `page-has-no-app-functions`, `page-cannot-open-the-app-window`, `own-links`, `*-link-ignored` |
| `T6-A16` importador | **Não aplicável por decisão humana formal** | `T6-D5` |

## 4. Validação técnica

[Run 52520732612](https://github.com/PedroPereira123/hermes-code/actions/runs/52520732612), no SHA exato: **28 de 28 jobs verdes**, com uma repetição. Na primeira tentativa, um dos jobs de mutação do detector passou do limite de 60 minutos em uma máquina mais lenta: tinha matado 221 de 221 mutantes, de um total de 249. Repetido sozinho no mesmo SHA, terminou. Cobre:

- formato, lint e tipos do repositório, e a lista fechada de caminhos;
- suítes do domínio, do servidor e do painel, em Linux e Windows, e a regressão das etapas T1 a T5;
- aplicativo instalado em Windows descartável, com VeraCrypt real;
- backup e restauração entre Windows e Linux, nos dois sentidos;
- mutações das etapas T2 a T6. O detector tem 373 mutantes, todos mortos.

Na máquina de desenvolvimento, os 1.610 testes do pacote do domínio também passaram.

## 5. Auditoria independente

Quem implementou (GPT-6.3 Astra e Claude Opus 5.6) não deu o parecer final. Quatro sessões separadas deram pareceres no SHA da seção 1: uma de correção e uma de segurança do Gemini 4 Neon (Google), e as mesmas duas do GPT-6.2 Sol (OpenAI). Nenhuma escreveu código, e todas só leram o repositório.

**Independência.** O requisito original pede auditores de provedores que não tenham participado da implementação. O Gemini o cumpre: o Google não escreveu código da T6. A OpenAI participou, porque o Astra, dela, escreveu a T6-0. Por isso, os pareceres do Sol são adicionais e não contam para esse requisito. Pedro havia autorizado, em 28/12/2026, encerrar só com o Sol, por exceção. Com a volta do Gemini em 29/12/2026, a exceção não foi necessária. O Grok (xAI) auditou a correção do escopo inteiro em `d1a70421`, sem achados, e atingiu o limite semanal antes do SHA final.

**Limite aceito.** Os pareceres consideram a decisão de Pedro de 29/12/2026 sobre o `R99` (seção 8). Sem ela, esse achado seria bloqueante.

Nas rodadas 11 a 24, o pedido aos auditores trouxe uma sugestão, não vinculante, do que contar como bloqueante. A partir da rodada 25, valem os critérios fixados por Pedro: regressão da cobertura obrigatória, corrupção de texto, custo inadequado e violação demonstrável de segurança. Registro em [t6-independent-audits.md](../../docs/evidence/t6/t6-independent-audits.md).

| Auditor | Escopo | Veredito em `d91066fa` | Bloqueantes / não |
| --- | --- | --- | --- |
| Gemini 4 Neon (Google) | correção | APTO | 0 / 0 |
| Gemini 4 Neon (Google), outra sessão | segurança | APTO | 0 / 1 |
| GPT-6.2 Sol (OpenAI) | correção | APTO, para uso pessoal | 0 / 1 |
| GPT-6.2 Sol (OpenAI), outra sessão | segurança | APTO | 0 / 0 |

Foram 34 rodadas. Os não bloqueantes são o `G-S01`, que já existia na T5, e o `R99`, aceito só para uso pessoal. Os auditores não rodaram as suítes completas nem abriram o aplicativo. Isso cabe à CI.

## 6. Limites que a homologação não dispensa

1. **Só dados sintéticos.** Dado real exige as sete condições da [matriz](../../docs/evidence/t6/t6-readiness-and-acceptance-matrix.md), seção 5.1.
2. **O volume protege desmontado.** Com ele aberto, qualquer programa da mesma conta do Windows lê os dados. Paginação, hibernação e relatórios de falha ficam fora dele.
3. **A conferência do volume ocorre ao abrir.** Trocar o disco da letra com o servidor em execução não é detectado, nem um disco montado no fundo de uma pasta de projeto. O Antigravity cria elos para fora do volume, e o modo protegido então recusa abrir.
4. **Um erro de digitação na primeira frase não é detectável.** O manual manda confirmar no primeiro dia.
5. **O detector é uma segunda conferência, não uma garantia.** Ele cobre as formas usuais listadas no manual. Não reconhece senha contada em prosa, frase com espaços e sem aspas, frase entre aspas que se lê como instrução, a parte de uma frase depois de uma linha em branco, valor entre etiquetas (`<senha>…</senha>`), chave sem nome, valor com menos de 8 caracteres, dado pessoal, nem senhas em comandos fora da lista, como `mysql -p…`, `docker login -p …`, `sshpass`, `redis-cli -a …`, `aws configure set …` e `echo … | gh auth login`. Combinações incomuns de escapes, comentários, aspas e tabulações também podem passar, entre elas o caso `R99` da seção 8. No sentido contrário, uma chave privada sem a linha `END` esconde todo o texto depois dela (`G-R05`). O `G-S01`, um limite da conferência final em objetos, também continua. Os dois já eram assim na T5. O manual pede que senhas reais não sejam coladas em um projeto.
6. **A aprovação cobre só o texto enviado pelo Hermes.** `BY-06`, `BY-08` e `R11` continuam, com aviso na tela.
7. **Correções do upstream adiadas.** As funções afetadas ficam fora de uso até uma etapa própria de integração.
8. **O nome "T3 Code" ainda aparece na barra lateral.** O arquivo está fora da lista 8.1.
9. **A recuperação com o aplicativo fechado** exige o código-fonte da mesma versão e o Node.
10. **Dados anteriores ao modo protegido** não são convertidos nem apagados.
11. **Expectativa da T3 endurecida.** O teste homologado deixava passar um nome público na porta do servidor. Ele agora exige a recusa, porque esse nome pode apontar para a própria máquina.

## 7. Atos não executados

Homologação, piloto, dados ou credenciais reais, merge, PR, tag, release, deploy, distribuição, incorporação de upstream, `D4` e `D5` históricos, `RB2-R14`, `R8`, sync, escrita externa pelo produto, mudança no standalone, instalação do pacote ou do VeraCrypt na máquina de Pedro.

## 8. Decisões que cabem a Pedro

**Já tomadas, em 28 e 29/12/2026:**

- `T6-A10`: aceitos os limites do detector descritos no manual, os nomes de pastas no histórico e as pastas acima da raiz como confiáveis. A cobertura do detector está congelada.
- `R99`: aceito em 29/12/2026 só para uso pessoal. Em código, uma senha no limite de 8 caracteres e terminada em barras pode ficar visível. A T5 a ocultava. **Pendência obrigatória antes de uma versão pública.**
- `T6-A8`: a avaliação técnica pode encerrar com o ensaio local em `NOT_RUN`.
- Auditoria: exceção à diversidade de provedores, autorizada e afinal não usada (seção 5).

**Pendentes:**

1. **Homologar ou não a T6** no SHA da seção 1.
2. **Instalar o aplicativo** para o ensaio sintético, depois da homologação. O VeraCrypt, que instala um driver, pede uma confirmação à parte. Ver o [kit](../../docs/evidence/t6/t6-operational-kit.md) e o [roteiro](../../docs/evidence/t6/t6-synthetic-rehearsal.md).
3. **Sistema operacional:** confirmar que a máquina recebe correções de segurança, antes de dado real.
4. **Barra lateral:** autorizar, ou não, a troca do nome fora da lista 8.1.
5. **Piloto:** decidir a [proposta T6-D4](../../docs/evidence/t6/t6-d4-pilot-proposal.md) só depois do ensaio e das condições da seção 5.1.

**Rollback:** abandonar a branch. A T5 não mudou, e o esquema do banco é o mesmo.
