---
id: ADR-V05-002
title: "Integração de agentes: gestor local, API interna e adaptador MCP stdio"
type: architectural-decision
status: accepted
previous_status: proposed
accepted_at: 2026-12-01
accepted_by: proprietário (merge do PR #12, gate G0, commit 7d3bc86)
related_documents: [ADR-V05-001, PRD-V05, AGENT-INT-ARCH, SPIKES-V05, HANDOFF-V05]
authors: [claude]
created: 2026-12-01
---

# ADR-V05-002 · Integração de agentes: gestor local, API interna e adaptador MCP stdio

- **Estado:** proposto. A parte "transporte stdio" é consolidada depois da homologação do Claude Code no B3.
- **Origem:** Q01–Q03, Q06, Q16–Q22, Q24–Q29, Q62, DA-02, DA-10. Auditoria A-08, A-09; teste S1.

**Problema.** O Hermes precisa receber Claude Code e Codex sem executar modelos e sem duplicar regras. Precisa também continuar útil quando o servidor local está fora do ar (SSD desconectado) e governar o que sai para os provedores de modelo.

**Decisão.**
1. **Gestor, não orquestrador.** O Hermes governa trabalho iniciado externamente e não inicia nem encerra processos dos clientes.
2. **Núcleo único.** API interna local versionada (`agents/v1`) com comandos semânticos. Toda autorização é decidida no núcleo, pela tabela do ADR-V05-001. Agentes não têm acesso ao envio genérico de `changes` nem ao estado integral do projeto.
3. **Adaptador MCP stdio:** um processo Node fino, sem dependências pagas, lançado pelo cliente. Ele:
   - fala só HTTP loopback com a API;
   - nunca acessa banco ou arquivos protegidos;
   - lê a credencial da máquina de armazenamento protegido (ADR-V05-005);
   - mantém a fila durável local para quando o Hermes está indisponível.
4. **Fronteiras HTTP da API de agentes:** só `Authorization: Bearer`; cookie e `Origin` de navegador recusados; `Host` conferido.
5. **Fila:**
   - cada item carrega `opId`, base de versão e a credencial que o criou, e nunca é reenviado com outra;
   - ao reconectar, o núcleo revalida identidade, revogação, expiração, associação e estado;
   - item recusado vira rejeição registrada, nunca aceite;
   - sem aprovações novas offline.
6. **Ferramentas MCP agrupadas** por classe (consulta, contexto, sessão, declaração, solicitação, supervisão), com anotações `readOnlyHint`, para que os clientes apliquem a política de aprovação por tipo.
7. **Saída de dados por categoria (DA-02, DA-10).** O manifesto registra a categoria de cada fonte servida; categoria não autorizada não é servida. O conteúdo servido a agentes passa por redação e por modo estrito (R-10), tratados antes de qualquer dado real.
8. **Versões:** API, contrato MCP (`hermes-mcp/1`) e protocolo (`hermes-protocol/1`) são versionados à parte, com descoberta de capacidades e erro tipado `incompatible_version`.

**Alternativas.**
- HTTP *streamable* direto ao núcleo: sem fila possível com o Hermes fora do ar, e o token fica em variável de ambiente do cliente.
- MCP acoplado ao banco.
- API pública com SDK.
- Envio de diferenças arbitrárias.
- Orquestração imediata.

**Razão.**
- A interseção comprovada dos dois clientes é stdio e HTTP *streamable*.
- Só o stdio permite a fila da Q06 e a leitura da credencial protegida sem expor o segredo na configuração.
- Superfície mínima e invariantes preservados.

**Consequências.**
- A presença pode ser desconhecida.
- A homologação de cada cliente é obrigatória (D02).
- A política de aprovação de ferramentas é do cliente: o Codex aplica `default_tools_approval_mode` e `tools.<nome>.approval_mode`, e o Claude Code exige aprovação de servidor de projeto. A configuração recomendada é documentada, mas nunca aplicada pelo Hermes.

**Evidência S1.**
- Roteiro automático: 23/23 cenários (protocolo, fila persistente após reinício, idempotência, autoria do servidor, revogação antes do reenvio, credencial de outra máquina válida, autoridade diferente retida, expiração, versão incompatível, `Origin`/cookie/`Host`).
- Codex 0.167 completou `initialize` (protocolo 2025-06-18) e a listagem de ferramentas. As chamadas ficaram retidas pela política de aprovação do cliente, que não foi contornada.
- Claude Code 2.1.308 reconheceu a configuração stdio; a conexão real ficou pendente de aprovação interativa e de autenticação do CLI pelo proprietário.

**Substitui:** a "conversa de desenho pausada sobre MCP" do `docs/HANDOFF_V03.md` e o item "Servidor MCP somente leitura primeiro" do HANDOFF_V05, que passa a ser a fase de leitura do B3.

## Histórico de estado

| Data | Estado | Registro |
|---|---|---|
| 2026-12-01 | proposed | Registrado pelo B0 (PR #12) |
| 2026-12-01 | accepted | Aceito pelo proprietário com o merge do PR #12 (G0, `7d3bc86`); CI pós-merge 6/6. Texto da decisão inalterado. A consolidação do transporte stdio continua condicionada à homologação real do Claude Code no B3, como diz a própria decisão. |
