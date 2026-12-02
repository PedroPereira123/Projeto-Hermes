// Apoio dos testes da remediação C do B2 (pré-carregado com --import só nos processos de teste; nunca em produção).
// Barreira determinística entre processos reais: na primeira chamada que casa com HERMES_TESTE_PAUSA.op, o processo grava
// <dir>/pausado e espera <dir>/seguir existir; só então executa a chamada original. O teste controla a intercalação exata.
//   op 'instalar'       → renameSync cujo destino é hermes.db (instalação da restauração)
//   op 'remover-trava'  → rmSync/unlinkSync de hermes.lock (remoção da trava obsoleta na recuperação)
import fs from 'node:fs'
import {syncBuiltinESMExports} from 'node:module'
import path from 'node:path'

const config = process.env.HERMES_TESTE_PAUSA ? JSON.parse(process.env.HERMES_TESTE_PAUSA) : null
if (config) {
  const cell = new Int32Array(new SharedArrayBuffer(4))
  const wait = () => {
    fs.writeFileSync(path.join(config.dir, 'pausado'), String(process.pid))
    while (!fs.existsSync(path.join(config.dir, 'seguir'))) Atomics.wait(cell, 0, 0, 20)
  }
  let fired = false
  const intercept = (name, match) => {
    const real = fs[name]
    fs[name] = function (...args) { if (!fired && match(...args)) { fired = true; wait() } return real.apply(this, args) }
  }
  if (config.op === 'instalar') intercept('renameSync', (from, to) => path.basename(String(to)) === 'hermes.db')
  if (config.op === 'remover-trava') for (const name of ['rmSync', 'unlinkSync']) intercept(name, file => path.basename(String(file)) === 'hermes.lock')
  syncBuiltinESMExports()
}
