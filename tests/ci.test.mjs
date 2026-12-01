// Guarda do CI: sem credenciais, permissão mínima e ações fixadas; a matriz cobre o Node mínimo declarado.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'

const directory = new URL('../.github/workflows/', import.meta.url)
const workflows = readdirSync(directory).map(name => ({name, text: readFileSync(new URL(name, directory), 'utf8').replaceAll('\r\n', '\n')}))

test('workflows não usam segredos nem eventos com privilégio', () => {
  assert.ok(workflows.length)
  for (const {name, text} of workflows) {
    assert.doesNotMatch(text, /secrets\.|github\.token|GITHUB_TOKEN|pull_request_target|workflow_run|ATLAS_ACCESS_KEY|\.env\b/i, name)
    assert.match(text, /^permissions:\n  contents: read\n/m, name)
    assert.equal(text.match(/^\s*permissions:/gm).length, 1, name + ': nenhum job amplia permissões')
  }
})

test('toda ação externa é fixada por SHA e o checkout não guarda credencial', () => {
  for (const {name, text} of workflows) {
    const uses = [...text.matchAll(/uses:\s*(\S+)/g)].map(m => m[1])
    for (const action of uses) assert.match(action, /@[0-9a-f]{40}$/, name + ': ' + action)
    assert.equal((text.match(/persist-credentials: false/g) || []).length, uses.filter(u => u.startsWith('actions/checkout@')).length, name)
  }
})

test('a matriz inclui o Node mínimo declarado no Linux e no Windows', () => {
  const minimum = JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).engines.node.replace('>=', '')
  const full = minimum.split('.').length === 2 ? minimum + '.0' : minimum
  const text = workflows.find(w => w.name === 'ci.yml').text
  assert.match(text, new RegExp("node: \\['" + full.replaceAll('.', '\\.') + "'"))
  assert.match(text, new RegExp("os: windows-latest, node: '" + full.replaceAll('.', '\\.') + "'"))
})
