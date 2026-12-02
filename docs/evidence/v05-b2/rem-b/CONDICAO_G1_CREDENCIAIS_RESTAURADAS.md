# Condição do G1 integral: credenciais restauradas (B2-ID-01)

**Risco.** A revogação de uma credencial de agente e a desativação de uma conta moram no próprio banco (`agent_credentials`, `users.disabled_at`), portanto no snapshot. Restaurar uma cópia anterior à revogação ou à desativação ressuscita a credencial ou a conta, e nada no banco restaurado indica que ela já foi revogada.

**Por que o aviso só vale em sandbox.** O `restore` do CLI imprime, só em caso de sucesso, a advertência de que revogações e desativações posteriores à cópia podem ter sido revertidas, e pede revisão manual (`agent credential list <usuário>`). Isso depende de uma pessoa lê-lo e agir. É aceitável em sandbox descartável, com dados sintéticos e credenciais sem valor; não é controle de segurança para credenciais reais.

**Requisitos mínimos da política futura (antes de qualquer credencial real):**
1. Invalidação das credenciais restauradas (por exemplo, toda credencial anterior à restauração fica inválida e é reemitida) **ou** fonte de revogação independente do snapshot (registro externo ao banco, consultado na autenticação).
2. Validação para restauração em claro e cifrada (os dois formatos).
3. Cobertura de desativações de conta (não só credenciais) e de sessões.
4. Revogação individual preservada após restauração.
5. Cobertura do transporte HTTP/MCP do B3.

**Não implementado aqui:** revogação distribuída ou qualquer das medidas acima.
