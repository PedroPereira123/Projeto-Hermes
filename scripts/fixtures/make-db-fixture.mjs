// Gera um banco SQLite de fixture com o código de OUTRA revisão (B2 · T1, lição do IND-V04-004):
//   git worktree add /tmp/hermes-v040 v0.4.0
//   node scripts/fixtures/make-db-fixture.mjs /tmp/hermes-v040 tests/fixtures/db-v0.4.0.db
// O banco recebe a semente demonstrativa daquela revisão, um proprietário, um humano e uma conta de agente
// associada ao primeiro projeto. Só dados sintéticos; nenhuma senha real (hash de texto descartável).
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {rmSync, existsSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'

const [root, out] = process.argv.slice(2)
if (!root || !out) throw Error('Uso: node scripts/fixtures/make-db-fixture.mjs <raiz da revisão> <arquivo.db>')
const target = path.resolve(out)
for (const suffix of ['', '-wal', '-shm', '-journal']) if (existsSync(target + suffix)) rmSync(target + suffix)
const load = file => import(pathToFileURL(path.join(path.resolve(root), file)).href)
const {openRepository} = await load('server/persistence/repository.mjs')
const {seed} = await load('dist/model.mjs')
const repo = openRepository(target, {now: () => Date.parse('2026-11-30T12:00:00Z')})
repo.replaceState(seed(), {userId: null, origin: 'seed', backupFirst: false})
const project = repo.projectIds()[0]
const at = '2026-11-30T12:00:00.000Z'
repo.run('INSERT INTO users (id, username, display_name, kind, password_hash, is_owner, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', 'usr-fixture-owner', 'dono', 'Dono (fixture)', 'human', 'scrypt$descartavel', 1, at)
repo.run('INSERT INTO users (id, username, display_name, kind, password_hash, is_owner, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', 'usr-fixture-human', 'colaboradora', 'Colaboradora (fixture)', 'human', 'scrypt$descartavel', 0, at)
repo.run('INSERT INTO users (id, username, display_name, kind, password_hash, is_owner, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', 'usr-fixture-agent', 'agente-fixture', 'Agente (fixture)', 'agent', null, 0, at)
repo.run('INSERT INTO memberships (project_id, user_id, role) VALUES (?, ?, ?)', project, 'usr-fixture-human', 'collaborator')
repo.run('INSERT INTO memberships (project_id, user_id, role) VALUES (?, ?, ?)', project, 'usr-fixture-agent', 'agent')
repo.close()
// Arquivo único e compacto: sem WAL nem journal (cópia autocontida, DA-V05-B1-02).
const db = new DatabaseSync(target)
db.exec('PRAGMA wal_checkpoint(TRUNCATE); PRAGMA journal_mode = DELETE; VACUUM;')
const version = db.prepare('PRAGMA user_version').get().user_version
db.close()
console.log('fixture', out, 'versão do esquema', version)
