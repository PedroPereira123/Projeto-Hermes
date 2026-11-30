---
id: INTEGRATION-V03
title: Integração controlada com a v0.2.1
type: integration-plan
---

# Integração controlada com a v0.2.1

1. Crie um worktree de integração a partir da versão estabilizada e registre o hash dela.
2. Compare separadamente a estabilização e a v0.3 com a base `62598fd31ed89f66ff236a5ebf7ce9c1561dfad0`.
3. Integre primeiro `server/memory/`, `server/git/`, `dist/features/v03/`, `dist/domain/branch-memory.mjs`, os testes e o vault. A nova dependência é `yaml`, fixada no lockfile. Reconcilie scripts e dependências da v0.2.1 no manifesto e gere um lockfile único.
4. Mescle manualmente a importação das rotas e o uso da sessão em `server/app.mjs` e `server/index.mjs`. Preserve a validação da integração GitHub. Reaplique menu, rotas e pontos de montagem de `dist/app.mjs` e `dist/index.html` sobre a casca estabilizada.
5. Confira a relação de Issues pelo par repositório/número ou Node ID. O vínculo do vault tem uma chave própria de armazenamento no navegador. A versão 0.2 permanece compatível sem migração do estado operacional.
6. Rode `npm ci`, `npm test` e a suíte de navegador que existir na v0.2.1. Percorra importação, reconciliação, aprovação, recarga, tema, menu móvel, sessão local, associação, revisão histórica, comparação, exportação e o caso de acesso recusado.
7. Registre resultados e diferenças abertas, peça revisão independente e decida a incorporação da branch separadamente.

O push da branch não implica integração. A v0.3.0 depende da junção com a estabilização e dos testes conjuntos.
