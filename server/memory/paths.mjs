import path from 'node:path'

const forbidden = /^(?:\.|node_modules$|caches?$|tmp$|temp$|secrets?(?:[._ -]|$)|credentials?(?:[._ -]|$)|tokens?(?:[._ -]|$)|id_(?:rsa|ed25519)|con(?:\.|$)|nul(?:\.|$)|prn(?:\.|$)|aux(?:\.|$)|com[1-9](?:\.|$)|lpt[1-9](?:\.|$))/i

export function safePath(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 1024 &&
    !/[\x00-\x1f\x7f\\:<>?"|*]/.test(value) &&
    value.split('/').every(part => part && !forbidden.test(part) && !/[. ]$/.test(part))
}

export function inside(root, candidate) {
  const relative = path.relative(root, candidate)
  return relative === '' || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep))
}

export const isMarkdown = name => /\.md$/i.test(name)
export const limit = 512 * 1024
export const failure = (message, status = 400) => Object.assign(Error(message), {status})
