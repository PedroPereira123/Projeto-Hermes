// Regressões da operação V04-REMEDIATION. Cada teste cita o achado (REM-NNN) do checkpoint da operação.
import assert from 'node:assert/strict'
import test from 'node:test'
import {sameFile} from '../server/memory/paths.mjs'

const stats = (dev, ino, size = 4) => ({dev, ino, size})

test('REM-002: identidade do arquivo aberto aceita dev 0 do stat por caminho só no Windows', () => {
  // Node 22.13 no Windows: stat/lstat por caminho devolvem dev 0; o fstat do descritor traz o volume real.
  assert.equal(sameFile(stats(0, 77), stats(279188720, 77), 'win32'), true)
  assert.equal(sameFile(stats(279188720, 77), stats(279188720, 77), 'win32'), true)
})

test('REM-002: a troca do arquivo entre a verificação e a abertura continua rejeitada', () => {
  for (const platform of ['win32', 'linux', 'darwin']) {
    assert.equal(sameFile(stats(0, 77), stats(279188720, 78), platform), false, 'inode diferente em ' + platform)
    assert.equal(sameFile(stats(5, 77), stats(6, 77), platform), false, 'volume diferente em ' + platform)
    assert.equal(sameFile(stats(5, 77, 4), stats(5, 77, 5), platform), false, 'tamanho diferente em ' + platform)
  }
  // Fora do Windows, dev 0 não é tratado como desconhecido.
  assert.equal(sameFile(stats(0, 77), stats(279188720, 77), 'linux'), false)
})
