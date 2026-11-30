// ZIP sem compressão, suficiente para o pacote documental de contexto.
const table = Array.from({length: 256}, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc32 = bytes => { let c = 0xffffffff; for (const b of bytes) c = table[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
const record = (size, fields) => { const view = new DataView(new ArrayBuffer(size)); let at = 0; for (const [bytes, value] of fields) { if (bytes === 4) view.setUint32(at, value, true); else view.setUint16(at, value, true); at += bytes } return new Uint8Array(view.buffer) }

export function zip(files) {
  const encoder = new TextEncoder(), parts = [], central = []
  let offset = 0
  for (const file of files) {
    const name = encoder.encode(file.name), data = encoder.encode(file.text), crc = crc32(data)
    // 0x0800 indica nomes em UTF-8; data fixa em 1980-01-01.
    const common = [[2, 20], [2, 0x0800], [2, 0], [2, 0], [2, 33], [4, crc], [4, data.length], [4, data.length], [2, name.length], [2, 0]]
    parts.push(record(30, [[4, 0x04034b50], ...common]), name, data)
    central.push(record(46, [[4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]]), name)
    offset += 30 + name.length + data.length
  }
  const size = central.reduce((v, x) => v + x.length, 0)
  const all = [...parts, ...central, record(22, [[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, offset], [2, 0]])]
  const out = new Uint8Array(all.reduce((v, x) => v + x.length, 0))
  let at = 0
  for (const x of all) { out.set(x, at); at += x.length }
  return out
}
