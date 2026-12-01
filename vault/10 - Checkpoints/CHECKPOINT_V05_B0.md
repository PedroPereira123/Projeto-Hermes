---
id: CP-V05-B0
title: "Checkpoint do B0 da v0.5: baseline documental"
type: checkpoint
status: recorded
authors: [claude]
created: 2026-12-01
base_commit: 9d497f214b5290acc2c28be9ddb04dbf2ad0e9d3
branch: docs/v0.5-especificacao
related_documents: [PLAN-V05, DOC-AUDIT-V05, HOMOLOG-V05, BACKLOG-V05, PLAN-V05-B1, HANDOFF-IMPL-V05]
---

# Checkpoint do B0 — baseline documental da v0.5

## Estado
- **Branch:** `docs/v0.5-especificacao`, a partir de `main` = `9d497f2`. A `main` não foi alterada. Sem merge.
- **Natureza:** só documentação, mais as evidências dos testes de viabilidade em `docs/evidence/v05-spikes/` (protótipos descartáveis, fora do produto e dos testes). Sem código funcional, credenciais de agentes, Issues reais no GitHub nem escrita no Notion.
- **Autorização:** B0 autorizado pelo proprietário em 2026-12-01 (registrado no adendo 2 da [[INTERVIEW_V05]]). O B1 depende de autorização separada.
- **Commit recuperável:** a ponta da branch publicada em `origin/docs/v0.5-especificacao`.

## O que foi feito

| Entrega do plano (B0) | Resultado |
|---|---|
| Especificação importada para o vault com índice | [[PRD-V05]], [[INTERVIEW_V05]], [[ACCEPT-V05]] em `01 - Requirements`; [[AGENT-INT-ARCH]]; [[PLAN-V05]]; [[HANDOFF-IMPL-V05]]; [[DOC-AUDIT-V05]]; INDEX com a seção v0.5 |
| ADRs | [[ADR-V05-002]], [[ADR-V05-003]], [[ADR-V05-004]], [[ADR-V05-005]] (`proposed` até o G0); índice e mapeamento em [[ADRS-V05]]; nota de aplicação acrescentada ao [[ADR-V05-001]] sem alterar a decisão |
| Substituição parcial do ADR-LOCAL-FIRST-001 | Estado `superseded-in-part` (estado anterior registrado), aviso no topo e tabela trecho a trecho; texto original intacto |
| Notas de substituição com histórico preservado | STRATEGIC_KNOWLEDGE_POLICY (superada), NOTION_INTEGRATION (estratégia e contrato obsoleto), `docs/HANDOFF_V03.md`, HANDOFF_V05, ATLAS_INFRASTRUCTURE_V04, DATA_MODEL, ROADMAP, README, ARCHITECTURE |
| Riscos | Nova seção "Classificação para agentes" no RISKS-V04 (DA-03, DA-10); tabela original inalterada |
| Protocolo | `PROJECT_MANAGEMENT.md` em `hermes-protocol/1`: regra 2 sem Issue obrigatória; regras 13 e 14; histórico de versões |
| Exceção DA-07 | Registrada no ADR-V05-004, no PRD e na substituição do ADR-LOCAL-FIRST-001 |
| Backlog | [[BACKLOG-V05]]: uma Issue por bloco, só redigida |
| Viabilidade e homologação | [[SPIKES-V05]] (relatório) e [[HOMOLOG-V05]] (níveis NI, VT, HP e HR, com pendência por gate) |
| Plano do B1 | [[PLAN-V05-B1]] |
| Cópias do manual | `dist/manual/` atualizado para os sete `.md` da raiz alterados |
| Integridade da entrevista | `.gitattributes` com `INTERVIEW_V05.md -text`, para que o arquivo não sofra conversão de fim de linha |

## Integridade da entrevista

| Conteúdo | SHA-256 |
|---|---|
| Original da entrevista (os primeiros 11.947 bytes do arquivo atual) | `c88c1759f0f75a498f00e1a18fec868eb3af154c6c8d8b43483c7d8bcf1efb64` |
| Original + adendo DA-01–DA-09 (pacote auditado) | `a52a22bcc6e264dcff2fe32f61bda9264b1106cf068b06bb257d6651fd2a9d32` |
| Arquivo no vault (+ adendo 2, DA-10 e autorização do B0) | `b92906c259d86467f9e32e84ef9930500c6ff615c38f9354e465246e3cf01f8f` |

Para conferir sem depender da cópia de trabalho: `git show HEAD:"vault/01 - Requirements/INTERVIEW_V05.md" | head -c 11947 | sha256sum`.

## Verificação do B0

Executada na branch antes do commit (Windows 10, Node 26.13.1).

| Verificação | Resultado |
|---|---|
| `npm test` | 303 testes: 301 aprovados, 2 pulados, 0 falhas (idêntico à baseline) |
| `npm run test:browser` | 37/37 |
| Links do vault (`scripts/meta-audit/vault-links.mjs`) | 78 notas, 77 IDs, 0 quebrados |
| Links pelo resolvedor do próprio índice (`server/memory/document.mjs`), com cabeçalhos e frontmatter | 0 problemas nos documentos novos ou alterados; 1 aviso anterior ao B0 (`PERSISTENCE_ARCHITECTURE.md → ../../DATA_MODEL.md`: link para fora do vault; o arquivo existe; documento não alterado) |
| Links relativos nos `.md` da raiz e de `docs/` | 0 quebrados |
| Frontmatter YAML (modo estrito do índice) | 0 avisos |
| Cópias em `dist/manual/` | idênticas à raiz (teste de `tests/ui.test.mjs`) |
| Rastreabilidade (Anexo A do [[PRD-V05]]) | 76 linhas: Q01–Q66 e DA-01–DA-10, sem falta nem duplicata; todo RF citado existe e todo RF existente é citado; D01–D17, EXT-01–05, B0–B7 e os ADRs citados existem |
| Segredos e dados pessoais (tokens de agente, GitHub e Notion; chaves de API, privadas e AWS; e-mail pessoal; Bearer com valor) | 0 ocorrências em `vault/`, `docs/` e na raiz |
| Código funcional | Nenhum arquivo do produto alterado. Fora de documentação, só `.gitattributes` e os protótipos de evidência em `docs/evidence/v05-spikes/`, que não são importados nem executados pelos testes |

## Parecer do B0

**B0 concluído conforme o plano, aguardando o G0.** As nove entregas do B0 no [[PLAN-V05]] estão presentes e verificadas.

Separações preservadas:
- execução, revisão, aprovação, bloqueio e evidência;
- hierarquia e dependência;
- Notion (formal), Obsidian (operacional), GitHub (código) e Hermes (estado e referências).

As decisões humanas ficaram intactas: o texto original da entrevista confere pelo hash, e DA-01–DA-10 estão registradas e rastreadas.

Limites:
- os ADR-V05-002 a 005 continuam `proposed` até o merge;
- o transporte (ADR-V05-002) e a tecnologia de cifragem (ADR-V05-005) só se consolidam depois das homologações indicadas;
- nenhuma homologação real da v0.5 foi concluída ([[HOMOLOG-V05]]).

A autoria e a revisão deste B0 são da mesma sessão; a revisão humana no G0 é a verificação independente.

## Pendências registradas por gate
Fonte viva: [[HOMOLOG-V05]] e a tabela de gates do [[PLAN-V05]].

| Gate | Pendência |
|---|---|
| G0 | Revisão e merge deste B0 pelo proprietário; os ADR-V05-002 a 005 passam a `accepted` no merge |
| G1 | B1 completo e revisão independente da tabela (Codex ou humano) |
| G2 | **Autenticação dos clientes:** Claude Code CLI autenticado e servidor aprovado; política de aprovação do Codex configurada |
| G3 | **Portabilidade** em duas máquinas; **cifragem** (tecnologia de volume, frase de recuperação); **conectores** Notion no Claude Code e no Codex; R-02; R-10 (DA-10) |
| G4 | REM-004 resolvido ou aceito formalmente |

## Próximo passo
1. O proprietário revisa a branch e decide sobre o merge (G0). Não há PR aberto; ele pode ser criado a pedido.
2. Se o B1 for autorizado: executar [[PLAN-V05-B1]] na branch `feature/v0.5-agent-integration`, a partir da `main` com o B0 mesclado.
