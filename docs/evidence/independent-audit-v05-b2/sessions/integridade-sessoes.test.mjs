import assert from 'node:assert/strict'
import {copyFileSync, mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {test} from 'node:test'
import {openRepository} from '../../../../server/persistence/repository.mjs'
import {authorizeChange} from '../../../../server/auth/permissions.mjs'
import {seed} from '../../../../dist/model.mjs'
import {validate} from '../../../../dist/domain/validate.mjs'
import {openRuns} from '../../../../dist/domain/ops.mjs'

function rows(db, name, columns) {
  const projection = columns.map(column => '"' + column + '"').join(', ')
  return db.prepare('SELECT ' + projection + ' FROM "' + name + '" ORDER BY ' + projection).all()
}

// As fixtures são bancos sintéticos versionados e produzidos por revisões publicadas.
// Testa o conteúdo de toda tabela publicada, mesmo das tabelas não expostas no estado.
for (const fixture of ['db-v0.4.0.db', 'db-b1-5bfad90.db']) {
  test('migração e reabertura preservam todas as linhas e colunas publicadas: ' + fixture, t => {
    const scratch = mkdtempSync(join(tmpdir(), 'hermes-auditoria-b2-migracao-'))
    t.after(() => rmSync(scratch, {recursive:true, force:true}))
    const file = join(scratch, 'hermes.db')
    copyFileSync(new URL('../../../../tests/fixtures/' + fixture, import.meta.url), file)
    const old = new DatabaseSync(file, {readOnly:true})
    let expected
    try {
      assert.equal(old.prepare('PRAGMA user_version').get().user_version, 4)
      const names = old.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all()
      expected = names.map(({name}) => {
        const columns = old.prepare('PRAGMA table_info("' + name + '")').all().map(c => c.name)
        return {name, columns, data: rows(old, name, columns)}
      })
    } finally { old.close() }
    for (let iteration = 0; iteration < 2; iteration++) {
      openRepository(file).close()
      const updated = new DatabaseSync(file, {readOnly:true})
      try {
        assert.equal(updated.prepare('PRAGMA user_version').get().user_version, 6)
        assert.deepEqual(updated.prepare('PRAGMA foreign_key_check').all(), [])
        for (const {name, columns, data} of expected) {
          assert.deepEqual(rows(updated, name, columns), data, name)
        }
      } finally { updated.close() }
    }
  })
}

const identity = 'usr-auditoria-b2'
const projects = [{id:'auditoria'}]
const run = (id, state, predecessor) => ({id, p:'auditoria', ownerAccount:identity, agent:identity, state, predecessor})
const problems = agentRuns => validate({projects, nodes:[], agentRuns}, ['auditoria'])

test('cadeia acíclica de retomada preserva a sessão mais recente em aberto', () => {
  const sessions = [run('primeira','paused'), run('segunda','interrupted','primeira'), run('terceira','started','segunda')]
  assert.deepEqual(problems(sessions), [])
  assert.deepEqual(openRuns(sessions).map(session => session.id), ['terceira'])
})

test('validação de integridade rejeita ciclos indiretos na cadeia de retomada', () => {
  const sessions = [run('primeira','paused','segunda'), run('segunda','paused','primeira')]
  assert.ok(problems(sessions).length > 0, 'uma cadeia circular não pode suprimir todas as sessões da projeção de abertas')
})


test('Learning Log nasce candidato ou é recusado antes de persistir (C5)', t => {
  const scratch = mkdtempSync(join(tmpdir(), 'hermes-auditoria-b2-learning-'))
  const repo = openRepository(join(scratch, 'hermes.db'))
  t.after(() => { repo.close(); rmSync(scratch, {recursive:true, force:true}) })
  repo.replaceState(seed())
  const session = repo.loadState().state.agentRuns[0]
  const id = 'aprendizado-auditoria-c5'
  const actor = {userId:'usr-auditor'}
  const input = curation => ({type:'create', collection:'learningLog', project:session.p, key:id,
    record:{id, p:session.p, run:session.id, problem:'Observação sintética', ...curation}})
  const apply = (n, op) => repo.applyChanges({opId:'auditoria-c5-' + n, epoch:repo.epoch(),
    userId:actor.userId, authorize:authorizeChange(actor, () => 'collaborator'), ops:[op]})
  const defaulted = apply(1, input())
  if (defaulted.status === 'invalid') {
    assert.equal(apply(2, input({curation:'candidate'})).status, 'applied')
  } else {
    assert.equal(defaulted.status, 'applied')
  }
  assert.equal(repo.record('learningLog', session.p, id).record.curation, 'candidate')
})
