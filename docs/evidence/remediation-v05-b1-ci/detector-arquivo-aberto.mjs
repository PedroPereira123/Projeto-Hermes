// Detector (Linux) da condição que o Windows recusa com EBUSY: remover uma pasta temporária enquanto ainda há um
// descritor aberto dentro dela. Uso: node --import ./detector-arquivo-aberto.mjs --test <teste>
import fs, {readdirSync, readlinkSync} from 'node:fs'
import {syncBuiltinESMExports} from 'node:module'
const original = fs.promises.rm
fs.promises.rm = async function (target, ...rest) {
  const open = []
  for (const fd of readdirSync('/proc/self/fd')) { try { const link = readlinkSync('/proc/self/fd/' + fd); if (String(target) && link.startsWith(String(target))) open.push(link) } catch {} }
  if (open.length) console.log('ARQUIVO ABERTO ANTES DE REMOVER (Windows: EBUSY): ' + [...new Set(open)].map(x => x.split('/').pop()).join(', '))
  return original.call(this, target, ...rest)
}
syncBuiltinESMExports()
