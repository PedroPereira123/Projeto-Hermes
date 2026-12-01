// B1 · remediação A-03/A-04: as equivalências são verificáveis, não rótulos.
// Cada mutação de tabela da família campo-papel que a matriz de comportamento não distingue só é aceita como
// equivalente se a tabela vigente cumpre a precondição estrutural de scripts/meta-audit/equivalences.mjs
// (outra camada do verificador nega o mesmo papel em todo caso em que a camada mutada seria consultada).
// Se alguém alterar a tabela de modo que a precondição deixe de valer, este teste falha e a mutação volta a ser
// uma lacuna a cobrir.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {classify, parse} from '../scripts/meta-audit/equivalences.mjs'

const ids = readFileSync(new URL('./fixtures/v05-equivalentes-campo-papel.ids', import.meta.url), 'utf8').trim().split(/\r?\n/)   // o checkout do Windows pode converter fim de linha

test('equivalências: cada mutação aceita como equivalente cumpre a precondição estrutural na tabela vigente', () => {
  assert.equal(ids.length, new Set(ids).size)
  assert.ok(ids.length >= 150)
  for (const id of ids) {
    assert.ok(parse(id), 'identificador não interpretado: ' + id)
    const result = classify(id)
    assert.ok(result, 'precondição deixou de valer: ' + id)
    assert.ok(result.why.length > 10, id)
  }
})

test('equivalências: mutações com efeito real nunca recebem justificativa (controles negativos)', () => {
  for (const id of [
    'fp:docs.title:observer',                                   // observador alterar título de documento
    'fp:evidence.verification:null>declared:collaborator',     // ausente → declarada por colaborador
    'fp:approvals.history:historico:collaborator',             // histórico por colaborador (a transição null>Aguardando é de quem escreve)
    'fp:nodes.execution:null>not_started:observer',            // ausente → valor na alteração, por observador
    'fp:decisions.status:Proposta>Aprovada:collaborator',      // aprovar decisão
    'fp-trava:agentRuns:runOfAnotherAgent:update:agent',       // agente ganha a trava de sessão alheia
    'fp:agentRuns.create:observer'
  ]) assert.equal(classify(id), null, id)
})
