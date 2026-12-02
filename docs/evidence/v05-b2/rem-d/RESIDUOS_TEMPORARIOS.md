# B2-INF-05 · Resíduos temporários em claro (condição para o G3)

Status: **registrado como condição antes de dados reais.** Não há cifragem de volume nem recuperação automática implementadas no B2.

## Onde ficam arquivos com conteúdo em claro

| Operação | Arquivo em claro | Local | Remoção normal |
|---|---|---|---|
| `backup-cifrado` | cópia SQLite autocontida (`repo.backup('cifrado')`) | `<pasta de dados>/backups/<banco>-cifrado-<carimbo>.db` | `finally` do CLI |
| `backup-cifrado` (publicação) | **cifrado**, não em claro: `<destino>.<pid>-<aleatório>.parcial` | ao lado do destino | removido pela própria operação (só o que ela criou) |
| `verify-cifrado` | banco decifrado `copia.db` em `.restauracao-XXXXXX/` | `os.tmpdir()` | `finally` |
| `restore-cifrado` (banco existente) | idem | ao lado do banco de destino (mesmo volume) | `finally` |
| `restore-cifrado` (pasta ausente) | idem; desde a coordenação R1 a CLI cria a pasta de dados e adquire a trava antes de decifrar, então o claro fica em `.restauracao-XXXXXX/` **dentro da pasta de dados nova** (revisão interna E2-03) | pasta de dados | `finally`; a pasta criada é removida se ficar vazia |
| inspeção do B1 (`inspectDatabase`, `restoreDatabase`) | cópia de trabalho `hermes-verify-XXXXXX/` | `os.tmpdir()` (ou `temporaryDirectory`) | `discard` |
| `restoreDatabase` | `<banco>.restaurando-XXXXXXXX` (cópia a instalar) e anterior guardado | pasta do banco | removido em falha |

## Se o processo for interrompido (SIGKILL, queda de energia, desligamento abrupto)

Os blocos `finally` não rodam. Podem sobrar:
- `backups/*-cifrado-*.db` (SQLite em claro, com todos os dados);
- `.restauracao-*/copia.db`, `hermes-verify-*/` (banco decifrado/copiado);
- `*.restaurando-*`;
- `*.parcial` (estes são cifrados, sem risco de confidencialidade).

Nenhum é removido automaticamente na próxima execução (não há recuperação automática).

## Como o operador os encontra e remove

Com o servidor parado e nenhuma operação do CLI em curso:
- `ls <pasta de dados>/backups/*-cifrado-*.db` e `ls -d <pasta de dados>/.restauracao-*`;
- `ls -d "$TMPDIR"/.restauracao-* "$TMPDIR"/hermes-verify-*` (Windows: `%TEMP%`);
- `ls <pasta de dados>/*.restaurando-* <destino>*.parcial`.
Remova somente os que forem confirmadamente de operação já morta (verifique que não há processo `node` do Hermes ativo) e, para dados reais, sobrescreva/descarte com o mecanismo do volume cifrado (apagar não é suficiente em mídia sem cifragem). Backups `*-cifrado-*.db` em claro **nunca** devem ser copiados para fora do volume.

## Condições para o G3 (dados reais)

1. Pasta de dados, `backups/` e diretório temporário (`TMPDIR`/`TEMP`, ou onde o operador configurar) em **volume cifrado aprovado** (BitLocker/FileVault/LUKS), com permissões restritas ao usuário do serviço.
2. Procedimento operacional de limpeza de resíduos após interrupção (acima) executado após qualquer morte abrupta durante backup/verificação/restauração, e registrado.
3. Confirmação do volume (cifragem ativa) antes da primeira carga de dados reais.

Sem 1–3 o G3 não deve ser aprovado.

## Resíduos da trava de instância (revisão interna E2-03)

Morte abrupta durante a aquisição ou a recuperação pode deixar, na pasta de dados:
- `hermes.lock.<pid>.<hex>` — temporário da publicação por `link`; não contém segredo e não bloqueia nada; pode ser removido com a instância parada;
- `hermes.lock` — trava do processo morto; a recuperação exige `--recuperar-trava` (mesmo host, PID inexistente);
- `hermes.lock.recuperacao` — recuperação interrompida; **não há recuperação automática**: siga o procedimento manual "Trava travada" do README (confirmar que nenhuma instância usa a pasta e remover o arquivo).
Nenhum desses arquivos contém dados do banco.
