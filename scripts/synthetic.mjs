// Snapshot sintético: árvore de ramificação 8, dois repositórios, corpos, campos e dependências.
export function syntheticSnapshot(size) {
  const items = Array.from({length: size}, (_, i) => {
    const parent = i < 8 ? null : Math.floor((i - 8) / 8), repository = i % 2 ? 'bench/a' : 'bench/b'
    return {itemId: 'IT' + i, type: 'ISSUE', archived: false, nodeId: 'N' + i, databaseId: i, number: i + 1, title: 'Atividade sintética ' + i, body: '## Requisitos\n\n' + 'Texto fictício de requisito. '.repeat(30) + i,
      url: 'https://github.com/' + repository + '/issues/' + (i + 1), state: i % 5 === 0 ? 'CLOSED' : 'OPEN', stateReason: i % 5 === 0 ? 'COMPLETED' : null, updatedAt: '2026-11-30T10:00:00Z', repository, repositoryId: 'R' + (i % 2),
      fields: [{fieldId: 'S', name: 'Status', type: 'single_select', value: i % 3 ? 'Todo' : 'In Progress'}, {fieldId: 'P', name: 'Pontos', type: 'number', value: i % 13}],
      labels: [{name: 'sintético', color: '999999'}], assignees: [], pullRequests: [], commits: [], parentNodeId: parent === null ? null : 'N' + parent, parent: null, subIssuesTotal: 0, relationsComplete: true,
      milestone: i % 10 === 0 ? {id: 'M' + (i % 4), title: 'Marco ' + (i % 4), state: 'OPEN'} : null,
      blockedBy: i > 20 && i % 4 === 0 ? [{nodeId: 'N' + (i - 3), ref: repository + '#' + (i - 2), state: 'OPEN'}] : [], hiddenBlockers: 0}
  })
  return {source: 'github', origin: 'demo', complete: true, errors: [], fetchedAt: '2026-11-30T12:00:00Z', project: {nodeId: 'BENCH_' + size, number: 1, title: 'Sintético ' + size, url: null, closed: false}, items}
}
