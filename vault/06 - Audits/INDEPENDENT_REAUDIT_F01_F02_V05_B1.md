# Reauditoria independente restrita a F-01 e F-02

**NÃO APTO para G1 parcial: núcleo em `8bb1676`. Não recomendo integrar o PR #13 neste SHA.** A remediação preserva os arquivos de origem durante a inspeção nos casos testados e corrige o diagnóstico de esquema incompleto. Permanecem dois bloqueios de integridade: a inspeção pode aceitar uma cópia de gerações distintas e a restauração pode anunciar sucesso descartando transações confirmadas.

## Identidade e reprodução

A branch `audit/v0.5-g1-core-f01-f02` parte do head aberto do PR #13, `8bb16761701f6bba87578bd0826977a212bb0b4b`. O código candidato `a6206a2` é idêntico ao head em servidor, cliente, testes, scripts, workflows e manifestos. Autorização, política DA-V05-B1-01, gerador e fixture golden, executor de mutações, repositório e domínio são idênticos aos de `9e8bc18`. A mudança no runner incorpora testes. Os dois arquivos de testes de `ed64b00` preservam seus blobs.

Passaram **163 testes diretamente afetados** no Linux. Os casos do implementador e os testes originais do Codex confirmam hash e listagem preservados para banco WAL fechado, imagem estática com WAL e SHM e conexão aberta sem concorrência de escrita. A inspeção vê commits presentes apenas no WAL. A leitura do original usa operações de arquivo, sem abertura por SQLite ou ordem de checkpoint. A nova auditoria confirmou remoção da árvore temporária após sucesso e após três recusas por mudança detectada. Falhas persistentes de limpeza são ignoradas pelo código e ficam como ressalva operacional.

## Defeitos confirmados

| ID | Classificação | Reprodução e consequência |
|---|---|---|
| F-01a — cópia de gerações distintas | **Bloqueante** | Uma intercalação controlada copia o principal, faz checkpoint de uma mudança em documentos e grava uma mudança em eventos no WAL seguinte antes de copiá-lo. O teste iguala tamanho e mtime das duas partes para demonstrar o limite do detector. O relatório aceitou a cópia e viu só a segunda mudança. Nenhum estado confirmado da fonte tinha essa combinação. É um contraexemplo à garantia anunciada, sem alegação sobre a frequência dessa intercalação em operação normal. |
| F-01b — restauração descarta WAL confirmado | **Bloqueante** | Uma imagem estática, com principal, WAL e SHM já copiados, contém um documento confirmado só no WAL. `verify` conta o documento. A CLI `restore` anuncia sucesso e o destino não contém o registro. A CLI verifica a cópia isolada e descarta essa cópia. Em seguida, `restoreDatabase` verifica a fonte original e copia só o principal. A falha ocorre mesmo sem escrita concorrente durante o restore. |
| F-02a — falha ao criar diretório temporário escapa do relatório | **Não bloqueante isoladamente** | Com raiz temporária inexistente, `mkdtempSync` sai pelo tratamento genérico da CLI, sem diagnóstico `[isolamento]` ou relatório da fonte. O comando sai 1 e preserva a origem e o destino. Corrigir junto da remediação para cobrir falhas de preparação do isolamento. |

Os cinco contratos novos tiveram dois controles aprovados e três falhas reproduzidas. Os contratos usam apenas bancos sintéticos e estão em `docs/evidence/independent-f01-f02-v05-b1/`.

## F-02 e condições aceitáveis

Tabelas e colunas previstas ausentes produzem `kind: estrutura`, com a identificação da fonte e os nomes ausentes. Arquivos inválidos, vazios, inexistentes e de versão futura têm diagnóstico próprio. Mudança detectada durante a cópia produz `kind: isolamento`. A recusa preserva um destino existente e o teste independente confirma que uma fonte inválida nem cria um diretório de destino inexistente. A aprovação do proprietário para recusar diante de falha da inspeção e aceitar o custo da cópia é compatível com o B1.

Para este bloco, recomendo restringir `verify` a bancos parados e cópias consistentes produzidas por um mecanismo de backup do SQLite. A falta de auxiliares ou metadados estáveis, por si só, não estabelece que o servidor parou. Para `restore`, a alternativa mínima é aceitar somente backups autocontidos e recusar uma imagem que dependa de WAL. Se o produto aceitar imagens com WAL, a unidade restaurada precisa materializar o estado validado, incluindo as transações confirmadas, antes de substituir qualquer arquivo de destino. Não basta inspecionar um conjunto e instalar outro. Uma garantia de instantâneo para bancos em uso não é requisito para desbloquear o escopo local.

## CI

O run [46786292575](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46786292575) corresponde ao head exato. A evidência data da última consulta anexada em `ci-46786292575.json`. Seis jobs passaram, incluindo Windows, navegador e smoke. A campanha de mutações do head ainda estava em execução. A campanha verde do head anterior pertence a `aef7ca4` e não completa o CI deste SHA. Mesmo um CI integral verde neste head não resolve os dois bloqueios reproduzidos. Verificar o resultado integral no SHA que os corrigir.
