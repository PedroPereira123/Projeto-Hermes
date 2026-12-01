// Onde o Hermes guarda o banco quando nada é informado: fora do repositório, na pasta do usuário.
import os from 'node:os'
import path from 'node:path'

export const dataDirectory = env => path.resolve(env.ATLAS_DATA_DIR || path.join(os.homedir(), '.hermes'))
