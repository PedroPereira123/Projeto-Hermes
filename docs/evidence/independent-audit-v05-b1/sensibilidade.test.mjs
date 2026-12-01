import assert from 'node:assert/strict'
import test from 'node:test'
import {authorizeChange} from '../../../server/auth/permissions.mjs'
import {PERMISSIONS} from '../../../server/auth/permission-table.mjs'

// O ADR fornece o oráculo: observador não pode escrever. A tabela só é usada
// para injetar uma falha por caso no processo isolado do runner, sem HTTP.
const fields = ['title', 'summary', 'version']
const current = {id: 'doc-auditoria', p: 'p', title: 'Documento', summary: 'Resumo', version: '1'}
const operation = {type: 'update', project: 'p', collection: 'docs', key: current.id}
const verify = authorizeChange({userId: 'observador-local'}, () => 'observer')

function expectReadOnly() {
  for (const field of fields) {
    assert.throws(() => verify(operation, current, {...current, [field]: 'Exemplo'}),
      {status: 403}, 'Observe somente: ' + field)
  }
}

test('controle sem alteração da política', expectReadOnly)

for (const field of fields) {
  test('oráculo detecta ampliação individual de docs.' + field, () => {
    const original = PERMISSIONS.docs.fields[field]
    try {
      PERMISSIONS.docs.fields[field] = [...original, 'observer']
      assert.throws(expectReadOnly, error =>
        error.code === 'ERR_ASSERTION' && error.message.includes('Observe somente: ' + field))
    } finally {
      PERMISSIONS.docs.fields[field] = original
    }
    expectReadOnly()
  })
}
