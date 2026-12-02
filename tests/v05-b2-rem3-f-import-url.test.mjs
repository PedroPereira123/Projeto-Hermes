// B2R/F: no Windows, `node --import <caminho absoluto>` falha com ERR_UNSUPPORTED_ESM_URL_SCHEME (a unidade "C:" vira esquema de URL).
// Teste estático (independe do SO): todo `--import` dos testes recebe URL file: (pathToFileURL(...).href) ou especificador relativo './'.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync, readFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const TESTS = fileURLToPath(new URL('.', import.meta.url))
// Exceção transitória: arquivo do integrador, reescrito em paralelo. Remover quando ele passar a usar pathToFileURL.
const PENDING = new Set(['v05-b2-rem2-ciclo-vida.test.mjs', path.basename(fileURLToPath(import.meta.url))]) // (este arquivo contém exemplos ruins de propósito)

const files = dir => readdirSync(dir, {withFileTypes: true}).flatMap(e => e.isDirectory() && e.name !== 'fixtures' ? files(path.join(dir, e.name)) : /\.mjs$/.test(e.name) ? [path.join(dir, e.name)] : [])

export function importViolations(source) {
  const bad = []
  for (const m of source.matchAll(/['"]--import['"]\s*,\s*([^\]\n]+?)\s*(?:\]|,\s*['"]|$)/gm)) {
    let expr = m[1]
    const id = /^[A-Za-z_$][\w$]*$/.exec(expr)?.[0]
    if (id) expr = new RegExp('\\b(?:const|let|var)\\s+' + id.replace(/\$/g, '\\$') + '\\s*=\\s*([^\\n]+)').exec(source)?.[1] ?? expr
    const ok = /^['"]\.\.?\//.test(expr) || /pathToFileURL\(/.test(expr) || /\.href\b/.test(expr) || /^['"`]file:/.test(expr)
    if (!ok) bad.push(m[0].trim())
  }
  return bad
}

test('detector: caminho absoluto via fileURLToPath é reprovado; URL file: e relativo são aceitos', () => {
  assert.equal(importViolations("const D = ['--import', fileURLToPath(new URL('./x.mjs', import.meta.url))]").length, 1)
  assert.equal(importViolations("const OBS = fileURLToPath(new URL('./x.mjs', import.meta.url))\nspawn(a, ['--import', OBS, 'i.mjs'])").length, 1)
  assert.equal(importViolations("['--import', pathToFileURL(P).href]").length, 0)
  assert.equal(importViolations("run(['--import', './tests/helpers/x.mjs'])").length, 0)
})

test('nenhum teste passa caminho de arquivo absoluto a --import (Windows: ERR_UNSUPPORTED_ESM_URL_SCHEME)', () => {
  const found = files(TESTS).filter(f => !PENDING.has(path.basename(f))).flatMap(f => importViolations(readFileSync(f, 'utf8')).map(v => path.relative(TESTS, f) + ': ' + v))
  assert.deepEqual(found, [])
})
