// min:approvals.history:historico — a mutação "acrescentar ao histórico passa a quem escreve" NÃO é equivalente.
// Solicitação sem "status" (registro antigo, ou criado sem o campo): a transição ausente → "Aguardando aprovação"
// é de quem escreve; com o papel de histórico ampliado, o colaborador acrescenta também a entrada de histórico.
import {authorizeChange} from '../../../server/auth/permissions.mjs'
import {PERMISSIONS} from '../../../server/auth/permission-table.mjs'

const permit = authorizeChange({userId: 'colab', name: 'Colaboradora'}, () => 'collaborator', {now: () => 0})
const op = {type: 'update', collection: 'approvals', project: 'p', key: 'a1'}
const current = {id: 'a1', p: 'p', title: 'Solicitação', history: []}   // sem "status"
const next = {...current, status: 'Aguardando aprovação', history: [{at: 'x', by: 'x', from: null, to: 'Aguardando aprovação', reason: 'forjado pelo cliente'}]}
const show = label => { try { console.log(label, 'ACEITO', JSON.stringify(permit(op, current, next).history)) } catch (e) { console.log(label, 'NEGADO', e.status, e.message) } }

show('original (history = proprietário+administração):')
const saved = PERMISSIONS.approvals.fields.history.history
PERMISSIONS.approvals.fields.history.history = ['owner', 'admin', 'collaborator']
try { show('mutado   (history = quem escreve)          :') } finally { PERMISSIONS.approvals.fields.history.history = saved }
show('restaurado:')
