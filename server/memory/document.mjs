import {createHash} from 'node:crypto'
import path from 'node:path'
import {parseDocument} from 'yaml'

const posix = path.posix
const normalize = value => String(value).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const strings = value => (Array.isArray(value) ? value : [value]).filter(x => typeof x === 'string')
const list = value => Array.isArray(value) ? value : []
const scalar = (map, key) => typeof map[key] === 'string' ? map[key] : null

export function parseNote(file, content, attributes = {}) {
  const warnings = []
  const clean = content.replace(/^\uFEFF/, '')
  const front = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(clean)
  let metadata = Object.create(null)
  if (front && front[1].length <= 32768) {
    try {
      const yaml = parseDocument(front[1], {schema: 'core', uniqueKeys: true, strict: true})
      if (yaml.errors.length) throw Error()
      const value = yaml.toJS({maxAliasCount: 0, mapAsMap: true})
      if (!(value instanceof Map)) throw Error()
      function safe(node, depth = 0) {
        if (depth > 12) throw Error()
        if (node instanceof Map) {
          const result = Object.create(null)
          for (const [key, data] of node) {
            if (typeof key !== 'string' || ['__proto__', 'constructor', 'prototype'].includes(key)) throw Error()
            result[key] = safe(data, depth + 1)
          }
          return result
        }
        if (Array.isArray(node)) return node.map(item => safe(item, depth + 1))
        return node
      }
      metadata = safe(value)
    } catch { warnings.push('Frontmatter YAML inválido ou incompatível.') }
  } else if (/^---[ \t]*\r?\n/.test(clean)) warnings.push('Frontmatter sem fechamento ou acima do limite.')
  const body = front ? clean.slice(front[0].length) : clean
  const prose = body.replace(/^ {0,3}(\x60{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^ {0,3}\1[ \t]*$|(?![\s\S]))/gm, '').replace(/\x60+[^\x60\n]+\x60+/g, '')
  const headings = [...prose.matchAll(/^ {0,3}(#{1,6})[ \t]+(.+?)\s*$/gm)].map(match => ({level: match[1].length, text: match[2].replace(/\s+#+$/, '')}))
  const links = [...prose.matchAll(/(!?)\[\[([^\]\n]+)\]\]|(!?)\[([^\]\n]+)\]\(([^)\n]+)\)/g)].slice(0, 1000).map(match => {
    const wiki = match[2]?.split('|'), target = (wiki ? wiki[0] : match[5]).trim()
    return {kind: /^https?:\/\//i.test(target) ? 'external' : wiki ? 'wiki' : 'relative', target, label: wiki?.[1] || match[4] || target, embed: Boolean(match[1] || match[3])}
  })
  const issues = list(metadata.issues).filter(x => x && typeof x === 'object' && ((typeof x.repository === 'string' && Number.isSafeInteger(x.number) && x.number > 0) || typeof x.node_id === 'string')).map(x => ({repository: x.repository, number: x.number, node_id: x.node_id}))
  for (const match of prose.matchAll(/https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/issues\/([1-9]\d*)\b/g)) {
    if (!issues.some(issue => issue.repository?.toLowerCase() === match[1].toLowerCase() && issue.number === Number(match[2]))) issues.push({repository: match[1], number: Number(match[2])})
  }
  const strategic = list(metadata.strategic_references).filter(x => x && typeof x.title === 'string' && typeof x.url === 'string' && /^https?:\/\//i.test(x.url))
  if (list(metadata.issues).length && list(metadata.issues).some(x => !x || !(x.node_id || (x.repository && Number.isSafeInteger(x.number) && x.number > 0)))) warnings.push('Há referências de Issues inválidas.')
  if (list(metadata.strategic_references).length !== strategic.length) warnings.push('Há referências estratégicas inválidas.')
  return {path: file, name: posix.basename(file), id: scalar(metadata, 'id'), title: scalar(metadata, 'title') || headings.find(h => h.level === 1)?.text || posix.basename(file, posix.extname(file)),
    category: scalar(metadata, 'category') || posix.dirname(file), type: scalar(metadata, 'type'), summary: scalar(metadata, 'summary'), authors: strings(metadata.authors),
    tags: [...new Set([...strings(metadata.tags), ...[...prose.matchAll(/(?:^|\s)#([\p{L}\p{N}_/-]+)/gu)].map(match => match[1])])],
    metadata, headings, issues, strategic, links, warnings, body, content, hash: createHash('sha256').update(content).digest('hex'), ...attributes}
}

export function relate(notes) {
  const keys = new Map(), byPath = new Map(), ids = new Map()
  const add = (map, key, note) => {
    if (!key) return
    const bucket = map.get(key) || new Set()
    bucket.add(note)
    map.set(key, bucket)
  }
  const result = notes.map(note => ({...note, backlinks: [], warnings: [...note.warnings]}))
  for (const note of result) {
    for (const key of [note.id, note.name.replace(/\.md$/i, ''), note.path.replace(/\.md$/i, '')]) add(keys, key?.toLowerCase(), note)
    add(ids, note.id?.toLowerCase(), note)
    byPath.set(note.path, note)
  }
  for (const note of result) {
    if (note.id && ids.get(note.id.toLowerCase())?.size > 1) note.warnings.push('ID documental duplicado.')
    const relations = strings(note.metadata.related_documents).map(target => ({kind: 'wiki', target, label: target, relation: 'related'}))
    note.links = [...note.links, ...relations].map(link => {
      if (link.kind === 'external') return link
      const [raw, heading] = link.target.split('#', 2)
      let target
      try { target = decodeURIComponent(raw) } catch { return {...link, status: 'missing'} }
      const relative = posix.normalize(posix.join(posix.dirname(note.path), target))
      const local = byPath.get(relative) || byPath.get(relative + '.md')
      const exact = byPath.get(target) || byPath.get(target + '.md')
      const candidates = !target && heading ? [note] : local ? [local] :
        link.kind === 'wiki' ? exact ? [exact] : [...(keys.get(target.replace(/\.md$/i, '').toLowerCase()) || [])] : []
      const match = candidates[0]
      if (candidates.length > 1) return {...link, status: 'ambiguous'}
      if (!match || (heading && !match.headings.some(item => normalize(item.text) === normalize(heading) || normalize(item.text).replace(/\s+/g, '-') === normalize(heading)))) return {...link, status: link.embed ? 'unsupported-attachment' : 'missing'}
      if (match !== note && !match.backlinks.includes(note.path)) match.backlinks.push(note.path)
      return {...link, status: 'resolved', path: match.path, heading}
    })
  }
  return result
}

export function searchNotes(notes, query = '') {
  const words = normalize(query).trim().split(/\s+/).filter(Boolean)
  return notes.filter(note => {
    const index = normalize([note.title, note.path, note.category, note.type, note.id, note.body, ...note.tags, ...note.authors,
      ...note.issues.flatMap(issue => [issue.repository, issue.number, issue.node_id, issue.number && '#' + issue.number])].join(' '))
    return words.every(word => index.includes(word))
  })
}
