---
id: DOC-AUDIT-V05
title: "Parecer da auditoria documental e arquitetural da v0.5"
type: audit
status: recorded
base_commit: 9d497f214b5290acc2c28be9ddb04dbf2ad0e9d3
related_documents: [PRD-V05, IND-AUDIT-V04, RISKS-V04, ADR-V05-001, SPIKES-V05, HOMOLOG-V05]
authors: [claude]
created: 2026-12-01
---

# Parecer da auditoria documental e arquitetural — Hermes v0.5 (revisão final)

**Data:** 2026-12-01.

**Auditor:** sessão Claude Code (Opus 5.5). Não redigiu o pacote original nem implementou a v0.4.

**Escopo:**
- os sete documentos da especificação confrontados com o repositório em `main` = `9d497f2` (tag `v0.4.0` em `cdbff56`);
- a incorporação das decisões DA-01 a DA-09;
- três testes de viabilidade em sandbox.

**Natureza:** documental e arquitetural. Os únicos códigos executados foram os protótipos descartáveis dos testes, fora do repositório. Nenhuma alteração na `main`, branch, merge, tag, escrita externa ou configuração persistente de cliente.

## 1. Parecer

**APTA COM RESSALVAS.** As ressalvas restantes **não bloqueiam** o B0 (documental) nem, depois do G0, o B1 (Default Deny).

- Todos os achados de gravidade alta da primeira passagem foram corrigidos na especificação (seção 4).
- As nove decisões do proprietário estão incorporadas e rastreadas (Anexo A do PRD).
- Os testes de viabilidade confirmaram:
  - o transporte (stdio) com handshake real em um dos clientes;
  - o mecanismo de credencial por máquina;
  - a cifragem de backup sem dependência;
  - o tamanho real da tabela Default Deny.

Ressalvas restantes:
1. **Claude Code:** a conexão MCP real não foi homologada. O CLI não está autenticado em modo não interativo, e o servidor de teste exige a aprovação do proprietário. A configuração stdio foi reconhecida.
2. **Codex:** o handshake real foi homologado. As chamadas de ferramenta ficaram retidas pela política de aprovação do cliente, que não foi contornada; a política deve ser configurada pelo proprietário.
3. **Cifragem de volume:** pelo que a documentação da Microsoft permite inferir, o BitLocker To Go não pode ser habilitado na edição Home da máquina avaliada. A tecnologia fica para depois da homologação em duas máquinas (DA-05, DA-08).
4. **REM-004** continua aberto (R-17).
5. **Independência limitada:** é o mesmo fornecedor da auditoria v0.4. Para o G1 e o B6, recomenda-se outro fornecedor ou um humano.

Este parecer **não** autoriza a implementação. A próxima decisão do proprietário é autorizar, ou não, o B0.

## 2. Homologação local pós-merge da v0.4: encerrada

| Verificação | Resultado |
|---|---|
| Tag `v0.4.0` | anotada, publicada no remoto, aponta para `cdbff56` |
| CI pós-merge | 6/6 em `cdbff56` (46689071472) e em `9d497f2` (46692195732) |
| Homologação registrada | `a9b8b59` / RELEASE_REPORT_V04: 303 testes (301 aprovados, 2 pulados, 0 falhas), navegador 37/37, smoke |
| Reexecução na auditoria (`9d497f2`, Windows 10, Node 26.13.1) | `npm test` 303/301/2, 0 falhas; navegador 37/37 |
| Pendências herdadas | REM-004 aberto; tag `v0.3.2` só local (fora da v0.5) |

## 3. Metodologia e limites

**Metodologia**
- Leitura integral do pacote.
- Confronto com os ADRs, os riscos residuais, a auditoria independente v0.4, os handoffs e o código: `permissions.mjs`, `auth.mjs`, `hermes/api.mjs`, `ops.mjs`, `actions.mjs`, `context.mjs`, `memory/*`, `notion/provider.mjs`, `model.mjs`.
- Documentação oficial dos clientes e da Microsoft, por leitura web. Algumas páginas vieram cortadas, e as citações incertas estão marcadas.
- Testes de viabilidade S1–S3.

**Limites**
- Não foram testadas a segunda máquina, outra letra de unidade, a cifragem de volume, conectores Notion reais nem chamadas de ferramenta reais nos dois clientes.

## 4. Achados e situação

| ID | Grav. | Achado | Correção na especificação | Bloco |
|---|---|---|---|---|
| A-01 | Alta | Baseline desatualizada (tag, homologação, HANDOFF_V03) | PRD, plano e handoff corrigidos | — |
| A-02 | Alta | "Riscos locais bloqueantes" sem definição | Classificação DA-03 nos critérios; coluna nova no RISKS-V04 | B0 |
| A-03 | Alta | Notion: contradição com ADR-LOCAL-FIRST-001, documentação e `syncDocument` | ADR-V05-004 sucessor parcial; documento por referência; lista de documentos substituídos | B0, B4 |
| A-04 | Alta | Sem fronteira de leitura do executor | DA-01: fronteira = projeto; agentes sem estado integral | B3 |
| A-05 | Alta | Selo e propriedade de AgentRun incompatíveis com os seis estados | Tabela de transições; selo só na encerrada; migração | B1, B2 |
| A-06 | Alta | `origin !== 'ui'` dispensa a autorização | DA-03: lista fechada, teste e mutação | B1 |
| A-07 | Média | Supervisor sem modelo de autorização | Registros próprios de supervisão; relação na associação | B2 |
| A-08 | Alta | Contexto sai para os provedores de modelo | DA-02 e RF-17: saída por categoria | B3, B7 |
| A-09 | Média | O transporte condiciona a fila e o segredo | ADR-V05-002: adaptador stdio (S1) | B3 |
| A-10 | Média | Conhecimento institucional × isolamento | Projeto institucional; promoção = novo registro | B4 |
| A-11 | Média | Injeção: critérios inverificáveis | Critério = o servidor nega; obediência do modelo = limitação declarada | B4 |
| A-12 | Baixa | Protocolo sem versão; regra 2 exige Issue | Protocolo v1 | B0 |
| A-13 | Média | `~/.hermes` e identidades por máquina | ADR-V05-005; D09 com duas letras de unidade | B2, B6 |
| A-14 | Baixa | Q54 omitida, nomenclatura, enum de verificação, retenção × expurgo | PRD §1, RF-10, RF-13, RF-08 | — |
| A-15 | Média | "Credencial real" indefinida | Definição nos critérios e na nota ao ADR-V05-001 | — |
| A-16 | Média | **Novo (S3).** A completude pela semente passaria em vão em 3 coleções vazias | Completude contra esquema declarado; transições pelos enums | B1 |
| A-17 | Média | **Novo.** `ATLAS_MEMORY_BINDINGS` exige caminho absoluto (quebra a portabilidade); `memory/api.mjs` cria estrutura no vault | Caminhos portáveis; criação só por ação explícita do proprietário | B2, B4 |
| A-18 | Média | **Novo (S1).** Os clientes impõem política própria de aprovação de ferramentas MCP | `readOnlyHint`; configuração recomendada documentada; D02 inclui a política; o Hermes nunca a grava | B3 |
| A-19 | Média | **Novo (S2).** BitLocker To Go provavelmente indisponível na edição Home | Tecnologia de volume só depois de D09; candidato VeraCrypt | B6 |

## 5. Decisões do proprietário incorporadas

| Decisão | Onde está |
|---|---|
| DA-01 | PRD §2, RF-04, RF-09; ADR-V05-003 |
| DA-02 | RF-17; ADR-V05-002; gate do piloto |
| DA-03 | Gate G1 itens 2 e 7; gate do piloto item 2; nota ao ADR-V05-001; tabela de riscos |
| DA-04 | RF-02; ADR-V05-003; D04; provado no S1 |
| DA-05 | RF-01; ADR-V05-005; gate do piloto item 4; D09 |
| DA-06 | RF-08; ADR-V05-004 |
| DA-07 | RF-16; ADR-V05-004; EXT-05 |
| DA-08 | Plano, entrada do B6; gate do piloto item 6 |
| DA-09 | Critérios: D01–D17 inalterados |

**Interpretações:**
- **R-10: confirmada pelo proprietário (DA-10, 2026-12-01).** É condição obrigatória do piloto, vinculada à DA-02, e deve ser **tratada** antes da utilização de dados reais por agentes. O aceite formal não substitui o tratamento.
- **R-15:** condição apenas se o piloto usar os casos GitHub não homologados. A confirmar no B7.
- **R-08:** coberto pela DA-05.

## 6. Testes de viabilidade (sandbox, dados sintéticos, sem dependência paga)

### S1 — Adaptador MCP stdio (`spikes/s1`)

**Componentes**
- núcleo fictício `agents/v1` (Bearer, hash, versão, idempotência);
- adaptador stdio sem dependências, com credencial via DPAPI e fila durável;
- roteiro automático.

**Roteiro: 23/23 aprovados**
- `initialize` em 106 ms, sem ler a credencial;
- 4 ferramentas agrupadas;
- projeto sem associação e projeto inexistente com a mesma resposta;
- fila persistente após reinício do adaptador, reenviada ao reconectar;
- autor derivado da credencial (autoria forjada ignorada);
- data declarada separada da recebida;
- `opId` idempotente;
- `Origin`, cookie e `Host` estranhos recusados;
- revogação antes do reenvio vira rejeição registrada, nunca aceite;
- credencial de outra máquina do mesmo agente segue válida (DA-04);
- item enfileirado com a credencial A não é enviado com a credencial B;
- expiração recusada;
- versão incompatível com erro tipado.

**Codex 0.167**
- Configurado só por `-c`, com `--ignore-user-config` e `--ephemeral`, sem alterar `~/.codex/config.toml`.
- `initialize` real: `clientInfo` "Codex", protocolo 2025-06-18; ferramentas listadas.
- As chamadas foram recusadas pela política do cliente ("requires approval, but approval policy is never"). Não foram contornadas.
- A documentação oficial indica `default_tools_approval_mode` (`auto`, `prompt`, `writes`, `approve`) e `tools.<nome>.approval_mode`. O modo `writes` dispensa aprovação só para ferramentas marcadas como de leitura, motivo pelo qual o adaptador passou a declarar `readOnlyHint`.

**Claude Code 2.1.308**
- A execução não interativa falhou por sessão OAuth expirada.
- `claude mcp list` reconheceu o servidor stdio com `env`, em estado "Pending approval". A aprovação é do proprietário e não foi dada pelo auditor.
- O arquivo temporário foi removido.

**Conclusão:** o stdio é viável e é o único transporte que atende a Q06 e a proteção do segredo. A homologação real das chamadas fica para o G2, com ação do proprietário.

### S2 — Segredo e cifragem (`spikes/s2`)

**DPAPI (CurrentUser)**
- Arquivo de 262 bytes, sem o token.
- Leitura pelo mesmo usuário confere; entropia errada falha.
- Leitura em 0,8 a 1,1 s; até 4,5 s na primeira chamada da sessão. Daí a leitura preguiçosa.

**Backup cifrado (AES-256-GCM + scrypt, `node:crypto`)** sobre um SQLite sintético de 23,5 MB:
- chave em 186 ms, cifragem em 74 ms, decifragem em 237 ms;
- `integrity_check = ok`, 40.000 linhas;
- texto ausente do arquivo cifrado;
- adulteração e frase errada detectadas.

**Volume**
- Windows 10 Home Single Language.
- A documentação da Microsoft lista Pro, Enterprise e Education como edições que habilitam o BitLocker; a Home não aparece (inferência).
- A criptografia de dispositivo não cobre unidades externas (afirmação textual da documentação).

**Não testado:** segunda máquina e letra diferente.

### S3 — Inventário Default Deny (`spikes/s3`)
- 16 coleções; 149 campos de primeiro nível na semente; 20 campos de estado com 49 valores observados.
- **71 dos 149 campos** não são citados nas regras atuais.
- 3 coleções vazias na semente (`syncRuns`, `connections`, `presets`).
- 25 rotas na API atual.
- Estimativa da tabela: cerca de 175 entradas de campo e 60 a 90 de transição.

Limite: a varredura heurística por campos "só no código" confunde objetos homônimos e não deve ser usada como lista final.

## 7. Por que seguir e o que permanece

**Por que seguir.** A v0.4 já entrega a base mais cara (persistência, versão, `opId`, isolamento, evidência em três níveis, histórico só por acréscimo), e os testes mostraram que o caminho da v0.5 é viável sem dependências pagas.

**Limitações aceitáveis, a declarar e não "resolver":**
- o Hermes não governa as ferramentas externas, o disco nem a obediência do modelo;
- a presença pode ser desconhecida;
- o Notion depende de rede e de conectores de terceiros;
- os clientes impõem as próprias políticas de aprovação;
- a independência é limitada quando o fornecedor é o mesmo.

Nenhuma aprovação humana substitui os controles técnicos do G1.

## 8. Pacote entregue
- Sete documentos revisados: PRD, entrevista (original preservado com hash e adendo DA), arquitetura, ADRs consolidados, plano definitivo, critérios de aceite e handoff.
- Este parecer.
- Scripts e resultados dos testes de viabilidade, em `docs/evidence/v05-spikes/` (relatório: [[SPIKES-V05]]). Tokens e bancos de teste foram removidos; nenhum segredo real.
