// B2R-01a: campanha de mutações dirigida ao contrato de abertura/encerramento do SQLite e à liberação da trava.
// Para cada mutação (scripts/meta-audit/mutations-b2r01a.json): aplica o trecho (deve ocorrer exatamente uma vez), roda cada
// grupo de testes com o MESMO Node que executa este script (process.execPath), registra TODOS os testes que falharam por
// grupo e restaura o arquivo (conferido por hash). Antes, um controle sem mutação precisa passar em todos os grupos.
// Sai com 1 se o controle falhar ou se alguma mutação sobreviver, esgotar o tempo ou for inválida.
// Uso: node scripts/meta-audit/b2r01a-mutations.mjs <pasta-de-saída> [M01,M02,...]
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import path from 'node:path'

const repo = fileURLToPath(new URL('../..', import.meta.url))
const [out = path.join(repo, 'mutation-results'), only] = process.argv.slice(2)
mkdirSync(out, {recursive: true})
const MUTATIONS = JSON.parse(readFileSync(new URL('./mutations-b2r01a.json', import.meta.url), 'utf8'))
// Grupo 1: os testes novos (devem matar sozinhos toda mutação). Grupo 2: matriz do ciclo de vida já existente (informativo).
const GROUPS = [
  {name: 'rem4-abertura', files: ['tests/v05-b2-rem4-abertura-sqlite.test.mjs']},
  {name: 'rem2-ciclo-vida', files: ['tests/v05-b2-rem2-ciclo-vida.test.mjs']}
]
const TIMEOUT_MS = 180000
const sha = text => createHash('sha256').update(text).digest('hex')

function run(files) {
  return new Promise(resolve => {
    const started = Date.now()
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(ATLAS_|HERMES_|B2R_|NODE_OPTIONS$)/.test(key)))
    const child = spawn(process.execPath, ['--test', '--test-reporter=tap', ...files], {cwd: repo, env, stdio: ['ignore', 'pipe', 'pipe']})
    let stdout = ''
    child.stdout.on('data', data => { stdout += data })
    child.stderr.resume()
    const timer = setTimeout(() => child.kill('SIGKILL'), TIMEOUT_MS)
    child.on('close', (code, signal) => {
      clearTimeout(timer)
      const failed = [...stdout.matchAll(/^not ok \d+ - (.+)$/gm)].map(match => match[1].trim()).filter(name => !/^tests[\\/]/.test(name))
      const fail = Number(/^# fail (\d+)/m.exec(stdout)?.[1] || 0)
      resolve({timeout: !!signal, killed: !signal && (code !== 0 || fail > 0), failed, seconds: Math.round((Date.now() - started) / 1000)})
    })
  })
}

async function evaluate() {
  const groups = {}
  for (const group of GROUPS) groups[group.name] = await run(group.files)
  return groups
}

const report = {node: process.version, platform: process.platform, control: null, mutations: []}
const control = await evaluate()
report.control = Object.fromEntries(Object.entries(control).map(([name, r]) => [name, {ok: !r.killed && !r.timeout, failed: r.failed}]))
if (Object.values(control).some(r => r.killed || r.timeout)) {
  console.error('CONTROLE FALHOU', JSON.stringify(report.control))
  writeFileSync(path.join(out, 'b2r01a-mutations.json'), JSON.stringify(report, null, 1))
  process.exit(1)
}
console.error('controle: árvore sem mutação passa em todos os grupos (' + process.version + ')')

for (const m of MUTATIONS) {
  if (only && !only.split(',').includes(m.id)) continue
  const file = path.join(repo, m.file), original = readFileSync(file, 'utf8'), crlf = original.includes('\r\n')
  const from = crlf ? m.from.replace(/\n/g, '\r\n') : m.from, to = crlf ? m.to.replace(/\n/g, '\r\n') : m.to
  const hits = original.split(from).length - 1
  let entry = {id: m.id, classe: m.classe, what: m.what, file: m.file}
  if (hits !== 1) entry = {...entry, status: 'INVALIDA', detail: 'trecho encontrado ' + hits + ' vezes'}
  else {
    writeFileSync(file, original.replace(from, () => to))
    let groups
    try { groups = await evaluate() } finally { writeFileSync(file, original) }
    if (sha(readFileSync(file, 'utf8')) !== sha(original)) throw Error('restauração falhou: ' + m.file)
    const killers = Object.entries(groups).filter(([, r]) => r.killed).map(([name]) => name)
    const timeout = Object.values(groups).some(r => r.timeout)
    entry = {...entry, status: groups['rem4-abertura'].killed ? 'MORTA' : killers.length ? 'MORTA-SO-POR-TESTES-ANTERIORES' : timeout ? 'TEMPO ESGOTADO' : 'SOBREVIVEU',
      killers, killedBy: Object.fromEntries(Object.entries(groups).map(([name, r]) => [name, r.failed]))}
  }
  report.mutations.push(entry)
  console.error(entry.status.padEnd(14), m.id, '·', m.classe)
}

writeFileSync(path.join(out, 'b2r01a-mutations.json'), JSON.stringify(report, null, 1))
const lines = ['id\tclasse\tresultado\tgrupos\ttestes que falharam (rem4-abertura)\ttestes que falharam (rem2-ciclo-vida)']
for (const e of report.mutations) lines.push([e.id, e.classe, e.status + (e.detail ? ' (' + e.detail + ')' : ''), (e.killers || []).join('+'), (e.killedBy?.['rem4-abertura'] || []).join(' | '), (e.killedBy?.['rem2-ciclo-vida'] || []).join(' | ')].join('\t'))
writeFileSync(path.join(out, 'b2r01a-mutations.tsv'), lines.join('\n') + '\n')
const bad = report.mutations.filter(e => e.status !== 'MORTA')
console.log(JSON.stringify({node: process.version, total: report.mutations.length, mortas: report.mutations.length - bad.length, naoMortas: bad.map(e => e.id + ':' + e.status)}))
if (bad.length) process.exitCode = 1
