import {readdir, realpath, lstat, open} from 'node:fs/promises'
import {constants} from 'node:fs'
import path from 'node:path'
import {excluded, failure, inside, isMarkdown, limit, safePath, sameFile} from './paths.mjs'
import {parseNote, relate, searchNotes} from './document.mjs'

const sort = (a, b) => a < b ? -1 : a > b ? 1 : 0
const cancelled = () => failure('Indexação cancelada.', 499)

// "strict" (repositório não confiável): só objetos Git; nenhum arquivo do worktree é aberto.
export async function createLocalVault(directory, roots, {exclude = [], git, includeUncommitted = false, strict = false, maximum = 1000, budget = 10 * 1024 * 1024, timeBudgetMs = 20000, hooks = {}} = {}) {
  const root = await realpath(directory)
  if (!Array.isArray(roots) || !roots.length || roots.some(item => !safePath(item)) || !Array.isArray(exclude) || exclude.some(item => !safePath(item))) throw failure('Raiz documental ou exclusão inválida.')
  if (strict && (!git || includeUncommitted)) throw failure('O modo estrito lê somente objetos Git commitados.')
  const committed = !!git && !includeUncommitted
  const allowed = file => safePath(file) && roots.some(dir => file.startsWith(dir + '/')) &&
    !excluded(file, exclude)
  async function verified(file) {
    const candidate = path.join(root, file)
    const resolved = await realpath(candidate)
    if (!inside(root, resolved) || path.relative(candidate, resolved)) throw failure('Link ou caminho fora da autorização.')
    return resolved
  }
  if (!strict) for (const directory of roots) {
    try {
      if (!(await lstat(await verified(directory))).isDirectory()) throw failure('A raiz documental deve ser uma pasta.')
    } catch (error) { if (error.code !== 'ENOENT') throw error }
  }
  const revisions = new Map()
  let cache = new Map(), index = [], pending = null

  // Orçamento total da operação, conferido entre as etapas e repassado à leitura em lote.
  function control(signal) {
    const deadline = Date.now() + timeBudgetMs
    return {signal, deadline, check() {
      if (signal?.aborted) throw cancelled()
      if (Date.now() >= deadline) throw failure('A indexação excedeu o orçamento de tempo. Reduza as raízes documentais.', 504)
    }}
  }

  // Seleciona, dentro dos limites, os documentos de um commit.
  function select(entries) {
    const chosen = [], unavailable = []
    let bytes = 0, truncated = false
    for (const entry of [...entries].filter(e => allowed(e.path) && isMarkdown(e.path)).sort((a, b) => sort(a.path, b.path))) {
      if (entry.size > limit) { unavailable.push({path: entry.path, state: 'unavailable'}); continue }
      if (chosen.length >= maximum || bytes + entry.size > budget) { truncated = true; break }
      bytes += entry.size
      chosen.push(entry)
    }
    return {chosen, unavailable, truncated}
  }

  // O conteúdo, as datas e o commit vêm da revisão. O estado do worktree é informado à parte.
  async function scanCommitted(force, run) {
    const status = await git.status()
    const local = new Map(status.map(entry => [entry.path, entry.code]))
    const worktreeState = file => {
      if (strict) return 'not_consulted'
      const code = local.get(file)
      return !code ? 'unchanged' : code.includes('D') ? 'removed' : 'modified'
    }
    const head = await git.resolve('HEAD')
    const [date, entries] = await Promise.all([git.commitDate(head), git.tree(head, roots, {signal: run.signal})])
    run.check()
    const {chosen, unavailable, truncated} = select(entries)
    const fresh = chosen.filter(entry => force || cache.get(entry.path)?.fingerprint !== entry.object)
    const contents = await git.readBlobs(fresh, run)
    const replacement = new Map()
    let parsed = 0
    for (const entry of chosen) {
      const attributes = {state: 'tracked', worktreeState: worktreeState(entry.path), source: 'git', commit: head, modified: date}
      const result = contents.get(entry.path)
      if (!result) replacement.set(entry.path, {fingerprint: entry.object, note: {...cache.get(entry.path).note, ...attributes}})
      else if (result.error) unavailable.push({path: entry.path, state: 'unavailable'})
      else { replacement.set(entry.path, {fingerprint: entry.object, note: parseNote(entry.path, result.content, attributes)}); parsed++ }
    }
    for (const {path: file, code} of status) if (code === '!!' && allowed(file) && isMarkdown(file)) unavailable.push({path: file, state: 'ignored'})
    return {replacement, unavailable, truncated, parsed}
  }

  async function scanWorktree(force, run) {
    const status = git ? await git.status() : []
    const local = new Map(status.map(entry => [entry.path, entry.code]))
    const ignored = status.filter(entry => entry.code === '!!').map(entry => entry.path)
    const replacement = new Map(), unavailable = []
    let bytes = 0, parsed = 0, truncated = false, visited = 0
    const head = git ? await git.resolve('HEAD') : null
    async function walk(dir, depth = 0) {
      if (depth > 32) { truncated = true; return }
      let entries
      try { entries = await readdir(await verified(dir), {withFileTypes: true}) } catch { unavailable.push({path: dir, state: 'unavailable'}); return }
      entries.sort((a, b) => sort(a.name, b.name))
      for (const entry of entries) {
        run.check()
        if (++visited > 10000 || replacement.size >= maximum || bytes >= budget) { truncated = true; return }
        const file = dir + '/' + entry.name
        if (!allowed(file)) continue
        if (ignored.some(item => file === item || file.startsWith(item + '/'))) continue
        if (entry.isDirectory()) { await walk(file, depth + 1); continue }
        if (!entry.isFile() || !isMarkdown(file) || replacement.has(file)) continue
        const code = local.get(file)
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
          await hooks.beforeOpen?.(file)
          handle = await open(filename, constants.O_RDONLY | (constants.O_NOFOLLOW || 0) | (constants.O_NONBLOCK || 0))
          // R-02: a decisão vem do descritor aberto (fstat), não do caminho, para não haver janela entre verificar e ler.
          const opened = await handle.stat()
          if (!opened.isFile()) throw failure('Documento indisponível.')
          if (opened.nlink > 1) throw Object.assign(failure('Arquivo com mais de um link físico recusado: o conteúdo pode estar fora da raiz autorizada.'), {reason: 'Arquivo com mais de um link físico (nlink > 1) recusado: o conteúdo pode estar fora da raiz autorizada.'})
          if (!sameFile(info, opened) || await verified(file) !== filename) throw failure('Documento alterado durante leitura.')
          const buffer = Buffer.alloc(info.size + 1)
          const {bytesRead} = await handle.read(buffer, 0, buffer.length, 0)
          if (bytesRead !== info.size || buffer.subarray(0, bytesRead).includes(0)) throw failure('Documento indisponível.')
          const content = new TextDecoder('utf-8', {fatal: true}).decode(buffer.subarray(0, bytesRead))
          const note = parseNote(file, content, {state, worktreeState: state, modified: info.mtime.toISOString(), source: 'worktree', commit: null})
          replacement.set(file, {fingerprint, note})
          parsed++
        } catch (error) { unavailable.push({path: file, state: 'unavailable', ...(error.reason && {reason: error.reason})}) }
        finally { await handle?.close() }
      }
    }
    for (const dir of roots) await walk(dir)
    for (const {path: file, code} of status) if (allowed(file) && isMarkdown(file) && ['!!', ' D', 'D ', 'DD'].includes(code)) unavailable.push({path: file, state: code === '!!' ? 'ignored' : 'removed'})
    return {replacement, unavailable, truncated, parsed}
  }

  async function scan(force, signal) {
    const run = control(signal)
    run.check()
    const {replacement, unavailable, truncated, parsed} = await (committed ? scanCommitted : scanWorktree)(force, run)
    cache = replacement
    index = relate([...cache.values()].map(entry => entry.note))
    return {documents: index, parsed, unavailable, truncated}
  }

  // Quem cancela é só quem pediu: se a varredura compartilhada foi cancelada por outro, ela é refeita.
  const shared = async (work, signal, again) => {
    try { return await work } catch (error) {
      if (error.status === 499 && !signal?.aborted) return again()
      throw error
    }
  }
  async function refresh({force = false, signal} = {}) {
    if (signal?.aborted) throw cancelled()
    if (pending) {
      // Uma varredura comum não atende um pedido de releitura completa (CLA-AUD-012).
      if (!force || pending.force) return shared(pending.work, signal, () => refresh({force, signal}))
      await pending.work.catch(() => {})
      return refresh({force, signal})
    }
    const entry = {force}
    entry.work = scan(force, signal).finally(() => { if (pending === entry) pending = null })
    pending = entry
    return entry.work
  }
  async function revision(ref, {signal} = {}) {
    if (!git) throw failure('Fonte Git indisponível.', 404)
    if (signal?.aborted) throw cancelled()
    const commit = await git.resolve(ref)
    const known = revisions.get(commit)
    if (known) return shared(known, signal, () => revision(ref, {signal}))
    if (revisions.size >= 2) revisions.delete(revisions.keys().next().value)
    const work = readRevision(commit, control(signal)).catch(error => { revisions.delete(commit); throw error })
    revisions.set(commit, work)
    return work
  }
  async function readRevision(commit, run) {
    run.check()
    const [date, entries] = await Promise.all([git.commitDate(commit), git.tree(commit, roots, {signal: run.signal})])
    const {chosen, unavailable, truncated} = select(entries)
    const contents = await git.readBlobs(chosen, run)
    const notes = []
    for (const entry of chosen) {
      const result = contents.get(entry.path)
      if (result.error) unavailable.push({path: entry.path, state: 'unavailable'})
      else notes.push(parseNote(entry.path, result.content, {commit, source: 'git', state: 'tracked', worktreeState: 'not_consulted', modified: date}))
    }
    return {commit, documents: relate(notes), unavailable, truncated}
  }
  return {refresh, revision, search: query => searchNotes(index, query), allowed}
}
