import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'

const [base, ...candidates] = process.argv.slice(2)
assert.ok(base && candidates.length, 'Informe a raiz da exportação do B1 e pelo menos uma exportação candidata.')
const load = (root, file) => import(pathToFileURL(path.resolve(root, file)).href)
const old = JSON.parse(readFileSync(path.join(base, 'tests/fixtures/v05-authorization-golden.json'), 'utf8'))
const baseSchema = await load(base, 'server/persistence/schema.mjs')
assert.equal(old.cases.length * old.roles.length, 6680)
for (const candidate of candidates) {
  const table = await load(candidate, 'scripts/meta-audit/golden-authorization.mjs')
  const schema = await load(candidate, 'server/persistence/schema.mjs')
  const lookup = new Map(table.cases().map(row => [row.id, row.expected]))
  assert.deepEqual(table.ROLES, old.roles)
  assert.deepEqual(old.cases.map(row => lookup.get(row.id)), old.cases.map(row => row.expected))
  assert.deepEqual(schema.MIGRATIONS.slice(0, 4), baseSchema.MIGRATIONS.slice(0, 4))
  console.log(path.basename(candidate) + ': ' + old.cases.length + ' casos B1 preservados, 6680 decisões; migrações 1–4 idênticas à base.')
}
