// Preparação da sandbox de homologação da v0.4 (V04-REMEDIATION, bloco 8). FERRAMENTA ADMINISTRATIVA.
// Usa exclusivamente o GitHub CLI (credencial de preparação, com escrita). O Hermes nunca executa este arquivo
// e continua somente leitura, com a própria credencial. Dados 100% fictícios.
//
// Uso: node scripts/sandbox/prepare.mjs <fase> [--manifest <arquivo>]
//   fases: repos | issues | relations | commits | prs | project | changes
// Cada fase é idempotente: consulta o manifesto e o GitHub antes de criar. Pausa entre escritas (≤ 40/min).
import {spawnSync} from 'node:child_process'
import {existsSync, mkdirSync, readFileSync, writeFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'

const [phase] = process.argv.slice(2)
const manifestFile = process.argv.includes('--manifest') ? process.argv[process.argv.indexOf('--manifest') + 1] : 'docs/evidence/v04-remediation/sandbox-manifest.json'
const manifest = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, 'utf8')) : {repos: {}, issues: {}, labels: [], milestones: {}, prs: {}, project: null, log: []}
// O login não é gravado: o manifesto fica versionado como evidência.
const save = () => writeFileSync(manifestFile, JSON.stringify({...manifest, owner: undefined}, null, 1) + '\n')
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
const REPOS = {a: 'hermes-sandbox-a', b: 'hermes-sandbox-b'}

function gh(args, {input, allowFail = false, write = false} = {}) {
  if (write) sleep(1500)
  const r = spawnSync('gh', args, {input, encoding: 'utf8', windowsHide: true})
  if (r.status !== 0 && !allowFail) throw Error('gh ' + args.slice(0, 3).join(' ') + ' falhou: ' + (r.stderr || '').trim().slice(0, 300))
  return r.status === 0 ? r.stdout : null
}
const api = (route, {method = 'GET', body, allowFail} = {}) => {
  const out = gh(['api', '-X', method, route, ...(body ? ['--input', '-'] : [])], {input: body ? JSON.stringify(body) : undefined, allowFail, write: method !== 'GET'})
  return out ? JSON.parse(out || 'null') : null
}
let login
const owner = () => login ||= JSON.parse(gh(['api', 'user'])).login
const repo = key => owner() + '/' + REPOS[key]
const note = text => { manifest.log.push({at: new Date().toISOString(), text}); save(); console.log(text) }

// Especificação dos dados. Chave estável → atributos. "repo" a ou b; "project" se entra no Project.
const filler = Object.fromEntries(Array.from({length: 30}, (_, i) => ['A-fill-' + (i + 1), {repo: 'a', title: 'Tarefa sintética ' + (i + 1), project: true}]))
const ISSUES = {
  'A-epic': {repo: 'a', title: 'Épico sintético de nível 1', project: true},
  'A-feature': {repo: 'a', title: 'Funcionalidade sintética de nível 2', project: true},
  'A-task': {repo: 'a', title: 'Tarefa sintética de nível 3', project: true},
  'A-ext-child': {repo: 'a', title: 'Tarefa cujo pai está fora do Project', project: true},
  'A-labels': {repo: 'a', title: 'Issue com 35 rótulos', project: true},
  'A-events': {repo: 'a', title: 'Issue referenciada por 32 commits', project: true},
  'A-blocked': {repo: 'a', title: 'Issue bloqueada por 22 Issues', project: true},
  'A-blocker': {repo: 'a', title: 'Bloqueio interno', project: true},
  'A-done': {repo: 'a', title: 'Fechada como concluída', project: true, close: 'completed'},
  'A-notplanned': {repo: 'a', title: 'Fechada como não planejada', project: true, close: 'not_planned'},
  'A-duplicate': {repo: 'a', title: 'Fechada como duplicada', project: true, close: 'duplicate'},
  'A-reopened': {repo: 'a', title: 'Reaberta', project: true, close: 'completed', reopen: true},
  'A-milestone-open': {repo: 'a', title: 'Com marco aberto', project: true, milestone: 'Marco sintético 1'},
  'A-milestone-closed': {repo: 'a', title: 'Com marco fechado', project: true, milestone: 'Marco sintético 2'},
  'A-many-prs': {repo: 'a', title: 'Referenciada por 21 Pull Requests', project: true},
  'A-pr-open': {repo: 'a', title: 'Ligada a PR aberto', project: true},
  'A-pr-merged': {repo: 'a', title: 'Ligada a PR mesclado', project: true},
  'A-pr-closed': {repo: 'a', title: 'Ligada a PR fechado sem merge', project: true},
  'A-transfer': {repo: 'a', title: 'Será transferida para o repositório B', project: true},
  'A-archive': {repo: 'a', title: 'Será arquivada no Project', project: true},
  ...filler,
  'B-parent': {repo: 'b', title: 'Pai externo, fora do Project', project: false},
  'B-blocker': {repo: 'b', title: 'Bloqueio externo, fora do Project', project: false},
  ...Object.fromEntries(Array.from({length: 6}, (_, i) => ['B-item-' + (i + 1), {repo: 'b', title: 'Item do repositório B ' + (i + 1), project: true}]))
}
const BODY = 'Dado sintético da homologação do Hermes v0.4. Sem dados pessoais ou comerciais.'

const phases = {
  repos() {
    for (const key of Object.keys(REPOS)) {
      if (!gh(['repo', 'view', repo(key), '--json', 'name'], {allowFail: true})) {
        gh(['repo', 'create', repo(key), '--public', '--add-readme', '--description', 'Sandbox sintética de homologação do Hermes (somente dados fictícios)'], {write: true})
        note('repositório criado: ' + REPOS[key])
      }
      manifest.repos[key] = REPOS[key]
    }
    // 35 rótulos em A (lista de rótulos do Q_ITEMS: 30 por página).
    const existing = new Set(api('/repos/' + repo('a') + '/labels?per_page=100').map(l => l.name))
    for (let i = 1; i <= 35; i++) {
      const name = 'sintetico-' + String(i).padStart(2, '0')
      if (!existing.has(name)) api('/repos/' + repo('a') + '/labels', {method: 'POST', body: {name, color: 'ededed'}})
    }
    manifest.labels = Array.from({length: 35}, (_, i) => 'sintetico-' + String(i + 1).padStart(2, '0'))
    const milestones = api('/repos/' + repo('a') + '/milestones?state=all')
    for (const [title, state] of [['Marco sintético 1', 'open'], ['Marco sintético 2', 'closed']]) {
      let m = milestones.find(x => x.title === title)
      if (!m) m = api('/repos/' + repo('a') + '/milestones', {method: 'POST', body: {title, state, due_on: '2027-01-31T00:00:00Z', description: 'Marco sintético'}})
      manifest.milestones[title] = m.number
    }
    save(); note('fase repos concluída')
  },
  issues() {
    for (const [key, spec] of Object.entries(ISSUES)) {
      if (manifest.issues[key]) continue
      const body = {title: spec.title, body: BODY + ' [' + key + ']', ...(spec.milestone ? {milestone: manifest.milestones[spec.milestone]} : {}), ...(key === 'A-labels' ? {labels: manifest.labels} : {})}
      const created = api('/repos/' + repo(spec.repo) + '/issues', {method: 'POST', body})
      manifest.issues[key] = {repo: spec.repo, number: created.number, id: created.id, nodeId: created.node_id, project: spec.project}
      save()
    }
    for (const [key, spec] of Object.entries(ISSUES)) {
      if (!spec.close || manifest.issues[key].closed) continue
      const route = '/repos/' + repo(spec.repo) + '/issues/' + manifest.issues[key].number
      api(route, {method: 'PATCH', body: {state: 'closed', state_reason: spec.close}})
      if (spec.reopen) api(route, {method: 'PATCH', body: {state: 'open', state_reason: 'reopened'}})
      manifest.issues[key].closed = spec.close + (spec.reopen ? ' → reopened' : '')
      save()
    }
    api('/repos/' + repo('a') + '/milestones/' + manifest.milestones['Marco sintético 2'], {method: 'PATCH', body: {state: 'closed'}})
    note('fase issues concluída: ' + Object.keys(manifest.issues).length + ' Issues')
  },
  relations() {
    const I = manifest.issues, at = key => '/repos/' + repo(I[key].repo) + '/issues/' + I[key].number
    manifest.relations ||= {}
    const once = (name, fn) => { if (manifest.relations[name]) return; const r = fn(); manifest.relations[name] = r === null ? 'falhou' : 'ok'; save() }
    once('sub:A-epic>A-feature', () => api(at('A-epic') + '/sub_issues', {method: 'POST', body: {sub_issue_id: I['A-feature'].id}, allowFail: true}))
    once('sub:A-feature>A-task', () => api(at('A-feature') + '/sub_issues', {method: 'POST', body: {sub_issue_id: I['A-task'].id}, allowFail: true}))
    once('sub:B-parent>A-ext-child', () => api(at('B-parent') + '/sub_issues', {method: 'POST', body: {sub_issue_id: I['A-ext-child'].id}, allowFail: true}))
    const blockers = ['A-blocker', 'B-blocker', ...Array.from({length: 20}, (_, i) => 'A-fill-' + (i + 1))]
    for (const b of blockers) once('blocked:A-blocked<' + b, () => api(at('A-blocked') + '/dependencies/blocked_by', {method: 'POST', body: {issue_id: I[b].id}, allowFail: true}))
    note('fase relations concluída: ' + JSON.stringify(Object.values(manifest.relations).reduce((a, v) => ({...a, [v]: (a[v] || 0) + 1}), {})))
  },
  commits() {
    if (manifest.commits) return note('commits já enviados')
    const dir = path.join(tmpdir(), 'hermes-sandbox-a-' + Date.now())
    gh(['repo', 'clone', repo('a'), dir])
    const git = (...a) => { const r = spawnSync('git', ['-C', dir, ...a], {encoding: 'utf8'}); if (r.status) throw Error('git ' + a[0] + ': ' + r.stderr); return r.stdout }
    git('config', 'user.name', 'Hermes Sandbox'); git('config', 'user.email', 'sandbox@example.invalid')
    mkdirSync(path.join(dir, '.github', 'workflows'), {recursive: true})
    writeFileSync(path.join(dir, '.github', 'workflows', 'ci.yml'), [
      '# CI sintético da sandbox: só confirma que o checkout funciona. Sem segredos.',
      'name: CI sintético', 'on:', '  push: {branches: [main]}', '  pull_request: {branches: [main]}', 'permissions: {contents: read}',
      'jobs:', '  verificar:', '    runs-on: ubuntu-latest', '    timeout-minutes: 5', '    steps:', '      - run: echo "sandbox ok"', ''].join('\n'))
    git('add', '.'); git('commit', '-qm', 'CI sintético da sandbox'); git('push', '-q', 'origin', 'main')
    const n = manifest.issues['A-events'].number
    for (let i = 1; i <= 32; i++) { writeFileSync(path.join(dir, 'eventos.txt'), 'referência ' + i + '\n'); git('add', '.'); git('commit', '-qm', 'Referência sintética ' + i + ' a #' + n) }
    git('push', '-q', 'origin', 'main')
    manifest.commits = {workflow: true, references: 32, head: git('rev-parse', 'HEAD').trim()}
    rmSync(dir, {recursive: true, force: true})
    save(); note('fase commits concluída')
  },
  prs() {
    const dir = path.join(tmpdir(), 'hermes-sandbox-a-prs-' + Date.now())
    gh(['repo', 'clone', repo('a'), dir])
    const git = (...a) => { const r = spawnSync('git', ['-C', dir, ...a], {encoding: 'utf8'}); if (r.status) throw Error('git ' + a[0] + ': ' + r.stderr); return r.stdout }
    git('config', 'user.name', 'Hermes Sandbox'); git('config', 'user.email', 'sandbox@example.invalid')
    const plan = [['pr-open', 'A-pr-open', 'open'], ['pr-merged', 'A-pr-merged', 'merge'], ['pr-closed', 'A-pr-closed', 'close'],
      ...Array.from({length: 21}, (_, i) => ['pr-ref-' + (i + 1), 'A-many-prs', 'open'])]
    for (const [branch, key, end] of plan) {
      if (manifest.prs[branch]) continue
      git('checkout', '-q', 'main'); git('pull', '-q', 'origin', 'main'); git('checkout', '-q', '-B', branch)
      writeFileSync(path.join(dir, branch + '.txt'), 'alteração sintética ' + branch + '\n')
      git('add', '.'); git('commit', '-qm', 'Alteração sintética ' + branch); git('push', '-q', '-f', 'origin', branch)
      const pr = api('/repos/' + repo('a') + '/pulls', {method: 'POST', body: {title: 'PR sintético ' + branch, head: branch, base: 'main', body: 'Closes #' + manifest.issues[key].number + '\n\n' + BODY}})
      manifest.prs[branch] = {number: pr.number, nodeId: pr.node_id, issue: key, end}
      save()
      if (end === 'merge') { sleep(20000); api('/repos/' + repo('a') + '/pulls/' + pr.number + '/merge', {method: 'PUT', body: {merge_method: 'squash'}}) }
      if (end === 'close') api('/repos/' + repo('a') + '/pulls/' + pr.number, {method: 'PATCH', body: {state: 'closed'}})
    }
    rmSync(dir, {recursive: true, force: true})
    note('fase prs concluída: ' + Object.keys(manifest.prs).length + ' PRs')
  },
  // Exige o escopo "project" na credencial de preparação (gh auth refresh -s project).
  project() {
    const P = (manifest.project ||= {})
    if (!P.number) {
      const created = JSON.parse(gh(['project', 'create', '--owner', '@me', '--title', 'Hermes Sandbox — Integration Testing', '--format', 'json'], {write: true}))
      Object.assign(P, {number: created.number, id: created.id, items: {}, fields: {}})
      save(); note('Project criado: número ' + P.number)
    }
    const fieldList = () => JSON.parse(gh(['project', 'field-list', String(P.number), '--owner', '@me', '--format', 'json'])).fields
    const FIELDS = [['Pontos', 'NUMBER'], ['Progresso (%)', 'NUMBER'], ['Notas', 'TEXT'], ['Entrega', 'DATE'], ['Prioridade', 'SINGLE_SELECT', 'Alta,Média,Baixa']]
    for (const [name, type, options] of FIELDS) {
      if (!fieldList().some(f => f.name === name)) gh(['project', 'field-create', String(P.number), '--owner', '@me', '--name', name, '--data-type', type, ...(options ? ['--single-select-options', options] : [])], {write: true})
    }
    for (const f of fieldList()) P.fields[f.name] = {id: f.id, type: f.type, options: f.options?.map(o => ({id: o.id, name: o.name}))}
    save()
    const url = (key, kind = 'issues') => 'https://github.com/' + repo(manifest.issues[key]?.repo || 'a') + '/' + kind + '/'
    const add = (key, target) => {
      if (P.items[key]) return
      const item = JSON.parse(gh(['project', 'item-add', String(P.number), '--owner', '@me', '--url', target, '--format', 'json'], {write: true}))
      P.items[key] = item.id; save()
    }
    for (const [key, issue] of Object.entries(manifest.issues)) if (issue.project) add(key, url(key) + issue.number)
    for (const branch of ['pr-open', 'pr-merged', 'pr-closed']) add(branch, 'https://github.com/' + repo('a') + '/pull/' + manifest.prs[branch].number)
    for (let i = 1; i <= 4; i++) {
      const key = 'draft-' + i
      if (P.items[key]) continue
      const item = JSON.parse(gh(['project', 'item-create', String(P.number), '--owner', '@me', '--title', 'Rascunho sintético ' + i, '--body', BODY, '--format', 'json'], {write: true}))
      P.items[key] = item.id; save()
    }
    // Valores de campo em uma amostra: número, percentual, texto, data, seleção e Status.
    P.values ||= {}
    const edit = (key, field, flag, value) => {
      const id = key + ':' + field
      if (P.values[id]) return
      const f = P.fields[field]
      gh(['project', 'item-edit', '--id', P.items[key], '--project-id', P.id, '--field-id', f.id, flag, value], {write: true})
      P.values[id] = value; save()
    }
    const option = (field, name) => P.fields[field].options.find(o => o.name === name).id
    edit('A-epic', 'Pontos', '--number', '13'); edit('A-epic', 'Progresso (%)', '--number', '45.5'); edit('A-epic', 'Notas', '--text', 'Texto sintético')
    edit('A-epic', 'Entrega', '--date', '2027-01-15'); edit('A-epic', 'Prioridade', '--single-select-option-id', option('Prioridade', 'Alta'))
    edit('A-feature', 'Status', '--single-select-option-id', option('Status', 'In Progress')); edit('A-done', 'Status', '--single-select-option-id', option('Status', 'Done'))
    edit('A-task', 'Pontos', '--number', '0'); edit('draft-1', 'Progresso (%)', '--number', '100')
    if (!P.archived) { gh(['project', 'item-archive', String(P.number), '--owner', '@me', '--id', P.items['A-archive']], {write: true}); P.archived = ['A-archive']; save() }
    note('fase project concluída: ' + Object.keys(P.items).length + ' itens')
  },
  // Alterações externas depois da primeira importação pelo Hermes (cenários 17 a 19).
  changes() {
    const C = (manifest.changes ||= {}), I = manifest.issues, P = manifest.project
    if (!C.transfer) {
      const out = gh(['issue', 'transfer', String(I['A-transfer'].number), repo('b'), '-R', repo('a')], {write: true}).trim()
      const number = Number(out.split('/').pop())
      C.transfer = {from: 'a#' + I['A-transfer'].number, to: 'b#' + number}; save()
    }
    if (!C.rename) { api('/repos/' + repo('a') + '/issues/' + I['A-fill-21'].number, {method: 'PATCH', body: {title: 'Tarefa sintética 21 (renomeada)'}}); C.rename = 'A-fill-21'; save() }
    if (!C.close) { api('/repos/' + repo('a') + '/issues/' + I['A-fill-22'].number, {method: 'PATCH', body: {state: 'closed', state_reason: 'completed'}}); C.close = 'A-fill-22'; save() }
    if (!C.status) {
      const f = P.fields.Status, done = f.options.find(o => o.name === 'Done').id
      gh(['project', 'item-edit', '--id', P.items['A-fill-23'], '--project-id', P.id, '--field-id', f.id, '--single-select-option-id', done], {write: true})
      gh(['project', 'item-edit', '--id', P.items['A-epic'], '--project-id', P.id, '--field-id', P.fields['Pontos'].id, '--number', '21'], {write: true})
      C.status = ['A-fill-23 → Done', 'A-epic Pontos 13 → 21']; save()
    }
    if (!C.label) { api('/repos/' + repo('a') + '/issues/' + I['A-fill-24'].number + '/labels', {method: 'POST', body: {labels: ['sintetico-01']}}); C.label = 'A-fill-24'; save() }
    if (!C.archive) { gh(['project', 'item-archive', String(P.number), '--owner', '@me', '--id', P.items['A-fill-25']], {write: true}); C.archive = 'A-fill-25'; save() }
    note('fase changes concluída: ' + JSON.stringify(C))
  }
}

if (!phases[phase]) { console.error('Fase desconhecida. Disponíveis: ' + Object.keys(phases).join(', ')); process.exit(2) }
phases[phase]()
