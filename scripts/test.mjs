// Lista os arquivos de teste e os entrega ao runner do Node. Até o Node 20, "node --test" não
// expande curingas, e o shell do Windows também não: "tests/*.test.mjs" falhava ali.
import {readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const files = ['test.mjs', ...readdirSync(new URL('../tests', import.meta.url)).filter(name => name.endsWith('.test.mjs')).sort().map(name => 'tests/' + name)]
const result = spawnSync(process.execPath, ['--test', ...process.argv.slice(2), ...files], {cwd: root, stdio: 'inherit'})
process.exit(result.status ?? 1)
