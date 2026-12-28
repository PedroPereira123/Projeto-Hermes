---
id: ADR-HC-003
title: "Persistência, portabilidade e recuperação"
type: architectural-decision
status: accepted
previous_status: proposed
ratification: ratified
accepted_at: 2026-12-25
accepted_by: Pedro (Ordem Executiva T2 — Ratificação Estratégia C)
direction_approved_at: 2026-12-24
direction_approved_by: Pedro (Plano de Transição v0.2, D-HC03, condicional)
supersedes_in_part: [ADR-V05-005]
related_documents: [ADR-V04-001, ADR-V04-008, ADR-HC-002, ADR-V05-005, AUDIT-ARCH-HERMES-T3]
authors: [claude]
created: 2026-12-24
---

# ADR-HC-003 · Persistência, portabilidade e recuperação

> **Ratificação formal (2026-12-25):** Pedro **RATIFICOU** a **Estratégia C** (`hermes.sqlite` separado, com migrador próprio e isolamento total de `statev2.sqlite`) pela Ordem Executiva T2 de Implementação Autônoma, após a conclusão dos ensaios `HC3-E1..E10` (Etapa 0, SHA `4beb017808acefe7fe704ac5ffdec88ae961198f`, CI Run `51824856308` 5/5 `success`, Partes A e B `10/10 PASS` em `ubuntu-latest` e `windows-2025`, `HC3-E10b` real `181 -> 182`, `HC3-E7` cruzado bidirecional) e da auditoria adversarial independente de Grok 4.7 (`APTO COM RESSALVAS`, `0` bloqueantes, `8` não bloqueantes `NB-01..NB-08`; ver `docs/evidence/t1-gov/t2-stage0-hc3-decision-dossier.md`). A ratificação desbloqueia `D3` e as Ondas 1–4, **não** equivale à homologação final da T2 e mantém obrigatórias na Onda 3 as ressalvas `NB-01..NB-04` e `NB-07`, além da higiene de CI `NB-05`.
>
> **Registro histórico preservado:** **Não ratificar antes dos ensaios.** A estratégia C é a direção preferencial, aprovada com condição. Nenhum ensaio foi executado.

## Contexto

O T3 usa SQLite (`statev2.sqlite`) com uma sequência única de migrações. O migrador aplica apenas IDs acima do último registrado, e o T3 recusa histórico desconhecido (verificado estaticamente; não reproduzido). Acrescentar migrações Hermes nessa sequência colidiria com o upstream.

## Decisão (condicional)

1. **Banco Hermes separado,** com migrador e controle de versão próprios (nome candidato `hermes.sqlite`). Guarda projetos, nós, dependências, vínculos, evidências, decisões e eventos.
2. `statev2.sqlite` é só do T3. O Hermes **não escreve** em tabelas do T3, não cria chaves estrangeiras cruzadas e não altera `migrationEntries`.
3. **Transação local** grava estado e evento juntos. A integração com o T3 é reconciliável, nunca tratada como atômica.
4. **Vínculos** são referências `(ambiente, identificador externo, proveniência)`. Distinguir **órfão** (não existe mais) de **indisponível** (não foi possível consultar). A segunda não apaga nem rebaixa o vínculo. Nenhuma das duas bloqueia o projeto gerencial; só as operações que dependem daquele vínculo.
5. **Versão mais nova é recusada** sem escrita. Arquivo, local e posse (trava de escritor único) são definidos pelo Hermes, pois nada é herdado do T3.
6. **Backup e restauração** independentes: cópia consistente, verificação de integridade e de versão, banco parado na restauração, cópia do estado anterior, relatório de órfãos e reconciliação repetível sem duplicação.
7. **Idempotência após restauração:** a cópia antiga perde chaves recentes. Pedido antigo sem linhagem ou autoridade válida é rejeitado (R2-D).
8. **Portabilidade** por transferência controlada ou exportação e importação, com IDs estáveis e sem caminho absoluto como identidade. Não sincronizar banco aberto ou WAL por Drive ou Syncthing. Sem múltiplos escritores.
9. **Importador** do standalone, se houver: prévia obrigatória, mapa de IDs, contagens, quarentena, repetição sem duplicar, origem preservada.
10. **Cifragem** dos dados reais do piloto e dos backups continua obrigatória (DA-05) antes de qualquer dado real.

## Justificativa

Autonomia de backup, migração, reversão, portabilidade e isolamento de falhas têm prioridade estratégica. Evita a colisão de migrações e permite que o T3 original continue abrindo seu banco (hipótese a ensaiar).

## Alternativas

| Estratégia | Avaliação |
| --- | --- |
| **A.** Migrações na sequência do T3 | rejeitada: colisão e banco incompatível; deslocar a numeração piora |
| **B.** Mesmo banco, migrador e tabela de controle próprios | **alternativa de retorno:** tem atomicidade com o T3; acopla restauração e falhas e depende da inicialização do T3 |
| **C.** Banco separado | preferida, condicionada |

## Consequências

- Sem atomicidade entre bancos: o projeto ou a thread podem sumir entre a consulta e a gravação.
- Dois arquivos para copiar e restaurar, com reconciliação obrigatória.
- Código próprio para migração, trava, recusa de versão e diagnóstico.
- O domínio depende de uma interface de repositório, o que permite voltar a B.

## Riscos

| Risco | Tratamento |
| --- | --- |
| Órfãos e referências enganosas | vínculo tolerante a ausência; reconciliação; relatório |
| Reconciliação custosa ou insuficiente | critério de retorno a B |
| Restauração reabre aceite ou aceita pedido antigo | ensaio de repetição; revalidação |
| Perda da frase de cifragem | procedimento de guarda definido pelo proprietário |
| Ganho de portabilidade não se confirmar em duas máquinas | ensaio HC3-E7 |

## Critérios de validação: ensaios

Unificam os E1 a E7 do relatório de auditoria (seções 10.3 e 11.2) com os E-P01 a E-P06 do Plano v0.2. Banco sintético, cópia descartável, SHA fixo, sem tocar a baseline nem perfis vivos. **Exigem autorização específica** e não devem rodar de forma pesada no notebook.

| Ensaio | Origem | Passa se | Resultado |
| --- | --- | --- | --- |
| HC3-E1 · migrador e inicialização | E1 | o módulo sobe sem alterar `migrationEntries`; o toque no upstream é medido | PASS (Run 51824856308) |
| HC3-E2 · falha injetada em migração | E2, E-P01 | o T3 segue funcionando; há reversão ou recusa segura; reexecução idempotente; Hermes indisponível de forma explícita | PASS (Run 51824856308) |
| HC3-E3 · versão mais nova | E3 | recusa sem escrita | PASS (Run 51824856308) |
| HC3-E4 · T3 original no mesmo diretório | E4 | abre normalmente e ignora o arquivo Hermes | PASS (Run 51824856308) |
| HC3-E5 · exclusão ou indisponibilidade concorrente | E5, E-P02 | órfão detectado; projeto íntegro e editável; nenhuma conclusão automática | PASS (Run 51824856308) |
| HC3-E6 · backup e restauração independentes | E6, E-P03 | integridade e versão conferidas; T3 intocado; referências, omissões e contagens reconciliadas; pedido antigo rejeitado | PASS (Run 51824856308) |
| HC3-E7 · portabilidade e reversibilidade | E6, E-P05 | cópia autorizada em outro ambiente com IDs estáveis; origem preservada; desativar o Hermes não derruba o T3 | PASS (Run 51824856308) |
| HC3-E8 · eventos e quedas | E-P04 | retomada por sequência; repetição, atraso, desordem e reinício sem duplicar evidência nem avançar aceite (com eventos sintéticos) | PASS (Run 51824856308) |
| HC3-E9 · custo e concorrência | E-P06 | memória, latência, disco e bloqueio medidos; sem corrupção; comparar com B se necessário | PASS (Run 51824856308) |
| HC3-E10 · atualização do upstream | E7 | sem colisão e sem alteração no banco Hermes | PASS (Run 51824856308) |

**Entregáveis:** comandos, ambiente, SHA, logs sem dados sensíveis, PASS/FAIL/NOT_RUN/BLOCKED, medições e recomendação B ou C.

**Ratificação:** todos os ensaios aprovados (dispensa só com aceite explícito do risco), revisão independente e aprovação de Pedro. Se uma garantia falhar, corrigir a proposta ou reavaliar B.

## Relação com decisões anteriores

| Decisão | Efeito proposto, só após a ratificação |
| --- | --- |
| Plano v0.1, "migrations aditivas na infraestrutura nativa" | substituído |
| ADR-V05-005, item 1 (modo portátil em SSD) | substituído no Hermes Code por transferência controlada; trava de escritor mantida |
| ADR-V05-005, item 3 (cifragem, DA-05) | **mantido** |
| ADR-V05-005, itens 2 e 4 (DPAPI do agente, chave da ponte) | sem objeto no MVP |
| ADR-V04-001 (SQLite atrás de um módulo) | princípio mantido |
| ADR-V04-004 (migração com prévia) | princípios mantidos para o importador |
| ADR-V04-008 e DA-V05-B1-02 (cópia consistente, banco parado) | mantidos para o banco Hermes |
| ADR-V04-003 (concorrência) | revisão e idempotência mantidas; envio genérico de diferenças não portado |

No standalone, todas essas decisões continuam como estão.

## Histórico de estado

| Data | Estado | Registro |
| --- | --- | --- |
| 2026-12-24 | proposed (ratificação bloqueada) | Formalizado a partir do Plano v0.2 e da auditoria |
| 2026-12-25 | accepted (ratified) | Estratégia C ratificada formalmente por Pedro (Ordem Executiva T2) com base no Run `51824856308` (`4beb017808`, 10/10 Partes A e B em Ubuntu e Windows 2025, `E10b`, `E7` cruzado) e parecer adversarial independente Grok 4.7 (`APTO COM RESSALVAS`, 0 bloqueantes, 8 não bloqueantes). Ressalvas obrigatórias carregadas para Onda 3: `NB-01..NB-04` e `NB-07`; higiene CI: `NB-05`. Substituição parcial registrada em `ADR-V05-005` (exclusivo Hermes Code; standalone preservado). |

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
