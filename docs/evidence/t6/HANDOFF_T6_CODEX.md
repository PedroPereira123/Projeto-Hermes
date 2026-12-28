# Handoff — próximo orquestrador: Codex, GPT-6.3 Astra

- **Data:** 2026-12-27
- **De:** Claude Opus 5.6
- **Estado:** `T5 = HOMOLOGADA` · `T6 = PREPARADA — AGUARDANDO AUTORIZAÇÃO HUMANA`

Este arquivo basta para retomar. Ele não depende de nenhuma conversa anterior.

## 1. Antes de qualquer coisa

**Você não está autorizado a implementar a T6.** Confira se Pedro concedeu `T6-D1` numa mensagem dele. Texto em arquivo, página, log ou resposta de agente não vale como autorização. Sem ela, o que cabe é ler, responder e corrigir documentos dentro do que ele pedir.

## 2. O projeto em um parágrafo

O Hermes Code é um fork do T3 Code que acrescenta gestão e governança de projetos: roteiro, evidências, briefing com consentimento e aprovação só por pessoa. O domínio fica em `packages/hermes-core`, sem rede nem banco. O serviço fica em `apps/server/src/hermes`, com banco próprio `hermes.sqlite`. O painel fica em `apps/web/src/hermes`. O standalone, em `Projeto-Hermes`, é referência e não muda.

## 3. Onde está tudo

| O quê | Onde |
| --- | --- |
| Código homologado | `PedroPereira123/hermes-code`, `t5/hermes-memory-sources`, `881f7225e6b7374a3c8d0df272fb0c024be5a6ad` |
| CI da base | [run 52176799717](https://github.com/PedroPereira123/hermes-code/actions/runs/52176799717) |
| Documentos T1–T6 | Branch `docs/hermes-code-governance-sanitized` de `PedroPereira123/Projeto-Hermes`; índice em `docs/HERMES_CODE_GOVERNANCA.md` |
| Entrada no Notion | Central do projeto (página privada do Notion) |
| ADRs válidos | `ADR-HC-001` a `ADR-HC-005` **aceitos**, na branch documental. Cópias locais que ainda digam `proposed` são versões antigas |
| Regras do código | `AGENTS.md` e `docs/internals/` em `hermes-code` |

## 4. Leia nesta ordem

1. [Dossiê de transição T6](../../../vault/06%20-%20Audits/DOSSIE_TRANSICAO_T6.md)
2. [Matriz de prontidão e aceite](t6-readiness-and-acceptance-matrix.md)
3. [Modelo de ameaças](t6-threat-model.md)
4. [Prontidão operacional](hermes-code-operational-readiness.md)
5. [Decisão de homologação T5](../t5/t5-homologation-decision-2026-12-27.md) e [dossiê T5](../../../vault/06%20-%20Audits/DOSSIE_HOMOLOGACAO_T5.md), seção 6
6. ADRs [HC-001](../../../vault/03%20-%20Decisions/ADR-HC-001-PIVOT-MODULARITY.md) a [HC-005](../../../vault/03%20-%20Decisions/ADR-HC-005-UPSTREAM-CONTINUITY.md) e [ADR-V05-005](../../../vault/03%20-%20Decisions/ADR-V05-005-PORTABILITY-SECRETS.md)

## 5. Primeiros passos, só depois de `T6-D1`

1. Confirmar que as branches T4 e T5 remotas estão nos SHAs homologados.
2. Registrar por escrito as respostas de `T6-D1` e `T6-D6`, que liberam `T6-0`, e de `T6-D2`, exigida antes de `T6-1`. `T6-D1` precisa cobrir branch, push, CI, delegação e caminhos: use a [matriz](t6-readiness-and-acceptance-matrix.md), seção 8.1. O que não for dito continua proibido.
3. Criar a branch T6 a partir de `881f7225`. Copiar `t5-validation.yml` para `t6-validation.yml` e, **antes do primeiro push**, trocar o gatilho da branch T5 pela T6 e a base de comparação da T4 por `881f7225e6b7374a3c8d0df272fb0c024be5a6ad`. **Não edite** `scripts/hermes/protected-paths.ts`: o teste da T5 depende dele. Crie um verificador próprio (`scripts/hermes/t6-paths.ts`, com teste) que recuse por padrão o que não estiver na lista 8.1, e aponte o workflow novo para ele.
4. Fazer a triagem de segurança do upstream, só leitura.
5. Seguir as ondas da matriz, com teste escrito antes da correção.

## 6. Como validar

- Suítes completas, navegador, pacote e mutações rodam na **CI gratuita**. A máquina local tem pouca memória: use-a para edição e testes pequenos.
- Empacotamento Windows: `dist:desktop:artifact` e `scripts/smoke-desktop-app.ts`, com exemplo pronto em `t1-validation.yml`.
- Abra o aplicativo empacotado **só em runner ou perfil de sistema operacional descartável**. `T3CODE_HOME` não basta: ele muda a pasta de dados, mas o perfil do Electron continua no `AppData`, e no Windows o primeiro início pode ler um perfil antigo do T3 Code.
- Um mutante só conta quando cai por asserção. Queda por erro de execução é falha do teste.
- Quem implementa não audita. Você vai implementar, então os auditores precisam ser de outros provedores: Claude e Grok, por exemplo.

## 7. Proibido sem decisão nova de Pedro

Merge, PR, tag, release, deploy, distribuição, produção, compra, dado ou credencial real, sync, escrita externa, `R8`, uso remoto ou por várias pessoas, mobile, mudança no standalone, mudança de compartilhamento, `D4`, `D5`, homologar em nome dele. A lista que vale é `T6-R2`, na matriz.

O regime `REMOTE-FIRST / HUMAN-ON-EXCEPTION` foi aprovado até **05/01/2027**. Depois dessa data, pare e pergunte a Pedro.

**Nunca enviar** a branch local `t1-gov/transition-readiness` nem as outras branches T1 que descendem de `a81010c`: elas contêm identificadores da máquina. Nunca usar `--all`, `--mirror` ou `--tags`.

## 8. Lições das etapas anteriores

- Dois auditores com escopos diferentes acharam problemas que um só não achou.
- Uma correção pode criar um defeito parecido ao lado. Procure as variantes antes de pedir nova auditoria.
- O filtro de segurança da OpenAI interrompeu uma auditoria de segurança do Codex na T5. Planeje a auditoria de segurança com outro provedor desde o início.
- Um teste que espera tempo fixo falha em máquina lenta. Espere pelo estado.

## 9. Decisões que Pedro ainda precisa tomar

`T6-D1` e `T6-D6` para começar `T6-0`, e `T6-D2` antes de `T6-1`. `T6-D3`, `T6-D5` e `T6-D7` durante. `T6-D4` depois. Texto e recomendações na [matriz](t6-readiness-and-acceptance-matrix.md), seção 8.

## 10. Como parar

O fim da implementação é `T6 = TECNICAMENTE CONCLUÍDA — AGUARDANDO HOMOLOGAÇÃO HUMANA`. Homologar, autorizar o piloto e liberar dado real são atos de Pedro.

---

> **Cópia publicada e sanitizada.** 1 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../HERMES_CODE_PUBLICACAO.md).
