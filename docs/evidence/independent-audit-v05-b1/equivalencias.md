# Revisão individual das equivalências declaradas

Revisão de cada alteração isolada no SHA `727e36f`. A coluna Parecer avalia a decisão do verificador e, quando relevante, a resposta de erro. O rótulo do executor é uma classificação predefinida depois de uma mutação sobreviver, não uma prova de equivalência.

| ID | Parecer independente | Motivo |
|---|---|---|
| `min:approvals.history:historico` | Sustentada | Um novo histórico precisa acompanhar mudança real de `status`. Toda mudança de status de registro existente exige aprovador. Na criação, histórico preenchido é negado. |
| `min:decisions.status:Aprovada>Rejeitada` | Sustentada | `decisionDecided` encontra o estado aprovado e sela `status`. |
| `min:decisions.status:Aprovada>Substituída` | Sustentada | Mesmo selo para o par iniciado em Aprovada. |
| `min:decisions.status:Rejeitada>Aprovada` | Sustentada | O estado atual Rejeitada ativa o selo sobre `status`. |
| `min:decisions.status:Rejeitada>Substituída` | Sustentada | Rejeitada continua selada nesse par. |
| `min:decisions.status:Substituída>Aprovada` | Sustentada | Substituída ativa o selo, inclusive para voltar a Aprovada. |
| `min:decisions.status:Substituída>Rejeitada` | Sustentada | Substituída ativa o mesmo selo para Rejeitada. |
| `min:evidence.verification:verified>declared` | Sustentada | `evidenceVerified` protege `verification` quando o registro atual é verificado. |
| `obs:snapshots.campos` | Sustentada | A trava de update exige aprovador para qualquer campo alterado. |
| `agente:snapshots.campos` | Sustentada | A mesma trava exclui agente. |
| `obs:syncRuns.campos` | Sustentada | A trava de update exige aprovador, inclusive nos campos ampliados. |
| `agente:syncRuns.campos` | Sustentada | A trava de update também exclui agente. |
| `rm-trava:connections:always:create+update+delete` | Sustentada | Listas de criação e exclusão são vazias. Em atualização, todo campo declarado está reservado ao servidor. |
| `abre-trava:connections:always:create+update+delete` | Sustentada | As mesmas três barreiras continuam vigentes após a abertura da trava. |
| `abre:connections.create` | Sustentada | A trava de criação ainda tem lista de papéis vazia. |
| `agente:connections.create` | Sustentada | A trava de criação também nega agente. |
| `abre:connections.delete` | Sustentada | A trava de exclusão ainda tem lista de papéis vazia. |
| `agente:connections.delete` | Sustentada | A mesma trava de exclusão nega agente. |
| `codigo:11:completude` | Contestada por inspeção | A defesa remanescente compara caminhos textualizados, sem preservar a distinção estrutural entre chave de primeiro nível e caminho aninhado. A checagem removida também garante que a consulta a uma regra inexistente responda 403. A justificativa apresentada não cobre todo o contrato de erro. Sem reprodução independente desse caso. |
| `codigo:15:papel` | Sustentada quanto ao controle | A tabela continua exigindo owner na criação de projetos. A mensagem de recusa específica pode mudar. |
| `codigo:23:servidor` | Sustentada quanto ao controle | Na atualização, as regras textuais `key` e `fixed` ainda caem na negação final por campo sem regra aplicável. O motivo textual do 403 muda. |
