// B2R/B (B2-ID-01): o restore do CLI avisa, só em caso de sucesso, que revogações e desativações posteriores à cópia são revertidas.
import assert from 'node:assert/strict'
import test from 'node:test'
import {spawnSync} from 'node:child_process'
import {mkdtemp, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {openRepository} from '../server/persistence/repository.mjs'

const AVISO = 'Atenção: restaurar uma cópia anterior pode reverter revogações de credenciais de agente e desativações de contas feitas depois da cópia. Revise as contas e credenciais (npm run hermes -- agent credential list <usuário>) e revogue o que for devido.'
const cli = (args, dir) => spawnSync(process.execPath, ['server/cli.mjs', ...args], {encoding: 'utf8', env: {...process.env, ATLAS_DATA_DIR: dir}})
const folder = async t => { const d = await mkdtemp(path.join(tmpdir(), 'hermes-idrestore-')); t.after(() => rm(d, {recursive: true, force: true})); return d }

test('B2-ID-01: restore bem-sucedido imprime o aviso de reversão; restore recusado não', async t => {
  const source = await folder(t), target = await folder(t)
  const a = openRepository(path.join(source, 'hermes.db'))
  const copy = a.backup('id01')
  a.close()
  openRepository(path.join(target, 'hermes.db')).close()
  const refusedFile = path.join(source, 'lixo.db')
  await writeFile(refusedFile, 'não é um banco')
  const refused = cli(['restore', refusedFile], target)
  assert.notEqual(refused.status, 0)
  assert.ok(!(refused.stdout + refused.stderr).includes('Atenção: restaurar uma cópia anterior'), 'sem aviso em falha')
  const ok = cli(['restore', copy], target)
  assert.equal(ok.status, 0, ok.stdout + ok.stderr)
  assert.match(ok.stdout, /Banco restaurado/)
  assert.ok(ok.stdout.includes(AVISO), ok.stdout)
  assert.ok(ok.stdout.indexOf('Banco restaurado') < ok.stdout.indexOf('Atenção: restaurar uma cópia anterior'))
})

test('B2-ID-01: o uso do CLI declara que reset-password e agent exigem o servidor parado', () => {
  const out = spawnSync(process.execPath, ['server/cli.mjs'], {encoding: 'utf8', env: {...process.env, ATLAS_DATA_DIR: tmpdir()}})
  assert.match(out.stdout, /reset-password e agent[^\n]*servidor parado/i)
})
