// Snapshot fictício no mesmo formato produzido pelo provedor real. Não representa dados do GitHub.
const item = (n, repository, title, extra = {}) => ({itemId: 'DEMO_ITEM_' + n, type: 'ISSUE', archived: false, updatedAt: '2026-11-30T10:00:00Z', fields: {}, nodeId: 'DEMO_ISSUE_' + n, databaseId: 9000 + n, number: n, title, url: null, state: 'OPEN', stateReason: null, repository, repositoryId: 'DEMO_REPO_' + repository, milestone: null, assignees: [], pullRequests: [], parentNodeId: null, blockedBy: [], ...extra})
const milestone = {id: 'DEMO_MS_1', title: 'Entrega demonstrativa', dueOn: '2026-12-15T00:00:00Z', url: null}

export const demoRepositories = [{nodeId: 'DEMO_REPO_demo/web', name: 'demo/web', private: false}, {nodeId: 'DEMO_REPO_demo/api', name: 'demo/api', private: false}]

export const demoSnapshot = () => structuredClone({source: 'github', origin: 'demo', complete: true, errors: [], fetchedAt: new Date().toISOString(),
  project: {nodeId: 'DEMO_PROJECT_1', number: 1, title: 'Farol · importação demo', url: null, closed: false, updatedAt: '2026-11-30T10:00:00Z'},
  items: [
    item(1, 'demo/web', 'Painel de acompanhamento', {fields: {Status: 'In Progress'}, milestone}),
    item(2, 'demo/api', 'Contrato de leitura', {parentNodeId: 'DEMO_ISSUE_1', state: 'CLOSED', stateReason: 'COMPLETED', fields: {Status: 'Done'}}),
    item(3, 'demo/web', 'Tela de resumo', {parentNodeId: 'DEMO_ISSUE_1', fields: {Status: 'Todo'}, blockedBy: [{nodeId: 'DEMO_ISSUE_2', ref: 'demo/api#2'}]}),
    item(4, 'demo/api', 'Revisar limites', {fields: {Status: 'Triagem'}}),
    {itemId: 'DEMO_ITEM_5', type: 'DRAFT_ISSUE', archived: false, updatedAt: '2026-11-30T10:00:00Z', fields: {}, nodeId: 'DEMO_DRAFT_1', title: 'Ideia ainda sem Issue', parentNodeId: null, blockedBy: [], pullRequests: [], assignees: []}
  ]})
