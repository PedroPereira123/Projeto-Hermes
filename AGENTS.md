# Orientações de desenvolvimento

Execute o servidor e os testes conforme README.md. A interface é em português brasileiro. Preserve a separação entre execução, aprovação e evidência, assim como a distinção entre hierarquia e dependência.

## Ao implementar mudanças

1. Preserve IDs estáveis e as rotas existentes. Adicione migração quando alterar a forma persistida.
2. Calcule o progresso em model.mjs a partir da árvore. Mantenha percentuais agregados derivados.
3. Atualize decisão, solicitação e evento no mesmo fluxo antes de gravar. Preserve eventos de revisões anteriores.
4. Escape texto editável antes de inserir HTML. Use formulários nativos e mantenha os controles acessíveis por teclado.
5. Trate dados de origem como exemplos até integrar os provedores. As chamadas a serviços reais pertencem a adaptadores futuros e exigem autorização explícita.
6. Rode os testes e percorra um caminho profundo, um fluxo de supervisão e o menu móvel. Verifique recarga, navegação de retorno, mapa e troca de projeto.
