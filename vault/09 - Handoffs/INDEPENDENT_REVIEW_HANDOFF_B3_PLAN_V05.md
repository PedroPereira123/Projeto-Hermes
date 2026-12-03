# Handoff ao Claude · revisão orientada à primeira entrega do Hermes

**Prioridade:** entregar leitura em sandbox e depois o ciclo operacional mínimo. O planejamento atual ainda tem P0 em aberto. O piloto com dados reais segue G1/G2/G3 vigentes. Nenhuma etapa deste handoff constitui autorização. [Parecer](../06%20-%20Audits/INDEPENDENT_REVIEW_B3_PLAN_V05.md) · [Matriz](../../docs/evidence/independent-b3-plan/MATRIZ.md)

## Em que trabalhar primeiro

1. **Delta documental mínimo.** Alinhar C-B3-02/14 com P01/P02 e fechar regra da autoridade externa, mesma geração, falha parcial e habilitação de escrita recuperada de backup. Delimitar primeiras operações, fontes e invariantes P03/P04/P05. Preservar decisões anteriores e acrescentar somente os critérios negativos necessários.
2. **Depois de autorizado, separar as frentes.** Persistência e CLI em uma frente. Projeções de leitura, tabela, operações e transações em outra. Adaptador, skill leve, filas e compatibilidade em frente independente contra contrato aprovado. Preparar CI por SHA, fixtures e clientes em paralelo. Um integrador determina dono de arquivos compartilhados e congela o candidato.
3. **Colocar leitura em uso primeiro.** Só fontes sintéticas, escopo fechado e dois clientes. Proteger fronteira/isolamento, redigir projeções e manter escrita operacional desligada até G1. Validar por chamada direta à API, além do ensaio via MCP.
4. **Adicionar a escrita mínima.** Usar o modelo B2, incluindo sessão própria, evidência declarada, solicitação sem poder de decisão, aprendizado candidato e handoff. Provar idempotência e selos no candidato exato. Revisão dirigida dos P0 e autorização do proprietário antecedem habilitação. A fila pode chegar depois desse marco inicial se a superfície estiver fechada. Antes de G2, comprovar D10.
5. **Consolidar estabilização.** Na mesma entrada de backlog ou risco, registrar campos de retomada, impacto, origem, evidência e estado. Reusar os IDs P2 da EOM-1 e RB2 do encerramento. Registros pequenos e rastreáveis bastam para polimento. P0 de gate futuro fica identificado no gate correspondente.

Não reabrir o B2 inteiro. Revalidar o que sofreu impacto, manter os resultados independentes anteriores e aplicar os critérios obrigatórios ao SHA real. Um teste negativo precisa detectar a ausência da defesa. Filtro, código de saída genérico e timeout não provam detecção.

## Classificação das 13 questões do §17

| Questão | Trata-se de | Encaminhamento |
| --- | --- | --- |
| Q-B3-01 | Decisão real do proprietário | Aprovar plano, fatias e autorização de início depois de corrigir os bloqueios. O método exato de CI/integração precisa primeiro provar a identidade auditada. |
| Q-B3-02 | Condição anterior + correção técnica | Sessões e desativações são exigência registrada de G1. Corrigir a garantia de revogação e a cópia de mesma geração. Deliberar com o proprietário somente sobre uma mudança dessa garantia, proteção adicional contra reposição conjunta ou revisão de privilégios humanos após restore. |
| Q-B3-03 | Decisão derivada + correção técnica | A associação registrada já foi aprovada em B3-Q10. Corrigir contrato e rota. Confirmar O/A somente se registrar identidades Git for nova delegação estratégica além da gestão já atribuída. |
| Q-B3-04 | Decisão derivada | B3-Q38 já aprovou a distinção. Guardas, campo e não transferência de autoridade são especificação técnica; apresentar a diferença de comportamento se houver. |
| Q-B3-05 | Decisão real de escopo/plataforma | Confirmar fila persistente só no Windows enquanto não houver proteção homologada em outro SO. Sem mecanismo aprovado, falha fechada é o comportamento proposto. |
| Q-B3-06 | Invariante anterior + política de implantação | G1 e aprovação explícita são obrigatórios. G3 limita dados reais. O marcador e a prova de habilitação precisam ser corrigidos. O proprietário pode ratificar o bloqueio de implantação adicional; um marcador sozinho não satisfaz os gates. |
| Q-B3-07 | Decisão derivada + correção técnica | Q19/B3-Q20 já aprovaram pedidos sem decisão. Fixar forma, campos, efeitos e testes. Se novos tipos permitirem atos além de pedido, a ampliação volta ao proprietário. |
| Q-B3-08 | Decisão derivada e preferência | Fonte única e instalação manual derivam das decisões. Nome e distribuição são escolha de baixo risco. Nomear proponente da skill e obter aprovação humana da versão inicial quando estiver pronta. |
| Q-B3-09 | Decisão real de custo + correção técnica | Autorizar orçamento Windows é decisão do proprietário. A mutação dirigida já foi aprovada. Disparo, checkout e isolamento são deveres de engenharia. |
| Q-B3-10 | Decisão real de retenção | Aceitar duração, alerta, quota, descarte e regra de exportação de retidos. Respeitar DA-06 e histórico selado. |
| Q-B3-11 | Ação real do proprietário | Autorizar a Issue do B3 e decidir destino da #15. A revisão não cria nem modifica Issues. |
| Q-B3-12 | Decisão derivada + correção técnica | Q26/B3-Q13 e B2 já estabelecem presença distinta do estado. Resolver precedência de `lastSignal` após reinício. A escolha de armazenamento é de engenharia. |
| Q-B3-13 | Ação real do proprietário em homologação | Autenticar e aprovar clientes e política por cliente antes do ensaio real. Essa ação não é pré-condição para a correção documental nem para T-A0. |

Além dos itens reais acima, decidir explicitamente só as mudanças de política que o pacote corrigido tornar necessárias: eventual adiamento de sessões exploratórias, mudança da propriedade por conta para limitação por credencial e eventual ampliação da lista offline de Q23. A opção compatível com decisões existentes pode ser especificada diretamente.

## Critério para reabrir a revisão

Entregar SHA documental, diff dirigido, matriz dos achados com critérios de prova novos, referências ao código então vigente e situação da base #19. A revisão seguinte verifica as correções do plano e continua separada da implementação, da autorização de integração e de G1 integral, G2 e G3.
