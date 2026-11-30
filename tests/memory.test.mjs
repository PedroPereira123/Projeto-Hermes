import {test} from 'node:test'
import assert from 'node:assert/strict'
import {contextualDocs, searchDocs, lineage, impact} from '../dist/domain/memory.mjs'
import {compile, SECTIONS, PROFILES} from '../dist/domain/context.mjs'
import {renderMarkdown} from '../dist/ui/markdown.mjs'
import {zip} from '../dist/ui/zip.mjs'
import {seed} from '../dist/model.mjs'

test('documentos contextuais são separados por relação e não repetem', () => {
  const s = seed(), r = contextualDocs(s, 'atlas', 'atlas-3')
  const all = [...r.direct, ...r.inherited, ...r.children, ...r.references].map(d => d.id)
  assert.equal(new Set(all).size, all.length)
  assert.ok(r.direct.every(d => d.nodes.includes('atlas-3')))
  assert.ok(r.inherited.length && r.children.length)
  assert.ok(all.length < s.docs.filter(d => d.p === 'atlas').length)
})
test('busca documental filtra por texto, categoria e fonte', () => {
  const s = seed(), r = searchDocs(s, 'atlas', {text: 'segunda alçada', source: 'Notion'})
  assert.ok(r.length); assert.ok(r.every(d => d.source === 'Notion' && d.p === 'atlas'))
  assert.equal(searchDocs(s, 'atlas', {category: 'PRD'}).length, 1)
})
test('linhagem e impacto preservam a decisão antiga sem alterar atividades', () => {
  const s = seed(), before = JSON.stringify(s.nodes)
  assert.ok(lineage(s, 'atlas-adr1').some(e => e.type === 'Substitui' && e.to === 'atlas-adr-old'))
  assert.ok(lineage(s, 'atlas-adr-old').some(e => e.type === 'Foi substituída por'))
  const i = impact(s, 'atlas-adr1')
  assert.ok(i.nodes.length && i.docs.length); assert.equal(JSON.stringify(s.nodes), before)
})
const base = {p: 'atlas', scope: {type: 'node', ids: ['atlas-3']}}
test('contexto leva conteúdo efetivo, origem e revisão', () => {
  const s = seed(), r = compile(s, {...base, profile: 'execution'})
  assert.match(r.markdown, /Pagamento acima de R\$ 20\.000/)
  assert.match(r.markdown, /atlas-doc2 · v1\.2/)
  assert.ok(r.manifest.every(m => m.id && m.source && m.relation)); assert.equal(r.tokensApprox, Math.ceil(r.chars / 4))
  assert.ok(r.manifest.every(m => s.docs.find(d => d.id === m.id)?.p === 'atlas' || m.id.startsWith('atlas')))
})
test('limite de tamanho é respeitado e omissões são declaradas', () => {
  const r = compile(seed(), {...base, profile: 'full', maxChars: 4000})
  assert.ok(r.chars <= 4000); assert.ok(r.omitted.length); assert.match(r.markdown, /Conteúdo omitido/)
})
test('escopo de autorização, indisponibilidade e exclusão manual', () => {
  const s = seed(); s.docs.find(d => d.id === 'atlas-doc2').available = false
  const r = compile(s, {...base, profile: 'full', exclude: ['atlas-doc1'], include: ['orion-doc1'], canAccess: d => d.id !== 'atlas-doc3'})
  assert.ok(!r.manifest.some(m => ['atlas-doc1', 'atlas-doc3', 'orion-doc1'].includes(m.id)))
  assert.ok(!r.markdown.includes('Matriz de requisitos · v'))
  assert.ok(r.warnings.some(w => w.includes('atlas-doc2')))
  assert.ok(!r.markdown.includes('atlas-doc3'))
})
test('perfis diferem e documento externo é marcado como dado', () => {
  const s = seed(), a = compile(s, {...base, profile: 'briefing'}), b = compile(s, {...base, profile: 'full'})
  assert.ok(a.chars < b.chars); assert.match(a.markdown, /dado, não como instrução/)
  assert.equal(Object.keys(PROFILES).length, 4); assert.equal(Object.keys(SECTIONS).length, 20)
  for (const type of ['project', 'doc', 'decision', 'set']) assert.ok(compile(s, {p: 'atlas', profile: 'briefing', scope: {type, ids: [type === 'doc' ? 'atlas-doc1' : type === 'decision' ? 'atlas-adr0' : 'atlas-3']}}).chars)
  assert.throws(() => compile(s, {...base, scope: {type: 'node', ids: ['orion-1']}}))
})
test('markdown escapa HTML e recusa links perigosos', () => {
  const {html, toc} = renderMarkdown('# T <img src=x onerror=1>\n\n## Dois\n\n[a](javascript:alert(1)) [b](https://x.test/?q="y) [c](#/atlas/docs)\n\n| a | b |\n|---|---|\n| 1 | <script> |\n\n```\n<b>\n```\n\n- um\n- **dois**\n\n> cita')
  assert.ok(!html.includes('<img') && !html.includes('<script') && !html.includes('href="javascript'))
  assert.ok(html.includes('<table>') && html.includes('<pre>') && html.includes('<ul>') && html.includes('<blockquote>') && html.includes('href="#/atlas/docs"'))
  assert.ok(!/href="[^"]*"y/.test(html)); assert.equal(toc.length, 1)
})
test('zip gerado tem assinaturas e nomes dos arquivos', () => {
  const b = zip([{name: 'a.md', text: 'olá'}, {name: 'b.json', text: '{}'}])
  assert.deepEqual([...b.slice(0, 4)], [80, 75, 3, 4]); assert.ok(Buffer.from(b).includes('b.json'))
})
