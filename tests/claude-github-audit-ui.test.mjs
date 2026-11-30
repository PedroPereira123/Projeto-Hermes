// Textos do painel de dados do GitHub (auditoria da Frente A). Renderização em Node, sem navegador.
import assert from 'node:assert/strict'
import {before, test} from 'node:test'

let panel
before(async () => {
  const memory = new Map()
  globalThis.window ??= {localStorage: {getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v), removeItem: k => memory.delete(k)}}
  panel = await import('../dist/ui/panel.mjs')
})

const node = extra => ({id: 'n', p: 'atlas', title: 'Issue', kind: 'issue', external: {connectionId: 'conn-atlas', repository: 'acme/web', issueNumber: 1, url: 'https://github.com/acme/web/issues/1'}, labels: [], assignees: [], commits: [], ...extra})

test('COD-AUD-008: só PR mesclado aparece como o que encerra a Issue', () => {
  const html = panel.githubDetails(node({pullRequests: [
    {number: 1, title: 'Fechado', url: 'https://github.com/acme/web/pull/1', state: 'CLOSED'},
    {number: 2, title: 'Mesclado', url: 'https://github.com/acme/web/pull/2', state: 'MERGED'},
    {number: 3, title: 'Aberto', url: 'https://github.com/acme/web/pull/3', state: 'OPEN'}]}))
  assert.match(html, /fechado sem merge · não encerrou a Issue/)
  assert.match(html, /mesclado · encerra a Issue/)
  assert.match(html, /aberto · encerrará a Issue se for mesclado/)
})

test('COD-AUD-002: pai oculto pelo escopo aparece como aviso sem dados do pai', () => {
  const text = panel.warnings(node({parentOutside: {ref: null, title: null, url: null, state: null, hidden: true}}))
  assert.match(text, /repositório fora do escopo autorizado/)
  assert.doesNotMatch(text, /Abrir pai externo/)
})
