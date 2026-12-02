# Handoff da reauditoria dirigida do B2

O Agent Core em `813dac7` é APTO COM RESSALVAS condicionado ao CI exato. Infraestrutura `6de39ed` e combinação `021dbe9` ainda falham no contrato R1 no caminho excepcional de abertura.

1. Faça a saída por erro de escuta fechar o SQLite antes de liberar a trava. Reexecute o contrato independente de ordem de encerramento em B e na integração.
2. Faça o teste SIGTERM esperar o código de configuração antes de consumi-lo e registre a limpeza do filho antes das asserções.
3. Publique evidência do CI dos heads corrigidos e valide a integração exata. A reexecução local do combinado e as demais evidências estão em `docs/evidence/independent-reaudit-v05-b2/`.
4. Mantenha explicitamente o escopo de E2-06: caminho padrão sob trava ou cópia autocontida fora de uso. Preserve as condições futuras de revogação e proteção dos temporários antes de qualquer piloto real.

Relatório com a matriz dos 13 achados em `vault/06 - Audits/INDEPENDENT_REAUDIT_V05_B2.md`. Sem recomendação de integrar B ou o combinado neste SHA.
