// Medições com dados sintéticos. Não acessa a rede. Uso: node scripts/benchmark.mjs
import {performance} from 'node:perf_hooks'
import os from 'node:os'
import {seed} from '../dist/model.mjs'
import {applyImport} from '../dist/domain/sync.mjs'
import {progressOf} from '../dist/domain/progress.mjs'
import {nextActions} from '../dist/domain/actions.mjs'
import {createStore} from '../dist/domain/store.mjs'
import {restrictRepositories} from '../server/github/provider.mjs'
import {syntheticSnapshot} from './synthetic.mjs'

const memory = new Map()
globalThis.window = {localStorage: {getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v), removeItem: k => memory.delete(k)}}
const {app} = await import('../dist/ui/core.mjs')
const nav = await import('../dist/ui/navigation.mjs')
const ops = await import('../dist/ui/operations.mjs')

const time = (work, runs = 5) => {
  const samples = []
  let result
  for (let i = 0; i < runs; i++) { const start = performance.now(); result = work(); samples.push(performance.now() - start) }
  return {ms: samples.sort((a, b) => a - b)[Math.floor(runs / 2)], result}
}

console.log('Ambiente:', process.version, os.type(), os.release(), '·', os.cpus()[0].model.trim(), '·', Math.round(os.totalmem() / 2 ** 30), 'GB')
const rows = []
for (const size of [100, 500, 1000]) {
  const snapshot = syntheticSnapshot(size)
  global.gc?.()
  const before = process.memoryUsage().heapUsed
  const normalize = time(() => restrictRepositories(snapshot, ['bench/a', 'bench/b']))
  const first = time(() => { const s = seed(); const r = applyImport(s, snapshot); return {s, p: r.projectId} }, 3)
  const {s, p} = first.result
  const again = time(() => applyImport(structuredClone(s), snapshot), 3)
  const progress = time(() => progressOf(s, p))
  const actions = time(() => nextActions(s, p))
  Object.assign(app, {s, p, project: s.projects.find(x => x.id === p), view: {}})
  const render = (page, view) => time(() => { app.id = ''; Object.assign(app.view, view); return page().length }, 3)
  const roadmap = render(nav.roadmap, {mode: 'segments', tab: 'Visão geral'})
  const tree = render(nav.roadmap, {mode: 'tree', tab: 'Visão geral'})
  const portfolio = render(ops.portfolio, {})
  const store = createStore(window.localStorage, seed)
  const save = time(() => store.save(s), 3)
  rows.push({nós: size, 'normalização ms': +normalize.ms.toFixed(1), 'importação ms': +first.ms.toFixed(1), 'ressinc. ms': +again.ms.toFixed(1), 'progresso ms': +progress.ms.toFixed(1), 'ações ms': +actions.ms.toFixed(1), 'roadmap ms': +roadmap.ms.toFixed(1), 'árvore ms': +tree.ms.toFixed(1), 'portfólio ms': +portfolio.ms.toFixed(1), 'salvar ms': +save.ms.toFixed(1), 'estado KB': Math.round(memory.get('atlas-v2').length / 1024), 'heap Δ MB': Math.round((process.memoryUsage().heapUsed - before) / 2 ** 20)})
}
console.table(rows)
