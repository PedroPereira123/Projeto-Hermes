# Handoff da reauditoria independente F-01/F-02

Parecer NÃO APTO para G1 parcial: núcleo em `8bb1676`. A integração do PR #13 não é recomendada.

1. Para o B1, restrinja a inspeção a bancos com servidor parado e backups consistentes. Remova a garantia de instantâneo baseada só em tamanho e mtime. Caso mantenha suporte ativo, use um mecanismo que garanta o instantâneo e preserve a origem.
2. Faça o restore recusar uma fonte que dependa de WAL, preservando o destino, ou instale o estado materializado que foi efetivamente inspecionado. A reprodução atual mostra sucesso com perda de um documento confirmado.
3. Transforme falha de criação da árvore temporária em diagnóstico de isolamento. Confirme origem e destino intactos, e preserve os diagnósticos de esquema já corrigidos.
4. Rode os contratos independentes, os testes diretamente afetados e valide o CI completo do novo SHA.

Consulte `vault/06 - Audits/INDEPENDENT_REAUDIT_F01_F02_V05_B1.md` e a pasta `docs/evidence/independent-f01-f02-v05-b1/`. A política e a golden permanecem as versões já auditadas.
