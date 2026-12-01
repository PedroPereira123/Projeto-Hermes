---
id: ADR-V04-008
title: Backup por VACUUM INTO e restauração com o servidor parado
type: architectural-decision
status: accepted
authors: [claude]
created: 2026-11-30
related_documents: [ADR-V04-001, ADR-V04-004]
---

# Backup e recuperação

## Problema

Com o banco como cópia principal, uma migração ou importação errada não pode ser irreversível.

## Alternativas

Copiar o arquivo com o servidor em uso pode gerar cópia inconsistente. Replicação externa exige serviço e custo.

## Decisão

- Cópia consistente com `VACUUM INTO` antes de migrar o esquema, antes de substituir projetos ou o estado e sob demanda (`npm run hermes -- backup`).
- Cada cópia é conferida com `PRAGMA integrity_check`.
- Restauração com o servidor parado: `npm run hermes -- restore <arquivo>` confere a cópia e guarda o banco atual antes.
- A exportação JSON continua disponível, limitada aos projetos que o usuário pode ler.
- Esquema com migrações numeradas (`PRAGMA user_version`), cada uma em transação; banco de versão mais nova é recusado.

## Consequências

As cópias ficam **na mesma máquina**, sem criptografia e sem expurgo automático. Contra perda do disco, o operador precisa de uma cópia externa.
