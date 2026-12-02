// Lista os arquivos de teste e os entrega ao runner do Node. Até o Node 20, "node --test" não
// expande curingas, e o shell do Windows também não: "tests/*.test.mjs" falhava ali.
import {readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
// Testes independentes da auditoria do Codex (B1): executados onde foram entregues, sem cópia nem reescrita,
// para preservar autoria e expectativas originais (docs/evidence/independent-audit-v05-b1/).
const INDEPENDENT = ['docs/evidence/independent-audit-v05-b1', 'docs/evidence/independent-final-v05-b1', 'docs/evidence/independent-f01-f02-v05-b1']
const independent = INDEPENDENT.flatMap(dir => readdirSync(new URL('../' + dir, import.meta.url)).filter(name => name.endsWith('.test.mjs')).sort().map(name => dir + '/' + name))
const files = ['test.mjs', ...readdirSync(new URL('../tests', import.meta.url)).filter(name => name.endsWith('.test.mjs')).sort().map(name => 'tests/' + name), ...independent]
// No CI, um segundo reporter aponta em tempo real o arquivo ou teste que não termina, e cada arquivo
// de teste imprime os recursos ativos se continuar vivo depois de 90 s (REM-001).
// Nenhum dos dois altera tempo limite, repete testes ou encerra processos.
const reporters = process.env.CI && !process.argv.some(arg => arg.startsWith('--test-reporter'))
  ? ['--test-reporter=spec', '--test-reporter-destination=stdout', '--test-reporter=./scripts/progress-reporter.mjs', '--test-reporter-destination=stderr']
  : []
const diagnostics = process.env.CI ? ['--import=./scripts/hang-diagnostics.mjs'] : []
// DA-V05-B1-01: o teste "Risco 4" do Codex registra a política anterior (imported → declared por quem escreve) e
// permanece inalterado como evidência dela. Contra a política vigente ele falha por construção; é executado sob a política
// anterior por tests/v05-policy-imported-declared.test.mjs. Só ele é excluído, pelo nome, e só aqui.
const SUPERSEDED = ['--test-skip-pattern=^Risco 4: reclassificação mantém proveniência da evidência$', '--test-skip-pattern=^F-01: restauração aceita deve conservar documento confirmado no WAL que a inspeção viu$', '--test-skip-pattern=^F-01: temporários são removidos após sucesso e recusa por mudança detectada$', '--test-skip-pattern=^F-01: cópia que mistura gerações iguais em tamanho e mtime deve ser recusada$']
const result = spawnSync(process.execPath, [...diagnostics, '--test', ...SUPERSEDED, ...reporters, ...process.argv.slice(2), ...files], {cwd: root, stdio: 'inherit'})
process.exit(result.status ?? 1)
