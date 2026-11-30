# Estrutura proposta de Issues para o próprio Atlas

Proposta para acompanhar o desenvolvimento. **Nada foi criado no GitHub.** Itens indentados são Sub-issues; "depende de" indica `blocked by`.

## Marco: v0.2.1 · Homologação pendente
- **Homologar casos não cobertos com GitHub real**
  - PR vinculado e commit citando uma Issue
  - Issues de dois repositórios e pai fora do Project
  - Project com mais de 50 itens
  - Campos de número e iteração com mapeamento
  - Project de organização com token fine-grained
- **Testar em aparelhos físicos e com leitor de tela**

## Marco: v0.3 · Conhecimento
- **Persistência fora do localStorage** (decisão arquitetural)
  - Gravação por operação
  - Migração e backup
- **Notion somente leitura** · depende de: Persistência
  - Estudar a API e criar fixtures
  - Provedor real e rotas protegidas
  - Conversão segura de blocos
  - Sincronização, dados desatualizados e acesso
- **Context Builder com páginas reais** · depende de: Notion somente leitura

## Marco: v0.4 · Operação
- **GitHub App e autenticação** (antes de qualquer hospedagem)
- **Webhooks com assinatura e deduplicação** · depende de: GitHub App
- **Fila de conflitos**
- **Escrita controlada com aprovação** · depende de: GitHub App, Fila de conflitos

## Marco: v0.5 · Agentes
- **Servidor MCP: leitura de estado e contexto** · depende de: Persistência
- **Registro de AgentRun e evidências declaradas** · depende de: leitura MCP
- **Identidade, escopo e auditoria por agente** · depende de: leitura MCP

## Critério comum de aceite
Teste de regressão, documentação atualizada, nenhuma credencial no repositório e verificação registrada como sintética, API real, servidor ou interface.
