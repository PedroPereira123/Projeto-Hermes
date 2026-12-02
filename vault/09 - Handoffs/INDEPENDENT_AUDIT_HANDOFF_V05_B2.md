# Handoff da auditoria independente do B2

Os PRs #16 e #17 e sua combinação receberam parecer NÃO APTO nesta rodada. Use o relatório `vault/06 - Audits/INDEPENDENT_AUDIT_V05_B2.md` como lista de achados. As evidências de identidade, sessões e infraestrutura estão em subpastas independentes. O contrato combinado prova backup e restauração cifrados funcionando sob a trava no fluxo ordinário.

1. Garanta que toda instalação de banco reserve o destino, inclusive na inicialização. Faça os demais escritores cooperarem com a exclusão da restauração. Corrija a recuperação concorrente da trava e valide que a publicação de backup preserva arquivos alheios.
2. Rejeite ciclos indiretos de AgentRun por projeto. Separe a identidade imutável do proprietário do campo de apresentação que serve à UI. Vincule a configuração de presença e materialize a curadoria inicial.
3. Adicione ao PR-A isolado o aviso de restauração ou vincule sua entrega ao CLI combinado. Antes de credenciais reais, adote controle que impeça a reativação por snapshot antigo.
4. Crie uma nova versão da integração que contenha os dois heads corrigidos. Valide ambos os PRs e a combinação. Preserve as classificações e os SHAs de CI na evidência.

Os testes funcionais vermelhos são reproduzíveis em cópia isolada. Não rode o executor de mutações em checkout compartilhado. As condições de B3 e as homologações físicas permanecem separadas.
