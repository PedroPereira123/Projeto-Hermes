---
id: SEC-REVIEW-V04
title: Revisão de segurança e backlog das auditorias na v0.4
type: audit
status: recorded
authors: [claude]
created: 2026-11-30
related_documents: [CLA-AUDIT-V030, COD-AUDIT-V030, AUTH-ARCH, BRIDGE-ARCH, TEST-V04, REAUDIT-V04]
---

# Revisão de segurança da v0.4

**Natureza:** revisão do próprio autor da implementação. **Não é auditoria independente nem teste de invasão.** Recomenda-se uma revisão por outra pessoa ou modelo antes do merge.

## Achados desta revisão

| ID | Gravidade | Achado | Situação |
|---|---|---|---|
| V04-SEC-001 | Alta | colaborador excluía solicitações, decisões e evidências verificadas | corrigido |
| V04-SEC-002 | Alta | colaborador trocava o texto de algo já aprovado, decidido ou verificado | corrigido |
| V04-SEC-003 | Média | histórico de solicitações podia ser apagado ou reescrito | corrigido para todos os papéis |
| V04-SEC-004 | Baixa | nomes de campo `__proto__`, `constructor` e `prototype` eram aceitos no envio; registros sem projeto dependiam da validação, que não cobre todas as coleções | corrigido |

### Reauditoria (V04-REMEDIATION, 2026-12-01)

A reauditoria, também feita pelo Claude, encontrou por caminhos alternativos duas brechas que esta revisão não cobriu. Detalhes e classificação atualizada do backlog em [[REAUDIT-V04]].

| ID | Gravidade | Achado | Situação |
|---|---|---|---|
| REM-009 | Alta | qualquer conta que escreve no projeto reaplicava o conflito de outra pessoa com a própria autoridade (uma aprovação feita por um colaborador ficava registrada em nome do administrador, sem histórico) | corrigido: só o autor reaplica |
| REM-010 | Média | checkpoints e sessões de agente encerradas podiam ser reescritos por quem não aprova | corrigido: registros selados |

Testes em `tests/v04-security.test.mjs` e `tests/v04-remediation.test.mjs`. A autorização é uma lista de regras por coleção: **um campo ou coleção novos precisam ser classificados**, e o padrão para quem escreve é permitir.

## Backlog obrigatório

| Item | Situação | O que foi feito e o que resta |
|---|---|---|
| CLA-AUD-002 filtros Git | **parcial** | no modo estrito o `git status` nunca roda e o worktree não é lido, o que remove o caminho dos filtros para essa fonte. No modo padrão (`local`) a janela de milissegundos **continua** |
| CLA-AUD-003 segredos em arquivos autorizados | **parcial** | exportações dos dois Context Builders usam a mesma ocultação por padrões, com contagem e aviso. Arquivos são bloqueados só pelo nome; a leitura em tela, o tráfego da ponte, o backup e o banco **não** são filtrados; padrões desconhecidos passam |
| CLA-AUD-008 leitura de blobs | resolvido | `cat-file --batch`, orçamento total, cancelamento e medição |
| CLA-AUD-009 commits exclusivos | resolvido | `rev-list base..destino`; até 200 por comparação, com o restante declarado. A interface não pagina além da primeira página |
| CLA-AUD-010 pasta-pai inexistente | resolvido | 409 com explicação |
| CLA-AUD-012 reindexação forçada | resolvido | pedido forçado roda depois da varredura comum |
| CLA-AUD-013 proveniência | resolvido | origem, estado na revisão e estado do worktree separados; data do commit |
| CLA-AUD-014 contribuição indisponível | resolvido | todas as abas temáticas avisam |
| COD-AUD-004 concorrência | resolvido **no modo central** | no modo do navegador continua valendo a última gravação |
| COD-AUD-005 códigos HTTP | resolvido, sem teste próprio | `cancelled` → 499 e `bad_response` → 502, explícitos |
| COD-AUD-006 autorização na origem | **parcial** | descoberta restrita ao proprietário, filtro de repositórios também na sincronização e no CI, e CI só para o que já está vinculado. O filtro continua **depois** da consulta; PAT fine-grained não foi homologado |
| COD-AUD-007 limite do `localStorage` | resolvido **no modo central** | permanece no modo do navegador |
| COD-AUD-009 versão do Node | resolvido | mínimo 22.13 ([[ADR-V04-009]]) na matriz do CI |
| Paginação das listas truncadas | resolvido **com fixtures** | teto de 20 páginas por lista e 200 por sincronização; não validada na API real |
| Bloqueio legado | resolvido | remoção com justificativa; o servidor só permite retirar bloqueio sem origem no GitHub |
| Transferência de Issue | **parcial** | reconhecida pelo mesmo item do Project, com identidades anteriores preservadas. A premissa (o item se mantém) **não foi verificada** no GitHub; transferência para fora do Project continua virando item não encontrado |

## Verificações cobertas por teste

Sessões expiradas e revogadas; limite de tentativas, inclusive com a senha certa; cabeçalho, `Origin`, `Host` e `Sec-Fetch-Site`; ausência de senha, hash e token em respostas e no banco em claro; isolamento de estado, escrita, exportação, histórico, conflitos, membros, memória e CI; escape de nomes com HTML na interface; assinatura, repetição e adulteração na ponte; nenhuma chamada de escrita ao GitHub simulado.

## Riscos residuais

1. Não publicar o servidor na internet nem por túnel ou proxy: não há TLS, cookie `Secure`, segundo fator nem revisão independente.
2. Banco, backups e identidade da ponte sem criptografia.
3. Quem roda código na mesma máquina com o mesmo usuário lê o banco e pode se passar pelo Hermes.
4. Limites de tentativa ficam em memória e zeram ao reiniciar; o limite global permite que um processo local impeça logins por um minuto.
5. A autoria exibida dentro dos registros não é a conta autenticada; a conta está no registro de alterações.
6. Um colaborador pode alterar o que ainda não foi aceito, inclusive remover vínculos e evidências declaradas: é o papel dele, com registro de quem fez.
7. Texto externo continua sendo dado: um agente que consuma o contexto precisa tratá-lo como não confiável.

## CI e segredos

O workflow continua sem segredos, com permissão de leitura e ações fixadas por SHA. Os testes usam apenas contas, chaves e padrões fictícios; os padrões de segredo dos testes são montados em partes.
