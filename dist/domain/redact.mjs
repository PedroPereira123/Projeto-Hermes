// Política única de ocultação de segredos para tudo o que o Atlas exporta.
// É detecção por padrões conhecidos: reduz o risco, não garante a ausência de segredos.
export const MARK = '[segredo removido]'
export const REDACTION_NOTICE = 'Padrões conhecidos de credenciais são ocultados. Isso não garante a ausência de segredos: revise o pacote antes de compartilhar.'

const WHOLE = [
  /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{20,}|secret_[A-Za-z0-9]{30,}|ntn_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16})\b/g,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g,
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g,
  /\bxox[abposr]-[A-Za-z0-9-]{10,}/g,
  /\bAIza[A-Za-z0-9_-]{35}/g,
  /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}/g,
  /\bnpm_[A-Za-z0-9]{36}\b/g
]
// Nestes, o contexto fica legível e só o valor sai.
const VALUE = [
  /(\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@"'<>]+:)(?!\$|<|\[)[^\s/@"'<>]{3,}(?=@)/gi,
  /(\bBearer\s+)[A-Za-z0-9._~+/=-]{20,}/g,
  // Só nomes em maiúsculas, para não apagar código comum como "const token = obter()".
  /(\b[A-Z0-9_]*(?:SECRET|TOKEN|PASSWORD|PASSWD|API_KEY|PRIVATE_KEY|ACCESS_KEY)[A-Z0-9_]*[ \t]*=[ \t]*["']?)(?!\$|<|\[|\{)[^\s"'`;]{8,}/g
]

export function redact(text, counter) {
  const count = () => { if (counter) counter.count++ }
  let result = String(text)
  for (const pattern of WHOLE) result = result.replace(pattern, () => { count(); return MARK })
  for (const pattern of VALUE) result = result.replace(pattern, (_, prefix) => { count(); return prefix + MARK })
  return result
}

// Copia a estrutura, ocultando o que houver em qualquer texto.
export function redactDeep(value, counter) {
  if (typeof value === 'string') return redact(value, counter)
  if (Array.isArray(value)) return value.map(item => redactDeep(item, counter))
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, redactDeep(item, counter)]))
  return value
}
