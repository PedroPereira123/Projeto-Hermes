// Contrato entre consultas GraphQL e fixtures (V04-REMEDIATION, REM-011).
// As fixtures não interpretam GraphQL; sem este contrato, uma fixture devolve campos que a consulta
// não pediu (como "endCursor") e a suíte passa enquanto a API real falharia. Aqui a resposta só pode
// conter o que a consulta seleciona, e toda variável declarada precisa ser usada, e vice-versa.
// Fragmentos em linha ("... on Tipo { }") são somados à seleção do pai, sem distinguir o tipo.

const TOKEN = /\.\.\.|"(?:[^"\\]|\\.)*"|\$?[A-Za-z_][A-Za-z0-9_]*|-?\d+(?:\.\d+)?|[{}()[\]:!=,]/g

function tokens(query) { return query.match(TOKEN) || [] }

// Devolve {declared, used, selection}; selection é Map de chave de resposta → seleção filha ou null.
export function parseQuery(query) {
  const list = tokens(query)
  let i = 0
  const declared = new Set(), used = new Set()
  if (list[i] === 'query' || list[i] === 'mutation') {
    i++
    if (/^[A-Za-z_]/.test(list[i] || '') && list[i + 1] !== '{' && list[i] !== '(') i++
    if (list[i] === '(') {
      let depth = 0
      do {
        const t = list[i++]
        if (t === '(') depth++
        else if (t === ')') depth--
        else if (t?.startsWith('$') && list[i] === ':') declared.add(t)
      } while (depth > 0 && i < list.length)
    }
  }
  const skipArguments = () => {
    let depth = 0
    do {
      const t = list[i++]
      if (t === '(') depth++
      else if (t === ')') depth--
      else if (t?.startsWith('$')) used.add(t)
    } while (depth > 0 && i < list.length)
  }
  const merge = (target, key, child) => {
    if (!target.has(key)) { target.set(key, child); return }
    const current = target.get(key)
    if (current && child) for (const [k, v] of child) merge(current, k, v)
  }
  function selection() {
    if (list[i] !== '{') throw Error('Seleção esperada em ' + i + ': ' + list[i])
    i++
    const fields = new Map()
    while (i < list.length && list[i] !== '}') {
      if (list[i] === '...') {
        i++
        if (list[i] === 'on') i += 2
        for (const [k, v] of selection()) merge(fields, k, v)
        continue
      }
      let key = list[i++]
      if (list[i] === ':') { i++; i++ }
      if (list[i] === '(') skipArguments()
      const child = list[i] === '{' ? selection() : null
      merge(fields, key, child)
    }
    i++
    return fields
  }
  return {declared, used, selection: selection()}
}

// Lança se a resposta tiver um campo que a consulta não pediu.
export function assertResponseShape(query, data) {
  const {declared, used, selection} = parseQuery(query)
  for (const name of declared) if (!used.has(name)) throw Error('Variável ' + name + ' declarada e não usada: a API recusaria a consulta.')
  for (const name of used) if (!declared.has(name)) throw Error('Variável ' + name + ' usada sem declaração.')
  const walk = (value, fields, path) => {
    if (value === null || typeof value !== 'object') return
    if (Array.isArray(value)) { value.forEach((item, n) => walk(item, fields, path + '[' + n + ']')); return }
    if (!fields) throw Error('Objeto em ' + path + ', mas a consulta seleciona um valor simples.')
    for (const key of Object.keys(value)) {
      if (!fields.has(key)) throw Error('A fixture devolve "' + path + '.' + key + '", que a consulta não seleciona.')
      walk(value[key], fields.get(key), path + '.' + key)
    }
  }
  walk(data, selection, 'data')
}
