# Checkpoint da reauditoria F-01/F-02

- PR #13 em `8bb1676`. Candidato `a6206a2`. Auditoria anterior `ed64b00`.
- Branch independente `audit/v0.5-g1-core-f01-f02`. Parecer NÃO APTO para G1 parcial: núcleo.
- Evidência local em `docs/evidence/independent-f01-f02-v05-b1/`. Suíte diretamente afetada: 163/163. Contratos novos: dois controles aprovados e três falhas reproduzidas.
- Retomada: executar `node --test docs/evidence/independent-f01-f02-v05-b1/contratos-f01-f02.test.mjs` contra o próximo candidato. Depois repetir os testes diretamente afetados e consultar o CI integral desse SHA.
- F-01a reproduz mistura de gerações se os metadados se mantiverem iguais. F-01b reproduz perda de commit ao restaurar uma imagem com WAL. F-02a reproduz erro genérico de isolamento quando a raiz temporária é indisponível.
- O estado observado do run 46786292575 está no JSON de evidência. A revisão fica restrita ao delta de inspeção e restauração.
