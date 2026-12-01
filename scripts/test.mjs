// Lista os arquivos de teste e os entrega ao runner do Node. Até o Node 20, "node --test" não
// expande curingas, e o shell do Windows também não: "tests/*.test.mjs" falhava ali.
import {readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
// Testes independentes da auditoria do Codex (B1): executados onde foram entregues, sem cópia nem reescrita,
// para preservar autoria e expectativas originais (docs/evidence/independent-audit-v05-b1/).
const INDEPENDENT = 'docs/evidence/independent-audit-v05-b1'
const independent = readdirSync(new URL('../' + INDEPENDENT, import.meta.url)).filter(name => name.endsWith('.test.mjs')).sort().map(name => INDEPENDENT + '/' + name)
const files = ['test.mjs', ...readdirSync(new URL('../tests', import.meta.url)).filter(name => name.endsWith('.test.mjs')).sort().map(name => 'tests/' + name), ...independent]
// No CI, um segundo reporter aponta em tempo real o arquivo ou teste que não termina, e cada arquivo
// de teste imprime os recursos ativos se continuar vivo depois de 90 s (REM-001).
// Nenhum dos dois altera tempo limite, repete testes ou encerra processos.
const reporters = process.env.CI && !process.argv.some(arg => arg.startsWith('--test-reporter'))
  ? ['--test-reporter=spec', '--test-reporter-destination=stdout', '--test-reporter=./scripts/progress-reporter.mjs', '--test-reporter-destination=stderr']
  : []
const diagnostics = process.env.CI ? ['--import=./scripts/hang-diagnostics.mjs'] : []
const result = spawnSync(process.execPath, [...diagnostics, '--test', ...reporters, ...process.argv.slice(2), ...files], {cwd: root, stdio: 'inherit'})
process.exit(result.status ?? 1)
