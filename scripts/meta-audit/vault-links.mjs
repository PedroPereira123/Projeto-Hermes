import {readdirSync, readFileSync, statSync} from 'node:fs'
import path from 'node:path'
const root = process.argv[2], files = []
const walk = d => { for (const n of readdirSync(d)) { const p = path.join(d, n); statSync(p).isDirectory() ? walk(p) : n.endsWith('.md') && files.push(p) } }
walk(root)
const ids = new Set(), names = new Set()
for (const f of files) { const m = /^id:\s*(.+)$/m.exec(readFileSync(f, 'utf8')); if (m) ids.add(m[1].trim()); names.add(path.basename(f, '.md')) }
let broken = 0
for (const f of files) for (const [, l] of readFileSync(f, 'utf8').matchAll(/\[\[([^\]|#]+)/g)) if (!ids.has(l.trim()) && !names.has(l.trim())) { broken++; console.log(path.relative(root, f), '→', l) }
for (const f of files) { const m = /^related_documents:\s*\[(.*)\]/m.exec(readFileSync(f, 'utf8')); if (m) for (const id of m[1].split(',').map(s => s.trim()).filter(Boolean)) if (!ids.has(id)) { broken++; console.log(path.relative(root, f), 'related →', id) } }
console.log(files.length, 'notas,', ids.size, 'ids,', broken, 'quebrados')
