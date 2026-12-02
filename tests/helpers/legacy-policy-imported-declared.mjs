// Pré-carregamento (node --import) que restaura a política ANTERIOR à decisão DA-V05-B1-01: imported → declared
// permitido a quem escreve. Serve só para provar que o teste original do Codex (Risco 4) continua verdadeiro como
// evidência da política que ele registrou, sem editá-lo. Nunca é carregado pelo servidor nem pela suíte normal.
import {PERMISSIONS} from '../../server/auth/permission-table.mjs'

const transition = PERMISSIONS.evidence.fields.verification.transitions.find(([from, to]) => from === 'imported' && to === 'declared')
transition[2] = ['owner', 'admin', 'collaborator']
