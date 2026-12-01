# Reauditoria independente do B1 da v0.5

**Parecer técnico em Linux: APTO COM RESSALVAS para G1 parcial: núcleo.** Qualquer efeito favorável depende da homologação do commit final corrigido, incluindo os jobs Windows e os jobs dependentes. O gate continua pendente. O PR #13 está aberto em `a10ff3186f808cf59e29b7d61b0f91309e8113b0`. A comparação com `2f329bf` confirmou identidade em `server/`, `dist/`, `tests/` e `scripts/`. O checkpoint da rodada anterior é `78c3238`.

## A-04: as duas refutações procedem

Reexecutei o executor existente em cópia isolada de `a10ff31`, com os dois IDs exatos. `codigo:11:completude` foi detectado pelo teste de recusa para campo declarado sem regra. A guarda explícita tem efeito no contrato de recusa. `min:approvals.history:historico` foi detectado pela golden. A avaliação anterior considerou apenas transições de registros com situação presente. A situação ausente também é representada no domínio legado e a transição para aguardando aprovação tem regra própria. Isso invalida a justificativa anterior de que o histórico sempre encontra outra barreira de papel. São diferenças entre o controle e as variantes temporárias. O lote registrou duas detecções e restauração de `server/` e `dist/`.

## A-02: a correção protege os registros nas entradas revisadas

A suíte Linux de 518 testes inclui os 142 casos de ingestão do implementador. A revisão percorreu o leitor de arquivo, a gravação em bloco e o caminho incremental com autoridade interna. O esquema valida enum declarado, chaves declaradas, formato de objetos e listas e forma escalar. Em atualização, a validação estrutural incide nos campos tocados do registro resultante. O teste independente cobriu uma mudança aninhada inválida depois de uma criação válida no mesmo lote. Ambos os efeitos foram desfeitos e a revisão permaneceu intacta.

O segundo teste independente confirmou a fronteira entre formatos. Um SQLite com versão reconhecida e integridade física válida pode carregar metadado legado fora do esquema. Alterar outro campo preserva esse metadado. A reimportação do estado correspondente em JSON o rejeita. Migrações SQL e leitura do banco também não certificam o corpo de todos os registros. Esse risco residual afeta diagnóstico e portabilidade de backups. Recomendo uma verificação operacional somente leitura que possa listar registros fora do esquema antes de converter ou importar dados legados.

A validade confirmada é contra o esquema de registro declarado. Mapas abertos continuam extensíveis e valores escalares não ganham semântica adicional só por passar nessa etapa. A homologação do provedor GitHub real permanece separada. A rodada usou fixtures e demonstração.

## A-03: a golden é uma referência de comportamento

Verifiquei **1.336 casos únicos × 5 papéis = 6.680 decisões**. A comparação independente inclui a entrada serializada inteira, além do ID e da decisão. Conferi os invariantes sobre observador, isolamentos, selos, papéis de agente e autoria com o ADR e os testes anteriores. A fotografia foi gerada do verificador. As invariantes manuais e os testes independentes dão evidência normativa para os casos cobertos, sem exigir que todas as entradas da fotografia sejam tratadas como contratos de ponta a ponta.

Seis lados de casos sintéticos estão fora do esquema de escrita. O gerador preenche conteúdo aninhado de `nodes.external` e `snapshots.nodes` com escalares em campos de lista ou objeto. As decisões do verificador continuam úteis para detectar alterações de regra, mas esses seis valores não representam gravações aceitas pela camada estrutural. Recomendo tipar os valores gerados recursivamente e incluir composições de contexto.

Acrescentei dois contratos para uma composição fora da golden. A delegação dinâmica de `priority` pelo GitHub impede a escrita que seria legítima sem essa delegação. A recusa também desfaz uma criação local legítima no mesmo lote. Os dois arquivos independentes anteriores permanecem idênticos byte a byte e seus 12 testes continuam em `npm test`.

## Equivalências e campanha

Reconciliei os **2.787 IDs únicos** emitidos pelo executor com o inventário do implementador. O total autoral é 2.618 detectados e 169 equivalentes. Essa execução integral permanece evidência autoral. A reauditoria priorizou lotes dirigidos.

O TSV `revisao-169.tsv` registra a conclusão da revisão para cada ID. Nas **150 novas**, repeti a medição e confirmei zero decisões alteradas para cada ID dentro da golden. Também revisei as barreiras que permanecem ativas, incluindo escopo de selos, papéis das transições, listas de atos e campos reservados ao servidor. Nas **19 anteriores mantidas**, revisei as mesmas barreiras e os casos de mensagens de recusa que podem mudar. O parecer sobre as equivalências é quanto à decisão de autorização, dentro dos contratos revisados. A medição e as precondições ligadas a estados de referência não são, por si, uma prova sobre todo contexto possível.

## Evidência operacional e condição de homologação

- Linux local, Node 24.22.3. `npm test` 518/518, navegador 37/37 em Chromium, smoke aprovado e cinco contratos novos aprovados em execução separada.
- Em `a10ff31`, os três jobs Linux do PR passaram. Windows com Node 22.13.0 e 24 falhou. Navegador e mutações do CI foram pulados.
- Antes de efetivar o parecer, conferir o SHA final corrigido, a matriz Windows e os jobs dependentes nesse SHA. Revisar qualquer diferença funcional frente a `2f329bf` antes de transferir as conclusões do presente relatório.

Os resultados e os manifestos estão em `docs/evidence/independent-reaudit-v05-b1/`. Esta reauditoria trata o G1 parcial: núcleo. B2, G1 integral e credenciais reais seguem fora do escopo.

O lote adicional de cinco casos reproduziu as detecções sobre campo reservado dinamicamente ao GitHub, acesso de outra conta a sessão de agente e escrita de observador em documento. As duas variantes redundantes da amostra conservaram suas classificações. Os manifestos e as árvores restauradas foram conferidos.

O lote das 19 equivalências anteriores também encerrou com 19/19 classificadas como equivalentes pelo executor, sem timeout, mutação inválida ou divergência frente à lista revisada. O executor completo cobriu 26 IDs distintos nesta reauditoria. O checkpoint distingue essa execução local da campanha integral do implementador.
