// Esquema versionado (PRAGMA user_version). Migrações publicadas não são editadas: acrescente outra.
import {COLLECTIONS} from '../../dist/domain/changes.mjs'

export const RECORD_COLLECTIONS = COLLECTIONS.filter(name => name !== 'projects')
export const table = name => 'c_' + name.replace(/[A-Z]/g, c => '_' + c.toLowerCase())

// Referências que o banco garante. A chave inclui o projeto: relações entre projetos são impossíveis.
const inside = field => record => record[field] && record[field] !== record.p ? record[field] : null
export const REFERENCES = {
  nodes: {parent_ref: ['nodes', record => record.parent && record.parent !== record.p ? record.parent : null]},
  dependencies: {from_ref: ['nodes', record => record.external ? null : record.from], to_ref: ['nodes', record => record.to]},
  approvals: {node_ref: ['nodes', inside('node')], decision_ref: ['decisions', record => record.decision || null]},
  evidence: {node_ref: ['nodes', inside('node')], doc_ref: ['docs', record => record.doc || null]},
  links: {node_ref: ['nodes', inside('node')]},
  agentRuns: {node_ref: ['nodes', inside('node')]},
  milestones: {node_ref: ['nodes', inside('node')]}
}

function recordTable(name) {
  const refs = Object.entries(REFERENCES[name] || {})
  return 'CREATE TABLE ' + table(name) + ' (project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED, key TEXT NOT NULL, ' +
    'version INTEGER NOT NULL CHECK (version > 0), pos INTEGER NOT NULL, body TEXT NOT NULL CHECK (json_valid(body)), updated_at TEXT NOT NULL, updated_by TEXT' +
    refs.map(([column]) => ', ' + column + ' TEXT').join('') + ', PRIMARY KEY (project_id, key)' +
    refs.map(([column, [target]]) => ', FOREIGN KEY (project_id, ' + column + ') REFERENCES ' + table(target) + '(project_id, key) DEFERRABLE INITIALLY DEFERRED').join('') + ');' +
    'CREATE INDEX ' + table(name) + '_pos ON ' + table(name) + '(pos);' +
    refs.map(([column]) => 'CREATE INDEX ' + table(name) + '_' + column + ' ON ' + table(name) + '(project_id, ' + column + ');').join('')
}

export const MIGRATIONS = [
  // 1 · estado operacional
  `CREATE TABLE workspace (id INTEGER PRIMARY KEY CHECK (id = 1), epoch TEXT NOT NULL, revision INTEGER NOT NULL, next_pos INTEGER NOT NULL);
   CREATE TABLE projects (id TEXT PRIMARY KEY, version INTEGER NOT NULL CHECK (version > 0), pos INTEGER NOT NULL, body TEXT NOT NULL CHECK (json_valid(body)), updated_at TEXT NOT NULL, updated_by TEXT);
   ${RECORD_COLLECTIONS.map(recordTable).join('\n')}
   CREATE TABLE changes (seq INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, user_id TEXT, origin TEXT NOT NULL, op_id TEXT NOT NULL, project_id TEXT NOT NULL, collection TEXT NOT NULL, key TEXT NOT NULL, prev_version INTEGER NOT NULL, new_version INTEGER NOT NULL, kind TEXT NOT NULL, fields TEXT NOT NULL);
   CREATE INDEX changes_record ON changes(project_id, collection, key, new_version);
   CREATE TABLE operations (op_id TEXT PRIMARY KEY, user_id TEXT, at TEXT NOT NULL, revision INTEGER NOT NULL);
   CREATE TABLE conflicts (id TEXT PRIMARY KEY, op_id TEXT NOT NULL, project_id TEXT NOT NULL, user_id TEXT, at TEXT NOT NULL, origin TEXT NOT NULL, collection TEXT NOT NULL, key TEXT NOT NULL, details TEXT NOT NULL, request TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('open', 'discarded', 'reapplied')), resolved_at TEXT, resolved_by TEXT);
   CREATE INDEX conflicts_open ON conflicts(status, project_id);
   CREATE TABLE imports (hash TEXT PRIMARY KEY, at TEXT NOT NULL, user_id TEXT, report TEXT NOT NULL);
   CREATE TABLE quarantine (id INTEGER PRIMARY KEY AUTOINCREMENT, import_hash TEXT NOT NULL, project_id TEXT, collection TEXT NOT NULL, key TEXT NOT NULL, reason TEXT NOT NULL, body TEXT NOT NULL);`,
  // 2 · identidade, sessões e permissões
  `CREATE TABLE users (id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE, display_name TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('human', 'agent')), password_hash TEXT, is_owner INTEGER NOT NULL DEFAULT 0, disabled_at TEXT, created_at TEXT NOT NULL);
   CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, id TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, label TEXT NOT NULL, created_at INTEGER NOT NULL, last_seen INTEGER NOT NULL, expires_at INTEGER NOT NULL, revoked_at INTEGER);
   CREATE INDEX sessions_user ON sessions(user_id);
   CREATE TABLE memberships (project_id TEXT NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'collaborator', 'observer', 'agent')), PRIMARY KEY (project_id, user_id));
   CREATE TABLE security_log (seq INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, user_id TEXT, event TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '');`,
  // 3 · ponte local e sincronização
  `CREATE TABLE devices (id TEXT PRIMARY KEY, name TEXT NOT NULL, public_key TEXT NOT NULL, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, sources TEXT NOT NULL DEFAULT '[]', created_at TEXT NOT NULL, last_seen TEXT, revoked_at TEXT);
   CREATE TABLE bridge_activity (seq INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, device_id TEXT NOT NULL, user_id TEXT, route TEXT NOT NULL, project_id TEXT, source TEXT, outcome TEXT NOT NULL, bytes INTEGER NOT NULL DEFAULT 0);
   CREATE TABLE keys (name TEXT PRIMARY KEY, public_key TEXT NOT NULL, private_key TEXT NOT NULL);
   CREATE TABLE sync_state (project_id TEXT PRIMARY KEY, status TEXT NOT NULL, last_attempt TEXT, last_success TEXT, last_failure TEXT, failure_code TEXT, requested_by TEXT);`,
  // 4 · última leitura recebida do GitHub (completa ou parcial), fora do versionamento operacional (REM-014)
  `ALTER TABLE sync_state ADD COLUMN last_observed TEXT;`
]
export const SCHEMA_VERSION = MIGRATIONS.length
