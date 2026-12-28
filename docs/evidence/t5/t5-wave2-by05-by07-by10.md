# T5-2 — Reavaliação de `BY-05`, `BY-07` e `BY-10`

- **Data:** 2026-12-27
- **Base:** `be798a869033c54d82ea5be300889685d2bb7332` (T4 homologada)
- **Código avaliado:** branch `t5/hermes-memory-sources` em `PedroPereira123/hermes-code`. O SHA final e o run de CI estão no [dossiê de homologação da T5](../../../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T5.md).
- **Pergunta:** a leitura de fontes externas (`BY-09`) abriu algum desses três contornos?

## `BY-05` — MCP externo (`T5-A5`)

**Resultado: controle mantido.** O inventário de ferramentas MCP do Hermes continua em `0`.

| Prova | Onde |
| --- | --- |
| Nenhuma ferramenta Hermes em `apps/server/src/mcp` | `hermesBy05.test.ts` |
| `mcp-client` recusado nas quatro operações novas, antes de qualquer leitura de arquivo | `hermesT5Sources.test.ts`, "refuses an MCP client and a session without the scope" |
| Nenhum método RPC de sync, import, push, publicação, Notion, GitHub ou MCP | `hermesT5Sources.test.ts`, "BY-05 has no way to sync…" |
| Diretório `apps/server/src/mcp/**` sem alteração | guarda de caminhos protegidos, job "Protected paths" da CI |

**Limite que permanece:** um servidor MCP configurado pelo usuário fora do Hermes continua fora do alcance do Hermes. A prova diz que o Hermes não oferece esse caminho, não que ele inexiste na máquina.

## `BY-07` — handoff nativo (`T5-A6`)

**Resultado: controle mantido.** Handoff sem manifesto continua não governado e não concede aceite.

| Prova | Onde |
| --- | --- |
| Handoff sem manifesto é avisado, não pode ser vinculado depois, e só um novo com checkpoint é governado | `HermesContinuity.integration.test.ts` (dois casos `BY-07`) |
| Uma fonte observada não muda execução, revisão, aprovação nem evidência | `hermesT5Sources.test.ts`, "BY-07 an observed source moves no…" |
| O ID de uma fonte não serve como manifesto de handoff | mesmo teste |

**Limite que permanece:** o T3 ainda permite o handoff nativo. O Hermes o mostra como não governado, mas não o impede.

## `BY-10` — ambiente e segredos (`T5-A7`)

**Resultado: controle mantido e reforçado.** A auditoria independente achou uma falha real aqui, e ela foi corrigida.

| Prova | Onde |
| --- | --- |
| Segredo sintético ausente de respostas, eventos, banco, WAL, backup, prévia e erros | `hermesT5Sources.test.ts`, "BY-10 keeps a synthetic secret out of…" |
| Arquivo com padrão de credencial fica fora, sem o hash, e só o nome do padrão é dito | `hermesSourceReader.test.ts` |
| Nome de arquivo com segredo, mesmo colado a `_`, é trocado por texto fixo e contado | `sources.test.ts`, `hermesSourceReader.test.ts` |
| Cofre sem marca sintética não é lido | `hermesSourceReader.test.ts`, sete variantes da marca |
| Nenhum conteúdo de arquivo é gravado: o registro não tem campo para ele | `sources.test.ts`, contrato `HermesSourceObservation` |

**Falha encontrada e corrigida (`B-01` da auditoria 1):** o detector usava limite de palavra, que não existe ao lado de `_`. Um nome como `ata_<token>.md` passava. O detector é o mesmo do briefing, então a correção vale também para T3 e T4.

**Limites que permanecem:**
- O detector conhece padrões. Ele reduz o risco e não prova ausência de segredo.
- Dados reais continuam bloqueados até `DA-05`. A marca sintética é uma parada deliberada, não uma verificação do conteúdo.
- O banco vivo e o WAL não são cifrados.

## `T5-A8` — redação antes de `applyImport`

**Obrigação futura** por `T5-D3`. Não foi exercitada, e nada aqui a declara cumprida. Ver [t5-r8-and-sync-deferral.md](t5-r8-and-sync-deferral.md).

## Escrita externa (`T5-D5`)

**Recusada.** Nenhum módulo do servidor Hermes tem cliente Notion, `fetch` ou importação de sync, e o leitor só usa funções de leitura de disco. Há teste para as duas afirmações.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
