// Verificação de ambiente na inicialização: Node >= 22.13 (erro) e Git (aviso; a memória Git fica indisponível).
import {spawnSync} from 'node:child_process'

export const MIN_NODE = [22, 13, 0]

const atLeast = (version, minimum) => {
  const parts = String(version).split('.').map(part => parseInt(part, 10) || 0)
  for (let i = 0; i < 3; i++) if ((parts[i] || 0) !== minimum[i]) return (parts[i] || 0) > minimum[i]
  return true
}

export const detectGit = () => {
  try { return spawnSync('git', ['--version'], {stdio: 'ignore', timeout: 5000}).status === 0 } catch { return false }
}

export function checkEnvironment({nodeVersion = process.versions.node, gitAvailable = detectGit()} = {}) {
  const errors = [], warnings = []
  if (!atLeast(nodeVersion, MIN_NODE)) errors.push('Node ' + nodeVersion + ' não é suportado: o Hermes exige Node ' + MIN_NODE.slice(0, 2).join('.') + ' ou superior. Instale uma versão atual do Node.')
  if (!gitAvailable) warnings.push('Git não encontrado no PATH: a memória Git fica indisponível nesta máquina. Instale o Git para usá-la.')
  return {ok: errors.length === 0, errors, warnings}
}

// Uso nos pontos de entrada (servidor e CLI): avisos no stderr; Node antigo encerra com mensagem clara antes de carregar o restante.
export function requireEnvironment({exit = process.exit, error = console.error, warn = console.warn, ...options} = {}) {
  const result = checkEnvironment(options)
  for (const warning of result.warnings) warn('Aviso: ' + warning)
  if (!result.ok) { for (const message of result.errors) error(message); exit(1) }
  return result
}
