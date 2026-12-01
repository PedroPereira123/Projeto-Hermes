import {execFile, spawn} from 'node:child_process'
import {stat} from 'node:fs/promises'
import {promisify} from 'node:util'
import {realpath} from 'node:fs/promises'
import path from 'node:path'
import {failure, safePath, isMarkdown, limit} from '../memory/paths.mjs'

const exec = promisify(execFile)
const oid = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/
const validRef = ref => typeof ref === 'string' && ref.length <= 240 &&
  (ref === 'HEAD' || oid.test(ref) || /^[\p{L}\p{N}_][\p{L}\p{N}_./-]*$/u.test(ref)) &&
  !ref.includes('..') && !ref.endsWith('.') && !ref.split('/').some(p => !p || p.startsWith('.') || p.endsWith('.lock'))
const records = text => text.split('\0').filter(Boolean)

const interrupted = () => failure('Consulta Git cancelada.', 499)
const expired = () => failure('A consulta Git excedeu o orçamento de tempo.', 504)
const integer = (value, fallback, min, max) => {
  const number = value === undefined || value === null || value === '' ? fallback : Number(value)
  if (!Number.isInteger(number) || number < min || number > max) throw failure('Paginação inválida.')
  return number
}
const commitLines = text => text.trimEnd().split('\n').filter(Boolean).map(line => {
  const [commit, parents, date, refs, ...subject] = line.split('\t')
  return {commit, parents: parents.split(' ').filter(Boolean), date, refs, subject: subject.join('\t')}
})
const LOG_FORMAT = '--format=%H%x09%P%x09%cI%x09%D%x09%s'

// "strict": para repositórios não confiáveis. Só objetos Git; o worktree nunca é consultado (ADR-V04-005).
export async function createGitProvider(directory, {strict = false} = {}) {
  const root = await realpath(directory)
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)))
  Object.assign(env, {GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1', GIT_NO_REPLACE_OBJECTS: '1', GIT_CONFIG_NOSYSTEM: '1'})
  let filterOverrides = []
  const counters = {processes: 0, live: 0}
  // Configurações do repositório que acionariam programas externos ficam neutralizadas nas consultas.
  const command = args => ['--no-pager', '--literal-pathspecs', '-c', 'core.fsmonitor=false', '-c', 'log.showSignature=false', ...filterOverrides, '-C', root, ...args]
  const git = async (args, {allowMissing = false, maxBuffer = 8 * 1024 * 1024, encoding = 'utf8', signal} = {}) => {
    if (signal?.aborted) throw interrupted()
    try {
      counters.processes++
      const {stdout} = await exec('git', command(args), {env, timeout: 8000, maxBuffer, windowsHide: true, encoding, signal})
      return stdout
    } catch (error) {
      if (error.name === 'AbortError') throw interrupted()
      if (allowMissing && [1, 128].includes(error.code)) return null
      const tooLarge = error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER'
      throw failure(tooLarge ? 'Conteúdo Git acima do limite.' : 'Consulta Git indisponível.', tooLarge ? 413 : 422)
    }
  }
  const top = await realpath((await git(['rev-parse', '--show-toplevel'])).trim())
  if (path.relative(root, top)) throw failure('Autorize a raiz do repositório Git.')

  // Repositórios podem declarar filtros externos. Consultas do Atlas não os executam.
  // A lista é relida antes de cada leitura do worktree, pois a configuração pode mudar depois da criação do provedor.
  async function neutralizeFilters() {
    const filters = await git(['config', '--null', '--name-only', '--get-regexp', '^filter\\..*\\.(process|clean|smudge|required)$'], {allowMissing: true})
    filterOverrides = [...new Set(records(filters || ''))].flatMap(key =>
      ['-c', key + (key.endsWith('.required') ? '=false' : '=')])
  }
  if (!strict) await neutralizeFilters()

  // Um hash completo já verificado não muda; referências por nome são sempre relidas.
  const verifiedCommits = new Set()
  async function resolve(ref) {
    if (!validRef(ref)) throw failure('Referência Git inválida.')
    if (verifiedCommits.has(ref)) return ref
    const commit = (await git(['rev-parse', '--verify', '--end-of-options', ref + '^{commit}'], {allowMissing: true}))?.trim()
    if (!oid.test(commit || '')) throw failure('Referência Git não encontrada.', 404)
    if (verifiedCommits.size >= 1000) verifiedCommits.clear()
    verifiedCommits.add(commit)
    return commit
  }
  async function status() {
    if (strict) return []
    await neutralizeFilters()
    const rows = records(await git(['status', '--porcelain=v1', '-z', '--untracked-files=all', '--ignored=matching', '--ignore-submodules=all']))
    const result = []
    for (let i = 0; i < rows.length; i++) {
      const code = rows[i].slice(0, 2), file = rows[i].slice(3).replace(/\/$/, '')
      if (/[RC]/.test(code)) i++
      if (safePath(file)) result.push({path: file, code})
    }
    return result
  }
  async function history(ref = 'HEAD', file, page = {}) {
    if (file && !safePath(file)) throw failure('Caminho Git inválido.')
    const offset = integer(page.offset, 0, 0, 1000000), size = integer(page.limit, 50, 1, 200)
    const commit = await resolve(ref)
    return commitLines(await git(['log', '--no-show-signature', '--max-count=' + size, '--skip=' + offset, '--topo-order', LOG_FORMAT, commit, '--', ...(file ? [file] : [])]))
  }
  // Commits alcançáveis pelo destino e não pela base, por ancestralidade exata.
  async function exclusive(base, target, page = {}) {
    const offset = integer(page.offset, 0, 0, 1000000), size = integer(page.limit, 100, 1, 200)
    const [left, right] = await Promise.all([resolve(base), resolve(target)])
    const [count, text] = await Promise.all([
      git(['rev-list', '--count', left + '..' + right]),
      git(['log', '--no-show-signature', '--max-count=' + size, '--skip=' + offset, '--topo-order', LOG_FORMAT, left + '..' + right, '--'])
    ])
    const total = Number(count.trim()), commits = commitLines(text)
    return {base: left, target: right, total, offset, commits, hasMore: offset + commits.length < total}
  }
  async function commitDate(ref) {
    return (await git(['log', '--no-show-signature', '-n', '1', '--format=%cI', await resolve(ref), '--'])).trim()
  }
  // O Atlas não busca nada: informa quando alguém buscou pela última vez nesta cópia.
  async function lastFetch() {
    try {
      const common = path.resolve(root, (await git(['rev-parse', '--git-common-dir'])).trim())
      return (await stat(path.join(common, 'FETCH_HEAD'))).mtime.toISOString()
    } catch { return null }
  }
  async function overview() {
    const [commit, current, primary, refs, worktrees, changes, commits, fetched] = await Promise.all([
      resolve('HEAD'), git(['symbolic-ref', '--quiet', 'HEAD'], {allowMissing: true}),
      git(['symbolic-ref', '--quiet', 'refs/remotes/origin/HEAD'], {allowMissing: true}),
      git(['for-each-ref', '--count=500', '--format=%(refname)%09%(objectname)%09%(committerdate:iso-strict)', 'refs/heads', 'refs/remotes', 'refs/tags']),
      worktreeList(), status(), history(), lastFetch()
    ])
    const references = refs.trimEnd().split('\n').filter(Boolean).map(line => {
      const [ref, object, date] = line.trimEnd().split('\t')
      const kind = ref.split('/')[1]
      return {ref, object, date, kind, scope: kind === 'remotes' ? 'remote-known' : 'local'}
    })
    const trees = worktrees.map(entry => {
      const fields = Object.fromEntries(entry.map(line => [line.split(' ')[0], line.slice(line.indexOf(' ') + 1)]))
      return {name: path.basename(fields.worktree || ''), commit: fields.HEAD, branch: fields.branch || null, active: fields.worktree && !path.relative(root, fields.worktree)}
    })
    return {commit, current: current?.trim() || null, primary: primary?.trim() || references.find(x => ['refs/heads/main', 'refs/heads/master'].includes(x.ref))?.ref || null,
      references, worktrees: trees, status: changes, statusAvailable: !strict, trust: strict ? 'strict' : 'local', commits,
      provenance: {source: 'git local', queriedAt: new Date().toISOString(), lastFetch: fetched, note: 'Referências remotas refletem a última busca feita nesta cópia; o Atlas não consulta o servidor remoto.'}}
  }
  // "worktree list -z" exige Git 2.36. Versões anteriores usam o formato por linhas.
  async function worktreeList() {
    const nul = await git(['worktree', 'list', '--porcelain', '-z']).catch(() => null)
    if (nul !== null) return nul.split('\0\0').filter(Boolean).map(records)
    return (await git(['worktree', 'list', '--porcelain'])).split(/\n\n+/).filter(Boolean).map(entry => entry.split('\n').filter(Boolean))
  }
  async function tree(ref, paths, {signal} = {}) {
    const commit = await resolve(ref)
    const output = await git(['ls-tree', '-r', '-l', '-z', commit, '--', ...(paths || [])], {signal})
    return records(output).map(row => {
      const tab = row.indexOf('\t')
      const [mode, type, object, size] = row.slice(0, tab).trim().split(/\s+/)
      return {mode, type, object, size: Number(size), path: row.slice(tab + 1)}
    }).filter(item => item.type === 'blob' && /^100[67]/.test(item.mode) && safePath(item.path))
  }
  async function read(ref, file) {
    if (!safePath(file) || !isMarkdown(file)) throw failure('Documento Git inválido.')
    const entry = (await tree(ref, [file])).find(item => item.path === file)
    if (!entry) throw failure('Documento indisponível nesta revisão.', 404)
    return readBlob(entry)
  }
  const refusal = entry => !oid.test(entry.object) || !isMarkdown(entry.path) || !safePath(entry.path) || !/^100[67]/.test(entry.mode) ? failure('Documento Git inválido.')
    : entry.size > limit ? failure('Documento acima do limite.', 413) : null
  function decode(content) {
    try {
      if (content.includes(0)) throw Error()
      return new TextDecoder('utf-8', {fatal: true}).decode(content)
    } catch { throw failure('Documento binário ou fora de UTF-8.', 415) }
  }
  async function readBlob(entry, {signal} = {}) {
    const refused = refusal(entry)
    if (refused) throw refused
    return decode(await git(['cat-file', 'blob', entry.object], {maxBuffer: limit, encoding: 'buffer', signal}))
  }
  // Todos os objetos em um único "git cat-file --batch" (CLA-AUD-008). Objetos crus: nenhum filtro é aplicado.
  // Devolve Map caminho → {content} ou {error}; só tempo, cancelamento ou falha do processo rejeitam.
  async function readBlobs(entries, {signal, deadline = Date.now() + 20000} = {}) {
    if (signal?.aborted) throw interrupted()
    const results = new Map(), wanted = new Map()
    for (const entry of entries) {
      const refused = refusal(entry)
      if (refused) results.set(entry.path, {error: refused})
      else if (wanted.has(entry.object)) wanted.get(entry.object).push(entry)
      else wanted.set(entry.object, [entry])
    }
    if (!wanted.size) return results
    const remaining = deadline - Date.now()
    if (remaining <= 0) throw expired()
    const objects = [...wanted.keys()]
    await new Promise((resolve, reject) => {
      counters.processes++
      const child = spawn('git', command(['cat-file', '--batch']), {env, windowsHide: true, stdio: ['pipe', 'pipe', 'ignore']})
      // Processos ainda vivos: o diretório de trabalho deles é a raiz do repositório (REM-001).
      counters.live++
      child.once('close', () => { counters.live-- })
      let chunks = [], buffered = 0, need = null, next = 0, done = false
      const finish = error => {
        if (done) return
        done = true
        clearTimeout(timer)
        signal?.removeEventListener('abort', cancel)
        if (error) child.kill()
        // IND-V04-012 (REM-001): o resultado só sai depois que o processo saiu; vivo, ele mantém a raiz do
        // repositório como diretório de trabalho. A espera é limitada para nunca prender a consulta.
        const settle = () => { clearTimeout(guard); if (error) reject(error); else resolve() }
        const exited = child.pid === undefined || child.exitCode !== null || child.signalCode !== null
        const guard = exited ? null : setTimeout(() => { child.kill(); settle() }, 5000)
        if (exited) settle(); else child.once('close', settle)
      }
      const timer = setTimeout(() => finish(expired()), remaining)
      const cancel = () => finish(interrupted())
      signal?.addEventListener('abort', cancel, {once: true})
      const take = () => {
        const all = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks)
        chunks = [all]
        return all
      }
      const consume = length => {
        const all = take()
        chunks = [all.subarray(length)]
        buffered -= length
        return all.subarray(0, length)
      }
      child.stdout.on('data', chunk => {
        chunks.push(chunk)
        buffered += chunk.length
        try {
          while (next < objects.length) {
            if (need === null) {
              const end = take().indexOf(10)
              if (end < 0) { if (buffered > 200) throw failure('Consulta Git indisponível.', 422); return }
              const [object, type, size] = consume(end + 1).toString('utf8').trim().split(' ')
              if (object !== objects[next] || type !== 'blob' || !(Number(size) >= 0 && Number(size) <= limit)) throw failure('Consulta Git indisponível.', 422)
              need = Number(size)
            }
            if (buffered < need + 1) return
            const content = consume(need + 1).subarray(0, need)
            let result
            try { result = {content: decode(content)} } catch (error) { result = {error} }
            for (const entry of wanted.get(objects[next])) results.set(entry.path, result)
            next++
            need = null
          }
          finish()
        } catch (error) { finish(error) }
      })
      child.on('error', () => finish(failure('Consulta Git indisponível.', 422)))
      child.on('close', () => finish(next === objects.length ? null : failure('Consulta Git indisponível.', 422)))
      child.stdin.on('error', () => {})
      child.stdin.end(objects.join('\n') + '\n')
    })
    return results
  }
  async function compare(base, target, mode = 'snapshot') {
    if (!['snapshot', 'contribution'].includes(mode)) throw failure('Modo de comparação inválido.')
    const [left, right] = await Promise.all([resolve(base), resolve(target)])
    const [common, count] = await Promise.all([
      git(['merge-base', '--all', left, right], {allowMissing: true}),
      git(['rev-list', '--left-right', '--count', left + '...' + right])
    ])
    const mergeBases = common?.trim().split('\n').filter(Boolean) || []
    const [behind, ahead] = count.trim().split(/\s+/).map(Number)
    const from = mode === 'contribution' ? mergeBases.length === 1 ? mergeBases[0] : null : left
    if (!from) return {left, right, from, mode, behind, ahead, mergeBases, changes: [], restricted: 0}
    const args = ['diff', '--no-ext-diff', '--no-textconv', '--find-renames', '-l200', '--ignore-submodules=all']
    const [names, stats] = await Promise.all([
      git([...args, '--name-status', '-z', from, right, '--']),
      git([...args, '--numstat', '-z', from, right, '--'])
    ])
    const rows = records(names), changes = [], numbers = stats.split('\0'), byPath = new Map()
    let restricted = 0
    for (let i = 0; i < numbers.length && numbers[i]; i++) {
      const [added, removed, first] = numbers[i].split('\t', 3)
      const file = first === '' ? numbers[i += 2] : first
      byPath.set(file, {added: added === '-' ? null : Number(added), removed: removed === '-' ? null : Number(removed)})
    }
    for (let i = 0; i < rows.length;) {
      const change = rows[i++], first = rows[i++], renamed = /^[RC]/.test(change)
      const file = renamed ? rows[i++] : first
      if (!safePath(file) || !safePath(first)) { restricted++; continue }
      changes.push({path: file, previousPath: renamed ? first : null, change, ...byPath.get(file)})
    }
    return {left, right, from, mode, behind, ahead, mergeBases, changes, restricted}
  }
  async function patch(from, to, file, previousPath) {
    if (![file, ...(previousPath ? [previousPath] : [])].every(safePath)) throw failure('Caminho Git inválido.')
    const [left, right] = await Promise.all([resolve(from), resolve(to)])
    return git(['diff', '--no-ext-diff', '--no-textconv', '--no-color', '--find-renames', '--ignore-submodules=all',
      left, right, '--', file, ...(previousPath ? [previousPath] : [])], {maxBuffer: limit})
  }
  async function checkpoint(value) {
    if (!oid.test(value || '')) throw failure('O checkpoint precisa de um hash de commit completo.')
    const commit = await resolve(value)
    const refs = (await git(['for-each-ref', '--count=200', '--contains=' + commit, '--format=%(refname)', 'refs/heads', 'refs/remotes', 'refs/tags']))
      .trim().split('\n').filter(Boolean)
    return {commit, refs, remoteTracking: refs.some(ref => ref.startsWith('refs/remotes/'))}
  }
  return {resolve, overview, status, tree, read, readBlob, readBlobs, history, exclusive, commitDate, lastFetch, compare, patch, checkpoint, strict, stats: () => ({...counters})}
}
