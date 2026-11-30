import {execFile} from 'node:child_process'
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

export async function createGitProvider(directory) {
  const root = await realpath(directory)
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)))
  Object.assign(env, {GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1', GIT_NO_REPLACE_OBJECTS: '1', GIT_CONFIG_NOSYSTEM: '1'})
  let filterOverrides = []
  const git = async (args, {allowMissing = false, maxBuffer = 8 * 1024 * 1024, encoding = 'utf8'} = {}) => {
    try {
      // Configurações do repositório que acionariam programas externos ficam neutralizadas nas consultas.
      const {stdout} = await exec('git', ['--no-pager', '--literal-pathspecs', '-c', 'core.fsmonitor=false', '-c', 'log.showSignature=false', ...filterOverrides, '-C', root, ...args],
        {env, timeout: 8000, maxBuffer, windowsHide: true, encoding})
      return stdout
    } catch (error) {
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
  await neutralizeFilters()

  async function resolve(ref) {
    if (!validRef(ref)) throw failure('Referência Git inválida.')
    const commit = (await git(['rev-parse', '--verify', '--end-of-options', ref + '^{commit}'], {allowMissing: true}))?.trim()
    if (!oid.test(commit || '')) throw failure('Referência Git não encontrada.', 404)
    return commit
  }
  async function status() {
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
  async function history(ref = 'HEAD', file) {
    if (file && !safePath(file)) throw failure('Caminho Git inválido.')
    const commit = await resolve(ref)
    const text = await git(['log', '--no-show-signature', '-n', '50', '--topo-order', '--format=%H%x09%P%x09%cI%x09%D%x09%s', commit, '--', ...(file ? [file] : [])])
    return text.trimEnd().split('\n').filter(Boolean).map(line => {
      const [commit, parents, date, refs, ...subject] = line.split('\t')
      return {commit, parents: parents.split(' ').filter(Boolean), date, refs, subject: subject.join('\t')}
    })
  }
  async function overview() {
    const [commit, current, primary, refs, worktrees, changes, commits] = await Promise.all([
      resolve('HEAD'), git(['symbolic-ref', '--quiet', 'HEAD'], {allowMissing: true}),
      git(['symbolic-ref', '--quiet', 'refs/remotes/origin/HEAD'], {allowMissing: true}),
      git(['for-each-ref', '--count=500', '--format=%(refname)%09%(objectname)%09%(committerdate:iso-strict)', 'refs/heads', 'refs/remotes', 'refs/tags']),
      worktreeList(), status(), history()
    ])
    const references = refs.trimEnd().split('\n').filter(Boolean).map(line => {
      const [ref, object, date] = line.trimEnd().split('\t')
      return {ref, object, date, kind: ref.split('/')[1]}
    })
    const trees = worktrees.map(entry => {
      const fields = Object.fromEntries(entry.map(line => [line.split(' ')[0], line.slice(line.indexOf(' ') + 1)]))
      return {name: path.basename(fields.worktree || ''), commit: fields.HEAD, branch: fields.branch || null, active: fields.worktree && !path.relative(root, fields.worktree)}
    })
    return {commit, current: current?.trim() || null, primary: primary?.trim() || references.find(x => ['refs/heads/main', 'refs/heads/master'].includes(x.ref))?.ref || null,
      references, worktrees: trees, status: changes, commits}
  }
  // "worktree list -z" exige Git 2.36. Versões anteriores usam o formato por linhas.
  async function worktreeList() {
    const nul = await git(['worktree', 'list', '--porcelain', '-z']).catch(() => null)
    if (nul !== null) return nul.split('\0\0').filter(Boolean).map(records)
    return (await git(['worktree', 'list', '--porcelain'])).split(/\n\n+/).filter(Boolean).map(entry => entry.split('\n').filter(Boolean))
  }
  async function tree(ref, paths) {
    const commit = await resolve(ref)
    const output = await git(['ls-tree', '-r', '-l', '-z', commit, '--', ...(paths || [])])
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
  async function readBlob(entry) {
    if (!oid.test(entry.object) || !isMarkdown(entry.path) || !safePath(entry.path) || !/^100[67]/.test(entry.mode)) throw failure('Documento Git inválido.')
    if (entry.size > limit) throw failure('Documento acima do limite.', 413)
    const content = await git(['cat-file', 'blob', entry.object], {maxBuffer: limit, encoding: 'buffer'})
    try {
      if (content.includes(0)) throw Error()
      return new TextDecoder('utf-8', {fatal: true}).decode(content)
    } catch { throw failure('Documento binário ou fora de UTF-8.', 415) }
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
  return {resolve, overview, status, tree, read, readBlob, history, compare, patch, checkpoint}
}
