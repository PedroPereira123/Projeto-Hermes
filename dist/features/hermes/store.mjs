// Estado da interface no modo central: envia diferenças, trata conflitos e não perde o que está pendente.
import {diffStates, recordId} from '../../domain/changes.mjs'

const newId = () => 'ui-' + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2))

export function createRemoteStore({request, getState, setState, notify = () => {}, retryMs = 5000}) {
  let base = null, versions = {}, epoch = null, revision = 0, roles = {}, user = null
  let phase = 'saved', running = null, outgoing = null, dirty = false, timer = null, wake = null

  const announce = (next, event) => {
    phase = next
    notify(event || {type: next})
  }

  async function load() {
    const {status, json} = await request('state')
    if (status === 401) { announce('signed-out'); return false }
    if (status !== 200) throw Error(json?.error?.message || 'Estado indisponível.')
    ;({versions, epoch, revision, roles, user} = json)
    base = structuredClone(json.state)
    setState(json.state)
    return true
  }

  // Descarta o que não foi aceito e volta ao que o servidor tem.
  async function recover(next, event) {
    outgoing = null
    dirty = false
    await load()
    announce(next, event)
  }

  function prepare() {
    if (outgoing) return outgoing
    const snapshot = structuredClone(getState())
    const ops = diffStates(base, snapshot, versions)
    return ops.length ? (outgoing = {opId: newId(), epoch, ops, snapshot}) : null
  }

  // Espera a próxima tentativa; idle() e "online" podem antecipá-la.
  const pause = () => new Promise(resolve => {
    wake = () => { clearTimeout(timer); wake = null; resolve() }
    timer = setTimeout(wake, retryMs)
  })

  async function flush() {
    for (let sending; (sending = prepare());) {
      dirty = false
      if (phase !== 'offline') announce('saving')
      let response
      try {
        response = await request('changes', {method: 'POST', body: {opId: sending.opId, epoch: sending.epoch, ops: sending.ops}})
        if (response.status >= 500) throw Error('indisponível')
      } catch {
        // O mesmo envio é repetido com o mesmo identificador: se já foi aplicado, não duplica.
        announce('offline')
        await pause()
        continue
      }
      const {status, json} = response
      if (status === 401) { outgoing = null; announce('signed-out'); return }
      if (status !== 200) {
        const message = json?.error?.message
        if (json?.status === 'conflict') return recover('conflict', {type: 'conflict', message: 'Outra sessão mudou os mesmos campos. Sua alteração foi guardada como conflito.', conflicts: json.conflicts})
        if (json?.status === 'stale') return recover('saved', {type: 'stale', message: 'Os dados foram substituídos em outra sessão. Sua alteração não foi aplicada.'})
        return recover('denied', {type: 'denied', message: message || 'O servidor recusou a alteração.'})
      }
      outgoing = null
      const changed = Object.entries(json.versions || {})
      for (const op of sending.ops) if (op.type === 'delete') delete versions[recordId(op.collection, op.project, op.key)]
      for (const [id, version] of changed) if (version === null) delete versions[id]; else versions[id] = version
      base = sending.snapshot
      const pendingNow = diffStates(base, getState(), versions).length > 0
      // Houve gravação alheia, a resposta anterior se perdeu ou o servidor carimbou a autoria: o estado completo é relido.
      if (json.status === 'duplicate' || json.reload || json.revision > revision + 1) {
        revision = json.revision
        if (!pendingNow) await load()
      } else revision = json.revision
      announce('saved')
    }
  }

  function save() {
    if (phase === 'signed-out') return Promise.resolve()
    dirty = true
    running ??= (async () => {
      try { await flush() } finally { running = null }
      if (dirty && phase !== 'signed-out' && diffStates(base, getState(), versions).length) await save()
    })()
    return running
  }

  const pending = () => !!base && phase !== 'signed-out' && (!!outgoing || diffStates(base, getState(), versions).length > 0)

  // Traz mudanças de outras sessões, nunca por cima de algo ainda não enviado.
  async function refresh() {
    if (running || phase === 'signed-out' || pending()) return false
    let response
    try { response = await request('revision') } catch { announce('offline'); return false }
    if (response.status === 401) { announce('signed-out'); return false }
    if (response.status !== 200) return false
    if (phase === 'offline') announce('saved')
    if (response.json.revision === revision && response.json.epoch === epoch) return false
    // Algo pode ter sido editado durante a consulta.
    if (running || pending()) return false
    await load()
    return true
  }

  return {
    load, save, refresh,
    retry() { wake?.() },
    async idle() { while (running) { wake?.(); await running } },
    status: () => ({phase, pending: pending(), revision, epoch}),
    roles: () => roles,
    user: () => user
  }
}
