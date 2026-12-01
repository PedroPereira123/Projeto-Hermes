---
id: ADR-V04-006
title: Implantação local; acesso remoto adiado
type: architectural-decision
status: accepted
authors: [claude]
created: 2026-11-30
related_documents: [ADR-V04-002, ADR-V04-005]
---

# Implantação local; acesso remoto adiado

## Problema

A persistência central permite pensar em vários dispositivos, mas o sistema não foi homologado para exposição.

## Alternativas

Permitir escuta na rede local exigiria TLS, cookie `Secure` e revisão independente, que não existem. Hospedar gera custo e infraestrutura externa, não autorizados.

## Decisão

O servidor continua restrito ao endereço local quando persistência, memória, ponte ou GitHub real estão ativos. Não há opção para escutar na rede. A demonstração estática e o modo `ATLAS_PERSISTENCE=off` permanecem com `localStorage`.

## Consequências

Celular e outros computadores **não** acessam o Hermes nesta versão. Faltam TLS, endurecimento, revisão independente e autorização.
