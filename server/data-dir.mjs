// Onde o Hermes guarda o banco e como caminhos relativos são resolvidos (modo portátil, C8).
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const REPOSITORY = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// Raiz da instância: ATLAS_INSTANCE_ROOT ou a pasta do repositório. Caminhos relativos nunca dependem do diretório de trabalho:
// ATLAS_INSTANCE_ROOT relativo é resolvido contra a pasta do repositório (R4, B2-INF-07).
export const instanceRoot = env => path.resolve(REPOSITORY, env.ATLAS_INSTANCE_ROOT || '.')

// Relativo: contra a raiz da instância. Absoluto: como informado.
export const resolveFromRoot = (value, env) => path.resolve(instanceRoot(env), value)

// Padrão sem ATLAS_DATA_DIR: fora do repositório, na pasta do usuário.
export const dataDirectory = env => env.ATLAS_DATA_DIR ? resolveFromRoot(env.ATLAS_DATA_DIR, env) : path.resolve(path.join(os.homedir(), '.hermes'))
