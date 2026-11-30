---
id: HANDOFF-V021
title: Handoff para estabilização v0.2.1
type: handoff
related_documents: [INTEGRATION-V03, CP-HERMES-V03]
---

# Handoff para estabilização v0.2.1

Base da v0.3: `62598fd31ed89f66ff236a5ebf7ce9c1561dfad0`. Branch: `feature/v0.3-memory-branch-intelligence`.

A janela de conflito está nas alterações de menu, roteamento e servidor. Traga os provedores, telas, domínio de comparação e testes como módulos independentes. Adapte os pequenos pontos de chamada à versão estabilizada. Preserve as rotas antigas e a autoridade externa das Issues importadas.

Para retomar, leia [[INTEGRATION-V03]], rode `npm ci` e `npm test` em um worktree próprio e repita o percurso do vault documentado em [[ATLAS-MEMORY-V03]].
