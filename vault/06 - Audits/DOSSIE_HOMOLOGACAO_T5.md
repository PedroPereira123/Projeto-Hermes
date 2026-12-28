---
id: DOSSIE-HOMOLOGACAO-T5
title: "Dossiê de Homologação T5 — Hermes Code"
type: audit
status: final-reviewed
gate_status: HOMOLOGADA
homologation_date: 2026-12-27
homologation_authority: Pedro
created: 2026-12-27
updated: 2026-12-27
baseline_sha: be798a869033c54d82ea5be300889685d2bb7332
t5_candidate_sha: 881f7225e6b7374a3c8d0df272fb0c024be5a6ad
ci_run_id: "52176799717"
audit_verdict: APTO_0_BLOCKERS_0_NON_BLOCKERS
related_documents: [DOSSIE-HOMOLOGACAO-T4, DOSSIE-TRANSICAO-T5, DOSSIE-TRANSICAO-T6]
authors: [claude-opus-5-6, gpt-6.3-astra, grok-4.7]
---

# Dossiê de Homologação T5 — Hermes Code

27/12/2026 · **`T5 = HOMOLOGADA`** por Pedro ([decisão](../../docs/evidence/t5/t5-homologation-decision-2026-12-27.md))

A conclusão vale para o escopo autorizado em `T5-D1`: leitura sintética de fontes externas (`BY-09`) e reavaliação de `BY-05`, `BY-07` e `BY-10`. `R8`, sincronização e escrita externa **não** foram entregues. As seções 1 a 7 são as que Pedro avaliou; a seção 8 registra o resultado.

## 1. Candidato

| Campo | Valor |
| --- | --- |
| Repositório | `PedroPereira123/hermes-code` (público) |
| Branch | `t5/hermes-memory-sources` |
| SHA | `881f7225e6b7374a3c8d0df272fb0c024be5a6ad` |
| Base (T4 homologada, intocada) | `be798a869033c54d82ea5be300889685d2bb7332` |
| Diferença | 6 commits, 57 arquivos, +6527 −94 |
| Migração | V6, só acrescenta duas tabelas. V1–V5 literais. Checksum V6 `166e766cd52e87b8bdfea4115c67c79cf7bd210cb573b78c70c84b4e3695ec29` |
| Caminhos protegidos | `PASS`: 57 arquivos conferidos, 0 recusados |
| PR, merge, tag, release | nenhum |

| Commit | Conteúdo | CI |
| --- | --- | --- |
| `5a78b3cc76ec298ad9bbaaf558610372bf802240` | Fundação e leitura `BY-09` | [52161397586](https://github.com/PedroPereira123/hermes-code/actions/runs/52161397586) falhou |
| `90aca2d3ad554351789206d70f58eb5cd6ee2446` | Painel e correções da auditoria 1 | [52167885596](https://github.com/PedroPereira123/hermes-code/actions/runs/52167885596) falhou |
| `8c3c938d1382a485dec3eaf49fcb1703c335ff16` | Correções da auditoria 2 | [52169797212](https://github.com/PedroPereira123/hermes-code/actions/runs/52169797212) falhou |
| `232757cd241f703eacfc59deb071c8f550e406ca` | Leituras preservadas na restauração; motivos corretos | [52173269213](https://github.com/PedroPereira123/hermes-code/actions/runs/52173269213) falhou |
| `734070d40818aba2893bd88a6738b0df79293a14` | Falha de disco passageira | [52175172123](https://github.com/PedroPereira123/hermes-code/actions/runs/52175172123) passou |
| `881f7225e6b7374a3c8d0df272fb0c024be5a6ad` | Escopo legível no evento | [52176799717](https://github.com/PedroPereira123/hermes-code/actions/runs/52176799717) **passou** |

## 2. O que foi entregue

- **Fontes de memória externas (`BY-09`).** Uma pessoa autoriza um cofre e caminhos. "Verificar agora" registra caminho, SHA-256, tamanho e data de cada arquivo Markdown, ou o motivo de cada omissão. O conteúdo nunca é copiado.
- **Leituras imutáveis.** Cada verificação é um registro novo, ligado à anterior. Uma restauração não apaga leituras que um evento cita.
- **Briefing.** Fontes autorizadas entram como referência a consultar na origem. Tudo o que não é servido aparece como omissão declarada.
- **Painel** na aba Contexto, em 11 idiomas: autorizar, verificar, ver a leitura anterior e revogar.
- **Autorização.** Default Deny nas coleções e campos novos. `mcp-client` recusado. Fonte revogada não volta, nem por restauração de backup.
- **Parada deliberada.** Só cofres com a marca `.hermes-synthetic.json`, dentro da pasta que o operador configurou, podem ser lidos.
- **Detector de segredos** corrigido para tokens colados a `_` ou a um dígito. O detector é compartilhado, então a correção alcança também o briefing de T3 e T4.

Página de decisão: [`docs/internals/19_hermes-outside-sources.md`](https://github.com/PedroPereira123/hermes-code/blob/881f7225e6b7374a3c8d0df272fb0c024be5a6ad/docs/internals/19_hermes-outside-sources.md).

## 3. Matriz de aceite

| ID | Resultado | Evidência |
| --- | --- | --- |
| `T5-A1` fundação aditiva, Default Deny | **PASS** | checksums V1–V6 em `HermesPersistence.test.ts`; `permissionTable.test.ts` |
| `T5-A2` leitura autorizada | **PASS** | `hermesSourceReader.test.ts`, `hermesT5Sources.test.ts`, `sources.test.ts` |
| `T5-A3` fonte não autorizada não é servida | **PASS** | negativos de escopo, link, junção, marca, revogação, outro projeto e restauração |
| `T5-A4` sem escrita no vault e sem Notion | **PASS** | impressão digital do vault antes e depois; lista das funções de disco usadas; ausência de cliente de rede |
| `T5-A5` `BY-05` | **PASS** | [T5-2](../../docs/evidence/t5/t5-wave2-by05-by07-by10.md) |
| `T5-A6` `BY-07` | **PASS** | [T5-2](../../docs/evidence/t5/t5-wave2-by05-by07-by10.md) |
| `T5-A7` `BY-10` | **PASS** | [T5-2](../../docs/evidence/t5/t5-wave2-by05-by07-by10.md) |
| `T5-A8` redação antes de `applyImport` | **Obrigação futura** | `T5-D3` adiou o sync. [Registro](../../docs/evidence/t5/t5-r8-and-sync-deferral.md) |
| `T5-A9` `R8` | **Não aplicável por decisão humana formal** | `T5-D2`. [Registro](../../docs/evidence/t5/t5-r8-and-sync-deferral.md) |
| `T5-A10` paridade, CI, mutações, auditoria, dossiê | **PASS** | seções 4 e 5 |

## 4. Validação técnica

Run [`52176799717`](https://github.com/PedroPereira123/hermes-code/actions/runs/52176799717) sobre o SHA candidato:

| Verificação | Resultado | Total | Passou | Falhou | Pulado |
| --- | --- | ---: | ---: | ---: | ---: |
| `boundaries` | PASS | — | — | — | — |
| `checks` | PASS | — | — | — | — |
| `hermes-core-ubuntu-latest` | PASS | 429 | 429 | 0 | 0 |
| `hermes-core-windows-2025` | PASS | 429 | 429 | 0 | 0 |
| `contracts-auth` | PASS | 884 | 884 | 0 | 0 |
| `t2-mutations` | PASS | 22 | — | — | — |
| `t3-mutations` | PASS | 49 | — | — | — |
| `t4-mutations-on-v6` | PASS | 14 | — | — | — |
| `t5-mutations` | PASS | 55 | — | — | — |
| `hermes-web` | PASS | 114 | 114 | 0 | 0 |
| `hermes-server-ubuntu-latest` | PASS | 422 | 422 | 0 | 0 |
| `hermes-server-windows-2025` | PASS | 422 | 421 | 0 | 1 |
| `t1-ubuntu-shard-1` | PASS | 1764 | 1763 | 0 | 1 |
| `t1-ubuntu-shard-2` | PASS | 2014 | 1980 | 0 | 34 |
| `t1-ubuntu-shard-3` | PASS | 2493 | 2470 | 0 | 23 |
| `t1-ubuntu-shard-4` | PASS | 2163 | 2149 | 0 | 14 |
| `t1-windows` | PASS | 812 | 500 | 0 | 312 |
| `Evidence` | PASS | — | — | — | — |

Os testes pulados na T1 são 72 no Ubuntu e 312 no Windows, os mesmos números da T4 homologada. O único pulado novo é um teste de link e pipe que só existe no Linux, onde passou.

Mutações, todas mortas por asserção e com `targetsUnchanged: true`: T2 **22/22**, T3 **49/49**, T4 **14/14**, T5 **55/55** (140 no total).

O catálogo da T4 roda contra o esquema V6 por uma cópia derivada (`t4-mutations-on-v6.json`). O original não mudou, e um teste prova que só o número do esquema difere.

Evidência consolidada: artefato `t5-evidence` do run, SHA-256 do arquivo `aecf6c258837f47e1b2bfc9e7c3e611afa4a3a49efa5a559a1f22a8dd4b1816f`, igual ao informado pelo GitHub. Os 25 checksums internos conferem. O GitHub guarda o artefato até 27/03/2027.

## 5. Auditoria independente

Quem implementou (Claude) não auditou. Pareceres integrais em [t5-independent-audits.md](../../docs/evidence/t5/t5-independent-audits.md).

| Rodada | SHA | Auditor | Escopo | Veredito | Bloqueantes / não |
| --- | --- | --- | --- | --- | --- |
| 1 | `5a78b3cc` | Codex `gpt-6.3-astra` high | geral | NAO_APTO | 8 / 4 |
| 2 | `90aca2d3` | Codex `gpt-6.3-astra` high | geral | interrompida, sem veredito | 5 achados aproveitados |
| 3a | `8c3c938d` | Codex `gpt-6.3-astra` high | correção | NAO_APTO | 5 / 1 |
| 3b | `8c3c938d` | Grok 4.7 | segurança e aceite | NAO_APTO | 1 / 0 (o mesmo C-05) |
| 4a | `232757cd` | Codex `gpt-6.3-astra` high | correção | NAO_APTO | 5 / 0 (um recusado) |
| 4b | `232757cd` | Grok 4.7 | segurança e aceite | NAO_APTO | 1 / 0 (o mesmo D-05) |
| 5a | `734070d4` | Codex `gpt-6.3-astra` high | correção | NAO_APTO | 1 / 0 |
| 5b | `734070d4` | Grok 4.7 | segurança e aceite | **APTO** | 0 / 0 |
| **6a** | **`881f7225`** | Codex `gpt-6.3-astra` high | correção | **APTO** | **0 / 0** |
| **6b** | **`881f7225`** | Grok 4.7 | segurança e aceite | **APTO** | **0 / 0** |

**Achado recusado com justificativa (`D-01`):** apagar um projeto apaga também as leituras dele e mantém só os eventos. É a regra de todos os registros do Hermes desde a T2, com teste próprio. Codex e Grok aceitaram a decisão na rodada seguinte.

## 6. Limites que a homologação não dispensa

1. **Só dados sintéticos.** A marca é uma parada, não uma verificação de conteúdo. Dados reais dependem de `DA-05` (T6).
2. **O detector conhece padrões.** Ele reduz o risco e não prova ausência de segredo.
3. **Pastas acima da raiz configurada** são confiadas ao operador.
4. **Banco vivo e WAL não são cifrados.** Backup sem frase válida fica em claro, e a restauração conserva `.before-restore-*` em claro. Herdado da T4.
5. **Service Worker não intercepta WebSocket.** A barreira é a origem no servidor. Herdado da T4. A prova `BY-11` foi sincronizada nesta etapa, sem afrouxar nenhuma asserção.
6. **`BY-06`, `BY-08` e `R11`** continuam: sem recibo não há leitura verificada.
7. **Um MCP externo configurado pelo usuário** e o **handoff nativo do T3** seguem fora do alcance do Hermes.
8. **Mobile e desktop** não têm a tela nova: são caminhos protegidos.
9. **Um cofre em edição** durante a leitura volta como "mudou durante a leitura", e é preciso verificar de novo.

## 7. Atos não executados

`D4`, `D5`, T6, PR, merge, tag, release, deploy, escrita externa pelo produto, sync, `R8`, dados ou credenciais reais, mudança no standalone, alteração de permissões de compartilhamento, publicação de documentos históricos no GitHub.

## 8. Homologação humana registrada

Pedro homologou a T5 em `2026-12-27`, no SHA `881f7225e6b7374a3c8d0df272fb0c024be5a6ad` e no run [`52176799717`](https://github.com/PedroPereira123/hermes-code/actions/runs/52176799717). Ele reconheceu os limites da seção 6 e os escopos distintos das duas auditorias finais, sem dispensar obrigações futuras. Também autorizou a publicação sanitizada dos documentos e a preparação da T6. A implementação da T6 **não** está autorizada.

Texto formal: [t5-homologation-decision-2026-12-27.md](../../docs/evidence/t5/t5-homologation-decision-2026-12-27.md). Próxima etapa: [[DOSSIE-TRANSICAO-T6]].

**Precisão posterior sobre o limite 8.** O aplicativo desktop carrega o mesmo cliente web do servidor, então o painel deve aparecer nele. O que falta é prova: nenhum teste da T5 abriu o painel no Electron. O mobile não tem o painel.

**Rollback:** abandonar a branch. A T4 não mudou. Um banco que já migrou para V6 não abre na T4; nesse caso, restaurar um backup anterior à V6.

---

> **Cópia publicada e sanitizada.** 0 identificador(es) mascarado(s) e 0 link(s) ajustado(s). Conteúdo, datas e autoria não mudaram. Regras e checksums: [relatório de publicação](../../docs/HERMES_CODE_PUBLICACAO.md).
