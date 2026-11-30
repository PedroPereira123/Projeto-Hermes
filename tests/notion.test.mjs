import {test} from 'node:test'
import assert from 'node:assert/strict'
import {MockNotionProvider, RealNotionProvider, NOTION_OPERATIONS} from '../server/notion/provider.mjs'
import {seed} from '../dist/model.mjs'

test('provedores do Notion compartilham o contrato', () => {
  for (const p of [new MockNotionProvider(seed()), new RealNotionProvider()]) for (const op of NOTION_OPERATIONS) assert.equal(typeof p[op], 'function', op)
})
test('o provedor real declara que não está implementado', async () => {
  for (const op of NOTION_OPERATIONS) await assert.rejects(new RealNotionProvider()[op]('x'), {code: 'not_implemented'}, op)
})
test('simulação pagina blocos, normaliza documentos e respeita o acesso', async () => {
  const p = new MockNotionProvider(seed(), {canAccess: d => d.id !== 'atlas-doc1', pageSize: 3})
  const pages = await p.listPages('atlas')
  assert.ok(pages.length && pages.every(x => x.demo && x.id !== 'demo-page-atlas1'))
  const first = await p.getBlocks(pages[0].id), second = await p.getBlocks(pages[0].id, first.nextCursor)
  assert.equal(first.blocks.length, 3); assert.ok(first.nextCursor); assert.notEqual(first.blocks[0], second.blocks[0])
  const doc = await p.syncDocument(pages[0].id)
  assert.equal(doc.origin, 'demo'); assert.ok(doc.content.startsWith('#'))
  await assert.rejects(p.getPage('demo-page-atlas1'), {code: 'not_found'})
})
