# Homologação independente final do B1

**Parecer para G1 parcial: núcleo — NÃO APTO no SHA avaliado. Não recomendo integrar o PR #13 neste SHA.** A política e a golden passam na revisão. O novo comando de inspeção ainda produz arquivos auxiliares em um banco WAL normal, contrariando seu contrato de preservar os arquivos. A homologação também requer o resultado integral do CI no SHA final.

## Identidade e escopo

O PR #13 estava aberto em `aef7ca457abf8ee074d4ec912a3b3fac21681dfc`, igual à branch do implementador. A branch desta avaliação, `audit/v0.5-g1-core-final`, parte desse SHA. O candidato é `9e8bc18`. `server/`, `dist/`, `tests/`, `scripts/`, `e2e/`, workflows, manifestos de dependências e configuração Playwright estão idênticos entre candidato e head. `server/` e `dist/` estão idênticos entre `e15b7a0` e `9e8bc18`. A revisão anterior, `e85573d`, sustenta os pontos fora do delta.

## DA-V05-B1-01 — decisão confirmada

Colaborador, observador e agente recebem 403. Proprietário e administrador reclassificam. Nos contratos independentes de persistência, a transição só mudou `verification`. Todos os outros campos, incluindo autor, origem e referência, permaneceram iguais. O histórico original foi preservado integralmente e recebeu apenas uma entrada de atualização com a conta autenticada. A reclassificação não altera a governança dos demais campos.

O contrato original do Codex permanece com o mesmo blob. Recomendo mantê-lo como histórico. Aceito a exclusão **de um único caso**, dirigida por expressão ancorada com o título completo, no runner normal e no grupo de mutação correspondente. Verifiquei 11 testes independentes no caminho vigente, o teste histórico passando em subprocesso com a política anterior e a recusa 403 ao rodar esse mesmo caso contra a política vigente. A regra anterior é restaurada somente no processo de teste. A mudança reduz o conjunto autorizado conforme decisão expressa do proprietário.

A comparação entre `9d92271` e `e15b7a0` mostra uma única decisão alterada, colaborador de A para N. A mutação nova `min:evidence.verification:imported>declared` foi detectada localmente por E1 e golden em um lote isolado no head.

## Golden e estados de agente

A correção de `fill` percorre recursivamente o tipo das chaves e dos itens. Comparei os casos e os registros completos, regenerei o resultado em memória e validei ambos os lados dos 1.336 casos contra o esquema. Os quatro caminhos apontados na rodada anterior agora têm tipos corretos, e sobrou zero achado estrutural. Entre as versões que já continham a política nova, **50 lados de registros mudaram e nenhuma das 6.680 expectativas mudou**. Mudaram nodes (32), docs (4), decisions (4), approvals (4), snapshots (4) e connections (2).

As seis permissões em estados ausentes são outra investigação. O repositório veda atualização de eventos. A declaração de evidência sem estado continua compatível com a política, sem verificação por agente. Testes adicionais confirmaram as três transições de sessão própria sem estado e a recusa de cada uma por outra conta. Isso é uma característica de compatibilidade do núcleo. Requisitos de identidade por credencial e estados obrigatórios para a API de agentes pertencem a B2/B3.

## Windows e inspeção de bancos

A leitura CRLF agora separa linhas com `/\r?\n/`. O teste passou em uma cópia com fixture CRLF. I5 e I6 fecham SQLite antes da limpeza. Ambos passaram sob o detector de conexões abertas. Os dois jobs Windows do PR passaram no head.

O `verify` abre SQLite com `readOnly: true`, sem migração no caminho de leitura. As verificações usuais cobrem versão, integridade física, chaves estrangeiras, JSON, estrutura de registros, identidade, projeto e um subconjunto explícito de erros de domínio. O comando limita a listagem e informa o número omitido. Há duas divergências reproduzidas em bancos temporários, sem usar dados reais.

| Achado | Classificação | Evidência e ação |
|---|---|---|
| F-01 — `verify` deixa arquivos auxiliares no banco WAL fechado | **Bloqueante para a integração deste SHA** | Banco criado e fechado pelo próprio Hermes, inicialmente só com `hermes.db`. `verify` sai 0 e conserva o SHA-256 do principal, mas deixa `hermes.db-wal` e `hermes.db-shm`. O teste autoral usa uma cópia `VACUUM INTO` e não cobre o caminho padrão. Corrigir a abertura do banco ou delimitar e aprovar um novo contrato. Preservar a leitura de um WAL ativo, sem apagar auxiliares preexistentes. |
| F-02 — esquema incompleto interrompe relatório | **Não bloqueante isoladamente** | Um SQLite de versão atual com tabela obrigatória ausente sai 1 com erro de tabela no stderr, sem o relatório estruturado que localiza o banco e o problema. A mesma exceção interromperia a inspeção prévia do `restore` antes de chamar sua rotina. A recusa é conservadora. Recomenda-se tornar o diagnóstico explícito e testar o resultado do `restore` nesse cenário. |
| Registros antigos fora do esquema | **Não bloqueante para o B1** | A restauração SQLite conserva os registros e um aviso não os corrige. Aceitável no B1 para cópia consistente conhecida e servidor parado. Diagnóstico não certifica ausência de inconsistência semântica. Dados reais e credenciais seguem as condições dos gates seguintes. |
| Estados ausentes, sincronização GitHub real e REM-004 | **Não bloqueantes para o núcleo nos limites revisados** | A compatibilidade de estado ausente foi caracterizada. GitHub real e a falha intermitente de primeiro acesso conservam seus limites de evidência. Identidade por credencial e superfície de agentes dependem de B2/B3. |

## Evidências por SHA e condição de retomada

Localmente, no head, passaram **531 testes**, **37 de navegador** com Chromium, smoke e **cinco novos contratos**. Os dois testes de inspeção acima expõem as divergências e são executados separadamente como evidência. Confirmei manifestos, resultados e restauração dos lotes publicados. A campanha de `e15b7a0` totaliza **2.788 IDs, 2.619 detectados e 169 equivalentes**. Os **605** de `9e8bc18` têm classificações idênticas ID a ID, com 579 detectados e 26 equivalentes.

Esses 605 se concentram em nodes e snapshots, enquanto a golden mudou em seis coleções. Por isso executei dois lotes locais no head. O primeiro cobre a mutação da política e dois casos estruturais. O segundo cobre as outras quatro coleções, uma mutação de cada. Resultado conjunto: quatro detectadas e três equivalentes conforme o inventário, com cópias restauradas. A identidade do produto e a concordância por amostra não substituem a campanha de CI no head.

O [run 46777462636](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46777462636) confirma o SHA do PR. No registro anexado, seis jobs passaram, incluindo Windows, Chrome e smoke. A campanha integral estava em andamento. A recomendação não depende de uma suposição sobre o resultado pendente. O novo SHA que corrigir F-01 deve passar pelo CI integral e pelo teste independente com banco WAL fechado.
