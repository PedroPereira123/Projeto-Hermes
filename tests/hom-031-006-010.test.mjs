// Regressões de HOM-031-006 (bloqueio manual) e HOM-031-010 (identidade do estado restaurado).
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {seed} from '../dist/model.mjs'
import {applyImport} from '../dist/domain/sync.mjs'
import {createStore} from '../dist/domain/store.mjs'
import {demoSnapshot} from '../dist/data/github-demo.mjs'

function imported() {
  const s = seed(), snap = demoSnapshot()
  const item = snap.items[0]
  item.state = 'OPEN'; item.stateReason = null
  const {projectId: p} = applyImport(s, snap)
  const node = () => s.nodes.find(n => n.p === p && n.external.nodeId === item.nodeId)
  const status = value => {
    item.fields = [{fieldId: 'STATUS', name: 'Status', type: 'single_select', value}]
    applyImport(s, snap)
  }
  return {node, status}
}

test('HOM-031-006: bloqueio manual sobrevive ao ciclo Blocked → Todo no GitHub', () => {
  const {node, status} = imported()
  status('Todo')
  node().blocked = {reason: 'Impedimento humano'}
  status('Blocked')
  assert.deepEqual(node().blocked, {reason: 'Impedimento humano'})
  status('Todo')
  assert.deepEqual(node().blocked, {reason: 'Impedimento humano'})
})

test('HOM-031-006: bloqueio vindo do GitHub continua seguindo a origem', () => {
  const {node, status} = imported()
  status('Todo')
  node().blocked = null
  status('Blocked')
  assert.equal(node().blocked.source, 'github')
  status('Todo')
  assert.equal(node().blocked, null)
})

const memory = () => {
  const values = new Map()
  return {getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, v), removeItem: k => values.delete(k)}
}

test('HOM-031-010: cada restauração cria um estado com identidade nova, preservada na recarga', () => {
  const store = createStore(memory(), seed)
  const first = store.reset(), second = store.reset()
  assert.ok(first.epoch && second.epoch)
  assert.notEqual(first.epoch, second.epoch)
  assert.equal(store.load().state.epoch, second.epoch)
})

test('HOM-031-010: importar o mesmo backup nunca repete a identidade de um estado em uso', () => {
  const store = createStore(memory(), seed)
  const current = store.reset(), backup = store.exportBackup(current)
  const a = store.importBackup(backup), b = store.importBackup(backup)
  assert.ok(a.epoch && b.epoch)
  assert.equal(new Set([current.epoch, a.epoch, b.epoch]).size, 3)
})
