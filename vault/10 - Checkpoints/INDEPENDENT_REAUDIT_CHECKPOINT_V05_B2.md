# Checkpoint da reauditoria dirigida do B2

- Branch independente `audit/v0.5-b2-reaudit`, derivada de `021dbe9`. Auditoria de referência `9e5bb33`.
- PR-A `813dac7`: APTO COM RESSALVAS e CI exato pendente. PR-B `6de39ed` e combinado `021dbe9`: NÃO APTO para R1.
- Reproduzir primeiro `ordem-falha-listen.test.mjs` em B e no combinado, com `observar-encerramento.mjs` no mesmo diretório. O esperado após correção é fechar SQLite antes de remover a trava.
- A suíte combinada registrou uma instabilidade de prontidão/limpeza do teste SIGTERM. Preserve o primeiro log e a reexecução. Não extrapole o achado para sinais de shutdown em Windows físico.
- Evidência local em `docs/evidence/independent-reaudit-v05-b2/`. Matriz dos 13 achados, novas ressalvas e limites no relatório. Próxima validação deve usar os SHAs corrigidos e a combinação desses heads.
- Credenciais restauradas e resíduos em claro continuam condições obrigatórias do G1 integral e G3, respectivamente. B3 fica fora desta reauditoria.

Regressão exata: A 659/659, B 640/640, combinado 740/740 na reexecução com concorrência 2 e `CI=1`. Navegador e smoke aprovados no combinado. CI remoto sem checks para A/B e sem run encontrado para a branch combinada na última consulta.
