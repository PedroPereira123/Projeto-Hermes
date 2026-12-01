// Mede a leitura de documentos do Git com repositórios sintéticos temporários. Uso: node scripts/benchmark-memory.mjs [tamanhos]
import {execFileSync} from 'node:child_process'
import {mkdtemp, rm} from 'node:fs/promises'
import {performance} from 'node:perf_hooks'
import os from 'node:os'
import path from 'node:path'
import {createGitProvider} from '../server/git/local.mjs'
import {createLocalVault} from '../server/memory/local.mjs'

async function repository(size) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'hermes-bench-'))
  const git = (args, input) => execFileSync('git', ['-C', root, ...args], {input, maxBuffer: 64 * 1024 * 1024})
  git(['init', '-q', '-b', 'main'])
  git(['config', 'core.autocrlf', 'false'])
  const who = 'Fixture <fixture@example.test> 1796000000 +0000'
  let stream = 'commit refs/heads/main\ncommitter ' + who + '\ndata 4\nbase\n'
  for (let i = 0; i < size; i++) {
    const content = '---\nid: DOC-' + i + '\ntags: [sintetico]\n---\n# Documento sintético ' + i + '\n\n' + ('Parágrafo fictício de requisito ' + i + '. ').repeat(30) + '\n[[DOC-' + ((i + 1) % size) + ']]\n'
    stream += 'M 100644 inline vault/g' + Math.floor(i / 200) + '/doc-' + i + '.md\ndata ' + Buffer.byteLength(content) + '\n' + content + '\n'
  }
  git(['fast-import', '--quiet'], stream)
  git(['reset', '-q', '--hard', 'main'])
  return root
}

const timed = async work => { const start = performance.now(); const result = await work(); return {ms: Math.round(performance.now() - start), result} }
const sizes = process.argv.slice(2).map(Number).filter(Boolean)
console.log('Ambiente:', process.version, os.type(), os.release(), '·', os.cpus()[0].model.trim(), '·', execFileSync('git', ['--version'], {encoding: 'utf8'}).trim())
const rows = []
for (const size of sizes.length ? sizes : [100, 500, 1000, 5000]) {
  const root = await repository(size)
  try {
    const git = await createGitProvider(root)
    const entries = await git.tree('HEAD', ['vault'])
    const row = {documentos: size}
    // Um processo por documento: o método da v0.3.
    row['um processo por blob (ms)'] = (await timed(async () => { for (const entry of entries) await git.readBlob(entry) })).ms
    if (git.readBlobs) row['cat-file --batch (ms)'] = (await timed(() => git.readBlobs(entries))).ms
    const vault = await createLocalVault(root, ['vault'], {git})
    const first = await timed(() => vault.refresh())
    row['índice commitado (ms)'] = first.ms
    row.indexados = first.result.documents.length
    const again = await timed(() => vault.refresh())
    row['reindexação em cache (ms)'] = again.ms
    row['relidos no cache'] = again.result.parsed
    const other = await createLocalVault(root, ['vault'], {git})
    row['revisão histórica (ms)'] = (await timed(() => other.revision('HEAD'))).ms
    if (size > 1000 && git.readBlobs) {
      // O limite padrão do índice é 1.000 documentos; aqui ele é ampliado só para medir.
      const full = await createLocalVault(root, ['vault'], {git, maximum: size, budget: 64 * 1024 * 1024})
      const complete = await timed(() => full.refresh())
      row['índice sem o corte (ms)'] = complete.ms
      row['indexados sem o corte'] = complete.result.documents.length
    }
    rows.push(row)
  } finally { await rm(root, {recursive: true, force: true, maxRetries: 5}) }
}
console.table(rows)
console.log(JSON.stringify(rows))
