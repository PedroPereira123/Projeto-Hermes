---
id: ADR-HC-005
title: "Upstream, paridade, manutenção e continuidade"
type: architectural-decision
status: accepted
previous_status: proposed
accepted_at: 2026-12-25
accepted_by: Pedro (Ordem Executiva T2, D1)
direction_approved_at: 2026-12-24
direction_approved_by: Pedro (Plano de Transição v0.2, D-HC05)
related_documents: [ADR-HC-001, ADR-HC-003, ADR-V04-009, AUDIT-ARCH-HERMES-T3]
authors: [claude]
created: 2026-12-24
---

# ADR-HC-005 · Upstream, paridade, manutenção e continuidade

> **Aceito em 2026-12-25 (Ordem Executiva T2, D1).** Confirmadas a estratégia de continuidade com T3 Code, fronteiras modulares, paridade verificável, isolamento de alterações e proibição de modificações indiscriminadas em componentes upstream. Registro completo em `docs/evidence/t1-gov/t2-executive-authorization-2026-12-25.md`.

- **Estado:** aceito (o texto original abaixo é preservado como histórico).

## Contexto

O upstream muda muito depressa: nos 30 dias até a referência houve 9.725 commits em first-parent. A baseline é `40c2f88`; a `main` do fork estava 41 commits à frente, sem código próprio do Hermes. O T3 é MIT, com marca protegida. A T1 está aberta por falhas no Windows e inspeção visual.

> **Nota de reconciliação T1-GOV (2026-12-25):** A frase acima ("A T1 está aberta...") é anterior ao aceite formal. A T1 foi homologada em 2026-12-25 no código `b7bcf3bfe49a65ffe81bc584407fe367c1a036b2` e no dossiê `38a5eff5b07f7bcb814a58d28287013e4eb61a2c` (CI Run `51794547435`, 11/11 `success`; auditoria Grok 4.7 `APTO COM RESSALVAS`, 0 bloqueantes; 12/12 critérios do §11). Topologia de remotes verificada em `<HERMES_T13_ROOT>/repo`: `origin` aponta para o clone local da baseline `40c2f88e9d`, `github` aponta para `https://github.com/PedroPereira123/hermes-code.git`, e `upstream` aponta para `https://github.com/pingdotgg/t3code.git` com push `DISABLED`. O estado deste ADR permanece `proposed` até aceite formal de Pedro.

## Decisão

### Baseline e integração

1. `hermes/t1-baseline` fica fixa em `40c2f88e9d3b7fdb0d60d64d1825a09b99f99009` até decisão.
2. Remotos `origin` e `upstream` explícitos; `main` é o produto; atualização em `integration/upstream/AAAA-MM-DD`, isolada. Sem rebase público destrutivo.
3. Cadência **proposta**: busca e comparação semanal; tentativa quinzenal ou após release relevante. Não há agendamento nem atualização automática.
4. Não alterar `orchestration-v2`, drivers globais, OAuth ou migrações do upstream sem ADR. Preferir núcleo, adaptadores, contratos, RPC e interface de Gestão.
5. Uma vertical por vez; PRs pequenos por coesão.

### Paridade

6. Categorias: **PRES** preservado e comprovado; **CORR** defeito reproduzido e corrigido; **EVOL** mudança deliberada; **DESC** descontinuado mediante ADR; **PEND** sem prova ou decisão. No relatório de auditoria, P, F, E e X correspondem a PRES, CORR, EVOL e DESC.
7. A matriz vigente é a da seção 7 do Plano v0.2. Hoje não há item em CORR.
8. Desktop e web primeiro. O upstream exige paridade em todos os clientes; o fork registra essa exceção e não presume suporte móvel.

### Manutenção e continuidade

9. Toolchain do T3 (Node 26.15.1, pnpm 12.26.0); o standalone mantém `>=22.13`. Padrões do EQF sobre as ferramentas já existentes, sem duplicá-las.
10. Verificações completas em CI remoto; no notebook, só edição e testes leves.
11. Resultados: PASS, FAIL, NOT_RUN ou BLOCKED. Sem suprimir testes nem enfraquecer regras.
12. Licença MIT e avisos preservados; marca própria e indicação de produto não oficial antes de distribuir. Nenhuma release autorizada.
13. **Suspender expansão** com P0 sem controle, incidente de dados, regressão crítica ou integração reiteradamente inviável. Pedro decide retomar, adotar processo auxiliar ou biblioteca, ou voltar ao standalone.
14. Abandono só por ADR e tag final, preservando código, dados e histórico.

Sinais de revisão, **indicativos e a calibrar**, nunca gatilho automático: integração acima de 14 dias; 40 ou 80 arquivos em conflito; 25% do esforço em merges; 30 dias sem T1; 120 dias sem vertical; revisão aos 90 dias.

## Justificativa

Baseline fixa torna o resultado reproduzível. Diferença pequena e localizada é o principal controle do custo. Sinais explícitos evitam insistir por inércia.

## Alternativas

| Alternativa | Situação |
| --- | --- |
| Acompanhar a `main` do upstream continuamente | recusada: baseline instável |
| Congelar o fork | recusada: perde correções, inclusive de segurança |
| Atualização seletiva por cherry-pick | exceção analisada caso a caso |
| Processo auxiliar, biblioteca ou standalone | rotas de saída |

## Consequências

- O fork fica atrás do upstream entre integrações.
- Correções de segurança do upstream precisam de avaliação prioritária.
- A matriz e os testes de equivalência são mantidos como artefatos.

## Riscos

| Risco | Tratamento |
| --- | --- |
| Conflito em autenticação ou persistência | peso maior que contagem de arquivos; revisão dirigida |
| Falhas no Windows (165 relatadas pelo responsável da T1, causas não separadas) | diagnóstico diferencial T1.1; nenhum bloqueio crítico aceito sem caracterização |
| Mudança de arquivo ou esquema do banco no upstream | banco separado (ADR-HC-003) e ensaio HC3-E10 |
| Divergência silenciosa da semântica Hermes | suíte de referência em cada integração |

## Critérios de validação

1. T1 aceita: SHA exato, perfil isolado, Windows caracterizado, inspeção visual, ressalvas documentadas, aceite de Pedro.
2. Uma atualização controlada do upstream executada, com conflitos, tempo e CI registrados.
3. Cada linha da matriz com evidência de saída.
4. Lista dos pontos tocados no upstream, atualizada a cada vertical.
5. Procedimento de suspensão e de retorno descrito.

## Relação com decisões anteriores

| Decisão | Efeito |
| --- | --- |
| ADR-V04-009 (Node `>=22.13`) | mantido no standalone; o fork segue o toolchain do T3 |
| Plano v0.1, disciplina de manutenção do fork | detalhada aqui |
| ADR-GIT-001 | sem mudança |

Nenhum ADR anterior é substituído.

## Histórico de estado

| Data | Estado | Registro |
| --- | --- | --- |
| 2026-12-24 | proposed | Formalizado a partir do Plano v0.2 e da auditoria |
| 2026-12-25 | accepted | Aceito formalmente por Pedro na Ordem Executiva T2 (`D1`), preservando a estratégia de continuidade com T3 Code, fronteiras modulares, paridade verificável, isolamento de alterações e ausência de modificações indiscriminadas em componentes upstream. |

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
