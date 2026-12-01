import assert from 'node:assert/strict'
import test from 'node:test'
import {documentDelta, branchPackage} from '../dist/domain/branch-memory.mjs'

test('mudanças documentais expõem metadados e seções com dados das versões', () => {
  const before = {id: 'ADR-1', body: '# ADR\n## Motivo\nAnterior\n## Obsoleta\nX', metadata: {status: 'proposed'}}
  const after = {id: 'ADR-1', body: '# ADR\n## Motivo\nAtual\n## Nova\nY', metadata: {status: 'accepted'}}
  assert.deepEqual(documentDelta(before, after), {id: 'ADR-1', metadata: [{key: 'status', before: 'proposed', after: 'accepted'}], sections: [
    {key: 'Motivo', change: 'modificada'}, {key: 'Nova', change: 'adicionada'}, {key: 'Obsoleta', change: 'removida'}
  ]})
})

test('handoff exporta somente documentos selecionados da revisão confirmada', () => {
  const commit = 'a'.repeat(40)
  const note = {path: 'vault/a.md', title: 'A', id: 'A', content: 'Texto commitado', source: 'git', commit, strategic: [], issues: []}
  const result = branchPackage({project: 'atlas', ref: 'main', commit, profile: 'handoff', documents: [note,
    {...note, path: 'vault/local.md', source: 'worktree', content: 'Texto confidencial local'}]})
  assert.match(result.markdown, /Texto commitado/)
  assert.doesNotMatch(result.markdown, /Texto confidencial local/)
  assert.equal(result.manifest.documents[0].commit, commit)
  assert.equal(result.manifest.omitted[0].path, 'vault/local.md')
})


test('relatório inclui somente o diff da comparação selecionada e declara a proveniência', () => {
  const from = 'a'.repeat(40), to = 'b'.repeat(40)
  // CLA-AUD-009 (v0.4): os commits candidatos vêm da ancestralidade (base..destino).
  const comparison = {from, right: to, mode: 'snapshot', ahead: 1, behind: 0, changes: [],
    exclusive: {total: 1, hasMore: false, commits: [{commit: to, subject: 'Checkpoint de teste'}]}}
  const input = {project: 'atlas', ref: 'main', commit: to, profile: 'merge', comparison, includeCommits: true}
  const selectedDiff = {from, to, change: {path: 'vault/NOTE.md'}, patch: '+linha adicionada'}
  const valid = branchPackage({...input, selectedDiff})
  assert.equal(valid.manifest.commits[0].commit, to)
  assert.equal(valid.manifest.diff.path, 'vault/NOTE.md')
  assert.equal(valid.json.diff.patch, '+linha adicionada')
  const mismatched = branchPackage({...input, selectedDiff: {...selectedDiff, to: from}})
  assert.equal(mismatched.manifest.diff, null)
})
