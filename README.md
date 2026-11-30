# Project Atlas

Frontend interativo em português para supervisão de quatro projetos fictícios. O portfólio reúne Atlas ERP, Orion, Alexandria e Horizon. Cada cartão abre o projeto pelo título, uma etapa pelo segmento ou um resumo pelo nome da fase no rodapé.

## Executar

O código distribuído em `dist/` é o próprio código-fonte. Use um servidor HTTP com suporte a módulos JavaScript. Com Python 3 instalado, execute na raiz:

```sh
python3 -m http.server 8000 --directory dist
```

Abra http://localhost:8000. Não há instalação de pacotes. Para verificar o modelo com Node.js 20 ou superior, execute `node --test test.mjs`.

## Percurso de demonstração

1. Abra Atlas ERP e escolha Roadmap. Em Planejamento, expanda PRD, Entrevista de requisitos e Rodada 01 até Q01 — Objetivos.
2. Volte ao portfólio. No Atlas ERP, abra Design e Biblioteca de componentes. Compare o percentual da tarefa com a conclusão operacional. A aba Documentos abre o material associado. Use o botão Voltar do navegador para recuperar o contexto.
3. Em Editar etapa, altere o peso ou o progresso. Para concluir, confirme os critérios de aceite. Confira o resultado nos ancestrais e recarregue a página.
4. Abra Aprovações. Registre uma justificativa e solicite revisão, aprove ou rejeite. Consulte o registro na linha do tempo e na decisão vinculada.
5. Em Agentes de IA, escolha Preparar handoff, selecione a etapa e copie o texto. Em Integrações, experimente uma sincronização local e baixe os manuais.

## Alcance e limitações

As nove áreas têm rotas próprias. O navegador mantém o estado por origem. A limpeza dos dados do site remove as mudanças locais. Cada dispositivo possui sua própria demonstração. A colaboração simultânea entre abas, a execução de agentes e as APIs externas ficam para a próxima etapa. As evidências demonstram aceite declarado. Permissões e registros de origem são exemplos fictícios.

A validação cobriu o navegador desktop e fluxos móveis em viewport de 390 px. Testes em aparelhos físicos, leitores de tela e navegadores alternativos ainda estão pendentes.
