# Sistema visual

A identidade da v0.1 foi mantida: navegação lateral, grafite com verde mineral, tema claro e as quatro artes geométricas. `style.css` é a base e `atlas.css` reúne os componentes da v0.2. Projetos importados usam a arte de relevo.

## Componentes

- **Barra segmentada:** um segmento por filho imediato, preenchido pela execução derivada. Contorno claro = caminho; contorno verde = você está aqui; ponto azul = execução de agente registrada; tracejado = bloqueio. Nome, estado e percentual estão no título acessível.
- **Minimapa:** uma barra por nível, do projeto à posição atual; recolhível, com modo compacto e rolagem para muitos níveis.
- **Mapa geral:** expansão progressiva, zoom, ajuste, centralização e arrasto. Linha contínua = hierarquia; tracejada = dependência entre itens visíveis. A ordem não indica cronologia.
- **Focus e leitura:** ocultam a navegação lateral e mantêm a saída visível.
- **Linha do tempo:** cada natureza tem rótulo textual e estilo de borda, sem depender só de cor.
- **Integrações:** simulação usa etiqueta neutra; verde só para conexão real.

## Responsivo

A partir de 1180 px o painel contextual fica à direita; abaixo disso, sobe para o topo. Até 900 px a navegação vira menu. Em toque e telas estreitas, botões e segmentos ficam maiores. Nada essencial depende de hover.

## Acessibilidade

Formulários e diálogos nativos, foco visível e redução de movimento. Contraste e leitor de tela ainda não foram auditados.
