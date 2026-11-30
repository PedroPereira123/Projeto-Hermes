# Orientações de desenvolvimento

Siga o [protocolo de gestão para agentes](PROJECT_MANAGEMENT.md). Execute o servidor e os testes conforme o README.md. A interface é em português brasileiro. Preserve a separação entre execução, revisão, aprovação, bloqueio e evidência, e entre hierarquia e dependência.

## Ao implementar mudanças

1. Preserve IDs estáveis e rotas. Nós novos na semente entram sem renumerar os antigos. Ao mudar a forma persistida, adicione migração em `dist/domain/store.mjs`.
2. Regras de negócio ficam em `dist/domain/`, sem DOM nem rede. Percentuais agregados são derivados.
3. Atualize decisão, solicitação e evento no mesmo fluxo (`dist/domain/ops.mjs`). Preserve eventos anteriores.
4. Escape texto editável ou externo antes de inserir HTML. Use formulários nativos e controles acessíveis por teclado.
5. Em itens do GitHub, o Atlas não edita estado operacional. Escrita externa permanece desabilitada e exige autorização explícita.
6. Escreva o teste antes da correção. Rode `npm test` e percorra um caminho profundo, uma aprovação, uma recarga e o menu móvel.
7. Depois de editar um `.md` da raiz, copie-o para `dist/manual/` (usado pela hospedagem estática).
