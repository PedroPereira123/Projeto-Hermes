// Fachada do modelo e semente demonstrativa. Regras vivem em ./domain.
import {writeDoc, sheet} from './data/content.mjs'
import {progressOf} from './domain/progress.mjs'
import {VERSION} from './domain/store.mjs'
import {checkpoint} from './domain/ops.mjs'
export {cyclic} from './domain/validate.mjs'

export const agents = [
  ['Vega', 'Planejador', 'Escopo e sequenciamento'], ['Nexus', 'Desenvolvedor', 'Implementação e revisão'], ['Argus', 'Auditor', 'Qualidade e evidências'], ['Iris', 'Documentalista', 'Memória e decisões'], ['Kepler', 'Pesquisador', 'Hipóteses e experimentos']]

export const projects = [
  ['atlas', 'Atlas ERP', 'Sistema empresarial', 'Gestão integrada de operações, finanças e pessoas.', '#60e1b8', 'AT', [0, 1, 2]],
  ['orion', 'Orion', 'Inteligência artificial', 'Inteligência contextual para agentes autônomos.', '#b4a0f4', 'OR', [1, 2, 4]],
  ['alexandria', 'Alexandria', 'Plataforma de conhecimento', 'Organização e descoberta de conhecimento coletivo.', '#7cbaf3', 'AX', [3, 0]],
  ['horizon', 'Horizon', 'Pesquisa e desenvolvimento', 'Pesquisa aplicada e validação de novas tecnologias.', '#f0b379', 'HZ', [4, 2]]]

const trees = [
  [['Planejamento', ['PRD', ['Entrevista de requisitos', ['Rodada 01', 'Q01 — Objetivos', 'Q02 — Escopo', 'Q03 — Restrições'], ['Rodada 02', 'Q04 — Regras de negócio', 'Q05 — Permissões']], 'Auditoria', 'Reauditoria'], 'Arquitetura'], ['Design', 'Fluxos de navegação', 'Biblioteca de componentes'], ['MVP', 'Front-end', 'Back-end', 'Testes integrados'], ['Segurança', 'Revisão de acessos'], ['Publicação', 'Homologação']],
  [['Descoberta', 'Corpus inicial', 'Taxonomia'], ['Treinamento', ['Avaliação', 'Precisão', 'Recuperação'], 'Ajuste fino'], ['Piloto', 'Sessões assistidas', 'Parecer final']],
  [['Curadoria', 'Inventário', 'Seleção editorial'], ['Catalogação', 'Índice temático', 'Vocabulário controlado'], ['Publicação editorial', 'Revisão do catálogo', 'Liberação']],
  [['Hipótese', 'Revisão bibliográfica', 'Protocolo'], ['Experimento', ['Bancada', 'Calibração', 'Coleta de amostras'], 'Análise comparativa'], ['Síntese', 'Relatório de resultados']]]

const leafValues = [[100, 100, 100, 100, 100, 100, 100, 100, 100, 70, 55, 20, 0, 0, 0], [100, 100, 100, 65, 30, 0, 0], [100, 100, 100, 100, 100, 0], [100, 100, 55, 0, 0, 0]]

export const categories = ['Visão e estratégia', 'PRD', 'Requisitos', 'Regras de negócio', 'Arquitetura', 'Design system', 'Pesquisa', 'Especificações técnicas', 'Auditorias', 'Backlog de validação', 'Decisões', 'Testes e evidências', 'Changelog', 'Handoff entre agentes', 'Entrevistas e levantamentos de requisitos', 'Perguntas e respostas', 'Hipóteses descartadas', 'Questões abertas', 'Mudanças de escopo', 'Retrospectivas', 'Relatórios de progresso', 'Documentação de integrações', 'Registros de experimentos', 'Incidentes e lições aprendidas']

const docTitles = ['Visão do projeto', 'Especificação de produto', 'Matriz de requisitos', 'Regras de operação', 'Arquitetura de referência', 'Biblioteca visual', 'Caderno de pesquisa', 'Contrato técnico', 'Parecer de auditoria', 'Plano de validação', 'Decisões de projeto', 'Evidências de aceite', 'Registro de versões', 'Contexto de transferência', 'Entrevista de requisitos', 'Perguntas e respostas', 'Hipóteses descartadas', 'Questões abertas', 'Mudanças de escopo', 'Retrospectiva', 'Relatório de progresso', 'Integrações da demonstração', 'Registro de experimento', 'Incidente e lição']

export const children = (s, id) => s.nodes.filter(n => n.parent === id)

// Contrato resumido preservado da v0.1.
export function metrics(s, id) {
  const m = progressOf(s, id)
  return {p: m.execution, count: m.count, done: m.done}
}

export function seed() {
  const s = {version: VERSION, projects: [], nodes: [], docs: [], decisions: [], events: [], approvals: [], dependencies: [], evidence: [], integrations: [], milestones: [], agentRuns: [], snapshots: [], links: [], syncRuns: [], connections: [], presets: [], supervision: [], learningLog: []}
  projects.forEach(([p, name, type, desc, color, code, team], i) => {
    s.projects.push({id: p, name, type, description: desc, color, code, team: [...team], origin: 'demo'})
    let leaf = 0, idx = 0
    const build = (item, parent) => {
      const [title, ...kids] = Array.isArray(item) ? item : [item]
      const id = p + '-' + (++idx), progress = kids.length ? 0 : leafValues[i][leaf++] || 0
      const node = {id, p, parent, title, progress, execution: progress === 100 ? 'executed' : progress ? 'in_progress' : 'not_started', review: 'not_requested', approval: 'not_required', blocked: null, requiresReview: false, criteria: [], priority: 3, due: null, weight: 1, agent: team[(idx - 1) % team.length],
        description: kids.length ? 'Organiza as entregas de ' + title.toLowerCase() + ' para ' + name + '.' : 'Validar ' + title.toLowerCase() + ' conforme os requisitos de ' + name + '.',
        external: {issueId: 'DEMO-' + idx, parentIssueId: parent, milestoneId: p + '-M1', repositoryId: 'repo-' + p, githubProjectId: 'gh-' + p}}
      if (!kids.length) node.criteria = [{id: id + '-c1', text: 'Resultado de ' + title.toLowerCase() + ' registrado com evidência', met: progress === 100}]
      s.nodes.push(node)
      kids.forEach(k => build(k, id))
      return id
    }
    const phases = trees[i].map(t => build(t, p))
    // Nós novos entram depois dos originais para não renumerar IDs existentes.
    if (i === 0) {
      const review = s.nodes.find(n => n.p === p && n.title === 'Reauditoria')
      review.criteria = []; review.progress = 0; review.execution = 'in_progress'
      for (const [title, progress] of [['Validação', 100], ['Parecer revisado', 0]]) {
        const addedId = build(title, review.id), added = s.nodes.find(n => n.id === addedId)
        Object.assign(added, {progress, execution: progress ? 'executed' : 'not_started'})
        added.criteria[0].met = progress === 100
      }
    }
    const ns = s.nodes.filter(n => n.p === p), leaves = ns.filter(n => !children(s, n.id).length)
    const open = leaves.filter(n => n.progress < 100), focus = open[0] || leaves.at(-1), last = leaves.at(-1)
    focus.priority = 1; focus.due = '2026-12-0' + (3 + i)
    if (open[1]) open[1].priority = 2
    if (i === 2) { Object.assign(focus, {execution: 'executed', progress: 100, requiresReview: true, review: 'awaiting', approval: 'awaiting'}); focus.criteria[0].met = true }
    if (i === 3) focus.blocked = {reason: 'Calibração de referência ainda não conferida'}
    if (i < 2) { focus.requiresReview = true; focus.approval = 'awaiting' }
    s.dependencies.push({from: focus === last ? leaves.at(-2).id : focus.id, to: last.id})
    if (open.length > 3) s.dependencies.push({from: open[1].id, to: open[3].id})

    const byTitle = t => ns.find(n => n.title === t)?.id
    const done = leaves.find(n => n.execution === 'executed') || focus
    const targets = [phases[0], ns[1].id, ns[2].id, ns[1].id, byTitle('Arquitetura') || phases[1], phases[1], ns[2].id, phases[1], focus.id, focus.id, focus.id, done.id, phases[0], focus.id, byTitle('Entrevista de requisitos') || ns[1].id, byTitle('Rodada 01') || ns[2].id, phases[0], focus.id, phases[0], phases[0], phases[0], phases[1], done.id, focus.id]
    const adopted = ['Adotar módulos independentes', 'Versionar os experimentos', 'Preservar a autoria', 'Isolar o grupo de controle'][i]
    categories.forEach((category, j) => {
      const id = p + '-doc' + j, source = j % 3 ? 'Notion' : 'GitHub', title = j === 0 ? name + ' — visão do projeto' : docTitles[j] + (j >= 14 ? ' · ' + name : '')
      const nodes = [...new Set([targets[j], ...(j === 1 ? [ns[2].id] : []), ...(j === 8 || j === 13 ? [focus.parent === p ? focus.id : focus.parent] : [])])]
      const content = writeDoc(p, category, title, {name, focus: focus.title, decision: adopted})
      s.docs.push({id, p, title, category, cat: category, source, version: '1.' + (j % 3), author: team[j % team.length], created: '2026-11-15', updated: '2026-11-' + (20 + j % 10), nodes, status: j === 8 ? 'Em revisão' : 'Publicado', origin: 'demo', available: true,
        revisions: j % 3 ? [{version: '1.' + (j % 3), date: '2026-11-' + (20 + j % 10), note: 'Revisão demonstrativa atual'}, {version: '1.0', date: '2026-11-15', note: 'Publicação inicial demonstrativa'}] : [],
        refs: j === 1 ? [p + '-doc2', p + '-doc3'] : j === 8 ? [p + '-doc2', p + '-doc11'] : j === 13 ? [p + '-doc8', p + '-doc17'] : [],
        ref: {notionPageId: source === 'Notion' ? 'demo-page-' + p + j : null, url: '#/' + p + '/source/' + id},
        summary: category + ' de ' + name + ' (conteúdo fictício).', content})
    })

    const proposal = ['Separar cadastro e aprovação', 'Fixar o corpus de avaliação', 'Validar o vocabulário editorial', 'Recalibrar a bancada'][i]
    const facts = sheet(p)
    ;[proposal, adopted].forEach((title, j) => s.decisions.push({id: p + '-adr' + j, p, title, status: j ? 'Aprovada' : 'Em análise', category: j ? 'Arquitetura' : 'Operação', node: focus.id, nodes: [...new Set([focus.id, focus.parent].filter(x => x !== p))], doc: p + '-doc' + (j ? 4 : 8), date: '2026-11-29',
      context: focus.description, problem: facts.problem, alternatives: ['Manter o procedimento atual', title], rejected: [facts.dropped], why: 'Permite validar o resultado em uma amostra controlada e registrar evidências antes da entrega.', consequence: 'A próxima entrega requer uma revisão registrada.', risks: [facts.risks[j][0]],
      proposer: agents[team[0]][0] + ' (demonstrativo)', approver: j ? 'Diretor (demonstrativo)' : null, effective: j ? '2026-11-29' : null, evidence: [], relations: j ? [] : [{type: 'Depende de', target: p + '-adr1'}]}))
    const current = s.decisions.at(-1)
    s.decisions.push({...structuredClone(current), id: p + '-adr-old', title: ['Manter um módulo único', 'Avaliar sem versionamento', 'Usar autoria coletiva', 'Usar uma única amostra'][i], status: 'Substituída', date: '2026-11-17', effective: '2026-11-17', supersededBy: current.id, relations: []})
    current.replaces = p + '-adr-old'

    s.approvals.push({id: p + '-ap', p, title: proposal, node: focus.id, decision: p + '-adr0', status: 'Aguardando aprovação', reason: '', kind: ['Decisão arquitetural', 'Aceite de risco', 'Aprovação de entrega', 'Resolução de inconsistência'][i], gate: false, priority: i === 3 ? 'Alta' : 'Média', impact: 'Afeta a etapa ' + focus.title, created: '2026-11-2' + (5 + i),
      proposal: proposal + '.', justification: 'Reduz a incerteza antes da entrega.', alternatives: ['Manter o procedimento atual'], consequences: 'A próxima entrega passa a exigir revisão registrada.', evidenceIds: [], docs: [p + '-doc8'], history: []})
    if (i < 2) {
      const title = i ? 'Reordenar lotes do piloto' : 'Priorizar homologação por módulo'
      s.decisions.push({...structuredClone(current), id: p + '-change', title, status: 'Proposta', replaces: null, category: 'Estratégia', approver: null, effective: null, relations: [{type: 'Deriva de', target: current.id}]})
      s.approvals.push({...structuredClone(s.approvals.at(-1)), id: p + '-ap2', title, decision: p + '-change', kind: i ? 'Mudança de planejamento' : 'Mudança de escopo', priority: 'Baixa', proposal: title + '.'})
    }

    leaves.filter(n => n.execution === 'executed' && n !== focus).forEach(n => s.evidence.push({id: n.id + '-evd', p, node: n.id, criterion: n.id + '-c1', type: 'Documento', origin: 'Demonstração', author: agents[n.agent][0], date: '2026-11-28', ref: '', verification: 'declared', title: 'Checklist registrado · ' + n.title, doc: p + '-doc11'}))
    s.milestones.push({id: p + '-M1', p, title: 'Marco 1 · ' + trees[i][0][0], node: phases[0], approval: i === 2 ? 'approved' : 'awaiting'})

    const event = (title, by, source, nature, date, node = focus.id) => s.events.push({id: p + '-ev' + s.events.length, p, title, by, source, node, date, nature, ai: nature === 'ai_suggestion', demo: true})
    ;[['Documento atualizado', 'Iris', 'Notion', 'sync'], ['Pull request revisado', 'Nexus', 'GitHub', 'agent_claim'], ['Recomendação de revisão', 'Argus', 'Local', 'ai_suggestion'], ['Etapa criada', 'Vega', 'GitHub', 'operation']].forEach(([t, by, source, nature], j) => event(t, by, source, nature, '2026-11-' + (30 - j) + 'T' + (12 + i) + ':24:00Z'))
    ;['Alteração de escopo', 'Conclusão de tarefa', 'Auditoria de requisitos', 'Correção de referência', 'Alteração de prioridade', 'Bloqueio registrado', 'Commit de implementação', 'Handoff entre agentes', 'Decisão aprovada'].forEach((t, j) => event(t, agents[team[j % team.length]][0], j === 6 ? 'GitHub' : 'Local', j === 8 ? 'human_decision' : j === 6 ? 'evidence_import' : 'fact', '2026-11-' + (23 - j) + 'T14:00:00Z', j === 1 ? done.id : focus.id))

    const run = (n, agent, state, start, end, extra = {}) => s.agentRuns.push({id: p + '-run' + s.agentRuns.length, demo: true, agent, p, node: n.id, start, end, state, objective: 'Avançar ' + n.title.toLowerCase(), context: [p + '-doc13'], actions: ['Leitura do handoff demonstrativo'], artifacts: [], errors: [], evidence: [], handoff: p + '-doc13', ...extra})
    run(done, done.agent, 'finished', '2026-11-27T09:00:00Z', '2026-11-27T11:00:00Z', {actions: ['Checklist registrado'], evidence: [done.id + '-evd']})
    if (i === 3) run(focus, focus.agent, 'interrupted', '2026-11-29T09:00:00Z', '2026-11-29T09:40:00Z', {errors: [focus.blocked.reason]})
    else run(focus, focus.agent, i === 2 ? 'finished' : 'started', '2026-11-30T09:00:00Z', i === 2 ? '2026-11-30T11:00:00Z' : null)

    s.links.push({id: p + '-link1', p, node: focus.id, githubRef: 'DEMO:' + focus.external.issueId, notionRef: 'demo-page-' + p + '8', doc: p + '-doc8', decision: p + '-adr0', evidence: done.id + '-evd', demo: true})
    ;['GitHub', 'Notion'].forEach(source => s.integrations.push({p, source, time: '2026-11-30T12:24:00Z'}))
    const snap = checkpoint(s, p, 'Checkpoint demonstrativo inicial', 'demo')
    snap.id = p + '-snap0'; snap.date = '2026-11-30T12:30:00Z'
  })
  return s
}

export const adapters = Object.fromEntries(['GitHub', 'Notion'].map(source => [source, {
  sync(s, p) { s.integrations.find(x => x.p === p && x.source === source).time = new Date().toISOString() },
  read(s, p) { return source === 'GitHub' ? s.nodes.filter(x => x.p === p) : s.docs.filter(x => x.p === p && x.source === source) }
}]))
