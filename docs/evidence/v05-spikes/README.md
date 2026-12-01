# Testes de viabilidade da v0.5 (S1–S3)

Executados em 2026-12-01, durante a auditoria documental, em sandbox fora do repositório. Relatório: `vault/07 - Experiments/V05_SPIKES.md` (SPIKES-V05). Situação de homologação: `vault/05 - Tests/V05_HOMOLOGATION_STATUS.md` (HOMOLOG-V05).

**Estes arquivos são evidência, não código do produto.** Os protótipos são descartáveis: não são importados pelo servidor nem pelos testes (`npm test` só executa `tests/*.test.mjs`), não usam dependências e operam só com dados sintéticos. A implementação real é feita nos blocos B2 e B3, com testes próprios.

| Pasta | Conteúdo | Como reproduzir (em uma pasta de trabalho fora do repositório) |
|---|---|---|
| `s1/` | Núcleo fictício `agents/v1`, adaptador MCP stdio, roteiro automático (`harness.log`: 23/23) e evidências dos clientes reais (`evidencias/`) | `node s1/harness.mjs <pasta-temporária>` (Windows; usa DPAPI via PowerShell) |
| `s2/` | Segredo por máquina (DPAPI) e backup cifrado (AES-256-GCM + scrypt) | `node s2/secrets-spike.mjs <pasta-temporária>` |
| `s3/` | Inventário de coleções, campos e valores de estado para a tabela Default Deny | `node s3/inventory.mjs <raiz do repositório>` |

**Ausência de segredos.** Os tokens usados eram artificiais e descartáveis, gerados em cada execução. Nenhum token, arquivo DPAPI ou banco de teste foi mantido. Os arquivos de configuração dos clientes continham apenas caminhos. Nenhuma configuração persistente do Claude Code ou do Codex foi alterada.

**Clientes reais.**

- **Codex 0.167:** `initialize` e listagem de ferramentas reais. As chamadas ficaram retidas pela política de aprovação do próprio cliente (`evidencias/codex-eventos-mcp.txt`).
- **Claude Code 2.1.308:** falha de autenticação no modo não interativo (`evidencias/claude-code-resultado.json`). O servidor foi reconhecido em `claude mcp list` com a situação "Pending approval".
