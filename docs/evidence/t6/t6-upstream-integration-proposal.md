# Integração futura do upstream · T6-D6

**Obrigação aberta, incorporação adiada por Pedro em 27/12/2026.** Responsável pela decisão de reabertura e aceite de risco: Pedro. O integrador deve apresentar o diff e as evidências antes de pedir integração. Esta proposta não autoriza alteração de código ou contrato, nova branch de integração, merge, publicação de pacote ou uso de dados reais.

A triagem comparou a [base comum](https://github.com/pingdotgg/t3code/commit/40c2f88e9d3b7fdb0d60d64d1825a09b99f99009) e o [corte do upstream](https://github.com/pingdotgg/t3code/commit/8f9e611cead344e76bdf26e98f219fc817f7b984) com a [T5 homologada](https://github.com/PedroPereira123/hermes-code/commit/881f7225e6b7374a3c8d0df272fb0c024be5a6ad). O corte tem 1.100 commits exclusivos e o fork tem 103. A atualização controlada de [ADR-HC-005](../../../vault/03%20-%20Decisions/ADR-HC-005-UPSTREAM-CONTINUITY.md) continua devida. A escolha abaixo é dirigida e não importa o conjunto.

## Conjunto para avaliação

| Frente | Referências públicas do upstream | Dependências e impacto arquitetural | Risco na integração |
| --- | --- | --- | --- |
| Ciclo de gravação | [d36eb1d8eb](https://github.com/pingdotgg/t3code/commit/d36eb1d8eb6f3f857a624b91b8f48ee5363ba7e3) | Implementação e testes do navegador do servidor. Revisar ordenação, cancelamento e liberação de recursos. Distinguir da captura do desktop. | Corridas entre operações, retenção de recursos e regressão de captura. |
| Diálogos | [59751f27dc](https://github.com/pingdotgg/t3code/commit/59751f27dc3ec4ae5e665a8dca62cdf5630997ab) | Contrato de automação, servidor, cliente web, MCP, orçamento de contexto e consumidores móveis. Analisar em conjunto [f8e38a8de7](https://github.com/pingdotgg/t3code/commit/f8e38a8de7cde3c849f4cb7e624a7149ea5710ee) e [40fd934085](https://github.com/pingdotgg/t3code/commit/40fd9340852e8779cb28309eeb4686d29dce5ea0). São referências de compatibilidade, sem dependência obrigatória presumida. | Incompatibilidade entre versões, decisões atribuídas ao contexto errado e perda de isolamento entre abas. |
| Caminhos e cache | [3fd3773d7f](https://github.com/pingdotgg/t3code/commit/3fd3773d7fbd77f9c52a99f2aea0563bd8cdb146) | Configuração, arranque e cache inicial do desktop e da CLI. Avaliar caminhos absolutos e identidade do processo filho. | Confusão entre destinos e regressão de portabilidade. |
| Continuidade de sessão local | [e086fcbb03](https://github.com/pingdotgg/t3code/commit/e086fcbb03f13d3aaafa55b96b1fff0b95a5f34d) e [06046f0bd0](https://github.com/pingdotgg/t3code/commit/06046f0bd0d7b1943119c6822e2e22eec16bba67) | Estudar renovação e revogação separadamente. O segundo conjunto envolve IPC, preload e cliente web. Preservar decisão de autorização no servidor. | Regressão de autenticação e exposição de funções privilegiadas. |

## Condições durante a T6

Manter gravação e respostas a diálogos fora de uso, inclusive pelo visualizador humano, conforme a [exceção registrada](t6-execution-checkpoint.md). A restrição abrange respostas a diálogos de autenticação. Não criar uma exceção implícita para mobile, MCP, IPC compartilhado ou acesso remoto. A seção 8.1 da [matriz](t6-readiness-and-acceptance-matrix.md) limita o navegador do servidor à barreira BY-11. Antes de fechar os critérios aplicáveis, provar a indisponibilidade das operações adiadas e a preservação da navegação permitida. Uma orientação de uso ou um botão oculto não comprova isolamento.

Avançar nos itens independentes. Se faltar um ponto de controle para satisfazer um critério obrigatório, apresentar evidência, arquivos mínimos, limite da mudança e teste esperado para decisão específica. Não incluir agora os backports. Não publicar diagnósticos sensíveis.

## Estratégia para a futura decisão

1. Reconfirmar a base homologada na data da execução e a ponta do upstream. Para cada referência, verificar se o comportamento já está coberto no fork, revisar o diff e levantar predecessores reais. Registrar também quando se decidir dispensar uma mudança. Não aplicar uma sequência de commits por proximidade de datas.
2. Com autorização própria, seguir o fluxo isolado do ADR-HC-005. Separar gravação, diálogos, caminhos e sessão. Identificar conflitos, dependências, mudança contratual e tempo por frente. Conservar a origem de cada adaptação. Omitir código de mobile só com compatibilidade demonstrada. Mudança de arquitetura exige decisão formal.
3. Escrever primeiro testes de estado e de contrato com dados sintéticos. Cobrir cancelamento, encerramento e liberação de recursos, associação de cada diálogo ao contexto correto, múltiplas abas, troca de controle, cliente antigo, reinício, sessão expirada ou revogada e destinos de cache recusados. Usar barreiras de sincronização observáveis.
4. Rodar regressões, mutações por asserção e testes de contrato em Ubuntu e Windows. No pacote Windows em runner descartável, repetir as provas de coexistência, isolamento de perfis, BY-05, BY-07, BY-11, exceção de PDF assinado, aprovação humana e fronteira IPC. Conferir ausência de artefatos residuais. Preservar banco, migrações, decisões e histórico.
5. Auditar correção e segurança no mesmo SHA. Registrar CI, checksums, regressões observadas e rollback para o último artefato e cópia compatíveis. Manter o recurso indisponível diante de falha, lacuna de evidência ou divergência de cliente. Reativação depende da prova e de decisão expressa. O fechamento desta obrigação e a homologação da T6 são atos separados.
