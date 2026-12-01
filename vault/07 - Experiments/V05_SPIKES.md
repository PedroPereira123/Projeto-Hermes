---
id: SPIKES-V05
title: "Testes de viabilidade da v0.5: MCP stdio, segredo e cifragem, inventário Default Deny"
type: experiment
status: recorded
authors: [claude]
created: 2026-12-01
base_commit: 9d497f214b5290acc2c28be9ddb04dbf2ad0e9d3
related_documents: [DOC-AUDIT-V05, HOMOLOG-V05, ADR-V05-002, ADR-V05-005, ADR-V05-001, PLAN-V05]
---

# Testes de viabilidade da v0.5

Os três testes foram autorizados pelo proprietário em 2026-12-01 e executados fora do repositório, com dados sintéticos, sem ampliar permissões externas e sem dependências pagas. Os scripts e resultados estão em `docs/evidence/v05-spikes/`.

**Nível de prova:** **viabilidade técnica**, salvo onde a tabela diz "homologação parcial". Nenhum item abaixo é homologação real concluída. A classificação vigente está em [[HOMOLOG-V05]].

## S1 · Adaptador MCP stdio

**Pergunta:** um adaptador stdio, sem dependências, consegue servir Claude Code e Codex, guardar a fila durável com o Hermes fora do ar e manter a autoridade correta?

**Montagem:**
- núcleo fictício `agents/v1` (Bearer, hash, versão, idempotência);
- adaptador JSON-RPC por linhas;
- credencial lida por DPAPI;
- fila em arquivo JSONL.

**Roteiro automático: 23/23 aprovados** (`harness.log`):

| Grupo | Verificações |
|---|---|
| Protocolo | `initialize` em 106 ms sem ler a credencial; `tools/list` com 4 ferramentas agrupadas; método não suportado → -32601 |
| Leitura e isolamento | listar projetos; contexto com manifesto e marcação de dado não confiável; projeto sem associação e inexistente com a mesma resposta |
| Hermes indisponível | comando vai para a fila e não é declarado aceito; a fila persiste após reinício do adaptador; a reconexão reenvia |
| Autoria e datas | autor derivado da credencial; `author`/`by` enviados pelo cliente ignorados; data declarada separada da recebida |
| Idempotência | mesmo `opId` duas vezes resulta em um registro |
| Fronteiras HTTP | `Origin` de navegador, cookie e `Host` estranho recusados; token inválido recusado |
| Credenciais (DA-04) | credencial revogada antes do reenvio → item vira rejeição, nunca aceite; credencial de outra máquina do mesmo agente segue válida; item da credencial A retido quando o adaptador usa a credencial B; expiração recusada |
| Versão | API incompatível → `incompatible_version` |

**Clientes reais:**

| Cliente | Resultado | Nível |
|---|---|---|
| Codex 0.167 (`codex exec` com `-c`, `--ignore-user-config`, `--ephemeral`, sandbox somente leitura) | `initialize` real (`clientInfo` Codex, protocolo 2025-06-18), ferramentas listadas. As chamadas foram recusadas pela política do cliente ("requires approval, but approval policy is never"), que não foi contornada | Homologação parcial (protocolo) |
| Claude Code 2.1.308 (`--mcp-config`, `--strict-mcp-config`) | Execução não interativa falhou: sessão OAuth expirada. `claude mcp list` reconheceu o servidor stdio com `env`, em "Pending approval" | Homologação parcial (configuração) |

**Documentação oficial consultada:**
- Os dois clientes suportam stdio e HTTP *streamable*; o SSE está obsoleto no Claude Code.
- O Codex aplica `default_tools_approval_mode` (`auto`, `prompt`, `writes`, `approve`) e `tools.<nome>.approval_mode`. O modo `writes` só pede aprovação para ferramentas não marcadas como somente leitura, por isso o adaptador declara `readOnlyHint`.
- Limites padrão do Codex: 10 s para inicialização e 60 s por ferramenta.
- Partes das páginas vieram cortadas; os exemplos exatos são confirmados na homologação do B3.

## S2 · Segredo por máquina e cifragem

| Item | Resultado |
|---|---|
| DPAPI CurrentUser | Arquivo de 262 bytes, sem o token; leitura pelo mesmo usuário confere; entropia errada falha |
| Custo da leitura | 0,8 a 1,1 s a frio via PowerShell; até 4,5 s na primeira chamada da sessão. Daí a leitura preguiçosa |
| Backup cifrado (AES-256-GCM, scrypt N=2^15, `node:crypto`) | SQLite sintético de 23,5 MB: chave em 186 ms, cifragem em 74 ms, decifragem em 237 ms; `integrity_check = ok`; 40.000 linhas; texto ausente do arquivo cifrado; adulteração e frase errada detectadas |
| Volume | Máquina: Windows 10 Home Single Language. A documentação da Microsoft lista Pro, Enterprise e Education como edições que habilitam o BitLocker; Home não aparece (inferência). A criptografia de dispositivo não cobre unidades externas (afirmação textual) |

**Não testado:** segunda máquina, letra de unidade diferente, contêiner de volume.

## S3 · Inventário para a tabela Default Deny

| Medida | Valor |
|---|---|
| Coleções (`COLLECTIONS`) | 16 |
| Campos de primeiro nível na semente | 149 |
| Campos não citados nas regras atuais | 71 |
| Campos de estado / valores observados | 20 / 49 |
| Coleções vazias na semente | `syncRuns`, `connections`, `presets` |
| Rotas da API atual | 25 |
| Estimativa da tabela | ~175 entradas de campo + 60 a 90 de transição |

**Limite:** a varredura heurística de campos "só no código" confunde objetos homônimos (por exemplo, execuções de CI) e não serve como lista final. O esquema declarado do B1 é a fonte.

## Conclusões

| Proposição | Situação |
|---|---|
| O transporte stdio atende a Q06 e a proteção do segredo | Viabilidade técnica comprovada |
| O Codex aceita o adaptador | Homologação parcial (protocolo); chamadas pendentes de política configurada pelo proprietário (G2) |
| O Claude Code aceita o adaptador | Homologação parcial (configuração); conexão pendente de autenticação e aprovação do proprietário (G2) |
| Credencial por máquina com revogação individual | Viabilidade técnica em uma máquina; a segunda máquina fica para o G3 |
| Backup cifrado sem dependência | Viabilidade técnica |
| Cifragem de volume | Não iniciada; restrição de edição identificada (G3) |
| Tamanho da tabela do G1 | Dimensionado |
