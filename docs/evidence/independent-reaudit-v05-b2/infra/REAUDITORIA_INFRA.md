# Reauditoria de padrões e infraestrutura do B2

Escopo R1 e R4 no delta entre `abf8f48` e `021dbe9`. Execução isolada em Linux, Node 24.22.3. O teste próprio usa apenas pasta temporária, trava de teste, arquivo sintético e frase descartável. `git diff --check` no delta de infraestrutura passou.

## Confirmações

- **INF-01 e INF-02.** Em `server/cli.mjs:35–40,90–138`, restaurações claras e cifradas chamam `withInstanceLock` com criação controlada da pasta. `reset-password` e todas as operações de `agent` do combinado adquirem a mesma trava antes de abrir o banco. `server/instance-lock.mjs:182–212` espera pelo trabalho, libera a trava e só tenta remover diretórios vazios. O teste independente mantém uma operação assíncrona pendente e confirma que outra escritora recebe `LOCK_HELD`, que a trava é liberada ao concluir e que a aquisição volta a funcionar.
- **INF-03.** Em `server/instance-lock.mjs:135–175`, só o detentor da trava de recuperação relê e remove a principal obsoleta. Na janela em que a principal fica ausente, uma aquisição normal ainda pode vencer. A tentativa exclusiva da recuperação recebe a recusa sem apagar a nova trava. Recuperação obsoleta requer procedimento manual. O fallback usa a criação exclusiva `wx` e inclui `EISDIR` e `EINVAL`. A trava vazia é ocupada, inclusive se a operação solicitar recuperação. Isso confirma o algoritmo e os casos simulados, sem homologar FAT/exFAT físico.
- **INF-04.** `server/persistence/backup-crypto.mjs:59–101` publica por link sem sobrescrever e usa fallback de criação exclusiva, com escrita iterativa. O teste independente força escritas parciais e confirma a decifragem integral, sem temporário restante. O fallback não é transacional para leitores nem promete sobreviver a interrupção abrupta. O arquivo é autenticado antes de ser aceito pelo verificador.
- **INF-05.** O requisito de proteção de resíduos em claro continua condição de G3 antes de dados reais. `verify-cifrado` e a inspeção isolada podem usar o diretório temporário do sistema. A evidência da localização e o procedimento operacional estão em `docs/evidence/v05-b2/rem-d/RESIDUOS_TEMPORARIOS.md`. O aviso sobre restauração de revogações continua restrito à sandbox. O documento `rem-b/CONDICAO_G1_CREDENCIAIS_RESTAURADAS.md` exige invalidação ou revogação independente do backup antes de credenciais reais.
- **INF-06 e INF-07.** `server/lifecycle.mjs:11–27` lê o resultado do checkpoint, limita as tentativas e avisa em caso de ocupação persistente. O fechamento normal ocorre antes da liberação. `server/data-dir.mjs:6–16` ancora a raiz relativa no repositório.

## Ressalvas

- **E2-05.** Mensagem de uso de `agent` fica subordinada à trava. Aceito como efeito cosmético que não altera exclusão ou autorização.
- **E2-06.** `server/cli.mjs:42,68–70` compara caminho textual. Alias pode receber tratamento de cópia externa. O verificador não escreve o original, mas a ausência de WAL com conteúdo é apenas uma precondição necessária e não prova de que uma instância está parada. Aceite somente com a condição operacional explícita de fornecer o caminho padrão da instância ou uma cópia autocontida fora de uso. Um diagnóstico feito por alias enquanto a instância está ativa não é evidência para restaurar. Para tornar a promessa mais forte, a identificação do banco precisa considerar a identidade do arquivo e não só o texto.
- **R1, saída por erro de escuta.** `server/index.mjs:26–30` libera a trava no evento `error` antes de fechar a persistência já aberta por `createApp` (`server/app.mjs:73,294–299`; `server/hermes/api.mjs:26`). O processo em seguida sai, mas a ordem abre uma janela de sobreposição com a próxima operação. Achado estático, sem reprodução de corrida. Encerrar a persistência antes da liberação também no erro de escuta.
- **Robustez.** A publicação da trava omite conferência de escritas parciais em `server/instance-lock.mjs:78,85`. Isso pode deixar uma trava ilegível e causar recusa conservadora. O checkpoint executa a mesma operação duas vezes por tentativa (`server/lifecycle.mjs:10–18`), incluindo uma chamada mantida para compatibilidade com um teste. Uma única chamada que capture a linha retornada simplificaria o contrato e respeitaria a contagem literal de tentativas.

## Reprodução

Exporte o SHA com `git archive` para uma pasta isolada. Os arquivos `portability.txt` (PR-B `6de39ed`) e `combined.txt` (combinado `021dbe9`) contêm o resultado da suite dirigida e dos contratos anteriores de infraestrutura. Para a suíte dirigida, instale dependências com `npm ci` e execute:

```sh
node --test tests/v05-b2-c-{backup-crypto,exclusao,lock,portatil,raiz,recuperacao,revisao}.test.mjs tests/v05-b2-d-{backup-crypto-publicacao,desligamento-checkpoint,hardlink}.test.mjs tests/v05-b2-integrador-sem-hardlink.test.mjs
node --test docs/evidence/independent-audit-v05-b2/infra/contracts.test.mjs
```

Copie o arquivo independente desta pasta para o mesmo caminho relativo na exportação e execute `node --test docs/evidence/independent-reaudit-v05-b2/infra/contracts.test.mjs`. Resultado gravado para o candidato combinado em `contracts.txt`.
