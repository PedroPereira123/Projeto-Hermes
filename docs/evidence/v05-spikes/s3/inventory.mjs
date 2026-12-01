// S3 — Inventário somente leitura de (coleção, campo, valores de estado) para dimensionar a tabela Default Deny.
// Uso: node inventory.mjs <raiz do repositório>. Não grava nada no repositório.
import {readFileSync, readdirSync, statSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

const root = process.argv[2]
const imp = rel => import(pathToFileURL(join(root, rel)).href)
const {seed} = await imp('dist/model.mjs')
const {COLLECTIONS, APPEND_ONLY, COUPLED} = await imp('dist/domain/changes.mjs')

const state = seed()
const STATEISH = /^(status|state|verification|approval|review|execution|nature|kind|origin|source|type|mode)$/
const perms = readFileSync(join(root, 'server/auth/permissions.mjs'), 'utf8')

// Campos citados no código do domínio e do servidor (atribuições "x.campo =" e literais "campo:"), para achar campos fora da semente.
const codeFiles = []
const walk = dir => { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.mjs')) codeFiles.push(p) } }
walk(join(root, 'dist/domain')); walk(join(root, 'server')); walk(join(root, 'dist/ui')); walk(join(root, 'dist/features'))
const code = codeFiles.map(f => readFileSync(f, 'utf8')).join('\n')

const out = {collections: {}, totals: {collections: 0, fields: 0, stateFields: 0, stateValues: 0, emptyInSeed: [], fieldsNotInPerms: 0}}
for (const c of COLLECTIONS) {
  const list = Array.isArray(state[c]) ? state[c] : []
  const fields = new Map()
  for (const rec of list) for (const [k, v] of Object.entries(rec || {})) {
    const f = fields.get(k) || {count: 0, types: new Set(), values: new Set(), nested: new Set()}
    f.count++; f.types.add(v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v)
    if (STATEISH.test(k) && (typeof v === 'string' || typeof v === 'boolean')) f.values.add(String(v))
    if (v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).forEach(n => f.nested.add(n))
    fields.set(k, f)
  }
  const entry = {records: list.length, appendOnly: APPEND_ONLY.includes(c), coupled: COUPLED[c] || null, fields: {}}
  for (const [k, f] of [...fields].sort()) {
    const inPerms = new RegExp("['\"]" + k + "['\"]|\\." + k + '\\b').test(perms)
    entry.fields[k] = {present: f.count + '/' + list.length, types: [...f.types], ...(f.values.size ? {values: [...f.values].sort()} : {}), ...(f.nested.size ? {nested: [...f.nested].sort()} : {}), citedInPermissions: inPerms}
    out.totals.fields++; if (!inPerms) out.totals.fieldsNotInPerms++
    if (f.values.size) { out.totals.stateFields++; out.totals.stateValues += f.values.size }
  }
  if (!list.length) out.totals.emptyInSeed.push(c)
  out.collections[c] = entry
}
out.totals.collections = COLLECTIONS.length

// Campos de agentRuns citados no código, mas ausentes da semente (a semente não basta para a completude).
const runFieldsInCode = new Set([...code.matchAll(/\brun\.(\w+)/g)].map(m => m[1]))
const seedRunFields = new Set(Object.keys(out.collections.agentRuns.fields))
out.agentRunFieldsOnlyInCode = [...runFieldsInCode].filter(f => !seedRunFields.has(f)).sort()

// Rotas da API do Hermes (inventário para a superfície de agentes).
const api = readFileSync(join(root, 'server/hermes/api.mjs'), 'utf8')
out.hermesRoutes = [...api.matchAll(/route === '([^']+)' && method === '(\w+)'/g)].map(m => m[2] + ' ' + m[1])

console.log(JSON.stringify(out, null, 1))
