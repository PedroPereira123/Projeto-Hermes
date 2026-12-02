// Apoio comum dos testes da v0.4: banco temporário e estado fictício.
import {mkdtemp, rm} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {openRepository, SERVER_AUTHORITY} from '../../server/persistence/repository.mjs'
import {diffStates} from '../../dist/domain/changes.mjs'
import {seed} from '../../dist/model.mjs'

export async function temporaryRepository(t, {seeded = true, now} = {}) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'hermes-v04-'))
  const file = path.join(directory, 'hermes.db')
  const repo = openRepository(file, {now})
  t.after(async () => { repo.close(); await rm(directory, {recursive: true, force: true}) })
  if (seeded) repo.replaceState(seed(), {userId: null, origin: 'seed'})
  return {repo, file, directory}
}

// Um cliente lê o estado, altera uma cópia e envia a diferença, como a interface faz. Testa a mecânica do
// repositório (concorrência, conflitos), não a autorização: grava com a autoridade do servidor, salvo "authorize".
export function client(repo, {userId = null, origin = 'ui'} = {}) {
  let loaded = repo.loadState()
  let count = 0
  const self = {
    get state() { return loaded.state },
    get versions() { return loaded.versions },
    reload() { loaded = repo.loadState(); return self },
    send(change, extra = {}) {
      const next = structuredClone(loaded.state)
      change(next)
      return repo.applyChanges({opId: 'op-' + userId + '-' + (++count) + '-' + Math.random(), epoch: loaded.epoch, ops: diffStates(loaded.state, next, loaded.versions), userId, origin, ...(extra.authorize ? {} : {authority: SERVER_AUTHORITY}), ...extra})
    }
  }
  return self
}

export const node = (state, id) => state.nodes.find(n => n.id === id)
