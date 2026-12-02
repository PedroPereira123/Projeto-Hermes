---
id: CLOSE-V05-B1
title: "Encerramento formal do B1 e G1 parcial: núcleo (homologação pós-merge)"
type: audit
status: active
related_documents: [PLAN-V05, PLAN-V05-B1, CP-V05-B1, ACCEPT-V05, HOMOLOG-V05, ADR-V05-001]
authors: [claude]
created: 2026-12-02
---

# Encerramento formal do B1 e G1 parcial: núcleo

**Resumo executivo.** O PR #13 foi integrado pelo proprietário e o código integrado é, byte a byte, o candidato que a auditoria independente aprovou. A regressão, o navegador, o smoke e o CI pós-merge confirmam. O B1 está **encerrado** e o **G1 parcial: núcleo** está **aprovado**. O **G1 integral não está aprovado** e **nenhuma credencial real de agente foi habilitada**.

## 1. Identidade do código integrado

| Item | Valor |
|---|---|
| Merge do PR #13 | `5bfad906473f84ca1fe28c73211b64c2706d6c58`, feito por `PedroPereira123` em 2026-12-02T10:28:17Z |
| Pais do merge | `7d3bc86` (main anterior, G0) e `e8ace83` (candidato auditado) |
| Árvore do merge | `eae9bd6d951c524b7fd3c53ad5ddcaff9b5f6b11` |
| Árvore de `e8ace83` | `eae9bd6d951c524b7fd3c53ad5ddcaff9b5f6b11` (**idêntica**) |
| `git diff e8ace83 5bfad90` | vazio |

Conclusão: o que entrou na `main` é exatamente o candidato auditado `e8ace83`. Nenhuma alteração além do commit de merge.

A `main` local foi criada rastreando `origin/main` e está em `5bfad90` (avanço direto, sem commit local; o repositório estava sem alterações pendentes e a branch da sessão ficou intocada).

## 2. Homologação pós-merge

| Verificação | Resultado | Ambiente |
|---|---|---|
| CI pós-merge, run [46861503252](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46861503252), push em `5bfad90` | **success**: Node 22.13, 24 e 26 em Linux; Node 22.13 e 24 em Windows; navegador e smoke em Chrome. O job de mutações é `skipped` por desenho (roda só em Pull Request) | GitHub Actions |
| CI do PR, run [46798201309](https://github.com/PedroPereira123/Projeto-Hermes/actions/runs/46798201309), em `e8ace83` | **7/7 jobs aprovados**, incluindo a campanha integral de mutações. Vale para a `main` porque a árvore é idêntica | GitHub Actions |
| `npm test` em `5bfad90` | **560/560**, 0 falhas, 0 cancelados, 0 pulados | Linux, Node 22.23.5 |
| `npm run test:browser` | **37/37** | Linux, Chrome (`ATLAS_BROWSER=chrome`) |
| `scripts/v03-browser-smoke.mjs` | **aprovado**, saída 0 | Linux, Chrome, histórico completo |

Limitações honestas:
- Local: Linux, Node 22.23.5. Windows e Node 24/26 aparecem só no CI.
- O primeiro smoke falhou por checkout raso (precisa do histórico, como o CI faz com `fetch-depth: 0`); após `git fetch --unshallow` passou. Não é defeito do código.
- A campanha de mutações não foi repetida na `main`: a evidência é a do PR, sobre árvore idêntica.

## 3. Parecer independente final

Publicado na branch `audit/v0.5-g1-core-b1-closure` (`9db0d01`): `vault/06 - Audits/INDEPENDENT_B1_CLOSURE_V05.md`, com evidências em `docs/evidence/independent-b1-closure/`. Parecer: **APTO COM RESSALVAS para G1 parcial: núcleo**, com recomendação de integrar o PR #13 no SHA `e8ace83`. F-01a, F-01b e F-02a encerrados no escopo da DA-V05-B1-02.

**Incorporação (D-B2-8, aprovada em 2026-12-02):** o parecer e suas evidências foram copiados para este PR documental **sem edição**, byte a byte a partir de `9db0d01` (`git diff` vazio contra a branch de auditoria): `vault/06 - Audits/INDEPENDENT_B1_CLOSURE_V05.md`, `vault/10 - Checkpoints/INDEPENDENT_B1_CLOSURE_CHECKPOINT_V05.md` e `docs/evidence/independent-b1-closure/`. O `contratos-finais.test.mjs` fica fora do `npm test`: um de seus cinco contratos reproduz de propósito a ressalva aceita (pasta vazia).

## 4. Ressalvas

| Ressalva | Classe | Situação |
|---|---|---|
| Falha de restauração com pasta de destino inexistente deixa **pasta vazia** (banco e auxiliares intactos) | Não bloqueante | **Aceita expressamente pelo proprietário em 2026-12-02** (constante do parecer). Registrada aqui. Limpar a pasta recém-criada ou documentar o efeito pode ser feito depois (B2, junto do backup) |
| CLI: relatório estruturado para falhas de inspeção, texto simples para recusa por auxiliar no destino e erros de instalação | Não bloqueante, interface | Uniformização como melhoria (B2) |
| Exclusão operacional servidor × CLI (banco ativo) | **Dependente do B2** | Tratada pela trava de instância escritora (RF-01). Até lá, o operador para o servidor |
| REM-004 (falha intermitente de primeiro acesso) | Aberto | D14 exige resolução ou aceite formal |

## 5. Decisão: B1 encerrado e G1 parcial: núcleo aprovado

Condições verificadas nesta homologação:

1. Identidade do integrado com `e8ace83`: **confirmada** (árvores idênticas).
2. `main` local atualizada por avanço direto, sem perder alterações locais: **confirmada**.
3. CI integral: **confirmado** (PR 7/7; pós-merge 6/6 com mutações dispensadas por desenho).
4. Regressão 560/560, navegador 37/37, smoke: **confirmados**.
5. Parecer independente final **publicado**: confirmado (branch de auditoria).
6. Ressalva da pasta vazia **aceita** pelo proprietário e registrada.

Por instrução expressa do proprietário, com as seis condições confirmadas: **B1 encerrado; G1 parcial: núcleo aprovado em 2026-12-02**. R-01 e R-03 fechados com teste; R-13 no modelo atual (ver E4).

### O que o G1 parcial NÃO é

- **G1 integral: não aprovado.** Os itens 2, 3, 4, 5, 6 e 7 do G1 têm parte comprovável só com B2/B3: propriedade por credencial e identidade persistida; rotas `agents/v1` e o teste negativo de `changes`/estado integral; completude e mutações das coleções e regras novas; R-13 com credencial real. Ver [[PLAN-V05-B1]], E4.
- **Credenciais reais de agentes: não habilitadas.** Continuam proibidas até o G1 integral. O B2 só emite credenciais de sandbox (instância com `ATLAS_DATA_DIR` isolado e dados sintéticos).
- Não há dados reais (G3), exposição remota nem escrita do Hermes em GitHub ou Notion.
