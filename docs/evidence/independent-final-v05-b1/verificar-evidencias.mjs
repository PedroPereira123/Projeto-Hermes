import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {cases} from '../../../scripts/meta-audit/golden-authorization.mjs'
import {schemaIssues} from '../../../dist/domain/schema.mjs'

const get = ref => JSON.parse(execFileSync('git', ['show', ref + ':tests/fixtures/v05-authorization-golden.json'],
  {encoding: 'utf8'}))
const pre = get('9d92271')
const mid = get('e15b7a0')
const end = get('aef7ca4')
const sides = ['current', 'next']
const equality = (a, b) => JSON.stringify(a) === JSON.stringify(b)
function compare(a, b) {
  assert.deepEqual(a.roles, b.roles)
  assert.deepEqual(a.cases.map(row => row.id), b.cases.map(row => row.id))
  const changed = [], shapes = {}
  b.cases.forEach((row, index) => {
    for (const side of sides) if (!equality(a.cases[index][side], row[side])) {
      shapes[row.collection] = (shapes[row.collection] || 0) + 1
    }
    b.roles.forEach((role, j) => {
      const before = a.cases[index].expected[j]
      if (before !== row.expected[j]) changed.push({id: row.id, role, before, after: row.expected[j]})
    })
  })
  return {changed, shapes}
}
const policy = compare(pre, mid), rewrite = compare(mid, end)
assert.deepEqual(policy.changed, [{id: 'evidence.estado:verification:imported>declared@base', role: 'collaborator', before: 'A', after: 'N'}])
assert.deepEqual(rewrite.changed, [])
assert.equal(Object.values(rewrite.shapes).reduce((sum, count) => sum + count), 50)
assert.deepEqual(JSON.parse(JSON.stringify(cases())), end.cases)
assert.equal(end.cases.length * end.roles.length, 6680)
const issues = fixture => fixture.cases.flatMap(row => sides.flatMap(side =>
  row[side] ? schemaIssues(row.collection, row[side]).map(issue => [row.id, side, issue.path]) : []))
assert.equal(issues(mid).length, 12)
assert.deepEqual(issues(end), [])

const root = new URL('../remediation-v05-b1-policy/', import.meta.url)
function campaign(dir, total, expected) {
  const read = path => readFileSync(new URL(dir + '/' + path, root), 'utf8').trim().split('\n')
  const table = new Map()
  const counts = {}
  for (const row of read('cobertura.tsv').slice(1)) {
    const [id, , status] = row.split('\t')
    assert.ok(!table.has(id), id)
    table.set(id, status)
    counts[status] = (counts[status] || 0) + 1
  }
  assert.equal(table.size, total)
  assert.deepEqual(counts, expected)
  const lots = new Set()
  for (let i = 0; i < 4; ++i) {
    const path = 'lote-' + i + '/'
    const rows = read(path + 'table-mutations.tsv').slice(1).map(row => row.split('\t'))
    assert.deepEqual(rows.map(row => row[0]).sort(), read(path + 'planejados.ids').sort())
    assert.match(read(path + 'restaurado.txt').join(' '), /exit=0/)
    for (const [id, , status] of rows) {
      assert.ok(!lots.has(id), id)
      assert.equal(status, table.get(id), id)
      lots.add(id)
    }
  }
  assert.equal(lots.size, total)
  return table
}
const full = campaign('campanha-completa-e15b7a0', 2788, {MORTA: 2619, EQUIVALENTE: 169})
const partial = campaign('mutacoes-afetadas-9e8bc18', 605, {MORTA: 579, EQUIVALENTE: 26})
for (const [id, status] of partial) assert.equal(status, full.get(id), id)
console.log(JSON.stringify({policy, rewrite, expectations:6680, structuralIssuesBefore:issues(mid),
  structuralIssuesAfter:issues(end), full:full.size, partial:partial.size}, null, 2))
