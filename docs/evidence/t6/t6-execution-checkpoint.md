# Hermes Code · T6-0 em execução

27/12/2026 · Registro parcial posterior ao pacote de transição. O [handoff](HANDOFF_T6_CODEX.md) e a [matriz auditada](t6-readiness-and-acceptance-matrix.md) preservam o contexto anterior à ordem de execução. A ordem integral fica no Notion privado.

## Decisões e escopo

| Decisão | Registro vigente |
| --- | --- |
| T6-D1 | Ondas 0 a 5 autorizadas com a lista fechada e exclusões da seção 8.1, apenas dados sintéticos, uma branch de implementação do fork, CI gratuita, provedores configurados e documentação revisada. Pedro definiu [t6/hermes-operational-readiness](https://github.com/PedroPereira123/hermes-code/tree/t6/hermes-operational-readiness). Primeiro envio no [SHA a5f65c6a](https://github.com/PedroPereira123/hermes-code/commit/a5f65c6a055e3768ad9f9f9f98887a6724c98ac6). |
| T6-D2 | Uso pessoal, marca própria, sem distribuição nem certificado pago. Pedro aceitou RR-04 por escrito para uso pessoal sem assinatura, com SHA-256, sem distribuição e com possíveis avisos de editor desconhecido. Falta a prova do instalador para A13. |
| T6-D3 | Avaliar primeiro VeraCrypt. A prova na máquina-alvo e a recuperação permanecem pendentes. A avaliação local não encerra D09 do ADR-V05-005. |
| T6-D4 e D5 da T6 | Piloto e importador adiados. A14 e A16 ficam fora da execução atual. |
| T6-D6 | Incorporação fora da seção 8.1 adiada. Manter gravação e respostas a diálogos fora de uso por precaução de escopo. Ver [proposta separada e condições para retomada](t6-upstream-integration-proposal.md). |
| T6-D7 | Registrar itens sem etapa como obrigações futuras. |
| Regime | REMOTE-FIRST / HUMAN-ON-EXCEPTION, mantido após 05/01/2027 até nova decisão. Custo incremental autorizado de US$ 0. |

## Exceção específica à seção 8.1

Pedro autorizou, exclusivamente em `apps/server/src/preview/ServerBrowser.ts` e `apps/server/src/preview/ServerBrowser.test.ts`, recusar operações de gravação e respostas a diálogos no Hermes empacotado, inclusive pelo visualizador humano, e provar as recusas com testes positivos, negativos e de regressão para A5 e BY-11. Aceitou a indisponibilidade temporária de respostas a diálogos de autenticação nesse navegador. Preservar o comportamento do T3 original. Não incorporar commits upstream, alterar MCP ou contratos nem estender a exceção a outro arquivo. Esta autorização não comprova eficácia.

## Evidência parcial

- Conferidas as pontas remotas da T4 e da [T5](https://github.com/PedroPereira123/hermes-code/commit/881f7225e6b7374a3c8d0df272fb0c024be5a6ad), o [run da base](https://github.com/PedroPereira123/hermes-code/actions/runs/52176799717) e os seis hashes publicados da transição. A T5 continua homologada.
- T6-A1 em andamento. Preparados verificador por lista fechada, testes, catálogo adicional, proposta de proteção em repouso, decisão de empacotamento e workflow. Após revisão, 63 testes locais passaram e quatro mutações foram detectadas por asserção. No ensaio Windows, uma cópia do catálogo chamou o mesmo Vite+ pelo Node. A [primeira CI da T6](https://github.com/PedroPereira123/hermes-code/actions/runs/52209012596) foi iniciada com os 140 alvos históricos e os quatro novos. O disparo por si só não comprova o aceite.
- T6-A11 com triagem e decisão de adiamento registradas. Na comparação da T5 com [upstream no corte](https://github.com/pingdotgg/t3code/commit/8f9e611cead344e76bdf26e98f219fc817f7b984), a base comum é [40c2f88](https://github.com/pingdotgg/t3code/commit/40c2f88e9d3b7fdb0d60d64d1825a09b99f99009). Foram 103 commits exclusivos do fork e 1.100 do upstream. Triagem por assuntos e caminhos, com leitura dirigida de mudanças. Os 75 itens selecionados por possíveis implicações de segurança receberam classificação de impacto no registro privado. A classificação não equivale a uma auditoria integral. Sem incorporação. O exercício de atualização do ADR-HC-005 continua em aberto.
- T6-1 a T6-5 aguardam as dependências da seção 5. Não há prova do pacote, isolamento, cifragem física, restauração cruzada ou aceite final. Não há candidato de homologação. O gatilho do primeiro envio corresponde somente à branch definida. Conferir os resultados e tratar falhas antes do avanço.

## Obrigações futuras

| Origem e obrigação | Condição para retomar e risco a verificar |
| --- | --- |
| Plano v0.2 §12, duas máquinas | Nova decisão e dois ambientes físicos, transferência com integridade, identidade estável e escritor único. Evitar divergência de históricos. |
| Plano v0.2 §12, aprendizagem | Definir autorização de escrita, proveniência, revisão e reversão antes de habilitar. Evitar inferência tratada como decisão. |
| Plano v0.2 §12, OpenCode | Homologar provedor isoladamente, com inventário de capacidades, consentimento e cancelamento. Evitar saída não governada. |
| Plano v0.2 §7, supervisão | Definir etapa, ações, identidade e testes negativos. Preservar aprovação exclusivamente humana. |
| ADR-HC-003 §9, importador | Reabrir só por decisão. Exigir prévia, mapa de IDs, contagens, quarentena, idempotência e preservação da origem. |
| T5-D2, D3 e D5 da T5 | R8 e sync adiados. Escrita externa recusada. Exigem decisões próprias e tratamento de T5-A8 antes de importar pela rede. |
| ADR-HC-002 e ADR-HC-005 | Remoto, multiusuário e mobile fora da etapa. Preservar exceção de paridade e restrição local até nova arquitetura aprovada. |

Continuam pendentes BY-06, BY-08, R11, as ressalvas anteriores, PR #19, issue #15, D4 e D5 históricos e RB2-R14. Manter as notas de substituição parcial dos ADRs. A [matriz operacional](hermes-code-operational-readiness.md) continua sendo a referência da base. Dados reais, piloto, produção, distribuição, integração, merge, PR, tag, release e deploy não foram liberados.

Cópia sanitizada redigida para publicação. Sem transcrição privada, logs ou dados do dispositivo.
