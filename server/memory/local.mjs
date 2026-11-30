import {readdir, realpath, lstat, open} from 'node:fs/promises'
import {constants} from 'node:fs'
import path from 'node:path'
import {excluded, failure, inside, isMarkdown, limit, safePath} from './paths.mjs'
import {parseNote, relate, searchNotes} from './document.mjs'

const maximum = 1000
const budget = 10 * 1024 * 1024
const sort = (a, b) => a < b ? -1 : a > b ? 1 : 0

export async function createLocalVault(directory, roots, {exclude = [], git, includeUncommitted = false} = {}) {
  const root = await realpath(directory)
  if (!Array.isArray(roots) || !roots.length || roots.some(item => !safePath(item)) || !Array.isArray(exclude) || exclude.some(item => !safePath(item))) throw failure('Raiz documental ou exclusão inválida.')
  const allowed = file => safePath(file) && roots.some(dir => file.startsWith(dir + '/')) &&
    !excluded(file, exclude)
  async function verified(file) {
    const candidate = path.join(root, file)
    const resolved = await realpath(candidate)
    if (!inside(root, resolved) || path.relative(candidate, resolved)) throw failure('Link ou caminho fora da autorização.')
    return resolved
  }
  for (const directory of roots) {
    try {
      if (!(await lstat(await verified(directory))).isDirectory()) throw failure('A raiz documental deve ser uma pasta.')
    } catch (error) { if (error.code !== 'ENOENT') throw error }
  }
  const revisions = new Map()
  let cache = new Map(), index = [], pending
  async function scan(force) {
    const status = git ? await git.status() : []
    const local = new Map(status.map(entry => [entry.path, entry.code]))
    const ignored = status.filter(entry => entry.code === '!!').map(entry => entry.path)
    const replacement = new Map(), unavailable = []
    let bytes = 0, parsed = 0, truncated = false, visited = 0
    const head = git ? await git.resolve('HEAD') : null
    const objects = git && !includeUncommitted ? new Map((await git.tree(head, roots)).map(item => [item.path, item])) : null
    async function walk(dir, depth = 0) {
      if (depth > 32) { truncated = true; return }
      let entries
      try { entries = await readdir(await verified(dir), {withFileTypes: true}) } catch { unavailable.push({path: dir, state: 'unavailable'}); return }
      entries.sort((a, b) => sort(a.name, b.name))
      for (const entry of entries) {
        if (++visited > 10000 || replacement.size >= maximum || bytes >= budget) { truncated = true; return }
        const file = dir + '/' + entry.name
        if (!allowed(file)) continue
        if (ignored.some(item => file === item || file.startsWith(item + '/'))) continue
        if (entry.isDirectory()) { await walk(file, depth + 1); continue }
        if (!entry.isFile() || !isMarkdown(file) || replacement.has(file)) continue
        const code = local.get(file)
        if (objects && !objects.has(file)) continue
        const state = !git ? 'unavailable' : code === '??' ? 'untracked' : code ? 'modified' : 'tracked'
        let handle
        try {
          const filename = await verified(file)
          const info = await lstat(filename)
          if (!info.isFile() || info.isSymbolicLink() || info.size > limit || bytes + info.size > budget) throw failure('Documento indisponível.')
          bytes += info.size
          const fingerprint = [info.dev, info.ino, info.size, info.mtimeMs, info.ctimeMs, head, state].join(':')
          const cached = cache.get(file)
          if (!force && cached?.fingerprint === fingerprint) { replacement.set(file, cached); continue }
          let content
          if (objects) {
            content = await git.readBlob(objects.get(file))
          } else {
            handle = await open(filename, constants.O_RDONLY | (constants.O_NOFOLLOW || 0) | (constants.O_NONBLOCK || 0))
            const opened = await handle.stat()
            if (!opened.isFile() || opened.dev !== info.dev || opened.ino !== info.ino || opened.size !== info.size || await verified(file) !== filename) throw failure('Documento alterado durante leitura.')
            const buffer = Buffer.alloc(info.size + 1)
            const {bytesRead} = await handle.read(buffer, 0, buffer.length, 0)
            if (bytesRead !== info.size || buffer.subarray(0, bytesRead).includes(0)) throw failure('Documento indisponível.')
            content = new TextDecoder('utf-8', {fatal: true}).decode(buffer.subarray(0, bytesRead))
          }
          const note = parseNote(file, content, {state, modified: info.mtime.toISOString(), source: objects ? 'git' : 'worktree', commit: objects ? head : null})
          replacement.set(file, {fingerprint, note})
          parsed++
        } catch { unavailable.push({path: file, state: 'unavailable'}) }
        finally { await handle?.close() }
      }
    }
    for (const dir of roots) await walk(dir)
    // No modo commitado, notas removidas apenas do worktree continuam no snapshot de HEAD, lidas do objeto Git.
    const recovered = new Set()
    if (objects) for (const [file, entry] of [...objects].sort((a, b) => sort(a[0], b[0]))) {
      if (replacement.has(file) || !allowed(file) || !isMarkdown(file) || ![' D', 'D ', 'DD'].includes(local.get(file))) continue
      if (replacement.size >= maximum || bytes + entry.size > budget) { truncated = true; break }
      try {
        if (entry.size > limit) throw failure('Documento indisponível.')
        bytes += entry.size
        const fingerprint = ['git', entry.object, head, 'removed'].join(':')
        const cached = cache.get(file)
        if (!force && cached?.fingerprint === fingerprint) replacement.set(file, cached)
        else { replacement.set(file, {fingerprint, note: parseNote(file, await git.readBlob(entry), {state: 'removed', modified: null, source: 'git', commit: head})}); parsed++ }
        recovered.add(file)
      } catch { unavailable.push({path: file, state: 'unavailable'}) }
    }
    for (const {path: file, code} of status) if (allowed(file) && isMarkdown(file) && !recovered.has(file) && ['!!', ' D', 'D ', 'DD'].includes(code)) unavailable.push({path: file, state: code === '!!' ? 'ignored' : 'removed'})
    cache = replacement
    index = relate([...cache.values()].map(entry => entry.note))
    return {documents: index, parsed, unavailable, truncated}
  }
  async function refresh({force = false} = {}) {
    if (!pending) pending = scan(force).finally(() => { pending = null })
    return pending
  }
  async function revision(ref) {
    if (!git) throw failure('Fonte Git indisponível.', 404)
    const commit = await git.resolve(ref)
    if (!revisions.has(commit)) {
      if (revisions.size >= 2) revisions.delete(revisions.keys().next().value)
      revisions.set(commit, readRevision(commit).catch(error => { revisions.delete(commit); throw error }))
    }
    return revisions.get(commit)
  }
  async function readRevision(commit) {
    const notes = []
    const entries = (await git.tree(commit, roots)).filter(entry => allowed(entry.path) && isMarkdown(entry.path))
    let bytes = 0
    const unavailable = []
    let truncated = false
    for (const entry of entries) {
      if (notes.length >= maximum || bytes + entry.size > budget) { truncated = true; break }
      if (entry.size > limit) { unavailable.push({path: entry.path, state: 'unavailable'}); continue }
      bytes += entry.size
      try {
        notes.push(parseNote(entry.path, await git.readBlob(entry), {commit, source: 'git', state: 'tracked'}))
      } catch { unavailable.push({path: entry.path, state: 'unavailable'}) }
    }
    return {commit, documents: relate(notes), unavailable, truncated}
  }
  return {refresh, revision, search: query => searchNotes(index, query), allowed}
}
