# Checkpoint da auditoria independente do B2

- Branch de evidência `audit/v0.5-b2`, criada na árvore da integração experimental. Base homologada `5bfad90`.
- PR-A `7fc63dc`, PR-B `93c8a8d`, integração publicada `abf8f48` com pais `eb175b5` e `93c8a8d`. Para reproduzir o candidato combinado desta auditoria, exporte `abf8f48` para uma pasta isolada e aplique `git diff --binary eb175b5 7fc63dc` nessa pasta. Não altere os refs originais.
- Parecer **NÃO APTO** para cada PR e para a combinação. Achados e classificação no relatório independente. Testes, logs, inventários e metadados de CI em `docs/evidence/independent-audit-v05-b2/`.
- Prioridade da retomada: B2-S01, B2-INF-01/02/03, aviso de restauração do PR-A e integridade da publicação do backup. Reexecute os contratos que falham ou cuja premissa mudou. Valide Windows e campanha integral nos SHAs corrigidos e a integração exata desses SHAs.
- Antes de credenciais reais, exigir tratamento seguro da reversão de revogações em ambos os formatos de restore e as comprovações de transporte do B3. G1 integral não faz parte deste parecer.

CI observado às 12:16 UTC: PR-A com seis jobs aprovados e mutações em andamento. PR-B com duas tentativas canceladas. Na segunda, três jobs Linux passaram, os dois Windows foram cancelados e navegador/smoke e mutações foram pulados. Integração sem run próprio encontrado.
