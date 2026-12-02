// Gera tests/fixtures/v05-authorization-golden.json: o comportamento de autorização observado, caso a caso,
// para cada (coleção, ato, campo/transição, contexto de trava, papel). A cobertura é enumerada a partir do ESQUEMA
// declarado e dos enums do domínio, nunca da tabela de permissões: assim, remover ou acrescentar uma linha da
// tabela muda o comportamento sem mudar a lista de casos.
//
// IMPORTANTE: este arquivo é uma fotografia do comportamento revisada contra o ADR-V05-001 (ver as invariantes
// escritas à mão em tests/v05-authorization-golden.test.mjs). Regenerar exige revisão humana do diff.
// Uso: node scripts/meta-audit/golden-authorization.mjs
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {SCHEMA} from '../../dist/domain/schema.mjs'
import {authorizeChange} from '../../server/auth/permissions.mjs'
import {same} from '../../dist/domain/changes.mjs'

export const ROLES = ['owner', 'admin', 'collaborator', 'observer', 'agent']
export const AGENT_ID = 'u-agente', HUMAN_ID = 'u-teste'

export const BASE = {
  projects: {id: 'p1', name: 'P', origin: 'demo'},
  nodes: {id: 'n1', p: 'p1', title: 'N'},
  approvals: {id: 'a1', p: 'p1', title: 'A', status: 'Aguardando aprovação', history: []},
  decisions: {id: 'd1', p: 'p1', title: 'D', status: 'Proposta'},
  evidence: {id: 'e1', p: 'p1', title: 'E', origin: 'Local', verification: 'declared'},
  events: {id: 'ev1', p: 'p1', title: 'Ev', nature: 'operation'},
  milestones: {id: 'm1', p: 'p1', title: 'M'},
  agentRuns: {id: 'r1', p: 'p1', state: 'started', ownerAccount: AGENT_ID},
  snapshots: {id: 's1', p: 'p1', label: 'S'},
  syncRuns: {id: 'y1', p: 'p1', at: '2026-01-01'},
  links: {id: 'l1', p: 'p1', node: 'n1'},
  docs: {id: 'doc1', p: 'p1', title: 'Doc'},
  integrations: {p: 'p1', source: 'GitHub'},
  dependencies: {from: 'n1', to: 'n2', p: 'p1'},
  connections: {id: 'c1', p: 'p1'},
  presets: {id: 'pr1', p: 'p1'},
  // B2: o agente de teste supervisiona SUPERVISED no projeto; r1 é a sessão dele (ver CONTEXT abaixo).
  supervision: {id: 'sv1', p: 'p1', targetAgent: 'u-supervisionado', kind: 'guidance'},
  learningLog: {id: 'll1', p: 'p1', run: 'r1', curation: 'candidate'}
}

// Contextos em que as travas do ADR (aprovado, decidido, verificado, importado, encerrado, alheio) valem.
export const CONTEXTS = {
  projects: {base: {}, github: {origin: 'github'}},
  nodes: {base: {}, github: {external: {connectionId: 'c1', ownedFields: ['title']}}},
  approvals: {base: {}, fechada: {status: 'Aprovada'}},
  decisions: {base: {}, decidida: {status: 'Aprovada'}},
  evidence: {base: {}, verificada: {verification: 'verified'}, importada: {origin: 'GitHub Actions', verification: 'imported'}},
  milestones: {base: {}, github: {externalId: 'ms1'}},
  dependencies: {base: {}, github: {source: 'github'}},
  agentRuns: {base: {}, encerrada: {state: 'finished'}, comFim: {end: '2026-01-01'}, interrompida: {state: 'interrupted'}, alheia: {ownerAccount: 'outra-conta'}, legada: {ownerAccount: undefined}, identidade: {agent: 'usr-agente'}},
  supervision: {base: {}, naoSupervisionado: {targetAgent: 'u-outro-agente'}, propria: {account: AGENT_ID}},
  learningLog: {base: {}, sessaoAlheia: {run: 'r-alheia'}, semSessao: {run: undefined}}
}

// Contexto de autorização do B2 (contrato C6), fixo e sintético: o agente de teste supervisiona só u-supervisionado
// em p1; a sessão r1 é dele e r-alheia é de outra conta. Casos anteriores ao B2 não consultam estas funções.
export const CONTEXT = {
  supervises: (project, supervisor, agent) => project === 'p1' && supervisor === AGENT_ID && agent === 'u-supervisionado',
  lookup: (collection, project, key) => collection === 'agentRuns' && project === 'p1' ? ({r1: {id: 'r1', p: 'p1', ownerAccount: AGENT_ID}, 'r-alheia': {id: 'r-alheia', p: 'p1', ownerAccount: 'outra-conta'}})[key] || null : null
}

// Valor sintético que RESPEITA a forma declarada, em todos os níveis (A-02/A-03 da reauditoria): objeto com cada chave
// preenchida pelo seu próprio tipo, lista com um item do tipo declarado, mapa com uma chave, valor simples, enum com o primeiro valor.
export const fill = spec => spec.type === 'object' ? Object.fromEntries(Object.entries(spec.shape).map(([key, inner]) => [key, fill(inner)]))
  : spec.type === 'array' ? [spec.items.type === 'value' ? 'novo' : fill(spec.items)]
  : spec.type === 'map' ? (spec.list ? [{k: 'x'}] : {k: 'x'})
  : spec.type === 'enum' ? spec.values[0] : 'valor-novo'

export const actorFor = role => ({userId: role === 'agent' ? AGENT_ID : HUMAN_ID, kind: role === 'agent' ? 'agent' : 'human', isOwner: role === 'owner', name: 'Pessoa de Teste'})
// N = negado (403/404). S = aceito sem efeito: o verificador devolve o registro atual (campo de carimbo, valor do
// cliente descartado). A = aceito com efeito: o registro a gravar difere do atual (ou é criação/exclusão).
export const decide = (role, op, current, next) => {
  try {
    const saved = authorizeChange(actorFor(role), () => role, CONTEXT)(op, current, next)
    return op.type === 'update' && same(saved, current) ? 'S' : 'A'
  } catch (error) {
    if (error.status !== 403 && error.status !== 404) throw error
    return 'N'
  }
}
const operation = (collection, type) => ({type, collection, project: 'p1', key: 'k'})
const row = (descriptor, evaluate) => ({...descriptor, expected: ROLES.map(role => evaluate(role)).join('')})

// Registros antigos ou criados sem um campo de estado: a tabela enumera a transição "ausente → valor" também na
// alteração (null na origem). Cada campo de enum ganha um contexto "sem-<campo>".
const contextsOf = (collection, fields) => ({
  ...(CONTEXTS[collection] || {base: {}}),
  ...Object.fromEntries(Object.entries(fields).filter(([, spec]) => spec.type === 'enum').map(([field]) => ['sem-' + field, {[field]: undefined}]))
})
// Histórico de atos (ADR-V05-001, item 3): a entrada acompanha a mudança real do campo ligado.
const HISTORY = {approvals: {field: 'history', link: 'status'}}

export function cases() {
  const out = []
  for (const [collection, fields] of Object.entries(SCHEMA)) {
    for (const [context, patch] of Object.entries(contextsOf(collection, fields))) {
      const semCampo = context.startsWith('sem-')
      const current = {...BASE[collection], ...patch}
      const id = (kind, name) => collection + '.' + kind + (name ? ':' + name : '') + '@' + context
      const push = (descriptor, op, from, to) => out.push(row({id: descriptor, collection, context, op: op.type, current: from, next: to},
        role => decide(role, op, from === null ? null : structuredClone(from), to === null ? null : structuredClone(to))))
      const link = HISTORY[collection]
      const entry = (from, to) => ({at: 'agora', by: 'x', from, to, reason: 'motivo'})
      if (semCampo) {
        // Só a alteração a partir de "ausente": o restante do contexto repete o contexto base.
        const field = Object.keys(patch)[0]
        for (const to of fields[field].values) {
          push(id('estado', field + ':null>' + to), operation(collection, 'update'), current, {...current, [field]: to})
          if (link?.link === field) push(id('estado+historico', field + ':null>' + to), operation(collection, 'update'), {...current, [link.field]: []}, {...current, [field]: to, [link.field]: [entry(null, to)]})
        }
        continue
      }
      push(id('criar'), operation(collection, 'create'), null, current)
      push(id('excluir'), operation(collection, 'delete'), current, null)
      for (const [field, spec] of Object.entries(fields)) {
        if (spec.type === 'enum') {
          if (field in patch) continue   // o contexto já fixa este campo; o caso seria uma cópia do contexto base
          const values = spec.values
          for (const from of [null, ...values]) for (const to of values) {
            if (from === to) continue
            if (from === null) push(id('criar', field + '=' + to), operation(collection, 'create'), null, {...current, [field]: to})
            else {
              const start = {...current, [field]: from}
              push(id('estado', field + ':' + from + '>' + to), operation(collection, 'update'), start, {...start, [field]: to})
              if (link?.link === field) push(id('estado+historico', field + ':' + from + '>' + to), operation(collection, 'update'), {...start, [link.field]: []}, {...start, [field]: to, [link.field]: [entry(from, to)]})
            }
          }
        } else {
          push(id('campo', field), operation(collection, 'update'), current, {...current, [field]: fill(spec)})
          push(id('limpar', field), operation(collection, 'update'), {...current, [field]: fill(spec)}, {...current, [field]: undefined})
        }
      }
    }
  }
  return out
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = cases()
  const target = new URL('../../tests/fixtures/v05-authorization-golden.json', import.meta.url)
  writeFileSync(target, JSON.stringify({roles: ROLES, agentId: AGENT_ID, humanId: HUMAN_ID, cases: all}, null, 0) + '\n')
  const allowed = all.reduce((n, c) => n + [...c.expected].filter(x => x === 'A').length, 0)
  console.log('casos:', all.length, 'decisões:', all.length * ROLES.length, 'permitidas:', allowed)
}
