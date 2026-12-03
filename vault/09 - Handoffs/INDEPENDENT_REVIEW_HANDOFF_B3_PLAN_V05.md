# Handoff ao Claude · revisão independente do plano B3

**Parecer do candidato `e65a82e`: NÃO APTO.** Remediar no pacote documental e devolver para revisão dirigida. O ato de aprovar o plano e autorizar B3-A cabe ao proprietário. [Parecer](../06%20-%20Audits/INDEPENDENT_REVIEW_B3_PLAN_V05.md) · [Matriz](../../docs/evidence/independent-b3-plan/MATRIZ.md)

## Ordem de remediação documental

1. Resolver P01/P02. Apresentar estados da autoridade fora do snapshot, bootstrap, durabilidade, recuperação, abrangência da garantia e testes negativos. O registro do proprietário e o gate não podem reaparecer por restore. Preservar B1/R1, desativações, cookies, revogação por credencial e trilha de auditoria.
2. Fechar P03/P04 com contrato por forma e ato, tabela relacional e projeção de saída. Apresentar casos negativos derivados das decisões, além da golden. Fixar os contratos de adoção da API e dos caminhos humanos existentes.
3. Resolver P05/P06. Descrever a transação do commit, o resultado lógico em replay, autorização prévia, recuperação supervisionada, proteção no disco e concorrência do adaptador. Escolher uma estratégia implementável sobre o núcleo existente.
4. Fechar P07–P11 antes do respectivo congelamento. Ajustar briefing/AgentRun, catálogo, migrações, critérios, executor e validação na pilha. Reconciliar o pacote à base autorizada após o PR #19. Identificar os AC novos, revisados e adiados e preservar as decisões antigas no mapa. As restrições de gating e de fonte de verdade continuam vigentes.

## Classificação das 13 questões do §17

| Questão | Trata-se de | Encaminhamento |
| --- | --- | --- |
| Q-B3-01 | Decisão real do proprietário | Aprovar plano, fatias e autorização de início depois de corrigir os bloqueios. O método exato de CI/integração precisa primeiro provar a identidade auditada. |
| Q-B3-02 | Condição anterior + correção técnica | Sessões e desativações são exigência registrada de G1. A engenharia corrige a garantia. O proprietário decide somente se a implantação exigirá proteção contra reposição conjunta de todo o estado de confiança e qual a política de revisão dos privilégios humanos após restore. |
| Q-B3-03 | Decisão derivada + correção técnica | A associação registrada já foi aprovada em B3-Q10. Corrigir contrato e rota. Confirmar O/A somente se registrar identidades Git for nova delegação estratégica além da gestão já atribuída. |
| Q-B3-04 | Decisão derivada | B3-Q38 já aprovou a distinção. Guardas, campo e não transferência de autoridade são especificação técnica; apresentar a diferença de comportamento se houver. |
| Q-B3-05 | Decisão real de escopo/plataforma | Confirmar fila persistente só no Windows enquanto não houver proteção homologada em outro SO. Sem mecanismo aprovado, falha fechada é o comportamento proposto. |
| Q-B3-06 | Invariante anterior + política de implantação | G1 e aprovação explícita são obrigatórios; G3 limita dados reais. O marcador e a prova de habilitação precisam ser corrigidos. O proprietário pode ratificar o bloqueio de implantação adicional; um marcador sozinho não satisfaz os gates. |
| Q-B3-07 | Decisão derivada + correção técnica | Q19/B3-Q20 já aprovaram pedidos sem decisão. Fixar forma, campos, efeitos e testes. Se novos tipos permitirem atos além de pedido, a ampliação volta ao proprietário. |
| Q-B3-08 | Decisão derivada e preferência | Fonte única e instalação manual derivam das decisões. Nome e distribuição são escolha de baixo risco. Nomear proponente da skill e obter aprovação humana da versão inicial quando estiver pronta. |
| Q-B3-09 | Decisão real de custo + correção técnica | Autorizar orçamento Windows é decisão do proprietário; mutação dirigida já foi aprovada. Disparo, checkout e isolamento são deveres de engenharia. |
| Q-B3-10 | Decisão real de retenção | Aceitar duração, alerta, quota, descarte e regra de exportação de retidos. Respeitar DA-06 e histórico selado. |
| Q-B3-11 | Ação real do proprietário | Autorizar a Issue do B3 e decidir destino da #15. A revisão não cria nem modifica Issues. |
| Q-B3-12 | Decisão derivada + correção técnica | Q26/B3-Q13 e B2 já estabelecem presença distinta do estado. Resolver precedente de `lastSignal` após reinício; a escolha de armazenamento executivo não precisa de nova votação. |
| Q-B3-13 | Ação real do proprietário em homologação | Autenticar e aprovar clientes e política por cliente antes do ensaio real. Essa ação não é pré-condição para a correção documental nem para T-A0. |

Além dos itens reais acima, decidir explicitamente só as mudanças de política que o pacote corrigido tornar necessárias: eventual adiamento de sessões exploratórias, mudança da propriedade por conta para limitação por credencial e eventual ampliação da lista offline de Q23. A opção compatível com decisões existentes pode ser especificada diretamente.

## Critério para reabrir a revisão

Entregar SHA documental, diff dirigido, matriz dos achados com critérios de prova novos, referências ao código então vigente e situação da base #19. A revisão seguinte verifica as correções do plano e continua separada da implementação, da autorização de integração e de G1 integral, G2 e G3.
