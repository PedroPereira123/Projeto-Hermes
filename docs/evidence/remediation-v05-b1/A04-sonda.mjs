import {authorizeChange} from '../../../server/auth/permissions.mjs'
import {PERMISSIONS} from '../../../server/auth/permission-table.mjs'
const permit = authorizeChange({userId:'u',name:'U'}, () => 'collaborator')
const op = {type:'create', project:'p', collection:'docs', key:'d'}
const tryit = (label, rec) => { try { console.log(label, 'OK', JSON.stringify(permit(op, null, rec))) } catch (e) { console.log(label, e.constructor.name, e.status, e.message) } }
tryit('desconhecido', {id:'d', p:'p', title:'T', zzz:'x'})
tryit('desconhecido-undefined', {id:'d', p:'p', title:'T', zzz:undefined})
tryit('constructor', {id:'d', p:'p', title:'T', constructor:'x'})
const saved = PERMISSIONS.docs.fields.summary
delete PERMISSIONS.docs.fields.summary
tryit('esquema-sem-regra', {id:'d', p:'p', title:'T', summary:'x'})
tryit('esquema-sem-regra-undef', {id:'d', p:'p', title:'T', summary:undefined})
PERMISSIONS.docs.fields.summary = saved
