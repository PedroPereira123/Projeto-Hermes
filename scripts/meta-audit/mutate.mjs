// Meta-auditoria: aplica uma mutação por vez, roda os testes indicados e restaura o arquivo original.
import {readFileSync, writeFileSync, appendFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
// Uso: node scripts/meta-audit/mutate.mjs [saída.tsv] [M01,M02,...]. Cada mutação deve morrer (algum teste falha).
// MUTATIONS=<arquivo.json> troca o conjunto; entradas sem "tests" usam MUTATION_TESTS (lista separada por vírgula).
// O arquivo é restaurado do conteúdo lido antes da mutação; não rode com alterações em andamento nesses arquivos.
const repo = fileURLToPath(new URL('../..', import.meta.url))
const [out = 'mutation-results.tsv', only] = process.argv.slice(2)
const M = JSON.parse(readFileSync(process.env.MUTATIONS || new URL('./mutations.json', import.meta.url)))
const DEFAULT_TESTS = (process.env.MUTATION_TESTS || '').split(',').filter(Boolean)
for (const m of M) {
  if (only && !only.split(',').includes(m.id)) continue
  const file = repo + '/' + m.file, original = readFileSync(file, 'utf8')
  const from = m.from.replace(/\n/g, original.includes('\r\n') ? '\r\n' : '\n')
  const hits = original.split(from).length - 1
  if (hits !== 1) { appendFileSync(out, `${m.id}\tINVALIDA (${hits} ocorrências)\t-\t${m.what}\n`); continue }
  writeFileSync(file, original.replace(from, m.to))
  try {
    const t0 = Date.now()
    const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...(m.tests || DEFAULT_TESTS)], {cwd: repo, encoding: 'utf8', timeout: 240000})
    const fail = /^# fail (\d+)/m.exec(r.stdout)?.[1]
    // Tempo esgotado não prova que um teste detectou a mutação: fica registrado à parte (IND-V04-007).
    if (r.error || r.signal) { appendFileSync(out, `${m.id}\tTEMPO ESGOTADO\t${Math.round((Date.now() - t0) / 1000)}s\t${m.what}\t\n`); continue }
    const killed = r.status !== 0 || (fail && fail !== '0')
    const names = [...r.stdout.matchAll(/^not ok \d+ - (.+)$/gm)].map(x => x[1]).filter(n => !n.startsWith('tests')).slice(0, 3).join(' | ')
    appendFileSync(out, `${m.id}\t${killed ? 'MORTA' : 'SOBREVIVEU'}\t${Math.round((Date.now() - t0) / 1000)}s\t${m.what}\t${names}\n`)
  } finally { writeFileSync(file, original) }
}
