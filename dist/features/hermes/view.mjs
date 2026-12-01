// Telas do modo central. Só montam HTML; todo texto vindo de dados é escapado.
import {esc} from '../../ui/markdown.mjs'

export const PHASES = {saved: 'Sincronizado', saving: 'Salvando…', offline: 'Sem conexão · alterações pendentes', conflict: 'Conflito para resolver', denied: 'Alteração recusada', 'signed-out': 'Sessão encerrada'}
export const ROLE_NAMES = {owner: 'Proprietário', admin: 'Administrador', collaborator: 'Colaborador', observer: 'Observador', agent: 'Identidade de agente'}
const SYNC = {success: 'Concluída', partial: 'Parcial', failed: 'Falhou', running: 'Em andamento', cancelled: 'Cancelada', interrupted: 'Interrompida', never: 'Nunca executada'}
const COLLECTION = {projects: 'Projeto', nodes: 'Etapa', decisions: 'Decisão', approvals: 'Solicitação', evidence: 'Evidência', links: 'Vínculo', docs: 'Documento', milestones: 'Marco', dependencies: 'Dependência', events: 'Evento', snapshots: 'Checkpoint', agentRuns: 'Sessão de agente'}

const time = value => value ? new Date(value).toLocaleString('pt-BR') : '—'
const btn = (action, label, value = '', cls = 'btn small') => '<button type="button" class="' + cls + '" data-hz="' + action + '" data-val="' + esc(value) + '">' + esc(label) + '</button>'
const panel = (title, body) => '<section class="panel"><h2>' + esc(title) + '</h2>' + body + '</section>'
const note = text => '<p class="muted">' + esc(text) + '</p>'
const table = (headers, rows, empty) => rows.length ? '<div class="tablewrap"><table class="datatable"><thead><tr>' + headers.map(h => '<th scope="col">' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map(cells => '<tr>' + cells.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' : '<p class="empty">' + esc(empty) + '</p>'
const input = (name, label, type = 'text', extra = '') => '<label>' + esc(label) + '<input name="' + name + '" type="' + type + '" ' + extra + '></label>'
const alert = message => message ? '<p class="errorbox" role="alert">' + esc(message) + '</p>' : ''
const short = value => { const text = value === undefined ? '(ausente)' : typeof value === 'string' ? value : JSON.stringify(value); return text.length > 300 ? text.slice(0, 300) + '…' : text }

const frame = (title, body, error) => '<main class="hz-gate"><div class="hz-card"><small class="eyebrow">PROJECT HERMES</small><h1>' + esc(title) + '</h1>' + alert(error) + body + '</div></main>'

export const setupView = ({error} = {}) => frame('Primeiro acesso', '<p>Crie a conta proprietária. O código de configuração aparece no terminal em que o Hermes foi iniciado.</p><form data-hz-form="setup" class="hz-form">' +
  input('code', 'Código de configuração', 'password', 'required autocomplete="off"') + input('username', 'Usuário', 'text', 'required minlength="3" maxlength="40" pattern="[A-Za-z0-9._\\-]+" autocomplete="username"') +
  input('displayName', 'Nome de exibição', 'text', 'maxlength="80"') + input('password', 'Senha (mínimo 12 caracteres)', 'password', 'required minlength="12" maxlength="200" autocomplete="new-password"') + '<button class="primary">Criar conta e entrar</button></form>', error)

export const loginView = ({error} = {}) => frame('Entrar', '<form data-hz-form="login" class="hz-form">' + input('username', 'Usuário', 'text', 'required autocomplete="username"') + input('password', 'Senha', 'password', 'required autocomplete="current-password"') + '<button class="primary">Entrar</button></form>' +
  note('Esqueceu a senha? No computador do Hermes: npm run hermes -- reset-password <usuário>.'), error)

export function migrationPreview(preview) {
  if (!preview) return ''
  if (!preview.ok) return alert('Conteúdo recusado: ' + preview.error + ' Nada foi gravado; a origem continua intacta.')
  const rows = preview.projects.map(p => [esc(p.name) + '<br><small>' + esc(p.id) + ' · ' + esc(p.origin) + '</small>',
    esc(Object.entries(p.counts).map(([k, v]) => v + ' ' + (COLLECTION[k] || k).toLowerCase()).join(' · ')),
    p.exists ? (p.replaceable ? '<label class="inline"><input type="checkbox" name="replace" value="' + esc(p.id) + '"> Substituir o existente</label>' : 'Já existe · será mantido') : 'Novo'])
  return '<form data-hz-form="migration-apply"><h3>Prévia · ' + (preview.source === 'backup' ? 'arquivo de backup' : 'estado salvo') + '</h3>' + (preview.alreadyImported ? note('Este mesmo conteúdo já foi importado. Aplicar de novo não duplica.') : '') +
    table(['Projeto', 'Registros', 'Situação'], rows, 'Nenhum projeto no conteúdo.') +
    (preview.incompatible.length ? '<h3>Registros incompatíveis (' + preview.incompatible.length + ')</h3>' + note('Vão para a quarentena com o conteúdo original; não entram no estado.') + '<ul>' + preview.incompatible.slice(0, 50).map(x => '<li>' + esc((COLLECTION[x.collection] || x.collection) + ' ' + x.key + ': ' + x.reason) + '</li>').join('') + '</ul>' : '<p>Nenhum registro incompatível.</p>') +
    (preview.warnings.length ? '<details><summary>Avisos de integridade (' + preview.warnings.length + ')</summary><ul>' + preview.warnings.map(w => '<li>' + esc(w.id + ': ' + w.message) + '</li>').join('') + '</ul></details>' : '') +
    note('Projetos existentes são mantidos, a menos que marcados. Substituir gera um backup do banco antes.') + '<button class="primary">Aplicar migração</button></form>'
}

export const migrationControls = ({hasBrowserState, preview}) => '<div class="toolbar">' + (hasBrowserState ? btn('migration-browser', 'Prévia dos dados deste navegador', '', 'btn') : '') +
  '<label class="btn">Prévia de um arquivo de backup<input type="file" data-hz-change="migration-file" accept="application/json" hidden></label></div>' +
  note('A origem nunca é apagada: os dados do navegador e o arquivo continuam como estão.') + migrationPreview(preview)

export function onboardingView({user, hasBrowserState, preview, error}) {
  if (!user.isOwner) return frame('Sem projetos', '<p>Sua conta ainda não participa de nenhum projeto. Peça acesso à pessoa proprietária.</p>' + btn('logout', 'Sair', '', 'btn'), error)
  return frame('Começar', '<p>O banco está vazio. Traga os dados que já existem ou comece pela demonstração.</p><h2>Migrar dados existentes</h2>' + migrationControls({hasBrowserState, preview}) +
    '<h2>Ou começar pela demonstração</h2><p>Carrega os quatro projetos fictícios.</p>' + btn('load-demo', 'Carregar demonstração', '', 'primary') + ' ' + btn('logout', 'Sair', '', 'btn'), error)
}

function account(d) {
  const rows = (d.sessions || []).map(s => [esc(s.label) + (s.current ? ' <span class="chip">esta sessão</span>' : ''), esc(time(s.lastSeen)), esc(time(s.expiresAt)), s.current ? '' : btn('revoke-session', 'Encerrar', s.id)])
  return panel('Conta e sessões', '<p><b>' + esc(d.user.displayName) + '</b> · ' + esc(d.user.username) + (d.user.isOwner ? ' · Proprietário da instância' : '') + '</p>' +
    table(['Navegador', 'Último uso', 'Expira', 'Ação'], rows, 'Nenhuma sessão.') + '<div class="toolbar">' + btn('revoke-others', 'Encerrar as outras sessões', '', 'btn') + btn('logout', 'Sair', '', 'primary') + '</div>' +
    '<details><summary>Trocar senha</summary><form data-hz-form="password" class="hz-form">' + input('current', 'Senha atual', 'password', 'required autocomplete="current-password"') + input('next', 'Nova senha (mínimo 12)', 'password', 'required minlength="12" autocomplete="new-password"') + '<button class="btn">Trocar e encerrar outras sessões</button></form></details>')
}

function connectivity(d) {
  const phase = d.connection
  const rows = (d.sync || []).map(s => [esc(d.projectName(s.project)), esc(SYNC[s.status] || s.status), esc(time(s.lastAttempt)), esc(time(s.lastSuccess)), esc(time(s.lastObserved)), esc(s.lastFailure ? time(s.lastFailure) + ' · ' + (s.failureCode || '') : '—')])
  return panel('Conectividade e sincronização', '<p role="status"><b>' + esc(PHASES[phase.phase] || phase.phase) + '</b> · revisão ' + esc(phase.revision) + (phase.pending ? ' · há alterações ainda não enviadas' : '') + '</p>' +
    note('Dados centrais em SQLite neste computador. O acesso por outros aparelhos não está disponível nesta versão. GitHub: ' + (d.githubMode === 'readonly' ? 'somente leitura' : 'demonstração') + '.') +
    '<h3>Sincronizações com o GitHub registradas no servidor</h3>' + table(['Projeto', 'Situação', 'Última tentativa', 'Última sincronização completa', 'Última leitura recebida', 'Última falha'], rows, 'Nenhuma sincronização registrada.'))
}

// Só o autor do envio reaplica (REM-009); para os demais, o conflito é de outra pessoa e só pode ser descartado.
function conflicts(d) {
  const items = (d.conflicts || []).map(c => {
    const mine = c.userId === d.user?.id
    return '<article class="evidence"><h3>' + esc((COLLECTION[c.collection] || c.collection) + ' · ' + c.key) + '</h3><p>' + esc(d.projectName(c.project)) + ' · ' + esc(time(c.at)) + ' · ' + esc(c.details.reason) + (mine ? '' : ' · enviado por outra conta') + '</p>' +
      table(['Campo', mine ? 'Quando você leu' : 'Quando foi lido', 'No servidor', mine ? 'Sua alteração' : 'Alteração enviada'], Object.entries(c.details.fields).map(([name, v]) => [esc(name), esc(short(v.base)), esc(short(v.theirs)), esc(short(v.mine))]), '') +
      '<div class="toolbar">' + btn('conflict-discard', 'Manter o servidor', c.id, 'btn') + (mine ? btn('conflict-reapply', 'Aplicar a minha alteração inteira', c.id, 'btn') : '') + '</div></article>'
  }).join('')
  return panel('Conflitos (' + (d.conflicts?.length || 0) + ')', items || '<p class="empty">Nenhum conflito aberto.</p>')
}

function access(d) {
  if (!['owner', 'admin'].includes(d.role)) return panel('Acesso ao projeto', '<p>Seu papel em ' + esc(d.projectName(d.project)) + ': <b>' + esc(ROLE_NAMES[d.role] || d.role) + '</b>.</p>')
  const roles = ['admin', 'collaborator', 'observer', 'agent']
  const rows = (d.members || []).map(m => [esc(m.displayName) + '<br><small>' + esc(m.username) + (m.disabled ? ' · desativado' : '') + '</small>', esc(ROLE_NAMES[m.role]), btn('remove-member', 'Remover', m.id)])
  const eligible = (d.users || []).filter(u => !u.isOwner && !u.disabled)
  const choose = !d.user.isOwner ? '' : !eligible.length ? note('Crie uma conta para dar acesso a este projeto.') : '<form data-hz-form="member" class="hz-form"><label>Conta<select name="userId" required>' + eligible.map(u => '<option value="' + esc(u.id) + '">' + esc(u.username) + (u.kind === 'agent' ? ' (agente)' : '') + '</option>').join('') + '</select></label><label>Papel<select name="role">' + roles.map(r => '<option value="' + r + '">' + ROLE_NAMES[r] + '</option>').join('') + '</select></label><button class="btn">Dar acesso</button></form>'
  const create = d.user.isOwner ? '<details><summary>Criar conta</summary><form data-hz-form="user" class="hz-form">' + input('username', 'Usuário', 'text', 'required minlength="3" maxlength="40"') + input('displayName', 'Nome de exibição', 'text', 'maxlength="80"') +
    '<label>Tipo<select name="kind"><option value="human">Pessoa</option><option value="agent">Identidade de agente (sem login)</option></select></label>' + input('password', 'Senha inicial (pessoas)', 'password', 'minlength="12" autocomplete="new-password"') + '<button class="btn">Criar conta</button></form></details>' +
    '<h3>Contas</h3>' + table(['Conta', 'Tipo', 'Ação'], (d.users || []).map(u => [esc(u.username), u.kind === 'agent' ? 'Agente' : u.isOwner ? 'Proprietário' : 'Pessoa', u.isOwner ? '' : u.disabled ? 'Desativada' : btn('disable-user', 'Desativar', u.id)]), 'Nenhuma conta.') : ''
  return panel('Acesso a ' + d.projectName(d.project), table(['Conta', 'Papel', 'Ação'], rows, 'Só o proprietário tem acesso.') + choose + create)
}

function bridge(d) {
  if (!d.bridge) return ''
  const devices = d.bridge.devices.map(device => '<article class="evidence"><h3>' + esc(device.name) + ' <span class="chip">' + (device.revokedAt ? 'revogado' : device.connected ? 'conectado' : 'desconectado') + '</span></h3><p>Último contato: ' + esc(time(device.lastSeen)) + '</p>' +
    '<ul>' + device.sources.map(s => '<li>' + esc(s.label + ' · projetos: ' + s.projects.join(', ') + ' · raízes: ' + s.roots.join(', ') + (s.trust === 'strict' ? ' · modo estrito' : '')) + '</li>').join('') + '</ul>' + (device.revokedAt ? '' : btn('revoke-device', 'Revogar acesso', device.id)) + '</article>').join('')
  const pairing = d.pairing ? '<div class="evidence" role="status"><p>Código de uso único, válido até ' + esc(time(d.pairing.expiresAt)) + ':</p><pre class="preview">' + esc(d.pairing.code) + '</pre><p>No computador dos repositórios:</p><pre class="preview">npm run bridge -- pair ' + esc(d.origin) + ' ' + esc(d.pairing.code) + '\nnpm run bridge -- run</pre></div>' : ''
  return panel('Hermes Local Bridge · dispositivos autorizados', note('A ponte abre a conexão, lê somente as raízes autorizadas na configuração dela e não executa comandos. Nesta versão ela foi verificada em conexão local; acesso remoto exige HTTPS e não está implantado.') +
    (devices || '<p class="empty">Nenhum dispositivo pareado.</p>') + '<p>' + btn('pair-device', 'Gerar código de pareamento', '', 'btn') + '</p>' + pairing +
    '<details><summary>Atividade recente</summary>' + table(['Quando', 'Operação', 'Fonte', 'Resultado'], d.bridge.activity.slice(0, 30).map(a => [esc(time(a.at)), esc(a.route), esc(a.source || '—'), esc(a.outcome)]), 'Sem atividade.') + '</details>')
}

function sources(d) {
  const rows = (d.sources || []).map(s => [esc(s.label), esc(s.roots.join(', ')), esc(s.via === 'bridge' ? 'Ponte local · ' + s.device : 'Servidor do Hermes'), esc((s.connected ? 'Disponível' : 'Desconectada') + (s.trust === 'strict' ? ' · modo estrito' : '') + (s.includeUncommitted ? ' · inclui não commitado' : ' · só commitado'))])
  return panel('Fontes documentais do projeto', note('As fontes são autorizadas por configuração: ATLAS_MEMORY_BINDINGS no servidor ou na ponte. A interface não amplia o acesso.') + table(['Fonte', 'Raízes', 'Leitura', 'Situação'], rows, 'Nenhuma fonte autorizada para este projeto.'))
}

function recovery(d) {
  if (!d.user.isOwner) return ''
  return panel('Migração e recuperação', migrationControls(d) + (d.migrationResult ? '<p role="status">' + esc(d.migrationResult) + '</p>' : '') +
    (d.quarantine?.length ? '<details><summary>Quarentena (' + d.quarantine.length + ')</summary><ul>' + d.quarantine.slice(0, 100).map(q => '<li>' + esc((COLLECTION[q.collection] || q.collection) + ' ' + q.key + ': ' + q.reason) + '<pre class="preview">' + esc(JSON.stringify(q.record)) + '</pre></li>').join('') + '</ul></details>' : '') +
    '<h3>Backup do banco</h3><p>' + btn('server-backup', 'Criar cópia verificada agora', '', 'btn') + '</p>' + (d.backupFile ? '<p role="status">Cópia criada: ' + esc(d.backupFile) + ' (pasta backups dos dados do Hermes).</p>' : '') + note('As cópias ficam neste computador e sem criptografia. Para restaurar, pare o servidor: npm run hermes -- restore <arquivo>.'))
}

export const hermesView = d => (d.error ? alert(d.error) : '') + (d.notice ? '<p role="status">' + esc(d.notice) + '</p>' : '') + connectivity(d) + conflicts(d) + account(d) + access(d) + sources(d) + bridge(d) + recovery(d)
