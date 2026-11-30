// Snapshot fictício no mesmo formato produzido pelo provedor real. Não representa dados do GitHub.
const status = value => [{fieldId: 'DEMO_STATUS', name: 'Status', type: 'single_select', value}]
const item = (n, repository, title, extra = {}) => ({itemId: 'DEMO_ITEM_' + n, type: 'ISSUE', archived: false, createdAt: '2026-11-20T10:00:00Z', updatedAt: '2026-11-30T10:00:00Z', fields: [], body: '', labels: [], commits: [], subIssuesTotal: 0, relationsComplete: true, nodeId: 'DEMO_ISSUE_' + n, databaseId: 9000 + n, number: n, title, url: null, state: 'OPEN', stateReason: null, repository, repositoryId: 'DEMO_REPO_' + repository, milestone: null, assignees: [], pullRequests: [], parentNodeId: null, blockedBy: [], ...extra})
const milestone = {id: 'DEMO_MS_1', title: 'Entrega demonstrativa', state: 'OPEN', dueOn: '2026-12-15T00:00:00Z', url: null}

export const demoRepositories = [{nodeId: 'DEMO_REPO_demo/web', name: 'demo/web', private: false}, {nodeId: 'DEMO_REPO_demo/api', name: 'demo/api', private: false}]

export const demoSnapshot = () => structuredClone({source: 'github', origin: 'demo', complete: true, errors: [], fetchedAt: new Date().toISOString(),
  project: {nodeId: 'DEMO_PROJECT_1', number: 1, title: 'Farol · importação demo', url: null, closed: false, updatedAt: '2026-11-30T10:00:00Z'},
  items: [
    item(1, 'demo/web', 'Painel de acompanhamento', {fields: [...status('In Progress'), {fieldId: 'DEMO_PTS', name: 'Pontos', type: 'number', value: 8}], milestone, subIssuesTotal: 2, labels: [{name: 'demonstração', color: '7cbaf3'}], body: '## Objetivo\n\nDar visão do andamento **fictício** do projeto.\n\n## Requisitos\n\n- Mostrar o estado de cada entrega\n- Indicar o que espera outra tarefa'}),
    item(2, 'demo/api', 'Contrato de leitura', {parentNodeId: 'DEMO_ISSUE_1', state: 'CLOSED', stateReason: 'COMPLETED', fields: status('Done'), body: 'Definir o formato **fictício** dos dados lidos.'}),
    item(3, 'demo/web', 'Tela de resumo', {parentNodeId: 'DEMO_ISSUE_1', fields: status('Todo'), blockedBy: [{nodeId: 'DEMO_ISSUE_2', ref: 'demo/api#2'}]}),
    item(4, 'demo/api', 'Revisar limites', {fields: status('Triagem'), blockedBy: [{nodeId: 'DEMO_FORA', ref: 'demo/lib#7', title: 'Publicar biblioteca de limites', state: 'OPEN'}]}),
    {itemId: 'DEMO_ITEM_5', type: 'DRAFT_ISSUE', archived: false, updatedAt: '2026-11-30T10:00:00Z', fields: [], body: 'Anotação fictícia ainda sem Issue.', relationsComplete: true, nodeId: 'DEMO_DRAFT_1', title: 'Ideia ainda sem Issue', parentNodeId: null, blockedBy: [], pullRequests: [], assignees: []}
  ]})
