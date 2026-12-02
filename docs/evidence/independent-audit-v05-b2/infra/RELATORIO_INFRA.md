# Auditoria da infraestrutura B2

**Escopo.** PR-B `93c8a8d22223f315a577fd228aac93c3d6f25100`, base `5bfad90`. A sobreposição com o Agent Core foi lida em `abf8f48` para avaliar os comandos do CLI. Nenhum resultado comportamental desta frente transfere-se automaticamente ao candidato combinado.

**Parecer da frente:** NÃO APTO para AC-21/22/28. As rotinas criptográficas e a restauração isolada passaram, mas a exclusão operacional prometida fica incompleta nos caminhos abaixo. A emissão de credenciais reais e a homologação física permanecem fora do B2.

## Achados

| ID | Gravidade | Evidência estática e impacto |
|---|---|---|
| B2-INF-01 | Alta, bloqueante | `server/cli.mjs:26–31,77–104`. Com a pasta ausente, `exclusive` chama a operação diretamente. A checagem de existência não reserva o diretório e não impede outro restore ou um servidor de inicializá-lo entre a checagem e a instalação. Os restores plain e cifrado podem instalar sem segurar a trava. Viola AC-21/22/28, inclusive no B2. Preservar a ausência de destino em recusa requer separar a validação da fonte da aquisição da reserva para instalação. |
| B2-INF-02 | Alta, bloqueante | `server/cli.mjs:106–117` em PR-B. `reset-password` abre o banco com escrita sem a trava. Em `abf8f48`, linhas 115–124 e 139–174 mantêm `reset-password` e `agent` (incluindo emissão, renovação e revogação) fora da trava. A operação transacional do SQLite pode coexistir com o servidor, mas a substituição de arquivo em `restoreDatabase` não participa da sua transação. Pode haver mutação no banco que está sendo substituído, inclusive confirmação de revogação sobre a versão antiga. Exigir que escritores cooperem com a exclusão de restauração. `verify <arquivo>` é somente leitura e não altera o banco, mas possui só a precondição operacional do B1 se explicitamente apontado para o banco ativo (`cli:55–57`). |
| B2-INF-03 | Alta, bloqueante | `server/instance-lock.mjs:55–63`. A publicação por `link` é atômica, mas a recuperação explícita é comparação seguida de remoção separada. Duas recuperações concorrentes podem ambas verificar a entrada antiga. Uma publica a nova entrada e a outra ainda pode executar a remoção aprovada pela checagem anterior. Isso quebra a propriedade de escritor único. A verificação de host e PID continua útil. Serializar o caminho de recuperação ou manter recuperação concorrente fora do contrato até haver uma primitiva apropriada. |
| B2-INF-04 | Média, bloqueia a promessa de não sobrescrita concorrente | `server/persistence/backup-crypto.mjs:59–67`. A existência do destino só é verificada antes da cifragem, e a renomeação pode substituir um arquivo que chegue depois. Se a criação exclusiva de `.parcial` encontra o temporário de outra operação, o tratamento de erro remove esse mesmo nome, embora a operação atual não o possua. A trava por pasta não protege destinos explícitos compartilhados entre instâncias. Publicar com semântica de criação sem sobrescrita e só remover artefato criado pela própria operação. A recusa com artefato já existente passou no teste independente. |
| B2-INF-05 | Média, condição antes de dados reais | `server/cli.mjs:64–72`, `server/persistence/repository.mjs:90–96`, `server/persistence/backup-crypto.mjs:70–85`. Cifrar cria uma cópia SQLite em claro em `backups/` e a apaga no `finally`. Morte abrupta pode deixar a cópia. Verificação cifrada e restauração para pasta ausente materializam SQLite em `os.tmpdir()`; a inspeção do B1 usa temporários próprios. Exigir armazenamento temporário dentro de volume aprovado para dados reais, confirmar permissões e definir política de limpeza após interrupção. O formato final cifrado passou os testes de integridade. |
| B2-INF-06 | Média, desligamento parcial sob conflito | `server/app.mjs:291–299`, `server/lifecycle.mjs:4–16`. `PRAGMA wal_checkpoint(TRUNCATE)` com `exec` só registra exceções. A resposta SQLite pode indicar `busy` na linha retornada sem exceção. O servidor fecha, libera a trava e pode anunciar êxito sem concluir a consolidação do WAL. Isso não prova perda de dados. Verificar os três valores retornados e informar o estado residual. Os casos normais de SIGINT/SIGTERM passaram no Linux. |
| B2-INF-07 | Baixa, clareza do contrato | `server/data-dir.mjs:8–15`. `ATLAS_DATA_DIR` relativo resolve pela raiz quando `ATLAS_INSTANCE_ROOT` é absoluto ou pelo padrão do repositório. Se a própria variável de raiz recebe um caminho relativo, `path.resolve` adota o diretório corrente. Documentar a precondição de raiz absoluta ou ancorar relativo ao repositório para honrar a promessa do README. |

Os achados de concorrência decorrem de inspeção de fonte e interleavings teóricos. Não foram reproduzidas violações. Os testes independentes exercitam comportamentos nominais e recusas esperadas, com valores sintéticos.

## Escopo por critério

- AC-20: dados e bindings com raiz absoluta / perfil de máquina passaram no Linux. O caso de raiz relativa é a ressalva acima.
- AC-21/22: publicação sem trava parcial, exclusão comum, recuperação e recusa com escritor ativo passaram na suíte existente; não cobrem exclusão entre duas recuperações nem primeira inicialização concorrente.
- AC-23/24: versão mínima e diagnóstico Git estão implementados. O caminho nominal de fechamento foi observado. Windows físico, Ctrl+C em console físico, SSD em duas máquinas e exFAT/FAT real não foram homologados.
- AC-25 (R-02): `server/memory/local.mjs:106–128` usa abertura segundo flags disponíveis, `fstat` do descritor, recusa de `nlink>1`, verificação de identidade e nova resolução do caminho. Os testes com hardlink e modo estrito passaram nesta execução. `server/memory/paths.mjs:25–32` tem ajuste explícito para `dev=0` no Windows Node 22.13 e usa inode e tamanho mais a nova verificação de caminho.
- AC-26–29: `backup-crypto.mjs:17–56` usa scrypt com parâmetros fixos e AES-256-GCM com autenticação do cabeçalho, salt e nonce aleatórios, tag verificada antes de gravar a cópia. A frase entra por variável ou stdin, nunca por argumento. O alerta de reversão de credenciais do CLI é compatível com as limitações do sandbox, porém não substitui um mecanismo de revogação persistente fora de snapshots ou uma rotação obrigatória e verificada antes de dados reais. O prompt relata entrada visível.
- R-11/R-12 (AC-18/19): não são mudanças de PR-B. R-11 está em `7fc63dc:server/auth/auth.mjs:131–142`; R-12 está em `7fc63dc:server/persistence/repository.mjs:245–253`. A revisão dos contratos específicos cabe a PR-A; a interação de sua CLI com a restauração aparece em B2-INF-02.

## Evidências

Linux x64, Node v24.22.3, npm 11.19.1, em cópia isolada de `93c8a8d` após `npm ci`. Suíte direcionada existente **40/40** e independentes **3/3**. Os logs `suite-pr-b.txt` e `contratos.txt` e a fotografia remota `ci-pr-b.json` indicam o resultado observado. Uma execução cancelada não é considerada aprovada.

Comandos:
- `node --test tests/v05-b2-c-{backup-crypto,lock,portatil,revisao}.test.mjs tests/v05-b2-d-hardlink.test.mjs`
- `node --test docs/evidence/independent-audit-v05-b2/infra/contracts.test.mjs`
