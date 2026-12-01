import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cases} from '../../../scripts/meta-audit/golden-authorization.mjs'
import {schemaIssues} from '../../../dist/domain/schema.mjs'

const fixture = JSON.parse(readFileSync(new URL('../../../tests/fixtures/v05-authorization-golden.json', import.meta.url), 'utf8'))
const rows = JSON.parse(JSON.stringify(cases()))
assert.deepEqual(rows, fixture.cases)
assert.equal(new Set(rows.map(row => row.id)).size, rows.length)
assert.equal(rows.length * fixture.roles.length, 6680)
const outside = rows.flatMap(row => ['current', 'next'].flatMap(side => {
  const issues = row[side] === null ? [] : schemaIssues(row.collection, row[side])
  return issues.length ? [{id: row.id, side, issues}] : []
}))
console.log(JSON.stringify({casos: rows.length, decisoes: rows.length * fixture.roles.length, foraDoEsquema: outside}, null, 2))
