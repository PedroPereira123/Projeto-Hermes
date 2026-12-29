# Hermes Code · Execução da T6

27 a 29/12/2026 · Registro posterior ao pacote de transição. Situação atual: **T6 = HOMOLOGADA** em 29/12/2026, só para uso pessoal com dados sintéticos ([decisão](t6-homologation-decision-2026-12-29.md)), no [SHA d91066fa](https://github.com/PedroPereira123/hermes-code/commit/d91066fa20a031a53e290e2101750c0c35d7e907). Resultados no [dossiê](../../../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T6.md). O [handoff](HANDOFF_T6_CODEX.md) e a [matriz auditada](t6-readiness-and-acceptance-matrix.md) preservam o contexto anterior à ordem de execução. A ordem integral fica no Notion privado.

## Depois da homologação

Regime de validação operacional, sem desenvolvimento contínuo e sem T7. O aplicativo está instalado e a etapa A do ensaio está parcial ([registro](t6-local-installation-and-rehearsal-2026-12-29.md)). Próximos passos: decisões de Pedro na tela, passo 12, etapa B com VeraCrypt após confirmação específica e decisão sobre a [proposta T6-D4](t6-d4-pilot-proposal.md).

## Decisões e escopo

| Decisão | Registro vigente |
| --- | --- |
| T6-D1 | Ondas 0 a 5 autorizadas com a lista fechada e exclusões da seção 8.1, apenas dados sintéticos, uma branch de implementação do fork, CI gratuita, provedores configurados e documentação revisada. Pedro definiu [t6/hermes-operational-readiness](https://github.com/PedroPereira123/hermes-code/tree/t6/hermes-operational-readiness). Primeiro envio no [SHA a5f65c6a](https://github.com/PedroPereira123/hermes-code/commit/a5f65c6a055e3768ad9f9f9f98887a6724c98ac6). |
| T6-D2 | Uso pessoal, marca própria, sem distribuição nem certificado pago. Pedro aceitou RR-04 por escrito para uso pessoal sem assinatura, com SHA-256, sem distribuição e com possíveis avisos de editor desconhecido. A prova do instalador passou na CI. |
| T6-D3 | Avaliar primeiro VeraCrypt. O mecanismo e a recuperação passaram com VeraCrypt real em um Windows descartável. A prova na máquina-alvo continua pendente e depende de Pedro. A avaliação não encerra D09 do ADR-V05-005. |
| T6-D4 e D5 da T6 | Piloto e importador adiados. A14 e A16 ficam fora da execução atual. |
| T6-D6 | Incorporação fora da seção 8.1 adiada. Manter gravação e respostas a diálogos fora de uso por precaução de escopo. Ver [proposta separada e condições para retomada](t6-upstream-integration-proposal.md). |
| T6-D7 | Registrar itens sem etapa como obrigações futuras. |
| Regime | REMOTE-FIRST / HUMAN-ON-EXCEPTION, mantido após 05/01/2027 até nova decisão. Custo incremental autorizado de US$ 0. |

## Decisões de convergência de 28 e 29/12/2026

| Decisão de Pedro | Efeito |
| --- | --- |
| T6-A10 | Aceitos os limites do detector descritos no manual, os nomes de pastas no histórico e as pastas acima da raiz como confiáveis. Cobertura do detector congelada |
| O que ainda bloqueia | Regressão da cobertura obrigatória, corrupção de texto, custo inadequado e violação demonstrável de segurança |
| Independência | Exceção autorizada para encerrar só com o GPT-6.2 Sol. Não foi necessária: o Gemini voltou em 29/12/2026 e cumpre o requisito original |
| `R99` | Limite do detector aceito em 29/12/2026, só para uso pessoal. Pendência obrigatória antes de uma versão pública |
| T6-A8 | Encerramento técnico com o ensaio local em `NOT_RUN`. Ele continua obrigatório antes de dado real |
| T6-A12 | CI toda verde e dois pareceres sem bloqueantes no SHA final continuam obrigatórios |
| Preparação | Autorizados instalador local, instruções, projeto sintético, roteiro de ensaio e proposta do piloto. Instalar exige confirmação específica |

## Exceção específica à seção 8.1

Pedro autorizou, exclusivamente em `apps/server/src/preview/ServerBrowser.ts` e `apps/server/src/preview/ServerBrowser.test.ts`, recusar operações de gravação e respostas a diálogos no Hermes empacotado, inclusive pelo visualizador humano, e provar as recusas com testes positivos, negativos e de regressão para A5 e BY-11. Aceitou a indisponibilidade temporária de respostas a diálogos de autenticação nesse navegador. Preservar o comportamento do T3 original. Não incorporar commits upstream, alterar MCP ou contratos nem estender a exceção a outro arquivo. A eficácia foi provada no aplicativo instalado. As limitações continuam: no pacote, o navegador interno não grava nem responde a diálogos, inclusive de autenticação.

## Ondas

| Onda | Resultado | Envios |
| --- | --- | --- |
| T6-0 Fundação | Lista fechada de caminhos conferida por script, catálogo de mutações, CI própria e decisões de empacotamento. Triagem do upstream registrada, sem incorporação | [`a5f65c6a`](https://github.com/PedroPereira123/hermes-code/commit/a5f65c6a055e3768ad9f9f9f98887a6724c98ac6), [CI](https://github.com/PedroPereira123/hermes-code/actions/runs/52209012596) |
| T6-1 Aplicativo | Identidade e perfil próprios, atualização desligada, barreira do navegador interno, instalação e remoção ao lado de um T3 Code sintético | `860441ee`, `e3f8dd1d`, `47349686` |
| T6-2 Dados em repouso | Backup sem saída em claro, frase só em memória, volume VeraCrypt obrigatório no modo protegido | `d092f91e`, `d351b81b` |
| T6-3 Recuperação | Cópia antes de migrar, retorno com o aplicativo fechado, restauração entre Windows e Linux | `c4338e22` |
| T6-4 Condições para dado real | Hermes só na janela local, detector ampliado, avisos e manual pessoal | `c4338e22`, `aa144941` |
| T6-5 Validação final | Paridade, regressão, mutações, auditorias e dossiê | `efba660c` até `d91066fa` |

Das 52 execuções anteriores da CI nesta branch, 15 terminaram verdes, 22 falharam e 15 foram canceladas, quase sempre por um envio mais novo. Vale a do SHA final.

## Troca de orquestrador

A sessão do Codex (GPT-6.3 Astra) parou pelo limite de uso durante a T6. O Claude Opus 5.6 continuou do mesmo ponto, sem repetir ondas nem mudar decisões. O Gemini não pôde auditar no início: um acesso estava sem cota e o outro exigia compra de créditos, que não foi feita. Voltou em 29/12/2026, sem custo adicional. Grok (xAI) e Composer (Cursor), que não escreveram código da T6, auditaram até o limite semanal deles. O Gemini 4 Neon (Google) e o GPT-6.2 Sol (Codex) deram os pareceres finais, cada um em duas sessões: correção e segurança. Custo adicional: US$ 0.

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
