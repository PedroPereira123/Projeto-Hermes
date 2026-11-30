// Atualização periódica enquanto o aplicativo está aberto. Desligada por padrão.
export const MIN_MINUTES = 1, MAX_BACKOFF_MS = 3600e3

export function createAutoSync({run, isOnline = () => true, setTimer = setTimeout, clearTimer = clearTimeout, onChange = () => {}}) {
  let timer = null, current = null, enabled = false, interval = 5 * 60000, delay = interval, status = 'off'
  const set = value => { status = value; onChange(value) }
  const cancel = () => { if (timer !== null) clearTimer(timer); timer = null }
  const schedule = () => { cancel(); if (enabled) timer = setTimer(tick, delay) }

  // Uma execução por vez: chamadas durante outra recebem a mesma promessa.
  function runNow() {
    current ??= (async () => {
      set('running')
      try {
        await run()
        delay = interval
        set(enabled ? 'waiting' : 'off')
      } catch (error) {
        // Sem credencial ou acesso, insistir só gastaria o limite da API.
        if (['auth', 'permission', 'not_found', 'unauthenticated'].includes(error.code)) { enabled = false; cancel(); set('stopped') }
        else {
          delay = Math.min(MAX_BACKOFF_MS, Math.max(delay * 2, (error.retryAfter || 0) * 1000))
          set(enabled ? 'backoff' : 'off')
        }
        throw error
      } finally { current = null }
    })()
    return current
  }

  async function tick() {
    timer = null
    if (!enabled) return
    if (!isOnline()) { set('offline'); return schedule() }
    try { await runNow() } catch {}
    schedule()
  }

  return {
    get enabled() { return enabled },
    get status() { return status },
    configure({enabled: next, minutes = 5}) {
      enabled = !!next
      interval = delay = Math.max(MIN_MINUTES, Number(minutes) || 5) * 60000
      set(enabled ? 'waiting' : 'off')
      schedule()
    },
    pause() { enabled = false; cancel(); set('off') },
    runNow
  }
}
