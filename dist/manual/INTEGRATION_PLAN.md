# Plano de integração

## Contratos atuais

Cada adaptador oferece read e sync com escopo de projeto. GitHub fornece uma visão dos nós. Notion fornece documentos da fonte simulada. A sincronização atual grava um horário e gera um evento identificado. As prévias de origem são rotas locais. Todas as referências usadas nos dados são sintéticas.

## Evolução futura

1. Introduzir um serviço de integração no servidor e mover as credenciais para seu armazenamento protegido. O cliente deve receber projeções e estados de sincronização.
2. Mapear repositórios, projetos, issues, pais e marcos para ExternalReference. Manter identidade interna estável durante trocas de título. Tratar dependências com uma relação independente.
3. Ingerir páginas documentais com revisão, URL e relações explícitas. Uma página pode servir a várias etapas por ID.
4. Persistir checkpoints de ingestão e processar eventos com deduplicação. Reconciliar também exclusões, permissões revogadas e revisões recebidas fora de ordem.
5. Comparar revisão de origem antes de gravar. Mostrar conflitos de mudança simultânea e guardar a decisão humana com a revisão aplicada.
6. Separar sugestões de agentes de fatos observados e guardar evidência de cada mutação aprovada.
7. Validar os contratos com os payloads reais e limites de cada provedor, depois testar uma integração somente leitura antes de habilitar escrita.

Autorização, banco de dados, filas, webhooks, sincronização incremental e resolução de conflitos reais fazem parte da evolução futura.
