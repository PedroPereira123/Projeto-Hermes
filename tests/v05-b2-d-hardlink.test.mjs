// B2/D R-02 (IND-V04-008, AC-25): link físico dentro da raiz autorizada não expõe arquivo de fora.
import assert from 'node:assert/strict'
import test from 'node:test'
import {mkdtemp, mkdir, writeFile, link, rename, rm, symlink} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {createLocalVault} from '../server/memory/local.mjs'

async function workspace(t) {
  const base = await mkdtemp(path.join(tmpdir(), 'hermes-hl-'))
  t.after(() => rm(base, {recursive: true, force: true}))
  const root = path.join(base, 'repo'), outside = path.join(base, 'fora')
  await mkdir(path.join(root, 'vault'), {recursive: true})
  await mkdir(outside)
  return {root, outside}
}
const contents = result => result.documents.map(d => d.path + '|' + JSON.stringify(d))

test('AC-25: hardlink para arquivo de fora da raiz é recusado e o conteúdo não aparece', async t => {
  const {root, outside} = await workspace(t)
  await writeFile(path.join(outside, 'segredo.md'), '# Segredo\nCONTEUDO-DE-FORA\n')
  await writeFile(path.join(root, 'vault', 'comum.md'), '# Comum\nconteudo comum\n')
  await link(path.join(outside, 'segredo.md'), path.join(root, 'vault', 'notas.md'))
  const result = await (await createLocalVault(root, ['vault'])).refresh()
  const paths = result.documents.map(d => d.path)
  assert.ok(paths.includes('vault/comum.md'), 'arquivo comum continua lido')
  assert.ok(!paths.includes('vault/notas.md'), 'hardlink não é indexado')
  assert.ok(!JSON.stringify(result).includes('CONTEUDO-DE-FORA'))
  const refused = result.unavailable.find(u => u.path === 'vault/notas.md')
  assert.ok(refused, 'aparece como indisponível')
  assert.match(refused.reason, /link físico/i)
})

test('AC-25: arquivo comum com um único nome continua lido', async t => {
  const {root} = await workspace(t)
  await writeFile(path.join(root, 'vault', 'a.md'), '# A\ncorpo\n')
  const result = await (await createLocalVault(root, ['vault'])).refresh()
  assert.deepEqual(result.documents.map(d => d.path), ['vault/a.md'])
  assert.equal(result.unavailable.length, 0)
})

test('AC-25: troca do arquivo por hardlink entre a verificação e a leitura não vaza conteúdo', async t => {
  const {root, outside} = await workspace(t)
  await writeFile(path.join(outside, 'segredo.md'), '# Segredo\nCONTEUDO-DE-FORA\n')
  const target = path.join(root, 'vault', 'troca.md')
  await writeFile(target, '# Interno\nconteudo-interno\n') // mesmo tamanho do alvo de fora
  const swap = async () => {
    await rm(target)
    await link(path.join(outside, 'segredo.md'), target)
  }
  const vault = await createLocalVault(root, ['vault'], {hooks: {beforeOpen: swap}})
  const result = await vault.refresh()
  assert.ok(!JSON.stringify(result).includes('CONTEUDO-DE-FORA'))
  assert.ok(result.unavailable.some(u => u.path === 'vault/troca.md'))
})

test('AC-25: troca por link simbólico entre a verificação e a leitura não vaza conteúdo', {skip: process.platform === 'win32' ? 'link simbólico exige privilégio no Windows' : false}, async t => {
  const {root, outside} = await workspace(t)
  await writeFile(path.join(outside, 'segredo.md'), '# Segredo\nCONTEUDO-DE-FORA\n')
  const target = path.join(root, 'vault', 'troca.md')
  await writeFile(target, '# Interno\nconteudo-interno\n') // mesmo tamanho do alvo de fora
  const vault = await createLocalVault(root, ['vault'], {hooks: {beforeOpen: async () => { await rm(target); await symlink(path.join(outside, 'segredo.md'), target) }}})
  const result = await vault.refresh()
  assert.ok(!JSON.stringify(result).includes('CONTEUDO-DE-FORA'))
})

test('AC-25: o modo estrito (somente objetos Git) não abre arquivos do worktree', async t => {
  const {root} = await workspace(t)
  await assert.rejects(() => createLocalVault(root, ['vault'], {strict: true}), /estrito/)
})
