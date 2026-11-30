# Arquitetura

## Organização

- `dist/model.mjs` define a semente, as entidades e os cálculos puros.
- `dist/app.mjs` resolve rotas, apresenta as nove áreas e trata ações sobre um estado compartilhado.
- `dist/art.mjs` desenha as quatro identidades geométricas e as curvas do portfólio. `dist/icons.mjs` contém os ícones locais.
- `dist/style.css` define temas, composição e comportamento responsivo.
- `test.mjs` verifica as invariantes do modelo.

A aplicação usa módulos ES nativos, DOM, SVG, dialog e Web Storage. Essa escolha mantém a instalação independente de um serviço de pacotes. As rotas usam fragmentos no formato `#/projeto/area/id`, compatível com hospedagem estática e navegação do navegador.

## Relações

Project identifica uma árvore e sua equipe. WorkNode referencia projeto, agente, pai, peso e origem externa. Dependency conecta dois IDs independentemente da árvore. Document e Decision referenciam vários nós. Uma decisão substituída conserva seu ID e aponta para sua sucessora. ApprovalRequest referencia decisão e etapa. ActivityEvent registra origem, ator, instante, natureza e nó. Evidence liga uma confirmação à etapa e ao documento. Integration guarda projeto, fonte e instante de simulação. ExternalReference fica embutida no registro de origem. O conjunto inicial contém quatro projetos, 54 nós, 56 documentos e seis solicitações.

## Progresso e aceite

Cada filho ativo contribui com seu percentual multiplicado pelo peso. A soma é dividida pela soma dos pesos ativos. A recursão retorna também a quantidade de folhas aplicáveis e concluídas. Uma subárvore inteiramente cancelada é excluída do denominador. A alteração de uma folha recalcula o caminho por derivação na renderização. Um bloqueio mantém o percentual realizado. Uma execução de 100% pode continuar em revisão.

A interface mantém estáveis os vínculos de parentesco. O cálculo identifica a repetição de um ancestral. O detector de dependências circulares usa uma pilha de visitação. As decisões de supervisão atualizam solicitação, decisão e histórico em uma gravação do estado agregado. A confirmação de um aceite de tarefa cria uma evidência local.

## Persistência

O estado demonstrativo usa a chave atlas-v1. A preferência de tema e apresentação fica em atlas-ui. O armazenamento é local ao perfil e à origem. Para distribuir mudanças incompatíveis no modelo, implemente migração ou versione a chave. O roteamento preserva IDs, e a tela deriva a informação contextual do projeto da URL.
