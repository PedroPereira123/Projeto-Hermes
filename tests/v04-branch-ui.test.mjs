// CLA-AUD-014 e proveniência na interface de memória e comparação.
import test from 'node:test'
import assert from 'node:assert/strict'
import {branchView} from '../dist/features/v03/branch-view.mjs'
import {sourceView} from '../dist/features/v03/memory-view.mjs'

const sha = letter => letter.repeat(40)
const git = {commit: sha('a'), current: 'refs/heads/main', primary: 'refs/heads/main', references: [], worktrees: [], status: [], statusAvailable: true, trust: 'local',
  commits: [{commit: sha('a'), parents: [], subject: 'um', date: '2026-11-30', refs: ''}], moreCommits: true,
  provenance: {lastFetch: null, note: 'Referências remotas refletem a última busca feita nesta cópia; o Atlas não consulta o servidor remoto.'}}
const comparison = {left: sha('a'), right: sha('b'), from: null, mode: 'contribution', ahead: 1, behind: 1, mergeBases: [], changes: [], restricted: 0, before: [], after: [],
  exclusive: {total: 3, hasMore: true, commits: [{commit: sha('b'), parents: [], subject: 'exclusivo', date: '2026-11-30', refs: ''}]}}

test('com a contribuição indisponível, toda aba temática avisa em vez de dizer que não há alterações', () => {
  for (const tab of ['code', 'memory', 'decisions', 'requirements', 'tests', 'handoffs']) {
    const html = branchView({git, comparison, tab})
    assert.match(html, /Contribuição indisponível/, tab)
    assert.doesNotMatch(html, /Sem alterações para este filtro/, tab)
  }
})

test('a aba de commits mostra os exclusivos por ancestralidade e declara o que falta', () => {
  const html = branchView({git, comparison: {...comparison, from: sha('a')}, tab: 'commits'})
  assert.match(html, /Exclusivos do destino \(base\.\.destino\): 3/)
  assert.match(html, /exclusivo/)
  assert.match(html, /1 de 3/)
})

test('o grafo é paginado e a proveniência das referências aparece', () => {
  const html = branchView({git})
  assert.match(html, /data-v03="more-commits"/)
  assert.match(html, /não consulta o servidor remoto/)
  assert.match(html, /nenhuma busca registrada/i)
  assert.match(branchView({git: {...git, trust: 'strict', statusAvailable: false}}), /Modo estrito/)
})

test('a fonte informa por onde é lida, a confiança e a conexão', () => {
  const source = {source: 'p', label: 'Repo', roots: ['vault'], initialize: null, repository: null, includeUncommitted: false, trust: 'strict', via: 'bridge', device: 'Notebook <x>', connected: false}
  const html = sourceView({sources: [source]})
  assert.match(html, /ponte local · Notebook &lt;x&gt; · desconectada/)
  assert.match(html, /modo estrito/)
})
