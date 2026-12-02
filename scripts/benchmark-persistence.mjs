// Mede a persistência central com estados sintéticos. Uso: node scripts/benchmark-persistence.mjs [tamanhos]
import {mkdtempSync, rmSync, statSync} from 'node:fs'
import {performance} from 'node:perf_hooks'
import os from 'node:os'
import path from 'node:path'
import {openRepository, SERVER_AUTHORITY} from '../server/persistence/repository.mjs'
import {diffStates} from '../dist/domain/changes.mjs'
import {applyImport} from '../dist/domain/sync.mjs'
import {seed} from '../dist/model.mjs'
import {syntheticSnapshot} from './synthetic.mjs'

const timed = work => { const start = performance.now(); const result = work(); return {ms: +(performance.now() - start).toFixed(1), result} }
const median = (work, runs = 5) => Array.from({length: runs}, (_, i) => timed(() => work(i)).ms).sort((a, b) => a - b)[Math.floor(runs / 2)]
const sizes = process.argv.slice(2).map(Number).filter(Boolean)
console.log('Ambiente:', process.version, os.type(), os.release(), '·', os.cpus()[0].model.trim())
const rows = []
for (const size of sizes.length ? sizes : [100, 500, 1000]) {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'hermes-bench-db-'))
  const file = path.join(directory, 'hermes.db'), repo = openRepository(file)
  try {
    const state = seed()
    const {projectId} = applyImport(state, syntheticSnapshot(size))
    const replace = timed(() => repo.replaceState(state, {origin: 'seed'})).ms
    const load = median(() => repo.loadState())
    let loaded = repo.loadState()
    const write = median(i => {
      const next = structuredClone(loaded.state)
      next.nodes.find(n => n.p === projectId).weight = i + 2
      const result = repo.applyChanges({opId: 'bench-' + i, epoch: loaded.epoch, ops: diffStates(loaded.state, next, loaded.versions), authority: SERVER_AUTHORITY})
      if (result.status !== 'applied') throw Error(JSON.stringify(result))
      loaded = repo.loadState()
    })
    const diff = median(() => diffStates(loaded.state, structuredClone(loaded.state), loaded.versions))
    const backup = timed(() => repo.backup('bench')).ms
    rows.push({'nós importados': size, 'carga inicial ms': replace, 'ler estado ms': load, 'ciclo de uma edição ms': write, 'diferença no cliente ms': diff, 'backup ms': backup, 'banco KB': Math.round((statSync(file).size + (statSync(file + '-wal', {throwIfNoEntry: false})?.size || 0)) / 1024)})
  } finally { repo.close(); rmSync(directory, {recursive: true, force: true}) }
}
console.table(rows)
console.log(JSON.stringify(rows))
