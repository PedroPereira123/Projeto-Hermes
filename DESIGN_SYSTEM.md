# Sistema visual

A identidade da v0.1 foi mantida: navegação lateral, grafite com verde mineral, tema claro e as quatro artes geométricas. `style.css` é a base e `atlas.css` reúne os componentes da v0.2. Projetos importados usam a arte de relevo.

## Componentes

- **Barra segmentada:** um segmento por filho imediato, preenchido pela execução derivada. Além da cor: borda inferior = concluída; hachura = bloqueada; pontilhado = aguardando decisão ou revisão. Contorno claro = caminho; contorno verde = você está aqui; ponto azul = execução de agente registrada; tracejado = bloqueio. Nome, estado e percentual estão no título acessível.
- **Minimapa:** uma barra por nível, do projeto à posição atual; recolhível, com modo compacto e rolagem para muitos níveis.
- **Mapa geral:** expansão progressiva, zoom, ajuste, centralização e arrasto. Linha contínua = hierarquia; tracejada = dependência entre itens visíveis. A ordem não indica cronologia.
- **Focus e leitura:** ocultam a navegação lateral e mantêm a saída visível.
- **Linha do tempo:** cada natureza tem rótulo textual e estilo de borda, sem depender só de cor.
- **Integrações:** simulação usa etiqueta neutra; verde só para conexão real.

## Responsivo

A partir de 1180 px o painel contextual fica à direita; entre 901 e 1179 px, sobe para o topo; até 900 px vira um drawer aberto pelo botão "Contexto". No desktop o painel pode ser recolhido. Até 900 px a navegação vira menu. Em toque e telas estreitas, botões e segmentos ficam maiores. Nada essencial depende de hover.

## Acessibilidade

Formulários e diálogos nativos, link para pular ao conteúdo, foco visível e redução de movimento. Testes automáticos conferem nomes acessíveis por heurística, teclado em fluxos principais, área de toque e contraste de texto sobre fundo sólido em cinco telas, nos dois temas. **Não é uma auditoria WCAG**; não houve teste com leitor de tela.
