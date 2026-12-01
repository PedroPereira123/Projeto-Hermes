import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').trim()
const root = '../remediation-v05-b1/campanha-final/'
const equiv = JSON.parse(read(root + 'equivalentes.json'))
const executed = new Map()
const ids = read('./inventario-executor.tsv').split('\n').map(row => row.split('\t')[0])
assert.equal(new Set(ids).size, 2787)
for (const row of read(root + 'cobertura.tsv').split('\n').slice(1)) {
  const [id, , outcome] = row.split('\t')
  assert.ok(!executed.has(id), id)
  executed.set(id, outcome)
}
assert.deepEqual([...executed.keys()].sort(), ids.sort())
assert.equal([...executed.values()].filter(result => result === 'MORTA').length, 2618)
assert.deepEqual([...executed.keys()].filter(id => executed.get(id) === 'EQUIVALENTE').sort(), Object.keys(equiv).sort())
const lotes = new Set()
for (let index = 0; index < 4; index++) {
  const dir = root + 'lote-' + index + '/'
  const planned = read(dir + 'planejados.ids').split('\n')
  const actual = read(dir + 'table-mutations.tsv').split('\n').slice(1)
  assert.deepEqual(planned.sort(), actual.map(row => row.split('\t')[0]).sort())
  for (const row of actual) {
    const [id, , outcome] = row.split('\t')
    assert.ok(!lotes.has(id), id)
    assert.equal(outcome, executed.get(id), id)
    lotes.add(id)
  }
}
assert.equal(lotes.size, 2787)
const measured = new Map(read('./medicao-150.tsv').split('\n').map(row => {
  const [id, , count] = row.split('\t')
  return [id, Number(count)]
}))
const earlier = JSON.parse(read('../v05-b1/mutations/table-mutations-summary.json')).equivalent
const refuted = read('./refutadas.ids').split('\n')
const retained = Object.keys(earlier).filter(id => !refuted.includes(id))
assert.equal(retained.length, 19)
assert.deepEqual(retained.sort(), Object.keys(equiv).filter(id => !measured.has(id)).sort())
assert.ok(refuted.every(id => executed.get(id) === 'MORTA'))
const rationale = [
  [/^(min:|fp:)decisions\.status:(Aprovada|Rejeitada|Substituída)>/, 'Estado terminal aciona decisionDecided. O selo recusa a mesma alteração de status.'],
  [/^(min:|fp:)evidence\.verification:verified>/, 'O estado de origem verified aciona evidenceVerified sobre verification.'],
  [/^(obs|agente):(snapshots|syncRuns)\.campos$|^fp:(snapshots|syncRuns)\./, 'O selo always cobre qualquer mudança. A mutação amplia apenas os campos de atualização.'],
  [/^(fp:connections\.(create|delete):|(abre|agente):connections\.(create|delete)$)/, 'A trava always da conexão permanece com lista vazia.'],
  [/^(fp-trava:connections:|(?:rm-trava|abre-trava):connections:)/, 'As listas de criação e exclusão continuam vazias e todos os campos de atualização são do servidor.'],
  [/^codigo:15:papel$/, 'A lista projects.create mantém a decisão de negar aos demais papéis. A mensagem específica pode mudar.'],
  [/^codigo:23:servidor$/, 'As regras key/fixed não correspondem a nenhuma regra efetiva de update. A mensagem específica pode mudar.'],
  [/^fp:approvals\.history:historico:(agent|observer)$/, 'Nem agente nem observador têm transição de status, inclusive a partir de ausente. Histórico exige transição real.'],
  [/^fp:agentRuns\.state:finished>/, 'Com estado atual finished o selo runClosed cobre state e exclui os papéis ampliados.'],
  [/^fp-trava-campo:projects:githubProject:update:/, 'origin é fixo e url é do servidor em qualquer atualização.'],
  [/^fp-trava-campo:evidence:evidenceVerified:update:verification$/, 'Transições a partir de verified excluem todos os papéis excluídos pelo selo.'],
  [/^fp-trava:agentRuns:runOfAnotherAgent:/, 'O predicado de propriedade só se aplica ao papel agent. Nenhum ID desta classe amplia agent.'],
  [/^fp-trava:(projects|nodes|milestones):[^:]+:create\+delete:/, 'As listas de ato excluem o papel ou, na criação, a condição depende de campo reservado ao servidor.'],
  [/^fp-trava:projects:githubProject:update:/, 'name e description exigem administrador ou proprietário, origin é fixo e url é do servidor.'],
  [/^fp-trava:(nodes|approvals|decisions|milestones|snapshots|syncRuns|dependencies):/, 'Os papéis enumerados neste grupo já são excluídos pelos campos/transições ou pelas listas do ato protegido. Inclui os campos dinâmicos de nodes.'],
  [/^fp-trava:evidence:evidenceVerified:(update|delete):/, 'Papéis agent/observer são excluídos pela lista de exclusão ou pelos campos protegidos e pelas transições a partir de verified.'],
  [/^fp-trava:evidence:evidenceImported:(update|create\+delete):/, 'Para update, ref/title/node já negam os papéis ampliados. A mutação de create/delete inclui só observer, excluído por ambas as listas.'],
  [/^fp-trava:agentRuns:runClosed:update:observer$/, 'Observador não tem permissão sobre campos ou transições de AgentRun. Carimbos são ignorados.']
]
const lines = ['id\tgrupo\tdecisoes_alteradas_na_golden\tparecer\tjustificativa']
for (const id of Object.keys(equiv).sort()) {
  const match = rationale.find(([pattern]) => pattern.test(id))
  assert.ok(match, id)
  const group = measured.has(id) ? 'nova' : 'anterior'
  if (group === 'nova') assert.equal(measured.get(id), 0, id)
  lines.push([id, group, measured.get(id) ?? '-', 'sustentada quanto à decisão', match[1]].join('\t'))
}
assert.equal(measured.size, 150)
assert.equal(lines.length, 170)
writeFileSync(new URL('./revisao-169.tsv', import.meta.url), lines.join('\n') + '\n')
console.log('Inventário autoral: 2787 IDs únicos, 2618 detectados, 169 classificados equivalentes.')
console.log('Parecer independente por ID: 150 novas medidas; 19 anteriores com revisão da decisão.')
